import { Module } from '@nestjs/common';
import { AuthCoreModule } from './core/auth-core/index.js';

@Module({
  imports: [AuthCoreModule],
  exports: [AuthCoreModule],
})
export class AuthModule {}
