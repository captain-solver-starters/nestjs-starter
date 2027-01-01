import type { OidcProfile, OidcProviderConfig } from '@nestjs/authentication';

export interface OidcIdentityProviderDefinition {
  name: string;
  config: OidcProviderConfig;
  toPersonName(profile: OidcProfile): { firstName?: unknown; lastName?: unknown };
  toProviderUserId?(profile: OidcProfile): unknown;
}
