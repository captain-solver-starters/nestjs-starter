import { defineRelationsPart } from 'drizzle-orm';
import type { Database } from '@/shared/drizzle-postgres';
import { authHandoffs } from './entities/auth-handoff.entity.js';

export const authHandoffRelations = defineRelationsPart({ authHandoffs });

export type AuthHandoffDatabase = Database<typeof authHandoffRelations>;
