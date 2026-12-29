import { Injectable, type OnModuleInit } from '@nestjs/common';
import type { LoginTransport, LoginType } from './auth-core.types.js';

@Injectable()
export class AuthCoreService implements OnModuleInit {
  private readonly transports = new Map<LoginType, LoginTransport>();

  onModuleInit(): void {
    if (this.transports.size === 0) {
      throw new Error(
        'No login transport is registered. Pass one to a feature that signs users in, such as AuthPasswordModule.register().',
      );
    }
  }

  registerTransport(transport: LoginTransport): void {
    if (this.transports.has(transport.type)) {
      throw new Error(
        `The "${transport.type}" login transport is already registered.`,
      );
    }
    this.transports.set(transport.type, transport);
  }

  async signOutEverywhere(userId: string): Promise<void> {
    for (const transport of this.transports.values()) {
      await transport.revokeAll(userId);
    }
  }
}
