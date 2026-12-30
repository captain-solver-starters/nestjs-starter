import { sql } from 'drizzle-orm';
import { snakeCase, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const users = snakeCase.table('users', {
  id: uuid()
    .primaryKey()
    .default(sql`uuidv7()`),
  firstName: text(),
  lastName: text(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type User = typeof users.$inferSelect;
export type NewUser = Pick<typeof users.$inferInsert, 'firstName' | 'lastName'>;
