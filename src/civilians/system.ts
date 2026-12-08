import { panic, rasterSteps } from '../simulation/unit-rules.ts';
import { nearestVisible, unitPoint } from '../simulation/geometry.ts';
import { BEHAVIOR } from '../scenario/config.ts';
import { neighbors, pass } from '../world/grid.ts';
import { bestDownhill } from '../navigation/flow.ts';
import { pick } from '../core/random.ts';
import type { SpatialIndex } from '../entities/spatial-index.ts';
import type { State, Unit } from '../simulation/types.ts';
import type { MovementIntent } from '../simulation/movement-intent.ts';
export function planCivilian(
  s: State,
  u: Unit,
  buckets: SpatialIndex,
  field: Int32Array,
  shelters: Set<number>,
): MovementIntent | undefined {
  if (shelters.has(u.i)) return;
  panic(s, u, !!nearestVisible(s, buckets, unitPoint(s, u), 'zombie', BEHAVIOR.threatMetres));
  const steps = rasterSteps(s, u);
  let cell = u.i;
  for (let step = 0; step < steps; step++) {
    const ns = neighbors(s.g, cell).filter((i) => pass(s.g, i));
    if (!ns.length) break;
    const good = bestDownhill(cell, ns, field),
      safe = u.panic ? ns.filter((i) => !buckets.hasKindNear(i, 'zombie')) : [];
    cell = safe.length ? pick(safe, s.random) : (good ?? pick(ns, s.random));
    if (shelters.has(cell)) break;
  }
  if (cell !== u.i) return { unit: u, cell };
}
