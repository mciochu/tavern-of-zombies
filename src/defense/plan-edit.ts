import type { State, Defense } from '../simulation/types.ts';
import type { CommandError } from '../simulation/commands.ts';
import type { Point } from '../world/types.ts';
import { Terrain } from '../world/types.ts';
import { positionCell, defensePosition } from '../world/surface.ts';
import { TYPES } from '../scenario/config.ts';
import { blocking } from './zones.ts';
export function moveError(
  s: State,
  o: Defense,
  point: Point,
  player: number,
): CommandError | undefined {
  if (s.phase !== 'plan') return 'wrongPhase';
  if (!s.objects.includes(o)) return 'missingObject';
  if ((o.owner ?? 1) !== player) return 'forbidden';
  if (o.zoneId !== undefined) return 'wrongKind';
  if (point.length !== 2 || !point.every((v) => Number.isFinite(v) && v >= 0 && v < s.g.n))
    return 'outsideMap';
  const i = positionCell(s.g, point);
  if (s.ground ? defensePosition(s.g, o).every((v, k) => v === point[k]) : i === o.i)
    return 'rejected';
  if (s.ground) {
    const metres = s.ground.metres,
      r = (blocking(o) ? 2.4 : 1.8) / metres;
    if (!s.ground.room(point, r, new Set([o.id]))) return 'blockedTerrain';
    if (
      s.objects.some(
        (p) =>
          p !== o &&
          Math.hypot(
            ...[defensePosition(s.g, p)[0] - point[0], defensePosition(s.g, p)[1] - point[1]],
          ) <
            4.8 / metres,
      )
    )
      return 'occupied';
    if (
      blocking(o) &&
      s.units.some(
        (u) =>
          u.motion && Math.hypot(u.motion.point[0] - point[0], u.motion.point[1] - point[1]) <= r,
      )
    )
      return 'unitInWay';
  } else {
    const terrain = i === o.i ? o.base : s.g.cells[i];
    if (
      terrain === Terrain.Building ||
      terrain === Terrain.Water ||
      terrain === Terrain.Wall ||
      terrain === Terrain.Barrier
    )
      return 'blockedTerrain';
    if (s.objects.some((p) => p !== o && p.i === i)) return 'occupied';
    if (blocking(o) && s.units.some((u) => u.i === i)) return 'unitInWay';
  }
}
export function moveDefense(s: State, o: Defense, point: Point, player: number) {
  if (moveError(s, o, point, player)) return false;
  const i = positionCell(s.g, point);
  const previous = o.i;
  if (s.ground) {
    o.point = [...point];
    o.base = s.ground.terrain(point);
  } else {
    if (blocking(o)) s.g.cells[o.i] = o.base;
    o.base = s.g.cells[i];
    if (blocking(o)) s.g.cells[i] = Terrain.Wall;
  }
  o.i = i;
  s.ground?.updateWalls(s.objects);
  s.terrainRevision++;
  s.terrainEdits?.set(previous, s.terrainRevision);
  s.terrainEdits?.set(i, s.terrainRevision);
  return true;
}
export function refundPlan(s: State, player: number) {
  if (
    s.phase !== 'plan' ||
    (!s.objects.length && !s.zones?.length) ||
    s.objects.some((o) => (o.owner ?? 1) !== player)
  )
    return false;
  s.terrainRevision++;
  for (const o of s.objects) {
    s.terrainEdits?.set(o.i, s.terrainRevision);
    s.budget += TYPES[o.kind].cost;
    if (!s.ground && blocking(o)) s.g.cells[o.i] = o.base;
  }
  s.objects = [];
  s.zones = undefined;
  s.ground?.updateWalls(s.objects);
  return true;
}
