import { primaryKey, snakeCase, uuid } from 'drizzle-orm/pg-core';
import { roles, type RoleName } from './role.entity.js';
import { users, type User } from './user.entity.js';

export const userRoles = snakeCase.table(
  'user_roles',
  {
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    roleId: uuid()
      .notNull()
      .references(() => roles.id, { onDelete: 'restrict' }),
  },
  (table) => [primaryKey({ columns: [table.userId, table.roleId] })],
);

export type UserWithRoles = User & { roles: RoleName[] };

export const toUserWithRoles = ({
  roles,
  ...user
}: User & { roles: { name: RoleName }[] }): UserWithRoles => ({
  ...user,
  roles: roles.map(({ name }) => name),
});
