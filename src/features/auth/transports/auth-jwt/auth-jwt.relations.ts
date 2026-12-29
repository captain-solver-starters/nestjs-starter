import { defineRelationsPart } from 'drizzle-orm';
import type { Database } from '@/shared/drizzle-postgres';
import { users, usersRelations } from '@/features/users';
import { refreshTokens } from './entities/refresh-token.entity.js';

const ownRelations = defineRelationsPart({ refreshTokens, users }, (r) => ({
  refreshTokens: {
    user: r.one.users({
      from: r.refreshTokens.userId,
      to: r.users.id,
      optional: false,
    }),
  },
}));

export const extendedRelations = { ...usersRelations, ...ownRelations };

const inverseRelations = defineRelationsPart({ users, refreshTokens }, (r) => ({
  users: {
    refreshTokens: r.many.refreshTokens({
      from: r.users.id,
      to: r.refreshTokens.userId,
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

export type AuthJwtDatabase = Database<typeof finalRelations>;
