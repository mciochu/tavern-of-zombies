import { due } from './time.ts';
import { BEHAVIOR } from '../scenario/config.ts';
import { combat } from '../combat/system.ts';
import { updateCivilian } from '../civilians/system.ts';
import { updateZombie } from '../infection/system.ts';
import { flow } from '../navigation/flow.ts';
import { SpatialIndex } from '../entities/spatial-index.ts';
import type { SurfaceMovement } from './surface-movement.ts';
import type { State } from './types.ts';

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
  const shelters = new Set(state.objects.filter((o) => o.kind === 'safe').map((o) => o.i));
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
  const move = surface?.prepare(state, buckets);
  measure?.('navigation');
  combat(state, buckets);
  measure?.('combat');
  for (const unit of state.units) {
    unit.previous = unit.i;
    if (move) move(unit);
    else if (unit.kind === 'zombie') updateZombie(state, unit, buckets, navigation!.civilians);
    else if (unit.kind === 'civil')
      updateCivilian(state, unit, buckets, navigation!.shelters, shelters);
  }
  measure?.('aiMovement');
  return { navigation, queries: buckets.queries };
}
