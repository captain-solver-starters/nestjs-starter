import { authBearerConfig } from './auth-bearer.config.js';

describe('auth bearer config', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('maps environment variables', () => {
    vi.stubEnv('JWT_SECRET', 'jwt-secret-of-at-least-32-characters');

    expect(authBearerConfig()).toMatchObject({
      accessToken: { key: 'jwt-secret-of-at-least-32-characters' },
    });
  });

  it('rejects an invalid JWT_SECRET', () => {
    vi.stubEnv('JWT_SECRET', 'short');

    expect(() => authBearerConfig()).toThrow('JWT_SECRET');
  });
});
