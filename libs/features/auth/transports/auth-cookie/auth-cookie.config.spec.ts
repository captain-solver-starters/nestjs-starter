import { authCookieConfig } from './auth-cookie.config.js';

describe('auth cookie config', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('maps environment variables', () => {
    vi.stubEnv('JWT_SECRET', 'jwt-secret-of-at-least-32-characters');

    expect(authCookieConfig()).toMatchObject({
      token: { key: 'jwt-secret-of-at-least-32-characters' },
    });
  });

  it('rejects an invalid JWT_SECRET', () => {
    vi.stubEnv('JWT_SECRET', 'short');

    expect(() => authCookieConfig()).toThrow('JWT_SECRET');
  });
});
