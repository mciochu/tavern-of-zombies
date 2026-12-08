import { terrainMovementFactor } from '../world/surface.ts';
import { BEHAVIOR } from '../scenario/config.ts';
import type { State, Unit } from './types.ts';
import type { SpatialIndex } from '../entities/spatial-index.ts';
import { durationTicks, intervalProbability } from './time.ts';
import {
  unitPoint,
  contactRange,
  reachableLine,
  squaredDistance,
  DEMO_CELL_METRES,
} from './geometry.ts';
import { emitVisual } from './visual-events.ts';
export function infect(u: Unit) {
  delete u.protection;
  u.kind = 'zombie';
  u.hp = BEHAVIOR.zombie.health;
  u.panic = 0;
  if (u.travelMetres !== undefined) u.travelMetres = 0;
}
export function tryInfect(s: State, u: Unit, buckets: SpatialIndex) {
  if (u.kind !== 'civil') return false;
  if (
    s.random() >=
    intervalProbability(
      BEHAVIOR.zombie.infectionChance * s.scenario.difficulty,
      s.scenario.tickMs,
      BEHAVIOR.zombie.infectionReferenceMs,
    )
  )
    return false;
  infect(u);
  buckets.changedKind(u, 'civil');
  emitVisual(s, { kind: 'infection', to: [...unitPoint(s, u)] });
  return true;
}
export function panic(s: State, u: Unit, danger: boolean) {
  u.panic = danger
    ? durationTicks(BEHAVIOR.civilian.panicMs, s.scenario.tickMs)
    : Math.max(0, u.panic - 1);
}
export function evacuate(s: State, u: Unit, buckets: SpatialIndex) {
  if (u.kind !== 'civil') return false;
  delete u.protection;
  u.kind = 'saved';
  buckets.changedKind(u, 'civil');
  s.saved++;
  emitVisual(s, { kind: 'evacuation', to: [...unitPoint(s, u)] });
  return true;
}
export function damageZombie(s: State, u: Unit, buckets: SpatialIndex, damage: number) {
  if (u.kind !== 'zombie' || u.hp <= 0) return false;
  u.hp -= damage;
  if (u.hp <= 0) {
    delete u.protection;
    u.kind = 'dead';
    buckets.changedKind(u, 'zombie');
    s.dead++;
  }
  return true;
}

export function infectContacts(s: State, zombie: Unit, buckets: SpatialIndex) {
  const from = unitPoint(s, zombie),
    range = contactRange(s, BEHAVIOR.zombie.contactMetres);
  for (const target of buckets.kindInBox(
    'civil',
    from[0] - range,
    from[1] - range,
    from[0] + range,
    from[1] + range,
  )) {
    const to = unitPoint(s, target);
    if (squaredDistance(from, to) <= range * range && reachableLine(s, from, to))
      tryInfect(s, target, buckets);
  }
}
export function speedMps(u: Unit) {
  return u.kind === 'zombie'
    ? BEHAVIOR.zombie.speedMps
    : u.panic
      ? BEHAVIOR.panicSpeedMps
      : BEHAVIOR.civilianSpeedMps;
}
export function travelDistance(s: State, u: Unit, multiplier = 1) {
  return ((speedMps(u) * s.scenario.tickMs) / 1000) * multiplier;
}
export function rasterSteps(s: State, u: Unit) {
  const distance =
    (u.travelMetres ?? 0) + travelDistance(s, u, terrainMovementFactor(s.g.cells[u.i]));
  const steps = Math.floor((distance + 1e-10) / DEMO_CELL_METRES);
  u.travelMetres = Math.max(0, distance - steps * DEMO_CELL_METRES);
  return steps;
}
