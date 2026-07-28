import type {
  Character,
  CharacterLocation,
} from '@screening-platform/shared-interfaces';

export type { Character, CharacterLocation };

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  offset: number;
  limit: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface PolygonAnnotation {
  id: string;
  characterId: number;
  points: Point[];
  rotation: number;
  scale: number;
}

export interface PastQuery {
  id: string;
  text: string;
  timestamp: number;
  usageCount: number;
  resultCount: number;
}

export interface SearchCacheEntry {
  id: string;
  query: string;
  items: Character[];
  total: number;
}

export const PAGE_SIZE = 50;
export const MIN_QUERY_LENGTH = 2;
export const DEBOUNCE_MS = 300;
export const MAX_PAST_QUERIES = 100;
