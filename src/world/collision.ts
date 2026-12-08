import { index, pass } from './grid.ts';
import { Terrain } from './types.ts';
import type { Point, World } from './types.ts';

/** Traverse every cell touched by a segment, including both sides of a crossed corner. */
export function raycast(
  world: World,
  start: Point,
  end: Point,
  blockWater = true,
): number | undefined {
  const clear = (i: number) =>
    pass(world, i) || (!blockWater && i >= 0 && world.cells[i] === Terrain.Water);
  if (![...start, ...end].every(Number.isFinite)) return -1;
  let x = Math.floor(start[0]),
    y = Math.floor(start[1]);
  const lastX = Math.floor(end[0]),
    lastY = Math.floor(end[1]);
  if (index(world, lastX, lastY) < 0) return -1;
  const dx = end[0] - start[0],
    dy = end[1] - start[1];
  const sx = Math.sign(dx),
    sy = Math.sign(dy);
  const tx = sx ? 1 / Math.abs(dx) : Infinity;
  const ty = sy ? 1 / Math.abs(dy) : Infinity;
  let nextX = sx ? ((sx > 0 ? x + 1 : x) - start[0]) / dx : Infinity;
  let nextY = sy ? ((sy > 0 ? y + 1 : y) - start[1]) / dy : Infinity;
  for (;;) {
    const i = index(world, x, y);
    if (!clear(i)) return i;
    if (x === lastX && y === lastY) return;
    if (x === lastX) nextX = Infinity;
    if (y === lastY) nextY = Infinity;
    if (nextX === nextY) {
      const horizontal = index(world, x + sx, y);
      const vertical = index(world, x, y + sy);
      if (!clear(horizontal)) return horizontal;
      if (!clear(vertical)) return vertical;
      x += sx;
      y += sy;
      nextX += tx;
      nextY += ty;
    } else if (nextX < nextY) {
      x += sx;
      nextX += tx;
    } else {
      y += sy;
      nextY += ty;
    }
  }
}

export function lineOfSight(world: World, from: Point, to: Point) {
  return raycast(world, from, to) === undefined;
}
