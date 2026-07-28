import { createReducer, on } from '@ngrx/store';
import * as SearchActions from './search.actions';
import * as PolygonActions from './polygons.actions';
import { initialAnnotationsState } from './annotations.state';
import {
  onAddPolygon,
  onCloseCharacterDialog,
  onDeletePolygon,
  onSelectPolygon,
  onUpdatePolygon,
} from './annotations.reducer.utils';

export type { AnnotationsState } from './annotations.state';
export { polygonsAdapter } from './search.adapters';

export const annotationsReducer = createReducer(
  initialAnnotationsState,
  on(PolygonActions.addPolygon, (state, { characterId, points }) =>
    onAddPolygon(state, characterId, points),
  ),
  on(PolygonActions.updatePolygon, (state, { id, changes }) =>
    onUpdatePolygon(state, id, changes),
  ),
  on(PolygonActions.deletePolygon, (state, { id }) =>
    onDeletePolygon(state, id),
  ),
  on(PolygonActions.selectPolygon, (state, { id }) =>
    onSelectPolygon(state, id),
  ),
  on(SearchActions.closeCharacterDialog, (state) =>
    onCloseCharacterDialog(state),
  ),
);
