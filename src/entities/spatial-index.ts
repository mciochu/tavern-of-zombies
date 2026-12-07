import type { World } from '../world/types.ts';
import type { Unit, UnitKind } from '../simulation/types.ts';

interface Bucket {
  all: Set<Unit>;
  civilians: Set<Unit>;
  zombies: Set<Unit>;
}
const EMPTY: readonly Unit[] = [];

export class SpatialIndex {
  private readonly buckets = new Map<number, Bucket>();
  private readonly g: World;
  queries = 0;
  constructor(g: World, units: Unit[]) {
    this.g = g;
    for (const u of units) this.add(u);
  }

  private neighborhood(i: number) {
    const n = this.g.n;
    const x = i % n;
    return [
      i,
      x > 0 ? i - 1 : -1,
      x + 1 < n ? i + 1 : -1,
      i >= n ? i - n : -1,
      i + n < this.g.cells.length ? i + n : -1,
    ];
  }
  at(i: number): Iterable<Unit> {
    this.queries++;
    return this.buckets.get(i)?.all ?? EMPTY;
  }
  around(i: number): Unit[] {
    return this.neighborhood(i).flatMap((j) => [...this.at(j)]);
  }
  forEachCivilianNear(i: number, visit: (unit: Unit) => void) {
    this.queries++;
    for (const cell of this.neighborhood(i))
      for (const unit of this.buckets.get(cell)?.civilians ?? EMPTY) visit(unit);
  }
  hasKindNear(i: number, kind: 'civil' | 'zombie') {
    this.queries++;
    for (const cell of this.neighborhood(i)) {
      const bucket = this.buckets.get(cell);
      if (bucket && (kind === 'civil' ? bucket.civilians.size > 0 : bucket.zombies.size > 0))
        return true;
    }
    return false;
  }
  rect(minX: number, minY: number, maxX: number, maxY: number): Unit[] {
    this.queries++;
    const units: Unit[] = [];
    for (let y = Math.max(0, Math.ceil(minY)); y <= Math.min(this.g.n - 1, Math.floor(maxY)); y++)
      for (let x = Math.max(0, Math.ceil(minX)); x <= Math.min(this.g.n - 1, Math.floor(maxX)); x++)
        for (const unit of this.buckets.get(y * this.g.n + x)?.all ?? EMPTY) units.push(unit);
    return units;
  }
  *kindInBox(kind: 'civil' | 'zombie', minX: number, minY: number, maxX: number, maxY: number) {
    this.queries++;
    for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(this.g.n - 1, Math.floor(maxY)); y++)
      for (
        let x = Math.max(0, Math.floor(minX));
        x <= Math.min(this.g.n - 1, Math.floor(maxX));
        x++
      ) {
        const bucket = this.buckets.get(y * this.g.n + x);
        if (bucket) yield* kind === 'civil' ? bucket.civilians : bucket.zombies;
      }
  }
  radius(i: number, range: number): Unit[] {
    const x = i % this.g.n,
      y = Math.floor(i / this.g.n);
    return this.rect(x - range, y - range, x + range, y + range).filter(
      (u) => ((u.i % this.g.n) - x) ** 2 + (Math.floor(u.i / this.g.n) - y) ** 2 <= range ** 2,
    );
  }
  private add(u: Unit) {
    let bucket = this.buckets.get(u.i);
    if (!bucket) {
      bucket = { all: new Set(), civilians: new Set(), zombies: new Set() };
      this.buckets.set(u.i, bucket);
    }
    bucket.all.add(u);
    if (u.kind === 'civil') bucket.civilians.add(u);
    if (u.kind === 'zombie') bucket.zombies.add(u);
  }
  changedKind(u: Unit, previous: UnitKind) {
    if (previous === u.kind) return;
    const bucket = this.buckets.get(u.i);
    if (!bucket) return;
    if (previous === 'civil') bucket.civilians.delete(u);
    if (previous === 'zombie') bucket.zombies.delete(u);
    if (u.kind === 'civil') bucket.civilians.add(u);
    if (u.kind === 'zombie') bucket.zombies.add(u);
  }
  move(u: Unit, i: number) {
    if (u.i === i) return;
    const bucket = this.buckets.get(u.i);
    if (bucket?.all.delete(u)) {
      bucket.civilians.delete(u);
      if (u.kind === 'zombie') bucket.zombies.delete(u);
      if (!bucket.all.size) this.buckets.delete(u.i);
    }
    u.i = i;
    this.add(u);
  }
}
