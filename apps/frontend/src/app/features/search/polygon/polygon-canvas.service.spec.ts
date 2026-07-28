import { PolygonCanvasService } from './polygon-canvas.service';
import { PolygonAnnotation } from '../../../shared/models';

describe('PolygonCanvasService', () => {
  let service: PolygonCanvasService;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    service = new PolygonCanvasService();
    canvas = document.createElement('canvas');
    service.init(canvas, 400, 300);
  });

  it('should normalize and denormalize coordinates', () => {
    const normalized = service.normalize({ x: 200, y: 150 });
    expect(normalized).toEqual({ x: 0.5, y: 0.5 });

    const denormalized = service.denormalize(normalized);
    expect(denormalized).toEqual({ x: 200, y: 150 });
  });

  it('should finish drawing with at least 3 points', () => {
    service.startDrawing();
    service.addDrawingPoint({ x: 10, y: 10 });
    service.addDrawingPoint({ x: 50, y: 10 });
    expect(service.finishDrawing()).toBeNull();

    service.startDrawing();
    service.addDrawingPoint({ x: 10, y: 10 });
    service.addDrawingPoint({ x: 50, y: 10 });
    service.addDrawingPoint({ x: 30, y: 40 });
    const points = service.finishDrawing();
    expect(points).toHaveLength(3);
  });

  it('should discard the last point when finishing via double-click', () => {
    service.startDrawing();
    service.addDrawingPoint({ x: 10, y: 10 });
    service.addDrawingPoint({ x: 50, y: 10 });
    service.addDrawingPoint({ x: 30, y: 40 });
    service.addDrawingPoint({ x: 30, y: 41 }); // first click of double-click
    const points = service.finishDrawing({ discardLastPoint: true });
    expect(points).toEqual([
      { x: 10 / 400, y: 10 / 300 },
      { x: 50 / 400, y: 10 / 300 },
      { x: 30 / 400, y: 40 / 300 },
    ]);
  });

  it('should reject collinear points (simple lines) on finish', () => {
    service.startDrawing();
    service.addDrawingPoint({ x: 10, y: 10 });
    service.addDrawingPoint({ x: 50, y: 10 });
    service.addDrawingPoint({ x: 90, y: 10 });
    expect(service.finishDrawing()).toBeNull();
  });

  it('should hit-test polygons using pixel coordinates', () => {
    const polygon: PolygonAnnotation = {
      id: 'p1',
      characterId: 1,
      points: [
        { x: 0.25, y: 0.25 },
        { x: 0.75, y: 0.25 },
        { x: 0.5, y: 0.75 },
      ],
      rotation: 0,
      scale: 1,
    };

    const hit = service.hitTest({ x: 200, y: 140 }, [polygon]);
    expect(hit).toEqual({ type: 'polygon', polygonId: 'p1' });

    const miss = service.hitTest({ x: 10, y: 10 }, [polygon]);
    expect(miss).toBeNull();
  });

  it('should not move a scaled polygon outside the image', () => {
    const polygon: PolygonAnnotation = {
      id: 'p1',
      characterId: 1,
      points: [
        { x: 0.4, y: 0.4 },
        { x: 0.6, y: 0.4 },
        { x: 0.5, y: 0.6 },
      ],
      rotation: 0,
      scale: 2,
    };

    const moved = service.movePolygon(polygon, 500, 500);
    const bounds = (() => {
      const pts = service.transformPoints({ ...polygon, points: moved });
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      return {
        minX: Math.min(...xs),
        maxX: Math.max(...xs),
        minY: Math.min(...ys),
        maxY: Math.max(...ys),
      };
    })();

    expect(bounds.minX).toBeGreaterThanOrEqual(-0.5);
    expect(bounds.minY).toBeGreaterThanOrEqual(-0.5);
    expect(bounds.maxX).toBeLessThanOrEqual(400.5);
    expect(bounds.maxY).toBeLessThanOrEqual(300.5);
  });

  it('should clamp resize so the polygon stays inside the image', () => {
    const polygon: PolygonAnnotation = {
      id: 'p1',
      characterId: 1,
      points: [
        { x: 0.45, y: 0.45 },
        { x: 0.55, y: 0.45 },
        { x: 0.5, y: 0.55 },
      ],
      rotation: 0,
      scale: 1,
    };

    const scale = service.resizePolygon(polygon, 1, 20);
    const pts = service.transformPoints({ ...polygon, scale });
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);

    expect(scale).toBeLessThanOrEqual(3);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(-0.5);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(-0.5);
    expect(Math.max(...xs)).toBeLessThanOrEqual(400.5);
    expect(Math.max(...ys)).toBeLessThanOrEqual(300.5);
  });

  it('should use AABB center as transform origin', () => {
    const polygon: PolygonAnnotation = {
      id: 'p1',
      characterId: 1,
      points: [
        { x: 0.2, y: 0.2 },
        { x: 0.8, y: 0.2 },
        { x: 0.2, y: 0.8 },
      ],
      rotation: 0,
      scale: 1,
    };

    const center = service.getTransformCenter(polygon);
    expect(center.x).toBeCloseTo(200); // (0.2+0.8)/2 * 400
    expect(center.y).toBeCloseTo(150); // (0.2+0.8)/2 * 300
  });

  it('should prefer vertex hit over resize handle on selected polygon', () => {
    const polygon: PolygonAnnotation = {
      id: 'p1',
      characterId: 1,
      points: [
        { x: 0.25, y: 0.25 },
        { x: 0.75, y: 0.25 },
        { x: 0.75, y: 0.75 },
        { x: 0.25, y: 0.75 },
      ],
      rotation: 0,
      scale: 1,
    };

    const hit = service.hitTest({ x: 100, y: 75 }, [polygon], 'p1');
    expect(hit).toEqual({
      type: 'vertex',
      polygonId: 'p1',
      vertexIndex: 0,
    });
  });
});
