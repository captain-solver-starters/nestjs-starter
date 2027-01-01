import type { AuthenticationModuleOptions } from '@nestjs/authentication';
import { type ModulesContainer, Reflector } from '@nestjs/core';

export const AuthOptions = Reflector.createDecorator<(modules: ModulesContainer) => AuthenticationModuleOptions>();

export const collectAuthOptions = (modules: ModulesContainer): AuthenticationModuleOptions => {
  const reflector = new Reflector();
  const owners = new Map<string, string>();
  const collected: AuthenticationModuleOptions = {};

  for (const metatype of new Set([...modules.values()].map((module) => module.metatype))) {
    const options = reflector.get(AuthOptions, metatype)?.(modules) ?? {};
    for (const name of Object.keys(options)) {
      const owner = owners.get(name);
      if (owner) {
        throw new Error(
          `${owner} and ${metatype.name} both set the "${name}" authentication option. Keep one of them.`,
        );
      }
      owners.set(name, metatype.name);
    }
    Object.assign(collected, options);
  }
  return collected;
};
