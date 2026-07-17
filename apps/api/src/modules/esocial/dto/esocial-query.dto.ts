import { IsIn, IsInt, IsObject, IsOptional, IsString, Max, Min } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ESocialAction, ESocialEventStatus, ESocialEventType } from '../contracts/esocial.types';

const EVENT_TYPES: ESocialEventType[] = ['S-2210', 'S-2220', 'S-2230', 'S-2240', 'S-3000'];
const STATUSES: ESocialEventStatus[] = [
  'PENDING',
  'VALIDATING',
  'READY_TO_SEND',
  'PROCESSING',
  'COMPLETED',
  'VALIDATION_ERROR',
  'TRANSMISSION_ERROR',
  'REJECTED',
  'RECTIFICATION_PENDING',
  'EXCLUSION_PENDING',
  'EXCLUDED',
  'CANCELLED',
];
const STATUS_BUCKETS = ['completed', 'pending', 'processing', 'rectificationPending', 'error'] as const;
const ACTIONS: ESocialAction[] = ['VIEW_XML', 'RECTIFY', 'DELETE_S3000', 'RETRY'];

export class DashboardQueryDto {
  @IsOptional()
  @IsString()
  companyExternalId?: string;

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;
}

export class GroupedEventsQueryDto extends DashboardQueryDto {
  @IsOptional()
  @IsIn(EVENT_TYPES)
  eventType?: ESocialEventType;

  @IsOptional()
  @IsIn(STATUSES)
  status?: ESocialEventStatus;

  @IsOptional()
  @IsIn(STATUS_BUCKETS)
  statusBucket?: (typeof STATUS_BUCKETS)[number];
}

export class ListEventsQueryDto extends GroupedEventsQueryDto {
  @IsOptional()
  @IsString()
  workerSearch?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  @IsOptional()
  limit = 10;

  @IsOptional()
  @IsString()
  sort = 'createdAt:desc';
}

export class EventActionDto {
  @Transform(({ value }) => String(value).toUpperCase())
  @IsIn(ACTIONS)
  action!: ESocialAction;
}

export class RectifyEventDto {
  @IsObject()
  payload!: Record<string, unknown>;
}
