import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class SearchQueryDto {
  @ApiPropertyOptional({ description: 'Free-text search query' })
  @IsOptional()
  @IsString()
  q?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  species?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  gender?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number = 0;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 50;
}

export class PaginatedResponseDto<T> {
  @ApiProperty()
  items: T[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  offset: number;

  @ApiProperty()
  limit: number;

  constructor(items: T[], total: number, offset: number, limit: number) {
    this.items = items;
    this.total = total;
    this.offset = offset;
    this.limit = limit;
  }
}

export class FetchResultDto {
  @ApiProperty()
  jsonPath!: string;

  @ApiProperty()
  xlsxPath!: string;

  @ApiProperty()
  totalRecords!: number;

  @ApiProperty({ description: 'False when the sync was interrupted before all records were fetched' })
  complete!: boolean;

  @ApiPropertyOptional({ description: 'Expected total from the upstream API when known' })
  expectedTotal?: number;
}

export class ImportResultDto {
  @ApiProperty()
  inserted!: number;

  @ApiProperty()
  updated!: number;

  @ApiProperty()
  failed!: number;
}
