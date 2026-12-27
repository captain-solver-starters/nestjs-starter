import { Module } from '@nestjs/common';
import { AuthorizationModule } from '@nestjs/authorization';

@Module({
  imports: [
    AuthorizationModule.forRoot({ globalGuard: false, isGlobal: false }),
  ],
  exports: [AuthorizationModule],
})
export class PermissionsModule {}
