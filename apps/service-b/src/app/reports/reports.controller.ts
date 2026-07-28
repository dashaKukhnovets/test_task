import { Controller, Get, Query, StreamableFile } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ReportQueryDto } from '@screening-platform/shared-dto';
import { GrpcReportClient } from './grpc-report.client';

@ApiTags('reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly grpcClient: GrpcReportClient) {}

  @Get('pdf')
  async generatePdf(@Query() query: ReportQueryDto): Promise<StreamableFile> {
    const from = query.from ?? new Date(Date.now() - 7 * 86400000).toISOString();
    const to = query.to ?? new Date().toISOString();
    const pdf = await this.grpcClient.generateReport(from, to);
    return new StreamableFile(pdf, {
      type: 'application/pdf',
      disposition: 'attachment; filename="report.pdf"',
    });
  }
}
