export { AuthCoreModule } from './auth-core.module.js';
export { AuthCoreService } from './auth-core.service.js';
export { COOKIE_TRANSPORT, BEARER_TRANSPORT } from './auth-core.constants.js';
export { AuthOptions } from './auth-core.options.js';
export { AcceptUserClaims, CurrentUser, CurrentUserClaims } from './auth-core.decorators.js';
export { userClaimsSchema } from './auth-core.schemas.js';
export type {
  BearerLoginTransport,
  LoginOptions,
  LoginTransport,
  LoginTransportDefinition,
  LoginType,
  UserClaims,
} from './auth-core.types.js';
