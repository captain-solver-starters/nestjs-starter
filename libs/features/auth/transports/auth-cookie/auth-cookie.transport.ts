import type { LoginTransportDefinition } from '@/features/auth/core/auth-core';
import { AuthCookieModule } from './auth-cookie.module.js';
import { AuthCookieService } from './auth-cookie.service.js';

export const cookieTransport: LoginTransportDefinition<'cookie'> = {
  module: AuthCookieModule,
  service: AuthCookieService,
};
