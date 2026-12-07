import { pass, neighbors } from '../world/grid.ts';
import { Terrain } from '../world/types.ts';
import { TYPES } from '../scenario/config.ts';
import type { DefenseKind, State, Unit } from '../simulation/types.ts';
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
  if (o.kind === 'wall') {
    s.g.cells[i] = o.base;
    recordEdit(s, i);
  }
  s.budget += TYPES[o.kind].cost;
  return true;
}
export function attackWall(s: State, u: Unit, field: Int32Array) {
  if (field[u.i] >= 0) return;
  const near = neighbors(s.g, u.i),
    o = s.objects.find((o) => o.kind === 'wall' && near.includes(o.i));
  if (o && --o.hp <= 0) {
    s.g.cells[o.i] = o.base;
    s.objects.splice(s.objects.indexOf(o), 1);
    recordEdit(s, o.i);
  }
}
