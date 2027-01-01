import { defineRelationsPart } from 'drizzle-orm';
import type { Database } from '@/shared/drizzle-postgres';
import { users, usersRelations } from '@/features/users';
import { cookieSessions } from './entities/cookie-session.entity.js';

const ownRelations = defineRelationsPart({ cookieSessions, users }, (r) => ({
  cookieSessions: {
    user: r.one.users({
      from: r.cookieSessions.userId,
      to: r.users.id,
      optional: false,
    }),
  },
}));

export const extendedRelations = { ...usersRelations, ...ownRelations };

const inverseRelations = defineRelationsPart({ users, cookieSessions }, (r) => ({
  users: {
    cookieSessions: r.many.cookieSessions({
      from: r.users.id,
      to: r.cookieSessions.userId,
    }),
  },
}));

export const finalRelations = {
  ...extendedRelations,
  users: {
    ...usersRelations.users,
    relations: {
      ...usersRelations.users.relations,
      ...inverseRelations.users.relations,
    },
  },
};

export type AuthCookieDatabase = Database<typeof finalRelations>;
