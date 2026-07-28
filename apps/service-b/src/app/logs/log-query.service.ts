import { Injectable } from '@nestjs/common';
import { Filter, Document } from 'mongodb';
import { LogQueryDto, PaginatedResponseDto, LogEntryDto } from '@screening-platform/shared-dto';
import { clampPagination } from '@screening-platform/shared-utilities';
import { LogsRepository } from './logs.repository';

@Injectable()
export class LogQueryService {
  constructor(private readonly logs: LogsRepository) {}

  async query(dto: LogQueryDto): Promise<PaginatedResponseDto<LogEntryDto>> {
    const { offset, limit } = clampPagination(dto.offset, dto.limit);
    const filter = this.buildFilter(dto);
    const { items, total } = await this.logs.findPage(filter, offset, limit);
    return new PaginatedResponseDto(items, total, offset, limit);
  }

  private buildFilter(dto: LogQueryDto): Filter<Document> {
    const filter: Filter<Document> = {};

    if (dto.from || dto.to) {
      filter.timestamp = {};
      if (dto.from) {
        filter.timestamp.$gte = new Date(dto.from).getTime();
      }
      if (dto.to) {
        filter.timestamp.$lte = new Date(dto.to).getTime();
      }
    }
    if (dto.action) filter.action = dto.action;
    if (dto.endpoint) filter.endpoint = dto.endpoint;
    if (dto.status) filter.status = dto.status;

    return filter;
  }
}
