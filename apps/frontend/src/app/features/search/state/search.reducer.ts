import { createReducer, on } from '@ngrx/store';
import * as SearchActions from './search.actions';
import { initialSearchState } from './search.state';
import {
  onSearchCharacters,
  onSearchCharactersFailure,
  onSearchCharactersSuccess,
} from './search.reducer.utils';

export type { SearchState, SearchUiState } from './search.state';
export { initialSearchState as initialState } from './search.state';
export { searchCacheAdapter } from './search.adapters';

export const searchReducer = createReducer(
  initialSearchState,
  on(SearchActions.searchCharacters, (state, { query, offset = 0 }) =>
    onSearchCharacters(state, query, offset),
  ),
  on(SearchActions.searchCharactersSuccess, (state, { query, response, append }) =>
    onSearchCharactersSuccess(state, query, response, append),
  ),
  on(SearchActions.searchCharactersFailure, (state, { error }) =>
    onSearchCharactersFailure(state, error),
  ),
);
