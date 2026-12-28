import { Module } from '@nestjs/common';
import { DrizzlePostgresModule } from '@/shared/drizzle-postgres';
import { usersRelations } from './users.relations.js';
import { RolesService } from './roles.service.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [DrizzlePostgresModule.forFeature(usersRelations)],
  providers: [UsersService, RolesService],
  exports: [UsersService, RolesService],
})
export class UsersModule {}
