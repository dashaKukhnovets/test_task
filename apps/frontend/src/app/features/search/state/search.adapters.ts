import { createEntityAdapter } from '@ngrx/entity';
import {
  PastQuery,
  PolygonAnnotation,
  SearchCacheEntry,
} from '../../../shared/models';

export const pastQueriesAdapter = createEntityAdapter<PastQuery>();
export const searchCacheAdapter = createEntityAdapter<SearchCacheEntry>();
export const polygonsAdapter = createEntityAdapter<PolygonAnnotation>();
