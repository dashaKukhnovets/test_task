import { Module } from '@nestjs/common';
import { SharedConfigModule } from '@screening-platform/shared-config';
import { DatabaseModule } from '@screening-platform/shared-database';
import { RedisModule } from '@screening-platform/shared-redis';
import { SharedLoggingModule } from '@screening-platform/shared-logging';
import { HealthModule } from '@screening-platform/shared-nest-common';
import { DataModule } from './data/data.module';
import { CharactersModule } from './characters/characters.module';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    SharedLoggingModule,
    DatabaseModule.forRoot(),
    RedisModule.forRoot(),
    HealthModule,
    DataModule,
    CharactersModule,
  ],
})
export class AppModule {}
