import { pointSegmentDistance2 } from './line.ts';
import { Terrain } from './types.ts';
import type { Point, World } from './types.ts';

export function putRoad(world: World, i: number, bridge: boolean) {
  const base = world.cells[i];
  if (base !== Terrain.Building && base !== Terrain.Barrier && (bridge || base !== Terrain.Water))
    world.cells[i] = Terrain.Road;
}

export function paintRoadLine(
  world: World,
  points: readonly Point[],
  halfWidth: number,
  bridge: boolean,
) {
  // A raster sample represents a square, so the added half diagonal keeps thin paths continuous.
  const radius = halfWidth + Math.SQRT1_2;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i];
    const dx = b[0] - a[0],
      dy = b[1] - a[1];
    const top = Math.max(0, Math.ceil(Math.min(a[1], b[1]) - radius - 0.5));
    const bottom = Math.min(world.n - 1, Math.floor(Math.max(a[1], b[1]) + radius - 0.5));
    for (let y = top; y <= bottom; y++) {
      const centre = y + 0.5;
      const t0 = dy ? (centre - radius - a[1]) / dy : 0;
      const t1 = dy ? (centre + radius - a[1]) / dy : 1;
      const start = a[0] + Math.max(0, Math.min(t0, t1)) * dx;
      const end = a[0] + Math.min(1, Math.max(t0, t1)) * dx;
      const left = Math.max(0, Math.ceil(Math.min(start, end) - radius - 0.5));
      const right = Math.min(world.n - 1, Math.floor(Math.max(start, end) + radius - 0.5));
      for (let x = left; x <= right; x++)
        if (pointSegmentDistance2(x + 0.5, centre, a, b) <= radius * radius)
          putRoad(world, y * world.n + x, bridge);
    }
  }
}
