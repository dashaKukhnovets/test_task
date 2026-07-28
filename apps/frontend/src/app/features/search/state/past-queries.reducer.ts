import { createReducer, on } from '@ngrx/store';
import * as SearchActions from './search.actions';
import { pastQueriesAdapter } from './search.adapters';
import { initialPastQueriesState } from './past-queries.state';
import { recordPastQuery } from './past-queries.utils';

export type { PastQueriesState } from './past-queries.state';
export { pastQueriesAdapter } from './search.adapters';

export const pastQueriesReducer = createReducer(
  initialPastQueriesState,
  on(SearchActions.searchCharactersSuccess, (state, { query, response, append }) =>
    append ? state : recordPastQuery(state, query, response.total),
  ),
);
