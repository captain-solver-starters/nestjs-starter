import { authTelegramConfig } from './auth-telegram.config.js';

describe('auth telegram config', () => {
  beforeEach(() => {
    vi.stubEnv('AUTH_TELEGRAM_CLIENT_ID', 'id');
    vi.stubEnv('AUTH_TELEGRAM_CLIENT_SECRET', 'secret');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('maps environment variables', () => {
    expect(authTelegramConfig()).toEqual({ clientId: 'id', clientSecret: 'secret' });
  });

  it.each(['AUTH_TELEGRAM_CLIENT_ID', 'AUTH_TELEGRAM_CLIENT_SECRET'])('requires %s', (name) => {
    vi.stubEnv(name, '');

    expect(() => authTelegramConfig()).toThrow(name);
  });
});
