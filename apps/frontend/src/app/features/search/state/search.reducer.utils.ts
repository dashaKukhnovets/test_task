import { SearchState } from './search.state';
import { searchCacheAdapter } from './search.adapters';
import { normalizeQuery } from '../../../shared/utils';
import {
  Character,
  PaginatedResponse,
  SearchCacheEntry,
} from '../../../shared/models';

export function onSearchCharacters(
  state: SearchState,
  query: string,
  offset = 0,
): SearchState {
  return {
    ...state,
    searchUi: {
      ...state.searchUi,
      currentQuery: query,
      loading: offset === 0,
      loadingMore: offset > 0,
      error: null,
    },
  };
}

export function onSearchCharactersSuccess(
  state: SearchState,
  query: string,
  response: PaginatedResponse<Character>,
  append: boolean,
): SearchState {
  const cacheId = normalizeQuery(query);
  const existing = state.searchCache.entities[cacheId];
  const items =
    append && existing
      ? [
          ...existing.items,
          ...response.items.filter(
            (item) => !existing.items.some((cached) => cached.id === item.id),
          ),
        ]
      : response.items;

  return {
    ...state,
    searchUi: {
      ...state.searchUi,
      loading: false,
      loadingMore: false,
      total: response.total,
    },
    searchCache: searchCacheAdapter.upsertOne(
      {
        id: cacheId,
        query,
        items,
        total: response.total,
      } satisfies SearchCacheEntry,
      state.searchCache,
    ),
  };
}

export function onSearchCharactersFailure(
  state: SearchState,
  error: string,
): SearchState {
  return {
    ...state,
    searchUi: {
      ...state.searchUi,
      loading: false,
      loadingMore: false,
      error,
    },
  };
}
