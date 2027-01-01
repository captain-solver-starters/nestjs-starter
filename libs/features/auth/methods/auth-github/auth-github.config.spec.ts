import { authGithubConfig } from './auth-github.config.js';

describe('auth github config', () => {
  beforeEach(() => {
    vi.stubEnv('AUTH_GITHUB_CLIENT_ID', 'id');
    vi.stubEnv('AUTH_GITHUB_CLIENT_SECRET', 'secret');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('maps environment variables', () => {
    expect(authGithubConfig()).toEqual({ clientId: 'id', clientSecret: 'secret' });
  });

  it.each(['AUTH_GITHUB_CLIENT_ID', 'AUTH_GITHUB_CLIENT_SECRET'])('requires %s', (name) => {
    vi.stubEnv(name, '');

    expect(() => authGithubConfig()).toThrow(name);
  });
});
