import { infectContacts, rasterSteps } from '../simulation/unit-rules.ts';
import { neighbors, pass } from '../world/grid.ts';
import { bestDownhill } from '../navigation/flow.ts';
import { pick } from '../core/random.ts';
import { attackNearbyWall } from '../defense/construction.ts';
import type { SpatialIndex } from '../entities/spatial-index.ts';
import type { State, Unit } from '../simulation/types.ts';
export { infect } from '../simulation/unit-rules.ts';
export function updateZombie(s: State, u: Unit, buckets: SpatialIndex, field: Int32Array) {
  infectContacts(s, u, buckets);
  attackNearbyWall(s, u);
  const steps = rasterSteps(s, u);
  for (let i = 0; i < steps; i++) {
    const ns = neighbors(s.g, u.i).filter((i) => pass(s.g, i));
    if (ns.length) {
      const good = bestDownhill(u.i, ns, field);
      buckets.move(u, good ?? pick(ns, s.random));
    }
  }
}
