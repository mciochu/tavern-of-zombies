import { evacuate, panic, rasterSteps } from '../simulation/unit-rules.ts';
import { nearestVisible, unitPoint } from '../simulation/geometry.ts';
import { BEHAVIOR } from '../scenario/config.ts';
import { neighbors, pass } from '../world/grid.ts';
import { bestDownhill } from '../navigation/flow.ts';
import { pick } from '../core/random.ts';
import type { SpatialIndex } from '../entities/spatial-index.ts';
import type { State, Unit } from '../simulation/types.ts';
export function updateCivilian(
  s: State,
  u: Unit,
  buckets: SpatialIndex,
  field: Int32Array,
  shelters: Set<number>,
) {
  if (shelters.has(u.i)) {
    evacuate(s, u, buckets);
    return;
  }
  const danger = !!nearestVisible(s, buckets, unitPoint(s, u), 'zombie', BEHAVIOR.threatMetres);
  panic(s, u, danger);
  const steps = rasterSteps(s, u);
  for (let step = 0; step < steps; step++) {
    const ns = neighbors(s.g, u.i).filter((i) => pass(s.g, i));
    if (!ns.length) return;
    const good = bestDownhill(u.i, ns, field);
    const safe = u.panic ? ns.filter((i) => !buckets.hasKindNear(i, 'zombie')) : [];
    buckets.move(u, safe.length ? pick(safe, s.random) : (good ?? pick(ns, s.random)));
    if (shelters.has(u.i)) {
      evacuate(s, u, buckets);
      return;
    }
  }
}
