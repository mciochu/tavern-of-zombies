import { neighbors } from '../world/grid.ts';
import type { World } from '../world/types.ts';
import type { Unit } from '../simulation/types.ts';
export class SpatialIndex {
  private readonly buckets = new Map<number, Unit[]>();
  private readonly g: World;
  constructor(g: World, units: Unit[]) {
    this.g = g;
    for (const u of units) this.add(u);
  }
  at(i: number): readonly Unit[] {
    return this.buckets.get(i) ?? [];
  }
  around(i: number): Unit[] {
    return [i, ...neighbors(this.g, i)].flatMap((j) => this.at(j));
  }
  private add(u: Unit) {
    const bucket = this.buckets.get(u.i);
    if (bucket) bucket.push(u);
    else this.buckets.set(u.i, [u]);
  }
  move(u: Unit, i: number) {
    if (u.i === i) return;
    const b = this.buckets.get(u.i);
    if (b) {
      const k = b.indexOf(u);
      if (k >= 0) b.splice(k, 1);
      if (!b.length) this.buckets.delete(u.i);
    }
    u.i = i;
    this.add(u);
  }
}
