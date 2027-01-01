import { Module } from '@nestjs/common';
import { AuthCoreModule, AuthOptions } from '@/features/auth/core/auth-core';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { ThrottlerModule } from '@/shared/throttler';
import { authHandoffConfig } from './auth-handoff.config.js';
import { AuthHandoffController } from './auth-handoff.controller.js';
import { authHandoffRelations } from './auth-handoff.relations.js';
import { AuthHandoffService } from './auth-handoff.service.js';
import { AuthHandoffStore } from './stores/auth-handoff.store.js';

@AuthOptions(() => ({ handoff: authHandoffConfig() }))
@Module({
  imports: [AuthCoreModule, DrizzlePostgresModule.forFeature(authHandoffRelations), ThrottlerModule],
  controllers: [AuthHandoffController],
  providers: [AuthHandoffService, AuthHandoffStore],
})
export class AuthHandoffModule {}
