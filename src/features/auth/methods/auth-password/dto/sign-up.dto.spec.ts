import { signUpSchema } from './sign-up.dto.js';

describe('signUpSchema', () => {
  const signUp = {
    email: 'taras@example.com',
    password: 'correct horse battery staple',
    firstName: 'Taras',
    lastName: 'Shevchenko',
  };

  it('accepts a complete sign-up', () => {
    expect(signUpSchema.parse(signUp)).toEqual(signUp);
  });

  it.each(['email', 'password', 'firstName', 'lastName'])(
    'requires %s',
    (field) => {
      const result = signUpSchema.safeParse({ ...signUp, [field]: undefined });

      expect(result.error?.issues.map(({ path }) => path)).toEqual([[field]]);
    },
  );

  it.each([
    ['1234', false],
    ['12345', true],
  ])('checks the length of the password %s', (password, success) => {
    expect(signUpSchema.safeParse({ ...signUp, password }).success).toBe(
      success,
    );
  });

  it.each(['firstName', 'lastName'])('rejects a blank %s', (field) => {
    expect(signUpSchema.safeParse({ ...signUp, [field]: '  ' }).success).toBe(
      false,
    );
  });
});
