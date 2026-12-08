import type { State, Unit } from './types.ts';
import { unitPosition } from '../world/surface.ts';
import type { Point } from '../world/types.ts';
import { raycast } from '../world/collision.ts';
export const DEMO_CELL_METRES = 6;
export const metresPerCell = (s: Pick<State, 'ground'>) => s.ground?.metres ?? DEMO_CELL_METRES;
export const unitPoint = (s: State, u: Unit): Point => u.motion?.point ?? unitPosition(s.g, u.i);
export const squaredDistance = (a: Point, b: Point) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
export const visible = (s: State, a: Point, b: Point) =>
  s.ground ? s.ground.lineOfSight(a, b) : raycast(s.g, a, b, false) === undefined;

export function reachableLine(s: State, a: Point, b: Point) {
  return s.ground ? s.ground.clear(a, b) : raycast(s.g, a, b) === undefined;
}
// A six-metre demo cell cannot represent a 4.5 m separation. Contact
// uses one cell of tolerance there, not a fictional continuous position.
export function contactRange(s: State, metres: number) {
  return s.ground ? metres / s.ground.metres : Math.max(1, metres / DEMO_CELL_METRES);
}
export function nearestVisible(
  s: State,
  buckets: import('../entities/spatial-index.ts').SpatialIndex,
  from: Point,
  kind: 'civil' | 'zombie',
  metres: number,
) {
  const range = metres / metresPerCell(s);
  let target: Unit | undefined,
    best = range * range;
  for (const u of buckets.kindInBox(
    kind,
    from[0] - range,
    from[1] - range,
    from[0] + range,
    from[1] + range,
  )) {
    const point = unitPoint(s, u),
      d = squaredDistance(from, point);
    if (d > best || (d === best && target && u.id >= target.id) || !reachableLine(s, from, point))
      continue;
    best = d;
    target = u;
  }
  return target;
}
