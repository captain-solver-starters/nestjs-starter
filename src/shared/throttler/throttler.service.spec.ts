import {
  defaultThrottler,
  type ThrottlerDefinition,
} from './throttler.config.js';
import { resolveThrottlers } from './throttler.service.js';

describe('resolveThrottlers', () => {
  const define = (
    limit: number,
    options: Omit<ThrottlerDefinition, 'getLimits'> = {},
  ): ThrottlerDefinition => ({
    ...options,
    getLimits: () => ({ limit, ttlSeconds: 10 }),
  });

  beforeEach(() => {
    vi.stubEnv('THROTTLER_DEFAULT_LIMIT', '7');
    vi.stubEnv('THROTTLER_DEFAULT_TTL_SECONDS', '8');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('resolves limits next to the default', () => {
    const definition = define(5);

    expect(resolveThrottlers([definition])).toEqual([
      { definition: defaultThrottler, limit: 7, ttlSeconds: 8 },
      { definition, limit: 5, ttlSeconds: 10 },
    ]);
  });

  it('merges equal definitions with the same key', () => {
    expect(
      resolveThrottlers([define(5, { key: 'a' }), define(5, { key: 'a' })]),
    ).toHaveLength(2);
  });

  it('keeps equal definitions without a key apart', () => {
    const definition = define(5);

    expect(resolveThrottlers([definition, definition, define(5)])).toHaveLength(
      3,
    );
  });

  it.each([
    ['limit', define(6, { key: 'a' })],
    ['trackBy', define(5, { key: 'a', trackBy: 'email' })],
  ])('rejects the same key with a different %s', (_name, other) => {
    expect(() => resolveThrottlers([define(5, { key: 'a' }), other])).toThrow(
      '"a"',
    );
  });

  it.each([0, 1.5, Number.NaN])('rejects the limit %s', (limit) => {
    expect(() => resolveThrottlers([define(limit)])).toThrow('limit');
  });

  it('uses the default limit from the code when variables are not set', () => {
    vi.stubEnv('THROTTLER_DEFAULT_LIMIT', undefined);
    vi.stubEnv('THROTTLER_DEFAULT_TTL_SECONDS', undefined);

    expect(resolveThrottlers([])).toEqual([
      { definition: defaultThrottler, limit: 100, ttlSeconds: 60 },
    ]);
  });

  it.each(['THROTTLER_DEFAULT_LIMIT', 'THROTTLER_DEFAULT_TTL_SECONDS'])(
    'rejects an invalid %s',
    (name) => {
      vi.stubEnv(name, '0');

      expect(() => resolveThrottlers([])).toThrow(name);
    },
  );
});
