import { neighbors, pass } from '../world/grid.ts';
import { downhill } from '../navigation/flow.ts';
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
    u.kind = 'saved';
    s.saved++;
    return;
  }
  const danger = buckets.around(u.i).some((v) => v.kind === 'zombie');
  u.panic = danger ? 6 : Math.max(0, u.panic - 1);
  const ns = neighbors(s.g, u.i).filter((i) => pass(s.g, i));
  if (!ns.length) return;
  const good = downhill(u.i, ns, field);
  const safe = u.panic ? ns.filter((i) => !buckets.around(i).some((v) => v.kind === 'zombie')) : [];
  buckets.move(u, safe.length ? pick(safe, s.random) : (good[0] ?? pick(ns, s.random)));
}
