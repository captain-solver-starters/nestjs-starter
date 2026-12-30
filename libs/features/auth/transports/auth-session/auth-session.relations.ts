import { defineRelationsPart } from 'drizzle-orm';
import type { Database } from '@/shared/drizzle-postgres';
import { users, usersRelations } from '@/features/users';
import { sessions } from './entities/session.entity.js';

const ownRelations = defineRelationsPart({ sessions, users }, (r) => ({
  sessions: {
    user: r.one.users({
      from: r.sessions.userId,
      to: r.users.id,
      optional: false,
    }),
  },
}));

export const extendedRelations = { ...usersRelations, ...ownRelations };

const inverseRelations = defineRelationsPart({ users, sessions }, (r) => ({
  users: {
    sessions: r.many.sessions({
      from: r.users.id,
      to: r.sessions.userId,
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

export type AuthSessionDatabase = Database<typeof finalRelations>;
