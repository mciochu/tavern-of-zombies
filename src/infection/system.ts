import { neighbors, pass } from '../world/grid.ts';
import { downhill } from '../navigation/flow.ts';
import { pick } from '../core/random.ts';
import { attackWall } from '../defense/construction.ts';
import type { SpatialIndex } from '../entities/spatial-index.ts';
import type { State, Unit } from '../simulation/types.ts';
export function infect(u: Unit) {
  u.kind = 'zombie';
  u.hp = 2;
  u.panic = 0;
}
export function updateZombie(s: State, u: Unit, buckets: SpatialIndex, field: Int32Array) {
  for (const v of buckets.around(u.i))
    if (v.kind === 'civil' && s.random() < 0.25 * s.scenario.difficulty) infect(v);
  attackWall(s, u, field);
  if (s.tick % 2 !== 0) return;
  const ns = neighbors(s.g, u.i).filter((i) => pass(s.g, i));
  if (ns.length) {
    const good = downhill(u.i, ns, field);
    buckets.move(u, good[0] ?? pick(ns, s.random));
  }
}
