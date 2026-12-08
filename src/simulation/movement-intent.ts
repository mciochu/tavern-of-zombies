import type { State, Unit } from './types.ts';
import type { Point } from '../world/types.ts';
import type { SpatialIndex } from '../entities/spatial-index.ts';
import { positionCell } from '../world/surface.ts';
export type MovementIntent = { unit: Unit; cell: number; point?: Point; heading?: number };
export function applyMovement(s: State, buckets: SpatialIndex, intent: MovementIntent) {
  const { unit, cell, point, heading } = intent;
  if (point && unit.motion) {
    unit.motion.point = point;
    unit.motion.heading = heading!;
  }
  buckets.move(unit, point ? positionCell(s.g, point) : cell);
}
