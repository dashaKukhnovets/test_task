import { DynamicModule, Global, Module } from '@nestjs/common';
import { ConfigModule as NestConfigModule } from '@nestjs/config';
import { AppConfig, CONFIG_TOKEN, defaultConfig } from './lib/app-config';

@Global()
@Module({})
export class SharedConfigModule {
  static forRoot(): DynamicModule {
    return {
      module: SharedConfigModule,
      imports: [
        NestConfigModule.forRoot({
          isGlobal: true,
          load: [defaultConfig],
        }),
      ],
      providers: [
        {
          provide: CONFIG_TOKEN,
          useFactory: (): AppConfig => defaultConfig(),
        },
      ],
      exports: [CONFIG_TOKEN],
    };
  }
}

export * from './lib/app-config';
