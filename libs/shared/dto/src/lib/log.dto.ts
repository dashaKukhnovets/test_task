import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';
import { EventAction, EventStatus, ServiceEvent } from '@screening-platform/shared-interfaces';

export class LogQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  from?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  to?: string;

  @ApiPropertyOptional({ enum: EventAction })
  @IsOptional()
  @IsString()
  action?: EventAction;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  endpoint?: string;

  @ApiPropertyOptional({ enum: EventStatus })
  @IsOptional()
  @IsString()
  status?: EventStatus;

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
  limit?: number = 50;
}

export class LogEntryDto implements ServiceEvent {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  timestamp!: number;

  @ApiProperty()
  service!: string;

  @ApiProperty()
  endpoint!: string;

  @ApiProperty({ enum: EventAction })
  action!: EventAction;

  @ApiProperty({ enum: EventStatus })
  status!: EventStatus;

  @ApiPropertyOptional()
  metadata?: Record<string, unknown>;
}

export class ReportQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  from?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  to?: string;
}
