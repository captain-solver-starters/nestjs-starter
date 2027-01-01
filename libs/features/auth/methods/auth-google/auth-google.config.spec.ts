import { authGoogleConfig } from './auth-google.config.js';

describe('auth google config', () => {
  beforeEach(() => {
    vi.stubEnv('AUTH_GOOGLE_CLIENT_ID', 'id');
    vi.stubEnv('AUTH_GOOGLE_CLIENT_SECRET', 'secret');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('maps environment variables', () => {
    expect(authGoogleConfig()).toEqual({ clientId: 'id', clientSecret: 'secret' });
  });

  it.each(['AUTH_GOOGLE_CLIENT_ID', 'AUTH_GOOGLE_CLIENT_SECRET'])('requires %s', (name) => {
    vi.stubEnv(name, '');

    expect(() => authGoogleConfig()).toThrow(name);
  });
});
