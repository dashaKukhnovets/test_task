import { isDevMode } from '@angular/core';
import { provideEffects } from '@ngrx/effects';
import { provideState, provideStore } from '@ngrx/store';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import { searchReducer } from '../features/search/state/search.reducer';
import { pastQueriesReducer } from '../features/search/state/past-queries.reducer';
import { annotationsReducer } from '../features/search/state/annotations.reducer';
import { SearchEffects } from '../features/search/state/search.effects';

export function provideSearchStore() {
  return [
    provideStore(),
    provideState('search', searchReducer),
    provideState('pastQueries', pastQueriesReducer),
    provideState('annotations', annotationsReducer),
    provideEffects(SearchEffects),
    provideStoreDevtools({ maxAge: 25, logOnly: !isDevMode() }),
  ];
}
