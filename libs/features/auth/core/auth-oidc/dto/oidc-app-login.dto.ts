import { z } from 'zod';

export const oidcAppLoginSchema = z.object({
  redirectUri: z.string().min(1).max(2048),
  codeChallenge: z.string().min(1).max(128),
  state: z.string().max(512).optional(),
});

export type OidcAppLoginDto = z.infer<typeof oidcAppLoginSchema>;
