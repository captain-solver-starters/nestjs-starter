import { z } from 'zod';
import { personNameFields } from '@/features/users';

export const updateUserSchema = z
  .object(personNameFields)
  .partial()
  .refine((changes) => Object.values(changes).some(Boolean), {
    message: 'At least one field is required',
  });

export type UpdateUserDto = z.infer<typeof updateUserSchema>;
