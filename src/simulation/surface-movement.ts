import { infectContacts, evacuate, panic, travelDistance } from './unit-rules.ts';
import { due } from './time.ts';
import { nearestVisible, unitPoint, squaredDistance as distance } from './geometry.ts';
import { BEHAVIOR } from '../scenario/config.ts';
import type { SpatialIndex } from '../entities/spatial-index.ts';
import { SurfaceRoutes } from '../navigation/surface-routes.ts';
import { defensePosition, positionCell } from '../world/surface.ts';
import type { Ground } from '../world/surface.ts';
import type { Point } from '../world/types.ts';
import type { State, Unit, Motion } from './types.ts';
import { polygon } from '../world/polygon.ts';
import { zoneTargets, zoneEntrance } from '../defense/zones.ts';
import { attackNearbyWall } from '../defense/construction.ts';

const turnOptions = [0, 0.52, -0.52, 1.05, -1.05, 1.57, -1.57, Math.PI];
const heading = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0]);

export class SurfaceMovement {
  private readonly ground: Ground;
  private readonly routes: SurfaceRoutes;
  constructor(ground: Ground) {
    this.ground = ground;
    this.routes = new SurfaceRoutes(ground);
  }

  prepare(s: State, buckets: SpatialIndex) {
    const ground = this.ground;
    const metres = ground.metres;
    this.routes.update(s.terrainRevision);
    const civilians = this.routes.field(
      s.units.filter((u) => u.kind === 'civil').map((u) => u.motion!.point),
    );
    let zones = zoneTargets(s),
      zoneRevision = s.terrainRevision;
    const shelters = s.objects
      .filter((o) => o.kind === 'safe')
      .map((o) => defensePosition(s.g, o))
      .filter(
        (p) =>
          !zones.some(({ zone, status }) => status !== 'secured' && polygon(zone.points, ...p)),
      );
    const entrances = zones
      .filter((z) => z.status === 'open')
      .flatMap(({ zone }) => {
        const entrance = zoneEntrance(s, zone);
        return entrance ? [{ zone, ...entrance }] : [];
      });
    const destinations = [...shelters, ...entrances.map((e) => e.outside)];
    const shelterField = destinations.length ? this.routes.field(destinations) : undefined;
    return (unit: Unit) => {
      if (unit.kind !== 'civil' && unit.kind !== 'zombie') return;
      const motion = unit.motion!;
      const from = motion.point;
      unit.previous = unit.i;
      motion.previous = from;
      let desired: number | undefined;
      let goal: Point | undefined;
      if (unit.kind === 'civil') {
        if (zoneRevision !== s.terrainRevision) {
          zoneRevision = s.terrainRevision;
          zones = zoneTargets(s);
        }
        if (
          zones.some(({ zone, status }) => status === 'secured' && polygon(zone.points, ...from)) ||
          shelters.some(
            (shelter) =>
              distance(from, shelter) < (BEHAVIOR.shelterMetres / metres) ** 2 &&
              ground.clear(from, shelter) &&
              !zones.some(
                ({ zone, status }) => status !== 'secured' && polygon(zone.points, ...shelter),
              ),
          )
        ) {
          evacuate(s, unit, buckets);
          return;
        }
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
        infectContacts(s, unit, buckets);
        const near = nearestVisible(s, buckets, from, 'civil', BEHAVIOR.zombie.sightMetres);
        goal = near ? unitPoint(s, near) : this.routes.target(from, civilians);
        attackNearbyWall(s, unit);
      }
      if (goal) desired = heading(from, goal);
      const step = travelDistance(s, unit, ground.movementFactor(from)) / metres;
      this.move(s, unit, motion, buckets, desired, step);
    };
  }

  private move(
    s: State,
    unit: Unit,
    motion: Motion,
    buckets: SpatialIndex,
    desired: number | undefined,
    step: number,
  ) {
    const from = motion.point;
    const wander =
      due(s, BEHAVIOR.wanderPeriodMs, unit.id * 125) > 0 ? (s.random() - 0.5) * 1.6 : 0;
    const angle = desired ?? motion.heading + wander;
    const side = unit.id % 2 ? 1 : -1;
    for (const offset of turnOptions) {
      const theta = angle + offset * side;
      const next: Point = [from[0] + Math.cos(theta) * step, from[1] + Math.sin(theta) * step];
      if (!this.ground.clear(from, next)) continue;
      motion.point = next;
      motion.heading = theta;
      buckets.move(unit, positionCell(s.g, next));
      return;
    }
  }
}
