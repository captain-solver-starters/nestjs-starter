import { defineRelationsPart } from 'drizzle-orm';
import type {
  Database,
  DatabaseExecutor,
} from '@/shared/drizzle-postgres/drizzle-postgres.types.js';
import { roles } from './entities/role.entity.js';
import { userRoles } from './entities/user-role.entity.js';
import { users } from './entities/user.entity.js';

export const usersRelations = defineRelationsPart(
  { users, roles, userRoles },
  (r) => ({
    users: {
      roles: r.many.roles({
        from: r.users.id.through(r.userRoles.userId),
        to: r.roles.id.through(r.userRoles.roleId),
      }),
    },
    roles: {
      users: r.many.users({
        from: r.roles.id.through(r.userRoles.roleId),
        to: r.users.id.through(r.userRoles.userId),
      }),
    },
    userRoles: {
      user: r.one.users({
        from: r.userRoles.userId,
        to: r.users.id,
        optional: false,
      }),
      role: r.one.roles({
        from: r.userRoles.roleId,
        to: r.roles.id,
        optional: false,
      }),
    },
  }),
);

export type UsersDatabase = Database<typeof usersRelations>;
export type UsersDatabaseExecutor = DatabaseExecutor<typeof usersRelations>;
