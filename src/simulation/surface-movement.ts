import { panic, travelDistance } from './unit-rules.ts';
import { due } from './time.ts';
import { nearestVisible, unitPoint, squaredDistance as distance } from './geometry.ts';
import { BEHAVIOR } from '../scenario/config.ts';
import type { SpatialIndex } from '../entities/spatial-index.ts';
import { SurfaceRoutes } from '../navigation/surface-routes.ts';
import { positionCell } from '../world/surface.ts';
import type { Ground } from '../world/surface.ts';
import type { Point } from '../world/types.ts';
import type { State, Unit } from './types.ts';
import { polygon } from '../world/polygon.ts';
import { zoneEntrance } from '../defense/zones.ts';
import type { ProtectionView } from './protection.ts';
import type { MovementIntent } from './movement-intent.ts';

const turnOptions = [0, 0.52, -0.52, 1.05, -1.05, 1.57, -1.57, Math.PI];
const heading = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0]);

export class SurfaceMovement {
  private readonly ground: Ground;
  private readonly routes: SurfaceRoutes;
  constructor(ground: Ground) {
    this.ground = ground;
    this.routes = new SurfaceRoutes(ground);
  }

  get diagnostics() {
    return { ...this.routes.stats };
  }

  prepare(s: State, buckets: SpatialIndex, protection: ProtectionView) {
    const ground = this.ground;
    const metres = ground.metres;
    const zones = protection.zones,
      shelters = protection.points;
    const entrances = zones
      .filter((z) => z.status === 'open')
      .flatMap(({ zone }) => {
        const entrance = zoneEntrance(s, zone);
        return entrance ? [{ zone, ...entrance }] : [];
      });
    // Geometry-derived entrances are anchored at physical coordinates even
    // when the entire enclosure fits between two coarse nodes.
    this.routes.update(
      s.terrainRevision,
      s.objects,
      (s.zones ?? []).flatMap<Point[]>((zone) => {
        const entrance = zoneEntrance(s, zone);
        return entrance
          ? [[entrance.outside, entrance.point, entrance.inside, zone.target]]
          : [[zone.target]];
      }),
    );
    const civilians = this.routes.field(
      s.units.filter((u) => u.kind === 'civil').map((u) => u.motion!.point),
      'civil',
    );
    const destinations = [...shelters, ...entrances.map((e) => e.outside)];
    const shelterField = destinations.length
      ? this.routes.field(destinations, 'shelter')
      : undefined;
    return (unit: Unit): MovementIntent | undefined => {
      if (unit.kind !== 'civil' && unit.kind !== 'zombie') return;
      const motion = unit.motion!;
      const from = motion.point;
      let desired: number | undefined;
      let goal: Point | undefined;
      if (unit.kind === 'civil') {
        if (protection.eligible(unit)) return;
        const threat = nearestVisible(s, buckets, from, 'zombie', BEHAVIOR.threatMetres);
        if (threat) {
          panic(s, unit, true);
          desired = heading(unitPoint(s, threat), from);
        } else {
          panic(s, unit, false);
          const inside = entrances.find((e) => polygon(e.zone.points, ...from));
          if (inside) {
            if (distance(from, inside.zone.target) < (2 / metres) ** 2) return;
            goal = ground.clear(from, inside.zone.target) ? inside.zone.target : undefined;
          } else {
            const entrance = entrances.find(
              (e) => distance(from, e.outside) < (12 / metres) ** 2 && ground.clear(from, e.inside),
            );
            if (entrance) goal = entrance.inside;
            else if (shelterField)
              goal =
                destinations.find(
                  (p) => distance(from, p) < (24 / metres) ** 2 && ground.clear(from, p),
                ) ?? this.routes.target(from, shelterField);
          }
        }
      } else {
        const near = nearestVisible(s, buckets, from, 'civil', BEHAVIOR.zombie.sightMetres);
        goal = near ? unitPoint(s, near) : this.routes.target(from, civilians);
      }
      if (goal) desired = heading(from, goal);
      const nominal = travelDistance(s, unit, ground.movementFactor(from)) / metres;
      const step =
        goal && this.routes.stats.portalNodes
          ? Math.min(nominal, Math.sqrt(distance(from, goal)))
          : nominal;
      if (step <= 1e-10) return;
      return this.planMove(s, unit, desired, step);
    };
  }

  private planMove(
    s: State,
    unit: Unit,
    desired: number | undefined,
    step: number,
  ): MovementIntent | undefined {
    const motion = unit.motion!;
    const from = motion.point;
    const wander =
      due(s, BEHAVIOR.wanderPeriodMs, unit.id * 125) > 0 ? (s.random() - 0.5) * 1.6 : 0;
    const angle = desired ?? motion.heading + wander;
    const side = unit.id % 2 ? 1 : -1;
    for (const offset of turnOptions) {
      const theta = angle + offset * side;
      const next: Point = [from[0] + Math.cos(theta) * step, from[1] + Math.sin(theta) * step];
      if (!this.ground.clear(from, next)) continue;
      return { unit, cell: positionCell(s.g, next), point: next, heading: theta };
    }
  }
}
