import { randomUUID } from 'node:crypto';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test, type TestingModule } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import {
  users,
  UsersModule,
  usersRelations,
  UsersService,
} from '@/features/users';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import {
  finalRelations,
  extendedRelations,
  type AuthSessionDatabase,
} from './auth-session.relations.js';
import { sessions } from './entities/session.entity.js';

describe('Auth session relations (e2e)', () => {
  const lastName = `${randomUUID()}.relations.test`;
  const sessionId = randomUUID();
  let moduleFixture: TestingModule;
  let db: AuthSessionDatabase;
  let usersService: UsersService;
  let userId: string;

  beforeAll(async () => {
    const drizzleModule = DrizzlePostgresModule.forFeature(finalRelations);
    moduleFixture = await Test.createTestingModule({
      imports: [UsersModule, drizzleModule],
      providers: [
        {
          provide: 'AUTH_SESSION_DB',
          inject: [getDrizzleToken()],
          useFactory: (database: AuthSessionDatabase) => database,
        },
      ],
    }).compile();
    await moduleFixture.init();
    db = moduleFixture.get<AuthSessionDatabase>('AUTH_SESSION_DB');
    usersService = moduleFixture.get(UsersService, { strict: false });

    const user = await usersService.create({ firstName: 'Test', lastName });
    userId = user.id;
    const now = new Date();
    await db.insert(sessions).values({
      id: sessionId,
      userId,
      createdAt: now,
      expiresAt: new Date(now.getTime() + 60_000),
      lastActiveAt: now,
    });
  });

  afterAll(async () => {
    await db?.delete(users).where(eq(users.lastName, lastName));
    await moduleFixture?.close();
  });

  it('loads sessions and roles from users', async () => {
    const user = await db.query.users.findFirst({
      where: { id: userId, sessions: { id: sessionId } },
      with: { sessions: true, roles: true },
    });

    expect(user).toMatchObject({
      id: userId,
      sessions: [{ id: sessionId, userId }],
      roles: [],
    });
  });

  it('lets UsersService work in a transaction of auth-session', async () => {
    const user = await db.transaction((tx) =>
      usersService.findById(userId, tx),
    );

    expect(user).toMatchObject({ id: userId, roles: [] });
  });

  it('keeps the inverse relations out of the exported relations', () => {
    expect(Object.keys(usersRelations.users.relations)).toEqual(['roles']);
    expect(extendedRelations.users).toBe(usersRelations.users);
  });
});
