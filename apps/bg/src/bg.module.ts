import { Module } from '@nestjs/common';
import { ConfigModule } from '@/shared/config';

@Module({
  imports: [ConfigModule],
})
export class BgModule {}
