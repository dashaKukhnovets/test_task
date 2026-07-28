import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SearchService } from './search.service';
import { SearchQueryDto, PaginatedResponseDto } from '@screening-platform/shared-dto';
import { Character } from '@screening-platform/shared-interfaces';

@ApiTags('characters')
@Controller('characters')
export class CharactersController {
  constructor(private readonly searchService: SearchService) {}

  @Get('search')
  search(@Query() query: SearchQueryDto): Promise<PaginatedResponseDto<Character>> {
    return this.searchService.search(query);
  }
}
