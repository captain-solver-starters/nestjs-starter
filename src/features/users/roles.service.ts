import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, inArray } from 'drizzle-orm';
import { roles, type RoleName } from './entities/role.entity.js';
import { userRoles } from './entities/user-role.entity.js';
import { users } from './entities/user.entity.js';
import type { UsersDatabase } from './users.relations.js';

@Injectable()
export class RolesService {
  constructor(@InjectDrizzle() private readonly db: UsersDatabase) {}

  async assign(userId: string, name: RoleName): Promise<void> {
    await this.db
      .insert(userRoles)
      .select(
        this.db
          .select({ userId: users.id, roleId: roles.id })
          .from(users)
          .innerJoin(roles, eq(roles.name, name))
          .where(eq(users.id, userId)),
      )
      .onConflictDoNothing();
  }

  async revoke(userId: string, name: RoleName): Promise<void> {
    await this.db
      .delete(userRoles)
      .where(
        and(
          eq(userRoles.userId, userId),
          inArray(
            userRoles.roleId,
            this.db
              .select({ id: roles.id })
              .from(roles)
              .where(eq(roles.name, name)),
          ),
        ),
      );
  }
}
