import { Module } from '@nestjs/common';
import { LogsController } from './logs.controller';
import { LogQueryService } from './log-query.service';
import { LogsRepository } from './logs.repository';

@Module({
  controllers: [LogsController],
  providers: [LogsRepository, LogQueryService],
  exports: [LogQueryService],
})
export class LogsModule {}
