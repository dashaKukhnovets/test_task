import { EntityState } from '@ngrx/entity';
import { SearchCacheEntry } from '../../../shared/models';
import { searchCacheAdapter } from './search.adapters';

export interface SearchUiState {
  currentQuery: string;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  total: number;
}

/** Search UI and paginated result cache. */
export interface SearchState {
  searchUi: SearchUiState;
  searchCache: EntityState<SearchCacheEntry>;
}

export const initialSearchState: SearchState = {
  searchUi: {
    currentQuery: '',
    loading: false,
    loadingMore: false,
    error: null,
    total: 0,
  },
  searchCache: searchCacheAdapter.getInitialState(),
};
