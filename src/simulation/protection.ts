import { BEHAVIOR } from '../scenario/config.ts';
import { zoneTargets } from '../defense/zones.ts';
import { defensePosition } from '../world/surface.ts';
import { polygon } from '../world/polygon.ts';
import { squaredDistance, unitPoint } from './geometry.ts';
import { evacuate } from './unit-rules.ts';
import type { State, Unit } from './types.ts';
import type { SpatialIndex } from '../entities/spatial-index.ts';

// A read-only view of current safety. Rebuild after contacts and damage,
// never reuse the planning-phase view for the final rescue decision.
export function protectionView(s: State) {
  const zones = zoneTargets(s);
  const shelters = s.objects.filter((o) => o.kind === 'safe');
  const cells = new Set(shelters.map((o) => o.i));
  const points = s.ground
    ? shelters
        .map((o) => defensePosition(s.g, o))
        .filter(
          (p) =>
            !zones.some(({ zone, status }) => status !== 'secured' && polygon(zone.points, ...p)),
        )
    : [];
  const secured = zones.filter((z) => z.status === 'secured');
  return {
    zones,
    cells,
    points,
    eligible(u: Unit) {
      if (u.kind !== 'civil') return false;
      const ground = s.ground;
      if (!ground) return cells.has(u.i);
      const from = unitPoint(s, u);
      return (
        secured.some(({ zone }) => polygon(zone.points, ...from)) ||
        points.some(
          (p) =>
            squaredDistance(from, p) < (BEHAVIOR.shelterMetres / ground.metres) ** 2 &&
            ground.clear(from, p),
        )
      );
    },
  };
}
export type ProtectionView = ReturnType<typeof protectionView>;
export function resolveProtection(s: State, buckets: SpatialIndex) {
  const view = protectionView(s);
  for (const u of s.units) if (view.eligible(u)) evacuate(s, u, buckets);
}
