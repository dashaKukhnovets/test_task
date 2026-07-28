import { DynamicModule, Global, Module } from '@nestjs/common';
import Redis from 'ioredis';
import { AppConfig, CONFIG_TOKEN } from '@screening-platform/shared-config';
import { REDIS_CLIENT, REDIS_SUBSCRIBER, RedisService } from './redis.service';

@Global()
@Module({})
export class RedisModule {
  static forRoot(): DynamicModule {
    return {
      module: RedisModule,
      providers: [
        {
          provide: REDIS_CLIENT,
          inject: [CONFIG_TOKEN],
          useFactory: (config: AppConfig): Redis => new Redis(config.redisUrl),
        },
        {
          provide: REDIS_SUBSCRIBER,
          inject: [CONFIG_TOKEN],
          useFactory: (config: AppConfig): Redis => new Redis(config.redisUrl),
        },
        RedisService,
      ],
      exports: [RedisService, REDIS_CLIENT],
    };
  }
}
