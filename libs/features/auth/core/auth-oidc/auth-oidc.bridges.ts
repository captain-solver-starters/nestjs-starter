import { type ModulesContainer, Reflector } from '@nestjs/core';
import type { LoginType } from '@/features/auth/core/auth-core';
import { collectIdentityProviders } from './auth-oidc.identity-providers.js';

export const OidcBridge = Reflector.createDecorator<{ provider: string; transport: LoginType }>();

export const collectOidcBridges = (modules: ModulesContainer): Map<string, Set<LoginType>> => {
  const reflector = new Reflector();
  const collected = new Map<string, Set<LoginType>>(
    [...collectIdentityProviders(modules).keys()].map((name) => [name, new Set()]),
  );

  for (const { metatype } of modules.values()) {
    const bridge = reflector.get(OidcBridge, metatype);
    if (!bridge) {
      continue;
    }
    const transports = collected.get(bridge.provider);
    if (!transports) {
      throw new Error(`${metatype.name} is a bridge to the unknown identity provider "${bridge.provider}".`);
    }
    transports.add(bridge.transport);
  }
  return collected;
};
