import { emitVisual } from '../simulation/visual-events.ts';
import { unitPosition } from '../world/surface.ts';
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
    u.kind = 'saved';
    buckets.changedKind(u, 'civil');
    s.saved++;
    emitVisual(s, { kind: 'evacuation', to: unitPosition(s.g, u.i) });
    return;
  }
  const danger = buckets.hasKindNear(u.i, 'zombie');
  u.panic = danger ? BEHAVIOR.civilian.panicTicks : Math.max(0, u.panic - 1);
  const ns = neighbors(s.g, u.i).filter((i) => pass(s.g, i));
  if (!ns.length) return;
  const good = bestDownhill(u.i, ns, field);
  const safe = u.panic ? ns.filter((i) => !buckets.hasKindNear(i, 'zombie')) : [];
  buckets.move(u, safe.length ? pick(safe, s.random) : (good ?? pick(ns, s.random)));
}
