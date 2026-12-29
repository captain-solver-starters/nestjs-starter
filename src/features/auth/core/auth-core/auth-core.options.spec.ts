import { Module, type Type } from '@nestjs/common';
import { ModulesContainer } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { AuthOptions, collectAuthOptions } from './auth-core.options.js';

@AuthOptions(() => ({ session: { idleTtl: '3d' } }))
@Module({})
class SessionModule {}

@AuthOptions(() => ({ accessToken: { key: 'key' }, refreshToken: false }))
@Module({})
class TokenModule {}

@AuthOptions(() => ({ session: {} }))
@Module({})
class OtherSessionModule {}

@Module({})
class PlainModule {}

describe('collectAuthOptions', () => {
  const collect = async (...imports: Type[]) => {
    const moduleFixture = await Test.createTestingModule({ imports }).compile();
    return collectAuthOptions(moduleFixture.get(ModulesContainer));
  };

  it('merges the options of the imported modules', async () => {
    await expect(
      collect(SessionModule, PlainModule, TokenModule),
    ).resolves.toEqual({
      session: { idleTtl: '3d' },
      accessToken: { key: 'key' },
      refreshToken: false,
    });
  });

  it('leaves out the options of modules that are not imported', async () => {
    await expect(collect(SessionModule)).resolves.toEqual({
      session: { idleTtl: '3d' },
    });
  });

  it('refuses one option set by two modules', async () => {
    await expect(collect(SessionModule, OtherSessionModule)).rejects.toThrow(
      'SessionModule and OtherSessionModule both set the "session"',
    );
  });
});
