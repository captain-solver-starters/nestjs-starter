import type { Type } from '@nestjs/common';
import type { TokenPair } from '@nestjs/authentication';
import type { UserWithRoles } from '@/features/users';

export type TokenUser = Pick<UserWithRoles, 'id' | 'roles'>;

export interface LoginResults {
  session: void;
  token: TokenPair;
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

export interface LoginTransportDefinition<T extends LoginType> {
  module: Type;
  service: Type<LoginTransport<T>>;
}

interface AllLoginTransports {
  session: LoginTransportDefinition<'session'>;
  token: LoginTransportDefinition<'token'>;
}

export type LoginTransports =
  | (Pick<AllLoginTransports, 'session'> & Partial<AllLoginTransports>)
  | (Pick<AllLoginTransports, 'token'> & Partial<AllLoginTransports>);
