import { Module, type Type } from '@nestjs/common';
import { ModulesContainer } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { AuthOptions, collectAuthOptions } from './auth-core.options.js';

@AuthOptions(() => ({ session: { idleTtl: '3d' } }))
@Module({})
class CookieModule {}

@AuthOptions(() => ({ accessToken: { key: 'key' }, refreshToken: false }))
@Module({})
class BearerModule {}

@AuthOptions(() => ({ session: {} }))
@Module({})
class OtherCookieModule {}

@Module({})
class PlainModule {}

describe('collectAuthOptions', () => {
  const collect = async (...imports: Type[]) => {
    const moduleFixture = await Test.createTestingModule({ imports }).compile();
    return collectAuthOptions(moduleFixture.get(ModulesContainer));
  };

  it('merges the options of the imported modules', async () => {
    await expect(collect(CookieModule, PlainModule, BearerModule)).resolves.toEqual({
      session: { idleTtl: '3d' },
      accessToken: { key: 'key' },
      refreshToken: false,
    });
  });

  it('leaves out the options of modules that are not imported', async () => {
    await expect(collect(CookieModule)).resolves.toEqual({
      session: { idleTtl: '3d' },
    });
  });

  it('refuses one option set by two modules', async () => {
    await expect(collect(CookieModule, OtherCookieModule)).rejects.toThrow(
      'CookieModule and OtherCookieModule both set the "session"',
    );
  });
});
