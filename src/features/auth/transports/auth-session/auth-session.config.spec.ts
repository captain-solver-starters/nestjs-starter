import { authSessionConfig } from './auth-session.config.js';

describe('auth session config', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('maps environment variables', () => {
    vi.stubEnv('JWT_SECRET', 'jwt-secret-of-at-least-32-characters');

    expect(authSessionConfig()).toMatchObject({
      token: { key: 'jwt-secret-of-at-least-32-characters' },
    });
  });

  it('rejects an invalid JWT_SECRET', () => {
    vi.stubEnv('JWT_SECRET', 'short');

    expect(() => authSessionConfig()).toThrow('JWT_SECRET');
  });
});
