import { due } from './time.ts';
import { BEHAVIOR } from '../scenario/config.ts';
import { combat } from '../combat/system.ts';
import { planCivilian } from '../civilians/system.ts';
import { planZombie } from '../infection/system.ts';
import { flow } from '../navigation/flow.ts';
import { SpatialIndex } from '../entities/spatial-index.ts';
import type { SurfaceMovement } from './surface-movement.ts';
import type { State } from './types.ts';
import { protectionView, resolveProtection } from './protection.ts';
import { applyMovement } from './movement-intent.ts';
import type { MovementIntent } from './movement-intent.ts';
import { infectContacts } from './unit-rules.ts';
import { attackNearbyWall } from '../defense/construction.ts';

export interface NavigationState {
  civilians: Int32Array;
  shelters: Int32Array;
  revision: number;
}
export type Metric = (system: string, milliseconds: number) => void;

export function systems(
  state: State,
  cached: NavigationState | undefined,
  metric?: Metric,
  surface?: SurfaceMovement,
) {
  let started = 0;
  const measure = metric
    ? (name: string) => {
        const now = performance.now();
        metric(name, now - started);
        started = now;
      }
    : undefined;
  if (metric) started = performance.now();
  const buckets = new SpatialIndex(state.g, state.units);
  measure?.('spatial');
  const protection = protectionView(state);
  const shelters = protection.cells;
  const navigation = surface
    ? undefined
    : !cached ||
        state.tick === 1 ||
        due(state, BEHAVIOR.flowPeriodMs, BEHAVIOR.flowPeriodMs - 125) > 0 ||
        cached.revision !== state.terrainRevision
      ? {
          civilians: flow(
            state.g,
            state.units.filter((u) => u.kind === 'civil').map((u) => u.i),
          ),
          shelters: flow(state.g, [...shelters]),
          revision: state.terrainRevision,
        }
      : cached;
  const move = surface?.prepare(state, buckets, protection);
  measure?.('navigation');
  // Every decision reads start-of-tick positions. Only per-unit private
  // planning data (panic and raster distance credit) may change here.
  const intents: MovementIntent[] = [];
  for (const unit of state.units) {
    unit.previous = unit.i;
    if (unit.motion) unit.motion.previous = unit.motion.point;
    const intent = protection.eligible(unit)
      ? undefined
      : move
        ? move(unit)
        : unit.kind === 'zombie'
          ? planZombie(state, unit, navigation!.civilians)
          : unit.kind === 'civil'
            ? planCivilian(state, unit, buckets, navigation!.shelters, shelters)
            : undefined;
    if (intent) intents.push(intent);
  }
  measure?.('decisions');
  for (const intent of intents) applyMovement(state, buckets, intent);
  measure?.('movement');
  // Explicit priority: live defenders fire after movement, then surviving
  // zombies damage walls, then contacts, then final safety classification.
  combat(state, buckets);
  measure?.('combat');
  const attackers = state.units.filter((u) => u.kind === 'zombie');
  for (const u of attackers) attackNearbyWall(state, u);
  measure?.('wallDamage');
  // The list is frozen before contact resolution. New infections can only
  // become a source on the next tick, regardless of their array position.
  for (const u of attackers) infectContacts(state, u, buckets);
  measure?.('infection');
  resolveProtection(state);
  measure?.('protection');
  return { navigation, queries: buckets.queries };
}
