import { createAction, props } from '@ngrx/store';
import { Point, PolygonAnnotation } from '../../../shared/models';

export const addPolygon = createAction(
  '[Polygons] Add',
  props<{ characterId: number; points: Point[] }>(),
);

export const updatePolygon = createAction(
  '[Polygons] Update',
  props<{
    id: string;
    changes: Partial<Pick<PolygonAnnotation, 'points' | 'rotation' | 'scale'>>;
  }>(),
);

export const deletePolygon = createAction(
  '[Polygons] Delete',
  props<{ id: string }>(),
);

export const selectPolygon = createAction(
  '[Polygons] Select',
  props<{ id: string | null }>(),
);
