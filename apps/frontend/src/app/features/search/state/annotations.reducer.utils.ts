import { AnnotationsState } from './annotations.state';
import { polygonsAdapter } from './search.adapters';
import { PolygonAnnotation } from '../../../shared/models';

export function onAddPolygon(
  state: AnnotationsState,
  characterId: number,
  points: PolygonAnnotation['points'],
): AnnotationsState {
  if (points.length < 3) return state;
  return {
    ...state,
    polygons: polygonsAdapter.addOne(
      {
        id: crypto.randomUUID(),
        characterId,
        points,
        rotation: 0,
        scale: 1,
      },
      state.polygons,
    ),
  };
}

export function onUpdatePolygon(
  state: AnnotationsState,
  id: string,
  changes: Partial<Omit<PolygonAnnotation, 'id' | 'characterId'>>,
): AnnotationsState {
  return {
    ...state,
    polygons: polygonsAdapter.updateOne({ id, changes }, state.polygons),
  };
}

export function onDeletePolygon(
  state: AnnotationsState,
  id: string,
): AnnotationsState {
  return {
    ...state,
    polygons: polygonsAdapter.removeOne(id, state.polygons),
    selectedPolygonId:
      state.selectedPolygonId === id ? null : state.selectedPolygonId,
  };
}

export function onSelectPolygon(
  state: AnnotationsState,
  id: string | null,
): AnnotationsState {
  return {
    ...state,
    selectedPolygonId: id,
  };
}

export function onCloseCharacterDialog(
  state: AnnotationsState,
): AnnotationsState {
  return {
    ...state,
    selectedPolygonId: null,
  };
}
