import { defineRelationsPart } from 'drizzle-orm';
import type { Database } from '@/shared/drizzle-postgres';
import { users, usersRelations } from '@/features/users';
import { emailPasswordCredentials } from './entities/email-password-credential.entity.js';

const ownRelations = defineRelationsPart(
  { emailPasswordCredentials, users },
  (r) => ({
    emailPasswordCredentials: {
      user: r.one.users({
        from: r.emailPasswordCredentials.userId,
        to: r.users.id,
        optional: false,
      }),
    },
  }),
);

export const authPasswordRelations = { ...usersRelations, ...ownRelations };

export type AuthPasswordDatabase = Database<typeof authPasswordRelations>;
