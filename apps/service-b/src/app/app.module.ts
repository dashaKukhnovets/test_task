import { Module } from '@nestjs/common';
import { SharedConfigModule } from '@screening-platform/shared-config';
import { DatabaseModule } from '@screening-platform/shared-database';
import { RedisModule } from '@screening-platform/shared-redis';
import { SharedLoggingModule } from '@screening-platform/shared-logging';
import { HealthModule } from '@screening-platform/shared-nest-common';
import { LogsModule } from './logs/logs.module';
import { ReportsModule } from './reports/reports.module';
import { EventsModule } from './events/events.module';

@Module({
  imports: [
    SharedConfigModule.forRoot(),
    SharedLoggingModule,
    DatabaseModule.forRoot(),
    RedisModule.forRoot(),
    HealthModule,
    EventsModule,
    LogsModule,
    ReportsModule,
  ],
})
export class AppModule {}
