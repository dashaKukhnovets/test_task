import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller';
import { GrpcReportClient } from './grpc-report.client';

@Module({
  controllers: [ReportsController],
  providers: [GrpcReportClient],
})
export class ReportsModule {}
