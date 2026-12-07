import { emitVisual } from '../simulation/visual-events.ts';
import { pass, neighbors } from '../world/grid.ts';
import { defensePosition } from '../world/surface.ts';
import type { Point } from '../world/types.ts';
import { Terrain } from '../world/types.ts';
import { TYPES } from '../scenario/config.ts';
import type { Defense, DefenseKind, State, Unit } from '../simulation/types.ts';
function recordEdit(state: State, cell: number) {
  state.terrainRevision++;
  state.terrainEdits?.set(cell, state.terrainRevision);
}
export function place(s: State, kind: DefenseKind, i: number): boolean {
  const t = TYPES[kind];
  if (
    s.phase !== 'plan' ||
    !t ||
    !pass(s.g, i) ||
    s.budget < t.cost ||
    s.objects.some((o) => o.i === i)
  )
    return false;
  // Never trap an agent on a new blocked cell.
  if (kind === 'wall' && s.units.some((u) => u.i === i)) {
    const target = neighbors(s.g, i).find((j) => pass(s.g, j));
    if (target === undefined) return false;
    for (const u of s.units) if (u.i === i) u.i = u.previous = target;
  }
  s.budget -= t.cost;
  s.objects.push({ kind, i, hp: t.hp ?? 0, base: s.g.cells[i] });
  if (kind === 'gate') s.objects.at(-1)!.open = true;
  if (kind === 'wall') {
    s.g.cells[i] = Terrain.Wall;
    recordEdit(s, i);
  }
  return true;
}
export function remove(s: State, i: number): boolean {
  if (s.phase !== 'plan') return false;
  const k = s.objects.findIndex((o) => o.i === i);
  if (k < 0) return false;
  const [o] = s.objects.splice(k, 1);
  if (o.kind === 'wall' || (o.kind === 'gate' && o.open === false)) {
    s.g.cells[i] = o.base;
    recordEdit(s, i);
  }
  s.budget += TYPES[o.kind].cost;
  return true;
}
function distance(a: Point, b: Point) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
export function findAt(s: State, point: Point): Defense | undefined {
  if (!s.ground) return;
  let smallest = 6 / s.ground.metres;
  let best: Defense | undefined;
  for (const object of s.objects) {
    const gap = distance(defensePosition(s.g, object), point);
    if (gap <= smallest) {
      smallest = gap;
      best = object;
    }
  }
  return best;
}
export function canPlaceSurface(s: State, kind: DefenseKind, point: Point): boolean {
  const ground = s.ground;
  const spec = TYPES[kind];
  if (!ground || !spec || s.phase !== 'plan' || s.budget < spec.cost) return false;
  const radius = (kind === 'wall' ? 2.4 : 1.8) / ground.metres;
  if (!ground.room(point, radius)) return false;
  if (
    s.objects.some((object) => distance(point, defensePosition(s.g, object)) < 4.8 / ground.metres)
  )
    return false;
  if (
    kind === 'wall' &&
    s.units.some((unit) => unit.motion && distance(point, unit.motion.point) <= radius)
  )
    return false;
  return true;
}
export function placeSurface(s: State, kind: DefenseKind, i: number, point: Point): boolean {
  if (!canPlaceSurface(s, kind, point)) return false;
  const ground = s.ground!;
  const spec = TYPES[kind];
  s.budget -= spec.cost;
  s.objects.push({ kind, i, point: [...point], hp: spec.hp ?? 0, base: ground.terrain(point) });
  if (kind === 'gate') s.objects.at(-1)!.open = true;
  if (kind === 'wall') {
    ground.updateWalls(s.objects);
    recordEdit(s, i);
  }
  return true;
}
export function removeSurface(s: State, point: Point, player: number) {
  if (s.phase !== 'plan') return false;
  const object = findAt(s, point);
  if (!object || (object.owner ?? 1) !== player) return false;
  if (object.kind === 'wall' || (object.kind === 'gate' && object.open === false))
    destroyWall(s, object);
  else {
    s.objects.splice(s.objects.indexOf(object), 1);
    if (object.zoneId !== undefined) recordEdit(s, object.i);
  }
  s.budget += TYPES[object.kind].cost;
  return true;
}
export function destroyWall(s: State, wall: Defense) {
  const i = s.objects.indexOf(wall);
  if (i < 0) return;
  if (s.phase === 'run') emitVisual(s, { kind: 'destruction', to: defensePosition(s.g, wall) });
  s.objects.splice(i, 1);
  if (!wall.point) s.g.cells[wall.i] = wall.base;
  s.ground?.updateWalls(s.objects);
  recordEdit(s, wall.i);
}
export function attackWall(s: State, u: Unit, field: Int32Array) {
  if (field[u.i] >= 0) return;
  const near = neighbors(s.g, u.i),
    o = s.objects.find(
      (o) => (o.kind === 'wall' || (o.kind === 'gate' && o.open === false)) && near.includes(o.i),
    );
  if (o && --o.hp <= 0) destroyWall(s, o);
}

export function toggleGate(s: State, i: number, point: Point | undefined, player: number) {
  if (s.phase === 'end') return false;
  const gate = gateAt(s, point ?? defensePosition(s.g, { i, kind: 'gate', base: 0, hp: 1 }));
  if (!gate || (gate.owner ?? 1) !== player) return false;
  const closing = gate.open !== false;
  if (
    closing &&
    s.units.some((u) =>
      s.ground && u.motion
        ? distance(u.motion.point, defensePosition(s.g, gate)) <= 2.4 / s.ground.metres
        : u.i === gate.i,
    )
  )
    return false;
  gate.open = !closing;
  if (s.ground) s.ground.updateWalls(s.objects);
  else s.g.cells[gate.i] = closing ? Terrain.Wall : gate.base;
  recordEdit(s, gate.i);
  return true;
}

export function gateAt(s: State, point: Point): Defense | undefined {
  if (!s.ground)
    return s.objects.find(
      (o) => o.kind === 'gate' && o.i === Math.floor(point[1]) * s.g.n + Math.floor(point[0]),
    );
  let closest: Defense | undefined,
    best = 3 / s.ground.metres;
  for (const o of s.objects) {
    if (o.kind !== 'gate') continue;
    const d = distance(defensePosition(s.g, o), point);
    if (d <= best) {
      closest = o;
      best = d;
    }
  }
  return closest;
}
