import { Point } from '../../../shared/models';

export interface Bounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  centerX: number;
  centerY: number;
}

export type Corner = 'tl' | 'tr' | 'bl' | 'br';

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function getBounds(points: Point[]): Bounds {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return {
    minX,
    maxX,
    minY,
    maxY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

export function getCornerHandle(bounds: Bounds, corner: Corner): Point {
  switch (corner) {
    case 'tl':
      return { x: bounds.minX, y: bounds.minY };
    case 'tr':
      return { x: bounds.maxX, y: bounds.minY };
    case 'bl':
      return { x: bounds.minX, y: bounds.maxY };
    case 'br':
      return { x: bounds.maxX, y: bounds.maxY };
  }
}

export function transformPoints(
  points: Point[],
  scale: number,
  rotationDegrees: number,
): Point[] {
  if (points.length === 0) return points;

  const bounds = getBounds(points);
  const cx = bounds.centerX;
  const cy = bounds.centerY;
  const rad = (rotationDegrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  return points.map((p) => {
    const sx = cx + (p.x - cx) * scale;
    const sy = cy + (p.y - cy) * scale;
    return {
      x: cx + (sx - cx) * cos - (sy - cy) * sin,
      y: cy + (sx - cx) * sin + (sy - cy) * cos,
    };
  });
}

export function pointInPolygon(point: Point, polygon: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi + Number.EPSILON) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function polygonArea(points: Point[]): number {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    sum += points[j].x * points[i].y - points[i].x * points[j].y;
  }
  return Math.abs(sum) / 2;
}

export function isValidPolygon(points: Point[], minArea = 1e-8): boolean {
  return points.length >= 3 && polygonArea(points) >= minArea;
}
