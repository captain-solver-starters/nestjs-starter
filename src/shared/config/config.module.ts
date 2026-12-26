import { Module, type DynamicModule } from '@nestjs/common';
import {
  ConfigModule as NestConfigModule,
  type ConfigFactory,
} from '@nestjs/config';

export { registerAs, type ConfigType } from '@nestjs/config';

@Module({
  imports: [NestConfigModule.forRoot()],
})
export class ConfigModule {
  static forFeature(config: ConfigFactory): DynamicModule {
    const feature = NestConfigModule.forFeature(config);
    return {
      module: ConfigModule,
      imports: [feature],
      exports: [feature],
    };
  }
}
