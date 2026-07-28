import { createAction, props } from '@ngrx/store';
import { Character, PaginatedResponse } from '../../../shared/models';

export const searchCharacters = createAction(
  '[Search] Search Characters',
  props<{ query: string; offset?: number }>(),
);

export const searchCharactersSuccess = createAction(
  '[Search] Search Characters Success',
  props<{
    query: string;
    response: PaginatedResponse<Character>;
    append: boolean;
  }>(),
);

export const searchCharactersFailure = createAction(
  '[Search] Search Characters Failure',
  props<{ error: string }>(),
);

export const retrySearch = createAction('[Search] Retry Search');

export const loadMoreCharacters = createAction('[Search] Load More');

export const closeCharacterDialog = createAction('[UI] Close Character Dialog');
