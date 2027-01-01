import { Module, type Type } from '@nestjs/common';
import { ModulesContainer } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { collectIdentityProviders, OidcIdentityProvider } from './auth-oidc.identity-providers.js';

const define = (name: string) => () => ({ name, config: { clientId: name }, toPersonName: () => ({}) });

@OidcIdentityProvider(define('first'))
@Module({})
class FirstModule {}

@OidcIdentityProvider(define('second'))
@Module({})
class SecondModule {}

@OidcIdentityProvider(define('first'))
@Module({})
class DuplicateModule {}

@Module({})
class PlainModule {}

describe('collectIdentityProviders', () => {
  const collect = async (...imports: Type[]) => {
    const moduleFixture = await Test.createTestingModule({ imports }).compile();
    return collectIdentityProviders(moduleFixture.get(ModulesContainer));
  };

  it('collects the providers of the imported modules', async () => {
    const collected = await collect(FirstModule, PlainModule, SecondModule);

    expect([...collected.keys()]).toEqual(['first', 'second']);
  });

  it('refuses two providers with one name', async () => {
    await expect(collect(FirstModule, DuplicateModule)).rejects.toThrow('"first" identity provider is already');
  });

  it('refuses to start without providers', async () => {
    await expect(collect(PlainModule)).rejects.toThrow('No identity provider is registered');
  });
});
