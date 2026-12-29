import { z } from 'zod';
import { roleNames } from '@/features/users';

export const userIdSchema = z.uuid().toLowerCase();

export const roleNameSchema = z.enum(roleNames);
