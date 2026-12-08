import type { Point } from '../world/types.ts';
import { polygon, polygonArea } from '../world/polygon.ts';
import { defensePosition, positionCell, unitPosition } from '../world/surface.ts';
import { pointSegmentDistance2 } from '../world/line.ts';
import { TYPES } from '../scenario/config.ts';
import type { State, Defense, SafeZone } from '../simulation/types.ts';

export const MAX_VERTICES = 12,
  MAX_SEGMENTS = 160,
  MAX_ZONES = 8;
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const orient = (a: Point, b: Point, c: Point) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function intersects(a: Point, b: Point, c: Point, d: Point) {
  const x = orient(a, b, c),
    y = orient(a, b, d),
    z = orient(c, d, a),
    w = orient(c, d, b);
  return (
    (x * y < 0 && z * w < 0) ||
    pointSegmentDistance2(...a, c, d) < 1e-12 ||
    pointSegmentDistance2(...b, c, d) < 1e-12 ||
    pointSegmentDistance2(...c, a, b) < 1e-12 ||
    pointSegmentDistance2(...d, a, b) < 1e-12
  );
}
export function simplePolygon(points: Point[]) {
  if (points.length < 3 || points.length > MAX_VERTICES || polygonArea(points) < 1e-8) return false;
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length];
    if (gap(a, b) < 1e-8) return false;
    for (let j = i + 1; j < points.length; j++) {
      if (j === i + 1 || (i === 0 && j === points.length - 1)) continue;
      if (intersects(a, b, points[j], points[(j + 1) % points.length])) return false;
    }
  }
  return true;
}
export function blocking(o: Defense) {
  return o.kind === 'wall' || (o.kind === 'gate' && o.open === false);
}
export function planFortification(
  s: State,
  points: Point[],
  zone: boolean,
  editId?: number,
): {
  objects: Omit<Defense, 'id'>[];
  cost: number;
  target?: Point;
  error?: string;
  netCost?: number;
} {
  const fail = (error: string) => ({ objects: [], cost: 0, error });
  const ground = s.ground;
  if (!ground || s.phase !== 'plan')
    return fail('Budowa odcinków wymaga mapy rzeczywistej i fazy przygotowania.');
  if (
    zone
      ? !simplePolygon(points) || (s.zones?.filter((z) => z.id !== editId).length ?? 0) >= MAX_ZONES
      : points.length !== 2
  )
    return fail('Nieprawidłowy obrys lub osiągnięty limit stref.');
  if (!points.every((p) => ground.inside(p))) return fail('Obrys poza mapą.');
  const old = editId === undefined ? [] : s.objects.filter((o) => o.zoneId === editId);
  const ignored = new Set(old.map((o) => o.id));
  const credit = old.reduce((sum, o) => sum + TYPES[o.kind].cost, 0);
  const metres = ground.metres,
    objects: Omit<Defense, 'id'>[] = [];
  const id = zone ? (editId ?? s.nextZoneId) : undefined;
  const count = zone ? points.length : 1;
  if (zone && polygonArea(points) * metres * metres < 100)
    return fail('Strefa musi mieć co najmniej 100 m².');
  if (
    zone &&
    (s.zones ?? [])
      .filter((z) => z.id !== editId)
      .some(
        (z) =>
          z.points.some((p) => polygon(points, ...p)) ||
          points.some((p) => polygon(z.points, ...p)) ||
          points.some((p, i) =>
            z.points.some((q, j) =>
              intersects(
                p,
                points[(i + 1) % points.length],
                q,
                z.points[(j + 1) % z.points.length],
              ),
            ),
          ),
      )
  )
    return fail('Strefy nie mogą się nakładać.');
  for (let i = 0; i < count; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length],
      length = gap(a, b) * metres;
    if (length < (zone ? 12 : 4)) return fail('Za krótki odcinek.');
    const steps = Math.ceil(length / 4.5);
    if (objects.length + steps + 1 > MAX_SEGMENTS) return fail('Za długie fortyfikacje.');
    for (let k = 0; k < steps + (!zone ? 1 : 0); k++) {
      const point: Point = [a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps];
      const kind = zone && i === 0 && k === Math.floor(steps / 2) ? 'gate' : 'wall';
      if (
        !ground.room(point, 2.4 / metres, ignored) ||
        s.objects.some(
          (o) => !ignored.has(o.id) && gap(point, defensePosition(s.g, o)) < 4.8 / metres,
        ) ||
        s.units.some((u) => gap(point, u.motion?.point ?? unitPosition(s.g, u.i)) <= 2.4 / metres)
      )
        return fail('Obrys przecina przeszkodę, konstrukcję lub jednostkę.');
      objects.push({
        kind,
        i: positionCell(s.g, point),
        point,
        hp: TYPES[kind].hp!,
        base: ground.terrain(point),
        ...(kind === 'gate' ? { open: true } : {}),
        ...(id === undefined ? {} : { zoneId: id }),
      });
    }
  }
  const cost = objects.reduce((sum, o) => sum + TYPES[o.kind].cost, 0);
  if (cost > s.budget + credit)
    return { objects, cost, netCost: cost - credit, error: 'Brak środków.' };
  let target: Point | undefined;
  if (zone) {
    const gate = objects.find((o) => o.kind === 'gate')!;
    const approach = gateApproach(points, gate.point!, metres);
    if (
      !approach ||
      !ground.clear(approach.outside, approach.inside, true, true, ignored) ||
      objects.some(
        (o) =>
          o.kind === 'wall' &&
          pointSegmentDistance2(...o.point!, approach.outside, approach.inside) <=
            (2.4 / metres) ** 2,
      )
    )
      return fail('Przejście przez bramę jest zablokowane. Zmień pierwszy bok strefy.');
    const xs = points.map((p) => p[0]),
      ys = points.map((p) => p[1]);
    const l = Math.min(...xs),
      r = Math.max(...xs),
      t = Math.min(...ys),
      b = Math.max(...ys);
    const center: Point = [(l + r) / 2, (t + b) / 2];
    const candidates: Point[] = [center];
    for (let y = 1; y < 12; y++)
      for (let x = 1; x < 12; x++)
        candidates.push([l + ((r - l) * x) / 12, t + ((b - t) * y) / 12]);
    target = candidates.find(
      (p) =>
        polygon(points, ...p) &&
        ground.room(p, 1 / metres, ignored) &&
        objects.every((o) => gap(p, o.point!) > 4 / metres),
    );
    if (!target) return fail('Brak dostępnego miejsca wewnątrz strefy.');
  }
  return { objects, cost, target, netCost: cost - credit };
}
export function buildFortification(s: State, points: Point[], zone: boolean, player: number) {
  const plan = planFortification(s, points, zone);
  if (plan.error) return false;
  for (const o of plan.objects) {
    s.objects.push({ ...o, owner: player, id: s.nextDefenseId++ });
  }
  s.budget -= plan.cost;
  s.terrainRevision++;
  s.ground!.updateWalls(s.objects);
  if (zone) {
    const z: SafeZone = {
      id: plan.objects[0].zoneId!,
      points: points.map((p) => [...p]),
      target: plan.target!,
      segments: plan.objects.length,
    };
    (s.zones ??= []).push(z);
    s.nextZoneId++;
  }
  return true;
}
export type ZoneStatus = 'secured' | 'open' | 'breached' | 'infected';
export function zoneStatus(s: State, z: SafeZone): ZoneStatus {
  const members = s.objects.filter((o) => o.zoneId === z.id);
  if (members.length !== z.segments) return 'breached';
  if (
    s.units.some(
      (u) =>
        u.kind === 'zombie' && polygon(z.points, ...(u.motion?.point ?? unitPosition(s.g, u.i))),
    )
  )
    return 'infected';
  return members.some((o) => o.kind === 'gate' && o.open !== false) ? 'open' : 'secured';
}
export function zoneTargets(s: State) {
  return (s.zones ?? []).map((z) => ({ zone: z, status: zoneStatus(s, z) }));
}

// Route to the outside of an open gate first. The last few metres are continuous,
// so an opening does not have to align with the coarser navigation grid.
export function zoneEntrance(s: State, z: SafeZone) {
  const gate = s.objects.find((o) => o.zoneId === z.id && o.kind === 'gate' && o.open !== false);
  if (!gate || !s.ground) return;
  const approach = gateApproach(z.points, defensePosition(s.g, gate), s.ground.metres);
  if (!approach || !s.ground.clear(approach.outside, approach.inside)) return;
  return approach;
}
function gateApproach(points: Point[], point: Point, metres: number) {
  const [a, b] = points,
    len = gap(a, b);
  if (!len) return;
  const offset = 5 / metres,
    nx = (-(b[1] - a[1]) / len) * offset,
    ny = ((b[0] - a[0]) / len) * offset;
  let inside: Point = [point[0] + nx, point[1] + ny],
    outside: Point = [point[0] - nx, point[1] - ny];
  if (!polygon(points, ...inside)) [inside, outside] = [outside, inside];
  if (!polygon(points, ...inside) || polygon(points, ...outside)) return;
  return { inside, outside, point };
}

export function editFortification(s: State, id: number, points: Point[], player: number) {
  const z = s.zones?.find((z) => z.id === id);
  if (!z) return false;
  const old = s.objects.filter((o) => o.zoneId === id);
  if (old.some((o) => (o.owner ?? 1) !== player)) return false;
  const plan = planFortification(s, points, true, id);
  if (plan.error) return false;
  // Keep the gate ID and unchanged wall IDs. Changed segments are replaced,
  // never reusing an unrelated retired identifier.
  const used = new Set<number>();
  const objects = plan.objects.map((o) => {
    const same = old.find(
      (p) =>
        !used.has(p.id) &&
        p.kind === o.kind &&
        (o.kind === 'gate' || gap(p.point!, o.point!) < 1e-8),
    );
    if (same) used.add(same.id);
    return { ...o, id: same?.id ?? s.nextDefenseId++, owner: player };
  });
  // A newly edited gate is open; preserve a closed gate only when its position
  // remains exactly the same (and the placement validator checks occupancy).
  const previousGate = old.find((o) => o.kind === 'gate'),
    gate = objects.find((o) => o.kind === 'gate')!;
  if (previousGate?.open === false && gap(previousGate.point!, gate.point!) < 1e-8)
    gate.open = false;
  s.objects = [...s.objects.filter((o) => o.zoneId !== id), ...objects];
  z.points = points.map((p) => [...p]);
  z.target = plan.target!;
  z.segments = objects.length;
  s.budget -= plan.netCost!;
  s.ground!.updateWalls(s.objects);
  s.terrainRevision++;
  return true;
}
