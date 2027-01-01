import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import type { HandoffRequest } from '@nestjs/authentication';

export interface OidcFlowContext {
  handoff?: HandoffRequest;
}

export class HandoffReadyError extends Error {
  constructor(readonly userId: string) {
    super('The sign-in continues in the application that started it');
  }
}

@Injectable()
export class AuthOidcFlow {
  private readonly storage = new AsyncLocalStorage<OidcFlowContext>();

  run<T>(context: OidcFlowContext, callback: () => Promise<T>): Promise<T> {
    return this.storage.run(context, callback);
  }

  get handoff(): HandoffRequest | undefined {
    return this.storage.getStore()?.handoff;
  }

  restoreHandoff(handoff: HandoffRequest): void {
    const context = this.storage.getStore();
    if (context) {
      context.handoff = handoff;
    }
  }
}
