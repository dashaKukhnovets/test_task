import { EntityState } from '@ngrx/entity';
import { PastQuery } from '../../../shared/models';
import { pastQueriesAdapter } from './search.adapters';

export type PastQueriesState = EntityState<PastQuery>;

export const initialPastQueriesState: PastQueriesState =
  pastQueriesAdapter.getInitialState();
