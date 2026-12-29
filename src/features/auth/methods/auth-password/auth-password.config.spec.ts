import {
  authPasswordThrottlerSignInByAccount,
  authPasswordThrottlerSignInByIp,
  authPasswordThrottlerSignUp,
} from './auth-password.config.js';

describe('auth password config', () => {
  beforeEach(() => {
    vi.stubEnv('THROTTLER_SIGN_UP_LIMIT', '1');
    vi.stubEnv('THROTTLER_SIGN_UP_TTL_SECONDS', '2');
    vi.stubEnv('THROTTLER_SIGN_IN_BY_IP_LIMIT', '3');
    vi.stubEnv('THROTTLER_SIGN_IN_BY_IP_TTL_SECONDS', '4');
    vi.stubEnv('THROTTLER_SIGN_IN_BY_ACCOUNT_LIMIT', '5');
    vi.stubEnv('THROTTLER_SIGN_IN_BY_ACCOUNT_TTL_SECONDS', '6');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('maps throttler limits', () => {
    expect(authPasswordThrottlerSignUp.getLimits()).toEqual({
      limit: 1,
      ttlSeconds: 2,
    });
    expect(authPasswordThrottlerSignInByIp.getLimits()).toEqual({
      limit: 3,
      ttlSeconds: 4,
    });
    expect(authPasswordThrottlerSignInByAccount.getLimits()).toEqual({
      limit: 5,
      ttlSeconds: 6,
    });
  });

  it('uses the limits from the code when variables are not set', () => {
    vi.stubEnv('THROTTLER_SIGN_UP_LIMIT', undefined);
    vi.stubEnv('THROTTLER_SIGN_UP_TTL_SECONDS', undefined);
    vi.stubEnv('THROTTLER_SIGN_IN_BY_IP_LIMIT', undefined);
    vi.stubEnv('THROTTLER_SIGN_IN_BY_IP_TTL_SECONDS', undefined);
    vi.stubEnv('THROTTLER_SIGN_IN_BY_ACCOUNT_LIMIT', undefined);
    vi.stubEnv('THROTTLER_SIGN_IN_BY_ACCOUNT_TTL_SECONDS', undefined);

    expect(authPasswordThrottlerSignUp.getLimits()).toEqual({
      limit: 10,
      ttlSeconds: 3600,
    });
    expect(authPasswordThrottlerSignInByIp.getLimits()).toEqual({
      limit: 30,
      ttlSeconds: 900,
    });
    expect(authPasswordThrottlerSignInByAccount.getLimits()).toEqual({
      limit: 5,
      ttlSeconds: 900,
    });
  });

  it.each([
    ['THROTTLER_SIGN_UP_LIMIT', '0'],
    ['THROTTLER_SIGN_IN_BY_ACCOUNT_TTL_SECONDS', 'abc'],
  ])('rejects an invalid %s', (name, value) => {
    vi.stubEnv(name, value);

    expect(() => authPasswordThrottlerSignUp.getLimits()).toThrow(name);
  });
});
