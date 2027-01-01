import type { HandoffRequest } from '@nestjs/authentication';
import { index, jsonb, snakeCase, text, timestamp } from 'drizzle-orm/pg-core';

export const oidcStates = snakeCase.table(
  'oidc_states',
  {
    state: text().primaryKey(),
    provider: text().notNull(),
    nonce: text(),
    codeVerifier: text().notNull(),
    redirectTo: text(),
    link: jsonb().$type<{ userId: string; sessionId: string }>(),
    handoff: jsonb().$type<HandoffRequest>(),
    createdAt: timestamp({ withTimezone: true }).notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
  },
  (table) => [index().on(table.expiresAt)],
);
