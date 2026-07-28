import { Injectable } from '@angular/core';
import { Point, PolygonAnnotation } from '../../../shared/models';
import {
  Corner,
  distance,
  getBounds,
  getCornerHandle,
  isValidPolygon,
  pointInPolygon,
  transformPoints,
} from './polygon-geometry';

export interface CanvasDimensions {
  width: number;
  height: number;
}

export interface HitTestResult {
  type: 'polygon' | 'vertex' | 'rotate' | 'resize';
  polygonId: string;
  vertexIndex?: number;
  corner?: Corner;
}

export interface DragSession {
  type: HitTestResult['type'];
  vertexIndex?: number;
  startX: number;
  startY: number;
  startRotation: number;
  startScale: number;
  startPoints: Point[];
}

export type PolygonTransformChanges = Partial<
  Pick<PolygonAnnotation, 'points' | 'rotation' | 'scale'>
>;

const STROKE = '#1976d2';
const FILL = 'rgba(25, 118, 210, 0.2)';
const ACTIVE_STROKE = '#0d47a1';
const HANDLE_RADIUS = 8;

@Injectable()
export class PolygonCanvasService {
  private ctx!: CanvasRenderingContext2D;
  private dims: CanvasDimensions = { width: 0, height: 0 };
  private drawingPoints: Point[] = [];
  private isDrawing = false;

  init(canvas: HTMLCanvasElement, width: number, height: number): void {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    this.dims = { width: w, height: h };
    this.ctx = canvas.getContext('2d')!;
  }

  isReady(): boolean {
    return this.dims.width > 1 && this.dims.height > 1;
  }

  startDrawing(): void {
    this.isDrawing = true;
    this.drawingPoints = [];
  }

  addDrawingPoint(point: Point): void {
    if (!this.isDrawing) return;
    this.drawingPoints.push(this.normalize(point));
  }

  finishDrawing(options?: { discardLastPoint?: boolean }): Point[] | null {
    if (options?.discardLastPoint && this.drawingPoints.length > 0) {
      this.drawingPoints.pop();
    }
    const points = [...this.drawingPoints];
    this.isDrawing = false;
    this.drawingPoints = [];
    return isValidPolygon(points) ? points : null;
  }

  cancelDrawing(): void {
    this.isDrawing = false;
    this.drawingPoints = [];
  }

  isCurrentlyDrawing(): boolean {
    return this.isDrawing;
  }

  getDrawingPointCount(): number {
    return this.drawingPoints.length;
  }

  render(
    polygons: PolygonAnnotation[],
    selectedId: string | null,
    previewPoint?: Point | null,
  ): void {
    if (!this.ctx || !this.dims.width || !this.dims.height) return;
    const { ctx, dims } = this;
    ctx.clearRect(0, 0, dims.width, dims.height);

    for (const polygon of polygons) {
      this.drawPolygon(polygon, polygon.id === selectedId);
    }

    if (this.isDrawing && this.drawingPoints.length > 0) {
      this.drawInProgress(this.drawingPoints, previewPoint ?? null);
    }
  }

  hitTest(
    point: Point,
    polygons: PolygonAnnotation[],
    selectedId: string | null = null,
  ): HitTestResult | null {
    const px = point;

    for (let i = polygons.length - 1; i >= 0; i--) {
      const poly = polygons[i];
      const transformed = this.toScreenPoints(poly);
      if (transformed.length < 3) continue;

      const isSelected = poly.id === selectedId;

      if (isSelected) {
        for (let vi = 0; vi < transformed.length; vi++) {
          if (distance(px, transformed[vi]) <= HANDLE_RADIUS + 2) {
            return { type: 'vertex', polygonId: poly.id, vertexIndex: vi };
          }
        }

        const bounds = getBounds(transformed);
        const rotateHandle = { x: bounds.centerX, y: bounds.minY - 24 };
        if (distance(px, rotateHandle) <= HANDLE_RADIUS + 4) {
          return { type: 'rotate', polygonId: poly.id };
        }

        for (const corner of ['tl', 'tr', 'bl', 'br'] as const) {
          const handle = getCornerHandle(bounds, corner);
          if (distance(px, handle) <= HANDLE_RADIUS + 4) {
            return { type: 'resize', polygonId: poly.id, corner };
          }
        }
      }

      if (pointInPolygon(px, transformed)) {
        return { type: 'polygon', polygonId: poly.id };
      }
    }

    return null;
  }

  movePolygon(polygon: PolygonAnnotation, dx: number, dy: number): Point[] {
    const w = this.dims.width || 1;
    const h = this.dims.height || 1;
    const bounds = getBounds(this.toScreenPoints(polygon));

    let tdx = dx;
    let tdy = dy;

    const width = bounds.maxX - bounds.minX;
    const height = bounds.maxY - bounds.minY;

    if (width >= w) {
      tdx = w / 2 - (bounds.minX + bounds.maxX) / 2;
    } else {
      if (bounds.minX + tdx < 0) tdx = -bounds.minX;
      if (bounds.maxX + tdx > w) tdx = w - bounds.maxX;
    }

    if (height >= h) {
      tdy = h / 2 - (bounds.minY + bounds.maxY) / 2;
    } else {
      if (bounds.minY + tdy < 0) tdy = -bounds.minY;
      if (bounds.maxY + tdy > h) tdy = h - bounds.maxY;
    }

    const ndx = tdx / w;
    const ndy = tdy / h;
    return polygon.points.map((p) => ({ x: p.x + ndx, y: p.y + ndy }));
  }

  moveVertex(polygon: PolygonAnnotation, index: number, point: Point): Point[] {
    const normalized = this.normalize(point);
    return polygon.points.map((p, i) => (i === index ? normalized : { ...p }));
  }

  resizePolygon(
    polygon: PolygonAnnotation,
    baseScale: number,
    scaleFactor: number,
  ): number {
    const w = this.dims.width || 1;
    const h = this.dims.height || 1;
    let scale = Math.max(0.2, Math.min(3, baseScale * scaleFactor));

    const fits = (s: number): boolean => {
      const bounds = getBounds(this.toScreenPoints({ ...polygon, scale: s }));
      return (
        bounds.minX >= -0.5 &&
        bounds.minY >= -0.5 &&
        bounds.maxX <= w + 0.5 &&
        bounds.maxY <= h + 0.5
      );
    };

    if (!fits(scale)) {
      let lo = 0.2;
      let hi = scale;
      for (let i = 0; i < 16; i++) {
        const mid = (lo + hi) / 2;
        if (fits(mid)) lo = mid;
        else hi = mid;
      }
      scale = lo;
    }

    return scale;
  }

  /** Transform origin used by scale/rotate — must match toScreenPoints. */
  getTransformCenter(polygon: PolygonAnnotation): Point {
    const points = polygon.points.map((p) => this.denormalize(p));
    if (points.length === 0) return { x: 0, y: 0 };
    const bounds = getBounds(points);
    return { x: bounds.centerX, y: bounds.centerY };
  }

  /** Compute transform updates for an active drag relative to its start snapshot. */
  applyDrag(drag: DragSession, point: Point): PolygonTransformChanges | null {
    const startPoly: PolygonAnnotation = {
      id: '',
      characterId: 0,
      points: drag.startPoints,
      rotation: drag.startRotation,
      scale: drag.startScale,
    };

    switch (drag.type) {
      case 'polygon':
        return {
          points: this.movePolygon(
            startPoly,
            point.x - drag.startX,
            point.y - drag.startY,
          ),
        };
      case 'vertex': {
        if (drag.vertexIndex === undefined) return null;
        return {
          points: this.moveVertex(startPoly, drag.vertexIndex, point),
        };
      }
      case 'rotate': {
        const center = this.getTransformCenter(startPoly);
        const startAngle = Math.atan2(
          drag.startY - center.y,
          drag.startX - center.x,
        );
        const currentAngle = Math.atan2(point.y - center.y, point.x - center.x);
        const delta = ((currentAngle - startAngle) * 180) / Math.PI;
        return { rotation: drag.startRotation + delta };
      }
      case 'resize': {
        const center = this.getTransformCenter(startPoly);
        const startDist = Math.hypot(
          drag.startX - center.x,
          drag.startY - center.y,
        );
        const currentDist = Math.hypot(point.x - center.x, point.y - center.y);
        return {
          scale: this.resizePolygon(
            startPoly,
            drag.startScale,
            currentDist / (startDist || 1),
          ),
        };
      }
      default:
        return null;
    }
  }

  cursorForHit(type: HitTestResult['type']): string {
    switch (type) {
      case 'rotate':
        return 'grab';
      case 'resize':
        return 'nwse-resize';
      case 'vertex':
        return 'pointer';
      default:
        return 'move';
    }
  }

  normalize(point: Point): Point {
    const w = this.dims.width || 1;
    const h = this.dims.height || 1;
    return {
      x: Math.min(1, Math.max(0, point.x / w)),
      y: Math.min(1, Math.max(0, point.y / h)),
    };
  }

  denormalize(point: Point): Point {
    return { x: point.x * this.dims.width, y: point.y * this.dims.height };
  }

  transformPoints(polygon: PolygonAnnotation): Point[] {
    return this.toScreenPoints(polygon);
  }

  private toScreenPoints(polygon: PolygonAnnotation): Point[] {
    return transformPoints(
      polygon.points.map((p) => this.denormalize(p)),
      polygon.scale || 1,
      polygon.rotation || 0,
    );
  }

  private drawPolygon(polygon: PolygonAnnotation, active: boolean): void {
    const points = this.toScreenPoints(polygon);
    if (points.length < 3) return;

    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
    ctx.closePath();
    ctx.fillStyle = FILL;
    ctx.fill();
    ctx.strokeStyle = active ? ACTIVE_STROKE : STROKE;
    ctx.lineWidth = active ? 3 : 2;
    ctx.stroke();

    if (active) {
      points.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, HANDLE_RADIUS, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.strokeStyle = ACTIVE_STROKE;
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      const bounds = getBounds(points);
      const rotateHandle = { x: bounds.centerX, y: bounds.minY - 24 };
      ctx.beginPath();
      ctx.moveTo(bounds.centerX, bounds.minY);
      ctx.lineTo(rotateHandle.x, rotateHandle.y);
      ctx.strokeStyle = '#ff9800';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rotateHandle.x, rotateHandle.y, HANDLE_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = '#ff9800';
      ctx.fill();

      ctx.fillStyle = ACTIVE_STROKE;
      for (const corner of ['tl', 'tr', 'bl', 'br'] as const) {
        const h = getCornerHandle(bounds, corner);
        ctx.fillRect(h.x - 4, h.y - 4, 8, 8);
      }
    }
  }

  private drawInProgress(points: Point[], preview: Point | null): void {
    const denorm = points.map((p) => this.denormalize(p));
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(denorm[0].x, denorm[0].y);
    denorm.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
    if (preview) ctx.lineTo(preview.x, preview.y);
    ctx.strokeStyle = STROKE;
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    denorm.forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = STROKE;
      ctx.fill();
    });
  }
}
