import { z } from 'zod';
import { personNameFields } from '@/features/users';
import { emailSchema } from './sign-in.dto.js';

export const signUpSchema = z.object({
  email: emailSchema,
  password: z.string().min(5).max(128),
  ...personNameFields,
});

export type SignUpDto = z.infer<typeof signUpSchema>;
