import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  ViewChild,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Store } from '@ngrx/store';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogRef } from '@angular/material/dialog';
import { toSignal } from '@angular/core/rxjs-interop';
import { Character, Point, PolygonAnnotation } from '../../../shared/models';
import { characterImageUrl } from '../../../shared/utils';
import {
  addPolygon,
  deletePolygon,
  selectPolygon,
  updatePolygon,
} from '../state/polygons.actions';
import {
  selectPolygonsForCharacter,
  selectSelectedPolygonId,
} from '../state/search.selectors';
import {
  DragSession,
  PolygonCanvasService,
  PolygonTransformChanges,
} from './polygon-canvas.service';

@Component({
  selector: 'sp-polygon-canvas',
  imports: [MatButtonModule],
  providers: [PolygonCanvasService],
  templateUrl: './polygon-canvas.component.html',
  styleUrls: ['./polygon-canvas.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PolygonCanvasComponent implements AfterViewInit, OnDestroy {
  readonly character = input.required<Character>();
  readonly imageUrl = characterImageUrl;

  @ViewChild('canvas') canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('image') imageRef!: ElementRef<HTMLImageElement>;
  @ViewChild('container') containerRef!: ElementRef<HTMLDivElement>;

  private readonly store = inject(Store);
  private readonly canvasService = inject(PolygonCanvasService);
  private readonly dialogRef = inject(MatDialogRef, { optional: true });

  private readonly characterId = computed(() => this.character().id);
  readonly selectedId = toSignal(this.store.select(selectSelectedPolygonId), {
    initialValue: null as string | null,
  });

  readonly mode = signal<'draw' | 'select'>('draw');
  readonly cursor = signal('crosshair');
  readonly drawingPointCount = signal(0);

  readonly hintText = computed(() => {
    if (this.mode() === 'draw') {
      const n = this.drawingPointCount();
      if (n === 0) {
        return 'Click to place vertices · double-click to close (min 3 points)';
      }
      if (n < 3) {
        return `${n} point${n === 1 ? '' : 's'} · need ${3 - n} more · Esc to cancel`;
      }
      return `${n} points · double-click to save · Esc to cancel`;
    }
    return this.selectedId()
      ? 'Drag to move · reshape/rotate/scale · Delete to remove'
      : 'Click a polygon to select it';
  });

  private dragState: (DragSession & { pointerId: number; polygonId: string }) | null =
    null;
  private previewPoint: Point | null = null;
  private resizeObserver?: ResizeObserver;
  private polygonsCache: PolygonAnnotation[] = [];

  /** effect() must run in an injection context (field init / constructor). */
  private readonly polygonsSyncEffect = effect((onCleanup) => {
    const id = this.characterId();
    const sub = this.store
      .select(selectPolygonsForCharacter(id))
      .subscribe((polygons) => {
        if (this.dragState) {
          const local = this.polygonsCache.find(
            (p) => p.id === this.dragState!.polygonId,
          );
          this.polygonsCache = polygons.map((p) =>
            local && p.id === local.id ? local : p,
          );
          return;
        }
        this.polygonsCache = polygons;
        this.fitPolygonsToCanvas();
        this.redraw();
      });
    onCleanup(() => sub.unsubscribe());
  });

  ngAfterViewInit(): void {
    this.resizeObserver = new ResizeObserver(() => this.syncCanvasSize());
    this.resizeObserver.observe(this.containerRef.nativeElement);
    if (this.imageRef.nativeElement.complete) {
      this.syncCanvasSize();
    }
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.setDialogCloseable(true);
  }

  @HostListener('document:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      return;
    }

    if (event.key === 'Escape') {
      if (this.canvasService.isCurrentlyDrawing()) {
        event.preventDefault();
        event.stopPropagation();
        this.cancelDrawing();
      }
      return;
    }

    if (
      (event.key === 'Delete' || event.key === 'Backspace') &&
      this.selectedId()
    ) {
      event.preventDefault();
      this.deleteSelected();
    }
  }

  onImageLoad(): void {
    this.syncCanvasSize();
  }

  setMode(mode: 'draw' | 'select'): void {
    this.mode.set(mode);
    this.cancelDrawing();
    this.dragState = null;
    this.cursor.set(mode === 'draw' ? 'crosshair' : 'default');
    if (mode === 'draw') {
      this.store.dispatch(selectPolygon({ id: null }));
    }
    this.redraw();
  }

  deleteSelected(): void {
    const id = this.selectedId();
    if (id) this.store.dispatch(deletePolygon({ id }));
  }

  onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();

    this.canvasRef.nativeElement.setPointerCapture(event.pointerId);
    const point = this.getCanvasPoint(event);

    if (this.mode() === 'draw') {
      if (event.detail > 1) return;
      this.addDrawPoint(point);
      return;
    }

    this.beginSelectInteraction(point, event.pointerId);
  }

  onPointerMove(event: PointerEvent): void {
    const point = this.getCanvasPoint(event);

    if (this.mode() === 'draw' && this.canvasService.isCurrentlyDrawing()) {
      this.previewPoint = point;
      this.redraw();
      return;
    }

    if (!this.dragState) {
      this.updateHoverCursor(point);
      return;
    }

    if (event.pointerId !== this.dragState.pointerId) return;
    const changes = this.canvasService.applyDrag(this.dragState, point);
    if (changes) {
      this.applyLocalAndStore(this.dragState.polygonId, changes);
    }
  }

  onPointerUp(event: PointerEvent): void {
    const canvas = this.canvasRef.nativeElement;
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
    this.dragState = null;
    this.previewPoint = null;
    this.cursor.set(this.mode() === 'draw' ? 'crosshair' : 'default');
  }

  onDoubleClick(event: MouseEvent): void {
    if (this.mode() !== 'draw' || !this.canvasService.isCurrentlyDrawing()) {
      return;
    }
    event.preventDefault();
    const points = this.canvasService.finishDrawing({ discardLastPoint: true });
    this.drawingPointCount.set(0);
    this.setDialogCloseable(true);
    if (points) {
      this.store.dispatch(
        addPolygon({ characterId: this.character().id, points }),
      );
    }
    this.previewPoint = null;
    this.redraw();
  }

  private cancelDrawing(): void {
    this.canvasService.cancelDrawing();
    this.previewPoint = null;
    this.drawingPointCount.set(0);
    this.setDialogCloseable(true);
    this.redraw();
  }

  private addDrawPoint(point: Point): void {
    if (!this.canvasService.isCurrentlyDrawing()) {
      this.canvasService.startDrawing();
    }
    this.canvasService.addDrawingPoint(point);
    this.drawingPointCount.set(this.canvasService.getDrawingPointCount());
    this.setDialogCloseable(false);
    this.redraw();
  }

  private setDialogCloseable(closeable: boolean): void {
    if (this.dialogRef) {
      this.dialogRef.disableClose = !closeable;
    }
  }

  private beginSelectInteraction(point: Point, pointerId: number): void {
    const hit = this.canvasService.hitTest(
      point,
      this.polygonsCache,
      this.selectedId(),
    );

    if (!hit) {
      this.store.dispatch(selectPolygon({ id: null }));
      this.dragState = null;
      this.cursor.set('default');
      this.redraw();
      return;
    }

    this.store.dispatch(selectPolygon({ id: hit.polygonId }));
    const poly = this.polygonsCache.find((p) => p.id === hit.polygonId);
    if (!poly) return;

    this.dragState = {
      pointerId,
      type: hit.type,
      polygonId: hit.polygonId,
      vertexIndex: hit.vertexIndex,
      startX: point.x,
      startY: point.y,
      startRotation: poly.rotation ?? 0,
      startScale: poly.scale ?? 1,
      startPoints: poly.points.map((p) => ({ ...p })),
    };
    this.cursor.set(this.canvasService.cursorForHit(hit.type));
    this.redraw();
  }

  private updateHoverCursor(point: Point): void {
    if (this.mode() !== 'select') return;
    const hover = this.canvasService.hitTest(
      point,
      this.polygonsCache,
      this.selectedId(),
    );
    this.cursor.set(
      hover ? this.canvasService.cursorForHit(hover.type) : 'default',
    );
  }

  private applyLocalAndStore(
    id: string,
    changes: PolygonTransformChanges,
  ): void {
    this.polygonsCache = this.polygonsCache.map((p) =>
      p.id === id ? { ...p, ...changes } : p,
    );
    this.redraw();
    this.store.dispatch(updatePolygon({ id, changes }));
  }

  private syncCanvasSize(): void {
    const img = this.imageRef?.nativeElement;
    const canvas = this.canvasRef?.nativeElement;
    if (!img || !canvas) return;
    const rect = img.getBoundingClientRect();
    const width = Math.round(rect.width) || img.clientWidth || img.naturalWidth;
    const height =
      Math.round(rect.height) || img.clientHeight || img.naturalHeight;
    if (!width || !height) return;
    this.canvasService.init(canvas, width, height);
    this.fitPolygonsToCanvas();
    this.redraw();
  }

  private fitPolygonsToCanvas(): void {
    if (!this.canvasService.isReady()) return;

    for (const poly of this.polygonsCache) {
      const fitted = this.canvasService.resizePolygon(poly, poly.scale || 1, 1);
      if (Math.abs(fitted - (poly.scale || 1)) > 1e-4) {
        this.applyLocalAndStore(poly.id, { scale: fitted });
      }
    }
  }

  private redraw(): void {
    if (!this.canvasRef?.nativeElement) return;
    this.canvasService.render(
      this.polygonsCache,
      this.selectedId(),
      this.previewPoint,
    );
  }

  private getCanvasPoint(event: PointerEvent | MouseEvent): Point {
    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / (rect.width || 1);
    const scaleY = canvas.height / (rect.height || 1);
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }
}
