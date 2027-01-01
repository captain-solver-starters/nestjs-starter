import type { UserWithRoles } from '@/features/users';
import { CurrentUser, CurrentUserClaims } from './auth-core.decorators.js';
import type { UserClaims } from './auth-core.types.js';

describe('Auth decorators', () => {
  it('refuses both decorators on one method', () => {
    expect(() => {
      class Invalid {
        both(@CurrentUserClaims() _userClaims: UserClaims, @CurrentUser() _user: UserWithRoles): void {}
      }
      return Invalid;
    }).toThrow('Invalid.both() uses both');
  });
});
