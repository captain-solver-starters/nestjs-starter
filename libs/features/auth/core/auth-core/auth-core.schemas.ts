import { z } from 'zod';
import { roleNames } from '@/features/users';
import type { TokenUser } from './auth-core.types.js';

export const tokenUserSchema = z.object({
  id: z.uuid(),
  roles: z.array(z.enum(roleNames)),
}) satisfies z.ZodType<TokenUser>;
