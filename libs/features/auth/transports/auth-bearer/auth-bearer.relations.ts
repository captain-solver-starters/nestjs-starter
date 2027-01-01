import { defineRelationsPart } from 'drizzle-orm';
import type { Database } from '@/shared/drizzle-postgres';
import { users, usersRelations } from '@/features/users';
import { bearerRefreshTokens } from './entities/bearer-refresh-token.entity.js';

const ownRelations = defineRelationsPart({ bearerRefreshTokens, users }, (r) => ({
  bearerRefreshTokens: {
    user: r.one.users({
      from: r.bearerRefreshTokens.userId,
      to: r.users.id,
      optional: false,
    }),
  },
}));

export const extendedRelations = { ...usersRelations, ...ownRelations };

const inverseRelations = defineRelationsPart({ users, bearerRefreshTokens }, (r) => ({
  users: {
    bearerRefreshTokens: r.many.bearerRefreshTokens({
      from: r.users.id,
      to: r.bearerRefreshTokens.userId,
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

export type AuthBearerDatabase = Database<typeof finalRelations>;
