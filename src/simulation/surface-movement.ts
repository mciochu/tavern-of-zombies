import { emitVisual } from './visual-events.ts';
import { BEHAVIOR, TYPES } from '../scenario/config.ts';
import { SpatialIndex } from '../entities/spatial-index.ts';
import { SurfaceRoutes } from '../navigation/surface-routes.ts';
import { defensePosition, positionCell } from '../world/surface.ts';
import type { Ground } from '../world/surface.ts';
import type { Point } from '../world/types.ts';
import type { State, Unit, Motion } from './types.ts';
import { infect } from '../infection/system.ts';
import { polygon } from '../world/polygon.ts';
import { zoneTargets, blocking, zoneEntrance } from '../defense/zones.ts';
import { destroyWall } from '../defense/construction.ts';

const turnOptions = [0, 0.52, -0.52, 1.05, -1.05, 1.57, -1.57, Math.PI];
const distance = (a: Point, b: Point) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
const heading = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0]);

export class SurfaceMovement {
  private readonly ground: Ground;
  private readonly routes: SurfaceRoutes;
  constructor(ground: Ground) {
    this.ground = ground;
    this.routes = new SurfaceRoutes(ground);
  }

  step(s: State, buckets: SpatialIndex, measure?: (name: string) => void) {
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
    measure?.('navigation');
    this.combat(s, buckets);
    measure?.('combat');
    for (const unit of s.units) {
      if (unit.kind !== 'civil' && unit.kind !== 'zombie') continue;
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
              distance(from, shelter) < (2.4 / metres) ** 2 &&
              ground.clear(from, shelter) &&
              !zones.some(
                ({ zone, status }) => status !== 'secured' && polygon(zone.points, ...shelter),
              ),
          )
        ) {
          unit.kind = 'saved';
          buckets.changedKind(unit, 'civil');
          s.saved++;
          emitVisual(s, { kind: 'evacuation', to: [...from] });
          continue;
        }
        const threat = this.closest(buckets, from, 14 / metres, 'zombie');
        if (threat && ground.clear(from, threat)) {
          unit.panic = BEHAVIOR.civilian.panicTicks;
          desired = heading(threat, from);
        } else {
          unit.panic = Math.max(0, unit.panic - 1);
          const inside = entrances.find((e) => polygon(e.zone.points, ...from));
          if (inside) {
            if (distance(from, inside.zone.target) < (2 / metres) ** 2) continue;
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
        const contact = 4.5 / metres;
        const people = buckets.kindInBox(
          'civil',
          from[0] - contact,
          from[1] - contact,
          from[0] + contact,
          from[1] + contact,
        );
        for (const target of people) {
          if (
            distance(from, target.motion!.point) > contact * contact ||
            !ground.clear(from, target.motion!.point)
          )
            continue;
          if (s.random() < BEHAVIOR.zombie.infectionChance * s.scenario.difficulty) {
            infect(target);
            emitVisual(s, { kind: 'infection', to: [...target.motion!.point] });
            buckets.changedKind(target, 'civil');
          }
        }
        const near = this.closest(buckets, from, 20 / metres, 'civil');
        if (near && ground.clear(from, near)) goal = near;
        else goal = this.routes.target(from, civilians);
        const wall = s.objects.find(
          (o) =>
            blocking(o) &&
            distance(from, defensePosition(s.g, o)) < (4.2 / metres) ** 2 &&
            ground.clear(from, defensePosition(s.g, o), false),
        );
        if (wall && (s.tick + unit.id) % BEHAVIOR.zombie.moveEvery === 0 && --wall.hp <= 0)
          destroyWall(s, wall);
      }
      if (goal) desired = heading(from, goal);
      const velocity = unit.kind === 'zombie' ? 5 : unit.panic ? 9 : 7;
      const multiplier = ground.movementFactor(from);
      const step = ((velocity * s.scenario.tickMs) / 1000 / metres) * multiplier;
      this.move(s, unit, motion, buckets, desired, step);
    }
    measure?.('aiMovement');
  }

  private closest(buckets: SpatialIndex, from: Point, range: number, kind: 'civil' | 'zombie') {
    const options = buckets.kindInBox(
      kind,
      from[0] - range,
      from[1] - range,
      from[0] + range,
      from[1] + range,
    );
    let best = range * range;
    let result: Point | undefined;
    for (const unit of options) {
      const point = unit.motion!.point;
      const d = distance(from, point);
      if (d < best) {
        best = d;
        result = point;
      }
    }
    return result;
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
    const wander = (s.tick + unit.id) % 8 === 0 ? (s.random() - 0.5) * 1.6 : 0;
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

  private combat(s: State, buckets: SpatialIndex) {
    for (const object of s.objects) {
      const spec = TYPES[object.kind];
      if (!spec.damage || !spec.rate || !spec.range || s.tick % spec.rate) continue;
      const from = defensePosition(s.g, object);
      const range = (spec.range * 6) / this.ground.metres;
      let target: Unit | undefined;
      let nearest = range * range;
      for (const unit of buckets.kindInBox(
        'zombie',
        from[0] - range,
        from[1] - range,
        from[0] + range,
        from[1] + range,
      )) {
        if (unit.hp <= 0) continue;
        const to = unit.motion!.point;
        const d = distance(from, to);
        if (d > nearest || !this.ground.lineOfSight(from, to)) continue;
        target = unit;
        nearest = d;
      }
      if (target) emitVisual(s, { kind: 'shot', from: [...from], to: [...target.motion!.point] });
      if (target && (target.hp -= spec.damage) <= 0) {
        target.kind = 'dead';
        buckets.changedKind(target, 'zombie');
        s.dead++;
      }
    }
  }
}
