import { Injectable, inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { catchError, map, of, switchMap, withLatestFrom } from 'rxjs';
import * as SearchActions from './search.actions';
import { CharacterService } from '../../../core/api/character.service';
import { PAGE_SIZE, MIN_QUERY_LENGTH } from '../../../shared/models';
import { selectCurrentQuery, selectCurrentResults } from './search.selectors';

function searchErrorMessage(err: { status?: number } | null | undefined): string {
  return err?.status === 429
    ? 'Rate limit exceeded. Please wait and try again.'
    : 'Network error. Please check your connection.';
}

@Injectable()
export class SearchEffects {
  private readonly actions$ = inject(Actions);
  private readonly characterService = inject(CharacterService);
  private readonly store = inject(Store);

  search$ = createEffect(() =>
    this.actions$.pipe(
      ofType(SearchActions.searchCharacters),
      switchMap(({ query, offset = 0 }) => {
        if (query.trim().length < MIN_QUERY_LENGTH) {
          return of(
            SearchActions.searchCharactersSuccess({
              query,
              response: { items: [], total: 0, offset: 0, limit: PAGE_SIZE },
              append: false,
            }),
          );
        }

        return this.characterService.search(query, offset, PAGE_SIZE).pipe(
          map((response) =>
            SearchActions.searchCharactersSuccess({
              query,
              response,
              append: offset > 0,
            }),
          ),
          catchError((err) =>
            of(
              SearchActions.searchCharactersFailure({
                error: searchErrorMessage(err),
              }),
            ),
          ),
        );
      }),
    ),
  );

  loadMore$ = createEffect(() =>
    this.actions$.pipe(
      ofType(SearchActions.loadMoreCharacters),
      withLatestFrom(
        this.store.select(selectCurrentQuery),
        this.store.select(selectCurrentResults),
      ),
      map(([, query, items]) =>
        SearchActions.searchCharacters({ query, offset: items.length }),
      ),
    ),
  );

  retry$ = createEffect(() =>
    this.actions$.pipe(
      ofType(SearchActions.retrySearch),
      withLatestFrom(this.store.select(selectCurrentQuery)),
      map(([, query]) => SearchActions.searchCharacters({ query })),
    ),
  );
}
