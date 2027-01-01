import { Module, type Type } from '@nestjs/common';
import { ModulesContainer } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { collectOidcBridges, OidcBridge } from './auth-oidc.bridges.js';
import { OidcIdentityProvider } from './auth-oidc.identity-providers.js';

@OidcIdentityProvider(() => ({ name: 'test', config: { clientId: 'test' }, toPersonName: () => ({}) }))
@Module({})
class TestIdentityModule {}

@OidcBridge({ provider: 'test', transport: 'cookie' })
@Module({ imports: [TestIdentityModule] })
class CookieModule {}

@OidcBridge({ provider: 'test', transport: 'bearer' })
@Module({ imports: [TestIdentityModule] })
class BearerModule {}

@OidcBridge({ provider: 'typo', transport: 'cookie' })
@Module({ imports: [TestIdentityModule] })
class UnknownModule {}

describe('collectOidcBridges', () => {
  const collect = async (...imports: Type[]) => {
    const moduleFixture = await Test.createTestingModule({ imports }).compile();
    return collectOidcBridges(moduleFixture.get(ModulesContainer));
  };

  it('collects the transports of every provider', async () => {
    await expect(collect(CookieModule, BearerModule)).resolves.toEqual(
      new Map([['test', new Set(['cookie', 'bearer'])]]),
    );
    await expect(collect(BearerModule)).resolves.toEqual(new Map([['test', new Set(['bearer'])]]));
  });

  it('refuses a bridge to an unknown provider', async () => {
    await expect(collect(UnknownModule)).rejects.toThrow('UnknownModule is a bridge to the unknown identity provider');
  });
});
