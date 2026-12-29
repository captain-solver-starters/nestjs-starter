import { z } from 'zod';
import type { LoginOptions } from '@/features/auth/core/auth-core';
import {
  throttlerLimitSchema,
  throttlerTtlSecondsSchema,
  type ThrottlerDefinition,
} from '@/shared/throttler';

export const authPasswordLoginOptions: LoginOptions = {
  method: 'password',
  amr: ['pwd'],
};

const authPasswordEnvSchema = z.object({
  THROTTLER_SIGN_UP_LIMIT: throttlerLimitSchema.default(10),
  THROTTLER_SIGN_UP_TTL_SECONDS: throttlerTtlSecondsSchema.default(3600),
  THROTTLER_SIGN_IN_BY_IP_LIMIT: throttlerLimitSchema.default(30),
  THROTTLER_SIGN_IN_BY_IP_TTL_SECONDS: throttlerTtlSecondsSchema.default(900),
  THROTTLER_SIGN_IN_BY_ACCOUNT_LIMIT: throttlerLimitSchema.default(5),
  THROTTLER_SIGN_IN_BY_ACCOUNT_TTL_SECONDS:
    throttlerTtlSecondsSchema.default(900),
});

const readEnv = () => authPasswordEnvSchema.parse(process.env);

export const authPasswordThrottlerSignUp: ThrottlerDefinition = {
  getLimits: () => {
    const env = readEnv();
    return {
      limit: env.THROTTLER_SIGN_UP_LIMIT,
      ttlSeconds: env.THROTTLER_SIGN_UP_TTL_SECONDS,
    };
  },
};

export const authPasswordThrottlerSignInByIp: ThrottlerDefinition = {
  getLimits: () => {
    const env = readEnv();
    return {
      limit: env.THROTTLER_SIGN_IN_BY_IP_LIMIT,
      ttlSeconds: env.THROTTLER_SIGN_IN_BY_IP_TTL_SECONDS,
    };
  },
};

export const authPasswordThrottlerSignInByAccount: ThrottlerDefinition = {
  key: 'signInByAccount',
  getLimits: () => {
    const env = readEnv();
    return {
      limit: env.THROTTLER_SIGN_IN_BY_ACCOUNT_LIMIT,
      ttlSeconds: env.THROTTLER_SIGN_IN_BY_ACCOUNT_TTL_SECONDS,
    };
  },
  trackBy: 'email',
};
