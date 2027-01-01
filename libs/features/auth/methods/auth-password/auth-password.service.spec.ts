import { UnauthorizedException } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from '@/features/users';
import { EventEmitterService } from '@/shared/event-emitter';
import { AuthPasswordService } from './auth-password.service.js';

describe('AuthPasswordService', () => {
  const credentials = { email: 'tom@example.com', password: 'password' };
  const user = { id: '019b5a3c-0000-7000-8000-000000000001' };
  const findAccounts = vi.fn();
  const set = vi.fn();
  const db = {
    select: () => ({
      from: () => ({ innerJoin: () => ({ where: findAccounts }) }),
    }),
    update: () => ({ set }),
    transaction: vi.fn(),
  };
  const tx = {
    insert: () => ({
      values: () => ({ onConflictDoNothing: () => ({ returning: async () => [{ userId: user.id }] }) }),
    }),
  };
  const usersService = { create: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  const passwordHasher = {
    hash: vi.fn(),
    verify: vi.fn(),
    needsRehash: vi.fn(),
  };
  let service: AuthPasswordService;

  beforeEach(async () => {
    vi.resetAllMocks();
    set.mockReturnValue({ where: vi.fn() });
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthPasswordService,
        { provide: getDrizzleToken(), useValue: db },
        { provide: UsersService, useValue: usersService },
        { provide: PasswordHasher, useValue: passwordHasher },
        { provide: EventEmitterService, useValue: eventEmitter },
      ],
    }).compile();

    service = module.get(AuthPasswordService);
  });

  it('does not announce a sign-up that was not committed', async () => {
    usersService.create.mockResolvedValue(user);
    db.transaction.mockImplementation(async (work: (executor: typeof tx) => Promise<unknown>) => {
      await work(tx);
      throw new Error('Commit failed');
    });
    const signUp = service.signUp({ ...credentials, firstName: 'Taras', lastName: 'Shevchenko' });

    await expect(signUp).rejects.toThrow('Commit failed');
    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });

  it('verifies a dummy hash when the account does not exist', async () => {
    findAccounts.mockResolvedValue([]);
    passwordHasher.verify.mockResolvedValue(false);

    await expect(service.verifyCredentials(credentials)).rejects.toThrow(UnauthorizedException);
    expect(passwordHasher.verify).toHaveBeenCalledWith('password', undefined);
  });

  it('rejects a wrong password', async () => {
    findAccounts.mockResolvedValue([{ user, passwordHash: 'hash' }]);
    passwordHasher.verify.mockResolvedValue(false);

    await expect(service.verifyCredentials(credentials)).rejects.toThrow(UnauthorizedException);
  });

  it('upgrades an outdated hash', async () => {
    findAccounts.mockResolvedValue([{ user, passwordHash: 'old' }]);
    passwordHasher.verify.mockResolvedValue(true);
    passwordHasher.needsRehash.mockReturnValue(true);
    passwordHasher.hash.mockResolvedValue('new');

    await expect(service.verifyCredentials(credentials)).resolves.toBe(user);
    expect(set).toHaveBeenCalledWith({ passwordHash: 'new' });
  });
});
