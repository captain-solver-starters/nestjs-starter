import type { LoginTransportDefinition } from '@/features/auth/core/auth-core';
import { AuthJwtModule } from './auth-jwt.module.js';
import { AuthJwtService } from './auth-jwt.service.js';

export const jwtTransport: LoginTransportDefinition<'token'> = {
  module: AuthJwtModule,
  service: AuthJwtService,
};
