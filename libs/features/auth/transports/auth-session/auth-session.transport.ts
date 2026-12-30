import type { LoginTransportDefinition } from '@/features/auth/core/auth-core';
import { AuthSessionModule } from './auth-session.module.js';
import { AuthSessionService } from './auth-session.service.js';

export const cookieSessionTransport: LoginTransportDefinition<'session'> = {
  module: AuthSessionModule,
  service: AuthSessionService,
};
