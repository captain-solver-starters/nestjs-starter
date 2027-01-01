import { type ModulesContainer, Reflector } from '@nestjs/core';
import type { OidcIdentityProviderDefinition } from './auth-oidc.types.js';

export const OidcIdentityProvider = Reflector.createDecorator<() => OidcIdentityProviderDefinition>();

export const collectIdentityProviders = (modules: ModulesContainer): Map<string, OidcIdentityProviderDefinition> => {
  const reflector = new Reflector();
  const collected = new Map<string, OidcIdentityProviderDefinition>();

  for (const metatype of new Set([...modules.values()].map((module) => module.metatype))) {
    const definition = reflector.get(OidcIdentityProvider, metatype)?.();
    if (!definition) {
      continue;
    }
    if (collected.has(definition.name)) {
      throw new Error(`The "${definition.name}" identity provider is already registered.`);
    }
    collected.set(definition.name, definition);
  }
  if (collected.size === 0) {
    throw new Error(
      'No identity provider is registered. Import one instead of AuthOidcModule, such as AuthGoogleCookieModule.register().',
    );
  }
  return collected;
};
