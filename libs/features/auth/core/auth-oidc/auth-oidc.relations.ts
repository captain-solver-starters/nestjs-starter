import { defineRelationsPart } from 'drizzle-orm';
import type { Database, DatabaseExecutor } from '@/shared/drizzle-postgres';
import { users, usersRelations } from '@/features/users';
import { oidcAccounts } from './entities/oidc-account.entity.js';
import { oidcStates } from './entities/oidc-state.entity.js';

const ownRelations = defineRelationsPart({ oidcAccounts, oidcStates, users }, (r) => ({
  oidcAccounts: {
    user: r.one.users({
      from: r.oidcAccounts.userId,
      to: r.users.id,
      optional: false,
    }),
  },
  oidcStates: {},
}));

export const authOidcRelations = { ...usersRelations, ...ownRelations };

export type AuthOidcDatabase = Database<typeof authOidcRelations>;
export type AuthOidcDatabaseExecutor = DatabaseExecutor<typeof authOidcRelations>;
