import type { Type } from '@nestjs/common';
import type { TokenPair } from '@nestjs/authentication';
import type { UserWithRoles } from '@/features/users';

export type UserClaims = Pick<UserWithRoles, 'id' | 'roles'>;

export interface LoginResults {
  cookie: void;
  bearer: TokenPair;
}

export type LoginType = keyof LoginResults;

export interface LoginOptions {
  method: string;
  amr?: string[];
}

export interface LoginTransport<T extends LoginType = LoginType> {
  readonly type: T;
  signIn(userId: string, options: LoginOptions): Promise<LoginResults[T]>;
  revokeAll(userId: string): Promise<void>;
}

export interface BearerLoginTransport extends LoginTransport<'bearer'> {
  refresh(refreshToken: string): Promise<TokenPair>;
}

export interface LoginTransports {
  cookie: LoginTransport<'cookie'>;
  bearer: BearerLoginTransport;
}

export interface LoginTransportDefinition<T extends LoginType> {
  module: Type;
  service: Type<LoginTransport<T>>;
}
