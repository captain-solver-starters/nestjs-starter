import { z } from 'zod';
import { roleNames } from '@/features/users';
import type { UserClaims } from './auth-core.types.js';

export const userClaimsSchema = z.object({
  id: z.uuid(),
  roles: z.array(z.enum(roleNames)),
}) satisfies z.ZodType<UserClaims>;
