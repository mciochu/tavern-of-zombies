import type { State, Defense, SafeZone } from './types.ts';
import { Terrain } from '../world/types.ts';
export type PlanFrame = {
  objects: Defense[];
  zones?: SafeZone[];
  budget: number;
  positions?: number[][];
};
export function capturePlan(s: State): PlanFrame {
  return {
    objects: structuredClone(s.objects),
    zones: structuredClone(s.zones),
    budget: s.budget,
    // Only the old raster placement can displace people during planning.
    ...(!s.ground ? { positions: s.units.map((u) => [u.id, u.i, u.previous]) } : {}),
  };
}
export function restorePlan(s: State, f: PlanFrame) {
  const dirty = new Set([...s.objects, ...f.objects].map((o) => o.i));
  if (!s.ground)
    for (const o of s.objects)
      if (o.kind === 'wall' || (o.kind === 'gate' && o.open === false)) s.g.cells[o.i] = o.base;
  s.objects = structuredClone(f.objects);
  s.zones = structuredClone(f.zones);
  s.budget = f.budget;
  if (!s.ground)
    for (const o of s.objects)
      if (o.kind === 'wall' || (o.kind === 'gate' && o.open === false))
        s.g.cells[o.i] = Terrain.Wall;
  if (f.positions)
    for (const [id, i, prev] of f.positions) {
      const u = s.units[id - 1];
      if (u?.id === id) {
        u.i = i;
        u.previous = prev;
      }
    }
  s.ground?.updateWalls(s.objects);
  s.terrainRevision++;
  for (const i of dirty) s.terrainEdits?.set(i, s.terrainRevision);
}
export type PlanHistoryData = { past: PlanFrame[]; future: PlanFrame[] };
export class PlanHistory {
  private past: PlanFrame[] = [];
  private future: PlanFrame[] = [];
  get canUndo() {
    return this.past.length > 0;
  }
  get canRedo() {
    return this.future.length > 0;
  }
  record(before: PlanFrame) {
    this.past.push(before);
    if (this.past.length > 32) this.past.shift();
    this.future = [];
  }
  undo(s: State) {
    const f = this.past.pop();
    if (!f) return false;
    this.future.push(capturePlan(s));
    restorePlan(s, f);
    return true;
  }
  redo(s: State) {
    const f = this.future.pop();
    if (!f) return false;
    this.past.push(capturePlan(s));
    restorePlan(s, f);
    return true;
  }
  snapshot(): PlanHistoryData | undefined {
    return this.past.length || this.future.length
      ? structuredClone({ past: this.past, future: this.future })
      : undefined;
  }
  load(data?: PlanHistoryData) {
    this.past = structuredClone(data?.past ?? []);
    this.future = structuredClone(data?.future ?? []);
  }
  clear() {
    this.past = [];
    this.future = [];
  }
}
