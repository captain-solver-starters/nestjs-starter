import { randomUUID } from 'node:crypto';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test, type TestingModule } from '@nestjs/testing';
import { eq } from 'drizzle-orm';
import { users, UsersModule, usersRelations, UsersService } from '@/features/users';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { finalRelations, extendedRelations, type AuthBearerDatabase } from './auth-bearer.relations.js';
import { bearerRefreshTokens } from './entities/bearer-refresh-token.entity.js';

describe('Auth bearer relations (e2e)', () => {
  const lastName = `${randomUUID()}.relations.test`;
  const tokenId = randomUUID();
  let moduleFixture: TestingModule;
  let db: AuthBearerDatabase;
  let usersService: UsersService;
  let userId: string;

  beforeAll(async () => {
    const drizzleModule = DrizzlePostgresModule.forFeature(finalRelations);
    moduleFixture = await Test.createTestingModule({
      imports: [UsersModule, drizzleModule],
      providers: [
        {
          provide: 'AUTH_BEARER_DB',
          inject: [getDrizzleToken()],
          useFactory: (database: AuthBearerDatabase) => database,
        },
      ],
    }).compile();
    await moduleFixture.init();
    db = moduleFixture.get<AuthBearerDatabase>('AUTH_BEARER_DB');
    usersService = moduleFixture.get(UsersService, { strict: false });

    const user = await usersService.create({ firstName: 'Test', lastName });
    userId = user.id;
    const now = new Date();
    await db.insert(bearerRefreshTokens).values({
      id: tokenId,
      familyId: tokenId,
      userId,
      createdAt: now,
      expiresAt: new Date(now.getTime() + 60_000),
      familyExpiresAt: new Date(now.getTime() + 60_000),
    });
  });

  afterAll(async () => {
    await db?.delete(users).where(eq(users.lastName, lastName));
    await moduleFixture?.close();
  });

  it('loads refresh tokens and roles from users', async () => {
    const user = await db.query.users.findFirst({
      where: { id: userId, bearerRefreshTokens: { id: tokenId } },
      with: { bearerRefreshTokens: true, roles: true },
    });

    expect(user).toMatchObject({
      id: userId,
      bearerRefreshTokens: [{ id: tokenId, userId }],
      roles: [],
    });
  });

  it('lets UsersService work in a transaction of auth-bearer', async () => {
    const user = await db.transaction((tx) => usersService.findById(userId, tx));

    expect(user).toMatchObject({ id: userId, roles: [] });
  });

  it('keeps the inverse relations out of the exported relations', () => {
    expect(Object.keys(usersRelations.users.relations)).toEqual(['roles']);
    expect(extendedRelations.users).toBe(usersRelations.users);
  });
});
