import { readTrustProxy } from './throttler.config.js';

describe('readTrustProxy', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['0', 0],
    ['1', 1],
    ['loopback, 10.0.0.0/8', 'loopback, 10.0.0.0/8'],
  ])('reads %s', (value, expected) => {
    vi.stubEnv('TRUST_PROXY', value);

    expect(readTrustProxy()).toBe(expected);
  });

  it('is optional', () => {
    vi.stubEnv('TRUST_PROXY', undefined);

    expect(readTrustProxy()).toBeUndefined();
  });

  it('rejects an empty value', () => {
    vi.stubEnv('TRUST_PROXY', '');

    expect(() => readTrustProxy()).toThrow('TRUST_PROXY');
  });
});
