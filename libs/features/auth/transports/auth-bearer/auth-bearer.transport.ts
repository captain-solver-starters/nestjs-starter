import type { LoginTransportDefinition } from '@/features/auth/core/auth-core';
import { AuthBearerModule } from './auth-bearer.module.js';
import { AuthBearerService } from './auth-bearer.service.js';

export const bearerTransport: LoginTransportDefinition<'bearer'> = {
  module: AuthBearerModule,
  service: AuthBearerService,
};
