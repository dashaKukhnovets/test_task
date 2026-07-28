import { EntityState } from '@ngrx/entity';
import { PolygonAnnotation } from '../../../shared/models';
import { polygonsAdapter } from './search.adapters';

export interface AnnotationsState {
  polygons: EntityState<PolygonAnnotation>;
  selectedPolygonId: string | null;
}

export const initialAnnotationsState: AnnotationsState = {
  polygons: polygonsAdapter.getInitialState(),
  selectedPolygonId: null,
};
