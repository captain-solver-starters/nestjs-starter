import { authJwtConfig } from './auth-jwt.config.js';

describe('auth jwt config', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('maps environment variables', () => {
    vi.stubEnv('JWT_SECRET', 'jwt-secret-of-at-least-32-characters');

    expect(authJwtConfig()).toMatchObject({
      accessToken: { key: 'jwt-secret-of-at-least-32-characters' },
    });
  });

  it('rejects an invalid JWT_SECRET', () => {
    vi.stubEnv('JWT_SECRET', 'short');

    expect(() => authJwtConfig()).toThrow('JWT_SECRET');
  });
});
