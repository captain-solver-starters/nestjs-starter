import { index, snakeCase, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from '../../../../users/entities/user.entity.js';

export const authHandoffs = snakeCase.table(
  'auth_handoffs',
  {
    id: text().primaryKey(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    codeChallenge: text().notNull(),
    method: text(),
    createdAt: timestamp({ withTimezone: true }).notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
  },
  (table) => [index().on(table.userId), index().on(table.expiresAt)],
);
