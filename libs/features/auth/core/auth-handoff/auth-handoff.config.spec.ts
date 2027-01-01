import { authHandoffConfig } from './auth-handoff.config.js';

describe('auth handoff config', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('splits the redirect URIs', () => {
    vi.stubEnv('AUTH_HANDOFF_REDIRECT_URIS', 'com.example.app:/callback, https://app.example.com/callback,');

    expect(authHandoffConfig()).toEqual({
      redirectUris: ['com.example.app:/callback', 'https://app.example.com/callback'],
    });
  });

  it.each([undefined, '', ' , '])('requires a redirect URI instead of %o', (uris) => {
    vi.stubEnv('AUTH_HANDOFF_REDIRECT_URIS', uris);

    expect(() => authHandoffConfig()).toThrow('AUTH_HANDOFF_REDIRECT_URIS');
  });
});
