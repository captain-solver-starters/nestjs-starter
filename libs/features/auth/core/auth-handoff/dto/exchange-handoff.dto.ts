import { z } from 'zod';

export const exchangeHandoffSchema = z.object({
  code: z.string().min(1).max(512),
  codeVerifier: z.string().min(1).max(512),
});

export type ExchangeHandoffDto = z.infer<typeof exchangeHandoffSchema>;
