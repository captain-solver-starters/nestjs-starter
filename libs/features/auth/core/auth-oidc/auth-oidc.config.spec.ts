import { authOidcConfig } from './auth-oidc.config.js';

describe('auth oidc config', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('builds the callback URL', () => {
    vi.stubEnv('AUTH_OIDC_CALLBACK_ORIGIN', 'https://api.example.com/');
    vi.stubEnv('AUTH_OIDC_REDIRECT_AFTER_LOGIN', undefined);
    vi.stubEnv('AUTH_OIDC_REDIRECT_AFTER_ERROR', undefined);

    expect(authOidcConfig()).toEqual({
      callbackUrl: 'https://api.example.com/auth/oidc/:provider/callback',
      redirectAfterLogin: '/',
      redirectAfterError: '/',
    });
  });

  it.each([undefined, '', 'api.example.com', 'ftp://api.example.com'])('rejects the origin %s', (origin) => {
    vi.stubEnv('AUTH_OIDC_CALLBACK_ORIGIN', origin);

    expect(() => authOidcConfig()).toThrow('AUTH_OIDC_CALLBACK_ORIGIN');
  });
});
