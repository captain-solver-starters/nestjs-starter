import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import {
  toUserWithRoles,
  type UserWithRoles,
} from './entities/user-role.entity.js';
import { users, type NewUser, type User } from './entities/user.entity.js';
import type {
  UsersDatabase,
  UsersDatabaseExecutor,
} from './users.relations.js';

@Injectable()
export class UsersService {
  private readonly withRoles = {
    roles: { columns: { name: true } },
  } as const;

  constructor(@InjectDrizzle() private readonly db: UsersDatabase) {}

  async create(
    newUser: NewUser,
    executor: UsersDatabaseExecutor = this.db,
  ): Promise<User> {
    const [user] = await executor.insert(users).values(newUser).returning();
    return user;
  }

  async findById(
    id: string,
    executor: UsersDatabaseExecutor = this.db,
  ): Promise<UserWithRoles | undefined> {
    const user = await executor.query.users.findFirst({
      where: { id },
      with: this.withRoles,
    });
    return user && toUserWithRoles(user);
  }

  async findMany(
    page: { limit: number; offset: number },
    executor: UsersDatabaseExecutor = this.db,
  ): Promise<{ items: UserWithRoles[]; total: number }> {
    const [items, total] = await Promise.all([
      executor.query.users.findMany({
        ...page,
        with: this.withRoles,
        orderBy: { id: 'desc' },
      }),
      executor.$count(users),
    ]);
    return { items: items.map(toUserWithRoles), total };
  }

  async update(
    id: string,
    changes: Partial<NewUser>,
    executor: UsersDatabaseExecutor = this.db,
  ): Promise<UserWithRoles | undefined> {
    await executor.update(users).set(changes).where(eq(users.id, id));
    return this.findById(id, executor);
  }

  async delete(
    id: string,
    executor: UsersDatabaseExecutor = this.db,
  ): Promise<boolean> {
    const deleted = await executor
      .delete(users)
      .where(eq(users.id, id))
      .returning({ id: users.id });
    return deleted.length > 0;
  }
}
