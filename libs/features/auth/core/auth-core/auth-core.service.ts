import { Injectable, type OnModuleInit } from '@nestjs/common';
import type { LoginTransports, LoginType } from './auth-core.types.js';

@Injectable()
export class AuthCoreService implements OnModuleInit {
  private readonly transports: Partial<LoginTransports> = {};

  onModuleInit(): void {
    if (Object.keys(this.transports).length === 0) {
      throw new Error(
        'No login transport is registered. Pass one to a feature that signs users in, such as AuthPasswordCookieModule.register().',
      );
    }
  }

  registerTransport(transport: LoginTransports[LoginType]): void {
    if (this.transports[transport.type]) {
      throw new Error(`The "${transport.type}" login transport is already registered.`);
    }
    Object.assign(this.transports, { [transport.type]: transport });
  }

  getTransport<T extends LoginType>(type: T): LoginTransports[T] {
    const transport: LoginTransports[T] | undefined = this.transports[type];
    if (!transport) {
      throw new Error(`The "${type}" login transport is not registered.`);
    }
    return transport;
  }

  async signOutEverywhere(userId: string): Promise<void> {
    for (const transport of Object.values(this.transports)) {
      await transport.revokeAll(userId);
    }
  }
}
