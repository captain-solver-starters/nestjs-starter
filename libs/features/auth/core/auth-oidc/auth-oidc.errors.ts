import type { HttpException } from '@nestjs/common';

const errorCodes: Record<number, string> = {
  400: 'login_expired',
  403: 'account_refused',
  502: 'provider_unavailable',
};

export const getOidcErrorCode = (exception: HttpException, providerError: unknown): string => {
  if (providerError === 'access_denied') {
    return 'access_denied';
  }
  return providerError ? 'login_failed' : (errorCodes[exception.getStatus()] ?? 'login_failed');
};
