import { z } from 'zod';

export const oidcLoginSchema = z.object({
  redirectTo: z.string().max(2048).optional(),
  link: z.enum(['true', 'false']).optional(),
});

export type OidcLoginDto = z.infer<typeof oidcLoginSchema>;
