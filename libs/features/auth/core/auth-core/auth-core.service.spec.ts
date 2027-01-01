import { AuthCoreService } from './auth-core.service.js';
import type { LoginType } from './auth-core.types.js';

describe('AuthCoreService', () => {
  const userId = '019b5a3c-0000-7000-8000-000000000001';
  let service: AuthCoreService;

  const createTransport = (type: LoginType) => ({
    type,
    signIn: vi.fn().mockResolvedValue({}),
    revokeAll: vi.fn().mockResolvedValue(undefined),
    refresh: vi.fn(),
  });

  beforeEach(() => {
    service = new AuthCoreService();
  });

  it('signs out everywhere with every transport', async () => {
    const transports = [createTransport('cookie'), createTransport('bearer')];
    transports.forEach((transport) => service.registerTransport(transport));

    await service.signOutEverywhere(userId);

    for (const { revokeAll } of transports) {
      expect(revokeAll).toHaveBeenCalledWith(userId);
    }
  });

  it('refuses two transports of one type', () => {
    service.registerTransport(createTransport('bearer'));

    expect(() => service.registerTransport(createTransport('bearer'))).toThrow('already registered');
  });

  it('returns a registered transport', () => {
    const transport = createTransport('bearer');
    service.registerTransport(transport);

    expect(service.getTransport('bearer')).toBe(transport);
    expect(() => service.getTransport('cookie')).toThrow('"cookie" login transport is not registered');
  });

  it('refuses to start without transports', () => {
    expect(() => service.onModuleInit()).toThrow('No login transport is registered');
  });
});
