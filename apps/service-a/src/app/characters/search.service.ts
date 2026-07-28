import { Injectable } from '@nestjs/common';
import { Filter, Document } from 'mongodb';
import { RedisService } from '@screening-platform/shared-redis';
import { Character, EventAction, EventStatus } from '@screening-platform/shared-interfaces';
import { SearchQueryDto, PaginatedResponseDto } from '@screening-platform/shared-dto';
import { clampPagination, escapeRegex } from '@screening-platform/shared-utilities';
import { CharactersRepository } from './characters.repository';

@Injectable()
export class SearchService {
  constructor(
    private readonly characters: CharactersRepository,
    private readonly redis: RedisService,
  ) {}

  async search(query: SearchQueryDto): Promise<PaginatedResponseDto<Character>> {
    const { offset, limit } = clampPagination(query.offset, query.limit);
    const filter = this.buildFilter(query);

    try {
      const { items, total } = await this.characters.findPage(filter, offset, limit);
      const response = new PaginatedResponseDto(items, total, offset, limit);

      await this.redis.trackActivity({
        service: 'service-a',
        endpoint: '/api/characters/search',
        action: EventAction.SEARCH,
        status: EventStatus.SUCCESS,
        metadata: { q: query.q, total },
      });

      return response;
    } catch (error) {
      await this.redis.trackActivity({
        service: 'service-a',
        endpoint: '/api/characters/search',
        action: EventAction.ERROR,
        status: EventStatus.FAILURE,
        metadata: { error: String(error) },
        withMetric: false,
      });
      throw error;
    }
  }

  private buildFilter(query: SearchQueryDto): Filter<Document> {
    const filter: Filter<Document> = {};

    if (query.q?.trim()) {
      const pattern = escapeRegex(query.q.trim());
      filter.$or = [
        { name: { $regex: pattern, $options: 'i' } },
        { species: { $regex: pattern, $options: 'i' } },
        { type: { $regex: pattern, $options: 'i' } },
        { 'location.name': { $regex: pattern, $options: 'i' } },
        { 'origin.name': { $regex: pattern, $options: 'i' } },
      ];
    }
    if (query.name) {
      filter.name = { $regex: escapeRegex(query.name), $options: 'i' };
    }
    if (query.status) {
      filter.status = query.status;
    }
    if (query.species) {
      filter.species = { $regex: escapeRegex(query.species), $options: 'i' };
    }
    if (query.gender) {
      filter.gender = query.gender;
    }

    return filter;
  }
}
