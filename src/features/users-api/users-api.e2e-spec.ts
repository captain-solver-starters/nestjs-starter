import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '@/app/app.module.js';
import { users, RolesService, UsersService } from '@/features/users';

describe('Users API (e2e)', () => {
  const lastName = `${randomUUID()}.users-api`;
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let adminId: string;
  let adminToken: string;

  const createUser = async (firstName: string) => {
    const { id } = await app
      .get(UsersService, { strict: false })
      .create({ firstName, lastName });
    const { accessToken } = await app
      .get(TokenService, { strict: false })
      .issue(id);
    return { id, token: accessToken };
  };

  const send = (
    method: 'get' | 'patch' | 'put' | 'delete',
    path: string,
    token = adminToken,
  ) =>
    request(app.getHttpServer())[method](path).auth(token, { type: 'bearer' });

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    db = app.get<NodePgDatabase>(getDrizzleToken('postgres'), {
      strict: false,
    });
    ({ id: adminId, token: adminToken } = await createUser('Admin'));
    await app.get(RolesService, { strict: false }).assign(adminId, 'admin');
  });

  afterAll(async () => {
    await db?.delete(users).where(eq(users.lastName, lastName));
    await app?.close();
  });

  it.each([
    ['get', ''],
    ['get', '/:id'],
    ['patch', '/:id'],
    ['delete', '/:id'],
    ['put', '/:id/roles/admin'],
    ['delete', '/:id/roles/admin'],
  ] as const)('refuses %s /users%s without the role', async (method, path) => {
    const { id, token } = await createUser('Plain');
    const url = `/users${path.replace(':id', id)}`;

    await send(method, url, token).expect(403);
    await request(app.getHttpServer())[method](url).expect(401);
  });

  it('lists users page by page', async () => {
    const { id } = await createUser('Listed');

    const { body } = await send('get', '/users?limit=100').expect(200);
    const { body: page } = await send('get', '/users?limit=1').expect(200);

    expect(body.items).toContainEqual(
      expect.objectContaining({ id, firstName: 'Listed', roles: [] }),
    );
    expect(body.items).toContainEqual(
      expect.objectContaining({ id: adminId, roles: ['admin'] }),
    );
    expect(page.items).toHaveLength(1);
    expect(page.total).toBeGreaterThanOrEqual(2);
    await send('get', '/users?limit=101').expect(400);
  });

  it('updates names and ignores other fields', async () => {
    const { id } = await createUser('Before');

    const { body } = await send('patch', `/users/${id}`)
      .send({ firstName: ' After ', roles: ['admin'], id: adminId })
      .expect(200);

    expect(body).toMatchObject({ id, firstName: 'After', lastName, roles: [] });
    await send('patch', `/users/${id}`).send({}).expect(400);
  });

  it('applies a role change to tokens already issued', async () => {
    const { id, token } = await createUser('Promoted');

    const { body } = await send('put', `/users/${id}/roles/admin`).expect(200);
    expect(body.roles).toEqual(['admin']);
    await send('put', `/users/${id}/roles/admin`).expect(200);
    const me = await send('get', '/auth/me', token).expect(200);
    expect(me.body.roles).toEqual(['admin']);
    await send('get', '/users', token).expect(200);

    await send('delete', `/users/${id}/roles/admin`).expect(200);
    await send('get', '/users', token).expect(403);
  });

  it('deletes a user and ends their access', async () => {
    const { id, token } = await createUser('Deleted');

    await send('delete', `/users/${id}`).expect(204);

    await send('get', `/users/${id}`).expect(404);
    await send('get', '/auth/me', token).expect(401);
  });

  it('keeps admins from locking themselves out', async () => {
    for (const id of [adminId, adminId.toUpperCase()]) {
      await send('delete', `/users/${id}`).expect(403);
      await send('delete', `/users/${id}/roles/admin`).expect(403);
    }
    await send('get', '/users').expect(200);
  });

  it('answers 404 for unknown users and 400 for invalid parameters', async () => {
    const id = randomUUID();

    await send('get', `/users/${id}`).expect(404);
    await send('patch', `/users/${id}`).send({ firstName: 'A' }).expect(404);
    await send('delete', `/users/${id}`).expect(404);
    await send('put', `/users/${id}/roles/admin`).expect(404);
    await send('delete', `/users/${id}/roles/admin`).expect(404);
    await send('get', '/users/invalid').expect(400);
    await send('put', `/users/${adminId}/roles/owner`).expect(400);
  });
});
