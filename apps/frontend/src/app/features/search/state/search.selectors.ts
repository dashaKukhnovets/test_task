import { createFeatureSelector, createSelector } from '@ngrx/store';
import { SearchState } from './search.state';
import { PastQueriesState } from './past-queries.state';
import { AnnotationsState } from './annotations.state';
import {
  pastQueriesAdapter,
  polygonsAdapter,
  searchCacheAdapter,
} from './search.adapters';
import { matchesSuggestion, normalizeQuery } from '../../../shared/utils';

export const selectSearchState = createFeatureSelector<SearchState>('search');
export const selectPastQueriesState =
  createFeatureSelector<PastQueriesState>('pastQueries');
export const selectAnnotationsState =
  createFeatureSelector<AnnotationsState>('annotations');

export const selectSearchUi = createSelector(
  selectSearchState,
  (s) => s.searchUi,
);

export const selectLoading = createSelector(selectSearchUi, (ui) => ui.loading);
export const selectLoadingMore = createSelector(
  selectSearchUi,
  (ui) => ui.loadingMore,
);
export const selectError = createSelector(selectSearchUi, (ui) => ui.error);
export const selectCurrentQuery = createSelector(
  selectSearchUi,
  (ui) => ui.currentQuery,
);
export const selectTotal = createSelector(selectSearchUi, (ui) => ui.total);

const pastQueriesSelectors = pastQueriesAdapter.getSelectors();
const searchCacheSelectors = searchCacheAdapter.getSelectors();
const polygonSelectors = polygonsAdapter.getSelectors();

export const selectAllPastQueries = createSelector(
  selectPastQueriesState,
  (s) => pastQueriesSelectors.selectAll(s),
);

export const selectQuerySuggestions = (input: string) =>
  createSelector(selectAllPastQueries, (queries) =>
    queries
      .filter((q) => matchesSuggestion(input, q.text))
      .sort((a, b) => b.usageCount - a.usageCount || b.timestamp - a.timestamp)
      .slice(0, 10),
  );

export const selectCurrentResults = createSelector(
  selectSearchState,
  selectCurrentQuery,
  (state, query) => {
    const cache =
      searchCacheSelectors.selectEntities(state.searchCache)[
        normalizeQuery(query)
      ];
    return cache?.items ?? [];
  },
);

export const selectHasMore = createSelector(
  selectSearchState,
  selectCurrentQuery,
  selectTotal,
  (state, query, total) => {
    const cache =
      searchCacheSelectors.selectEntities(state.searchCache)[
        normalizeQuery(query)
      ];
    return (cache?.items.length ?? 0) < total;
  },
);

export const selectPolygonsForCharacter = (characterId: number) =>
  createSelector(selectAnnotationsState, (state) =>
    polygonSelectors
      .selectAll(state.polygons)
      .filter((p) => p.characterId === characterId),
  );

export const selectSelectedPolygonId = createSelector(
  selectAnnotationsState,
  (s) => s.selectedPolygonId,
);
