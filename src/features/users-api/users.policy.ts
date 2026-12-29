import { Policy } from '@nestjs/authorization';
import type { UserWithRoles } from '@/features/users';

@Policy()
export class UsersPolicy {
  manage(user: UserWithRoles | null): boolean {
    return user?.roles.includes('admin') ?? false;
  }
}
