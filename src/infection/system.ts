import { emitVisual } from '../simulation/visual-events.ts';
import { unitPosition } from '../world/surface.ts';
import { BEHAVIOR } from '../scenario/config.ts';
import { neighbors, pass } from '../world/grid.ts';
import { bestDownhill } from '../navigation/flow.ts';
import { pick } from '../core/random.ts';
import { attackWall } from '../defense/construction.ts';
import type { SpatialIndex } from '../entities/spatial-index.ts';
import type { State, Unit } from '../simulation/types.ts';
export function infect(u: Unit) {
  u.kind = 'zombie';
  u.hp = BEHAVIOR.zombie.health;
  u.panic = 0;
}
export function updateZombie(s: State, u: Unit, buckets: SpatialIndex, field: Int32Array) {
  buckets.forEachCivilianNear(u.i, (v) => {
    if (s.random() < BEHAVIOR.zombie.infectionChance * s.scenario.difficulty) {
      infect(v);
      emitVisual(s, { kind: 'infection', to: unitPosition(s.g, v.i) });
      buckets.changedKind(v, 'civil');
    }
  });
  attackWall(s, u, field);
  if (s.tick % BEHAVIOR.zombie.moveEvery !== 0) return;
  const ns = neighbors(s.g, u.i).filter((i) => pass(s.g, i));
  if (ns.length) {
    const good = bestDownhill(u.i, ns, field);
    buckets.move(u, good ?? pick(ns, s.random));
  }
}
