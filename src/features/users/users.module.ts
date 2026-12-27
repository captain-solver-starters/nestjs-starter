import { Module } from '@nestjs/common';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres/drizzle-postgres.module.js';
import { RolesService } from './roles.service.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [DrizzlePostgresModule],
  providers: [UsersService, RolesService],
  exports: [UsersService, RolesService],
})
export class UsersModule {}
