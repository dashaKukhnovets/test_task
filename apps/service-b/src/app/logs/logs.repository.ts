import { Injectable } from '@nestjs/common';
import { Filter, Document } from 'mongodb';
import { MongoService } from '@screening-platform/shared-database';
import { LogEntryDto } from '@screening-platform/shared-dto';

@Injectable()
export class LogsRepository {
  constructor(private readonly mongo: MongoService) {}

  private collection() {
    return this.mongo.collection<LogEntryDto>('logs');
  }

  async findPage(
    filter: Filter<Document>,
    offset: number,
    limit: number,
  ): Promise<{ items: LogEntryDto[]; total: number }> {
    const collection = this.collection();
    const [items, total] = await Promise.all([
      collection.find(filter).sort({ timestamp: -1 }).skip(offset).limit(limit).toArray(),
      collection.countDocuments(filter),
    ]);
    return { items, total };
  }
}
