import { sql } from 'drizzle-orm';
import { snakeCase, text, uuid } from 'drizzle-orm/pg-core';

export const roleNames = ['admin'] as const;

export type RoleName = (typeof roleNames)[number];

export const roles = snakeCase.table('roles', {
  id: uuid()
    .primaryKey()
    .default(sql`uuidv7()`),
  name: text({ enum: roleNames }).notNull().unique(),
});
