import { z } from 'zod';

export const throttlerLimitSchema = z.coerce.number().int().min(1);

export const throttlerTtlSecondsSchema = z.coerce.number().int().min(1);

export interface ThrottlerLimits {
  limit: number;
  ttlSeconds: number;
}

export interface ThrottlerDefinition {
  key?: string;
  trackBy?: string;
  getLimits: () => ThrottlerLimits;
}

const defaultEnvSchema = z.object({
  THROTTLER_DEFAULT_LIMIT: throttlerLimitSchema.default(100),
  THROTTLER_DEFAULT_TTL_SECONDS: throttlerTtlSecondsSchema.default(60),
});

export const defaultThrottler: ThrottlerDefinition = {
  getLimits: () => {
    const env = defaultEnvSchema.parse(process.env);
    return {
      limit: env.THROTTLER_DEFAULT_LIMIT,
      ttlSeconds: env.THROTTLER_DEFAULT_TTL_SECONDS,
    };
  },
};

const trustProxyEnvSchema = z.object({
  TRUST_PROXY: z
    .string()
    .min(1)
    .transform((value) => (/^\d+$/.test(value) ? Number(value) : value))
    .optional(),
});

export const readTrustProxy = (): string | number | undefined =>
  trustProxyEnvSchema.parse(process.env).TRUST_PROXY;
