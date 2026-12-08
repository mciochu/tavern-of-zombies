import { BEHAVIOR } from '../scenario/config.ts';
import { zoneTargets } from '../defense/zones.ts';
import { defensePosition } from '../world/surface.ts';
import { polygon, polygonArea } from '../world/polygon.ts';
import { squaredDistance, unitPoint, metresPerCell } from './geometry.ts';
import { emitVisual } from './visual-events.ts';
import type { State, Unit, Protection, SafeZone } from './types.ts';
export function zoneCapacity(s: State, z: SafeZone) {
  return Math.max(
    1,
    Math.floor(
      (polygonArea(z.points) * metresPerCell(s) ** 2) / BEHAVIOR.zoneSquareMetresPerPerson,
    ),
  );
}
// Protected people stay at their real positions and remain contact targets.
// A fresh allocation is derived from the same world state for each phase.
export function protectionView(s: State) {
  const zones = zoneTargets(s),
    ground = s.ground;
  const shelters = s.objects
    .filter((o) => o.kind === 'safe')
    .map((o) => ({ o, point: defensePosition(s.g, o) }))
    .filter(
      ({ point }) =>
        !ground ||
        !zones.some(({ zone, status }) => status !== 'secured' && polygon(zone.points, ...point)),
    );
  const sites = [
    ...zones
      .filter((z) => z.status === 'secured')
      .map(({ zone }) => ({
        kind: 'zone' as const,
        id: zone.id,
        capacity: zoneCapacity(s, zone),
        contains: (u: Unit) => polygon(zone.points, ...unitPoint(s, u)),
      })),
    ...shelters.map(({ o, point }) => ({
      kind: 'shelter' as const,
      id: o.id,
      capacity: BEHAVIOR.shelterCapacity,
      contains: (u: Unit) =>
        ground
          ? squaredDistance(unitPoint(s, u), point) <
              (BEHAVIOR.shelterMetres / ground.metres) ** 2 && ground.clear(unitPoint(s, u), point)
          : u.i === o.i,
    })),
  ];
  const allocations = new Map<number, Protection>(),
    used = new Map<string, number>();
  const key = (p: Protection) => p.kind + ':' + p.id;
  function assign(u: Unit, site: (typeof sites)[number]) {
    const k = key(site),
      count = used.get(k) ?? 0;
    if (count >= site.capacity || !site.contains(u)) return false;
    allocations.set(u.id, { kind: site.kind, id: site.id });
    used.set(k, count + 1);
    return true;
  }
  // Incumbents keep their allocation if it is still legal; then stable IDs.
  if (sites.length) {
    for (const u of s.units)
      if (u.kind === 'civil' && u.protection) {
        const site = sites.find((p) => p.kind === u.protection!.kind && p.id === u.protection!.id);
        if (site) assign(u, site);
      }
    for (const u of s.units)
      if (u.kind === 'civil' && !allocations.has(u.id))
        for (const site of sites) if (assign(u, site)) break;
  }
  const free = (p: Protection) => {
    const site = sites.find((x) => x.kind === p.kind && x.id === p.id);
    return !!site && (used.get(key(p)) ?? 0) < site.capacity;
  };
  const destinations = shelters.filter(({ o }) => free({ kind: 'shelter', id: o.id }));
  return {
    zones,
    allocations,
    cells: new Set(destinations.map(({ o }) => o.i)),
    points: destinations.map(({ point }) => point),
    eligible: (u: Unit) => u.kind === 'civil' && allocations.has(u.id),
  };
}
export type ProtectionView = ReturnType<typeof protectionView>;
export function resolveProtection(s: State) {
  const view = protectionView(s);
  for (const u of s.units) {
    const next = view.allocations.get(u.id);
    if (next) {
      if (!u.protection) emitVisual(s, { kind: 'protection', to: [...unitPoint(s, u)] });
      u.protection = next;
      u.panic = 0;
    } else delete u.protection;
  }
}
