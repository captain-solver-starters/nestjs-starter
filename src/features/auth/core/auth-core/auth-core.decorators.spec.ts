import type { UserWithRoles } from '@/features/users';
import { CurrentFullUser, CurrentTokenUser } from './auth-core.decorators.js';
import type { TokenUser } from './auth-core.types.js';

describe('Auth decorators', () => {
  it('refuses both decorators on one method', () => {
    expect(() => {
      class Invalid {
        both(
          @CurrentTokenUser() _tokenUser: TokenUser,
          @CurrentFullUser() _fullUser: UserWithRoles,
        ): void {}
      }
      return Invalid;
    }).toThrow('Invalid.both() uses both');
  });
});
