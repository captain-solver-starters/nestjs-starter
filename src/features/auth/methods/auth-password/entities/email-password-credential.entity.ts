import { snakeCase, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from '../../../../users/entities/user.entity.js';

export const emailPasswordCredentials = snakeCase.table(
  'email_password_credentials',
  {
    userId: uuid()
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    email: text().notNull().unique(),
    emailVerifiedAt: timestamp({ withTimezone: true }),
    passwordHash: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
);
