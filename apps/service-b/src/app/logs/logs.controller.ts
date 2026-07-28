import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { LogQueryService } from './log-query.service';
import { LogQueryDto, PaginatedResponseDto, LogEntryDto } from '@screening-platform/shared-dto';

@ApiTags('logs')
@Controller('logs')
export class LogsController {
  constructor(private readonly logQueryService: LogQueryService) {}

  @Get()
  query(@Query() dto: LogQueryDto): Promise<PaginatedResponseDto<LogEntryDto>> {
    return this.logQueryService.query(dto);
  }
}
