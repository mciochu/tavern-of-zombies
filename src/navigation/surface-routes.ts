import type { Point } from '../world/types.ts';
import { defensePosition } from '../world/surface.ts';
import type { Ground } from '../world/surface.ts';
import type { Defense } from '../simulation/types.ts';
import { staticPortalChains, PORTAL_LIMIT } from './portals.ts';

const directions: Point[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
];
const SEARCH = 2;
type Edge = { to: number; cost: number };
type Wall = { point: Point; radius: number };
type CachedField = { sources: number[]; distance: Int32Array };
type FieldSlot = 'civil' | 'shelter';
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export class SurfaceRoutes {
  private readonly n: number;
  private readonly spacing: number;
  private readonly open: Uint8Array;
  private readonly clearCells: Uint8Array;
  private readonly links: Uint8Array;
  private readonly pace: Float32Array;
  private readonly cost: Uint8Array;
  private readonly baseCount: number;
  private readonly basePoints: Point[];
  private readonly neighbors: Int32Array;
  private readonly fieldRevision = new WeakMap<Int32Array, number>();
  private readonly sourcePoints = new WeakMap<Int32Array, Map<number, Point>>();
  private readonly staticPortals: Point[][];
  private portals: Point[] = [];
  private portalBins = new Map<number, number[]>();
  private edges = new Map<number, Edge[]>();
  private revision = -1;
  private walls?: Map<number, Wall>;
  private readonly cache = new Map<FieldSlot, CachedField>();
  private readonly queues = Array.from({ length: 128 }, () => [] as number[]);
  private readonly sourceMarks: Uint8Array;
  private readonly anchors = new Map<string, number>();
  readonly stats = {
    fullRebuilds: 0,
    localRebuilds: 0,
    updatedCells: 0,
    portalNodes: 0,
    fieldBuilds: 0,
    fieldHits: 0,
  };
  private readonly ground: Ground;
  private readonly reuseFields: boolean;
  constructor(ground: Ground, reuseFields = true) {
    this.ground = ground;
    this.reuseFields = reuseFields;
    const size = ground.world.n;
    this.n = Math.max(12, Math.min(210, Math.ceil((size * ground.metres) / 3.8)));
    this.spacing = size / this.n;
    this.baseCount = this.n * this.n;
    this.open = new Uint8Array(this.baseCount);
    this.clearCells = new Uint8Array(this.baseCount);
    this.links = new Uint8Array(this.baseCount);
    this.pace = new Float32Array(this.baseCount);
    this.cost = new Uint8Array(this.baseCount * 8);
    this.sourceMarks = new Uint8Array(this.baseCount + PORTAL_LIMIT);
    this.basePoints = Array.from({ length: this.baseCount }, (_, i) => [
      ((i % this.n) + 0.5) * this.spacing,
      (Math.floor(i / this.n) + 0.5) * this.spacing,
    ]);
    this.neighbors = new Int32Array(this.baseCount * 8).fill(-1);
    for (let i = 0; i < this.baseCount; i++)
      for (let dir = 0; dir < 8; dir++) {
        const [dx, dy] = directions[dir],
          x = (i % this.n) + dx,
          y = Math.floor(i / this.n) + dy;
        if (x >= 0 && y >= 0 && x < this.n && y < this.n)
          this.neighbors[i * 8 + dir] = y * this.n + x;
      }
    this.staticPortals = staticPortalChains(ground, this.spacing);
  }
  update(revision: number, objects?: readonly Defense[], localPortals: Point[][] = []) {
    if (revision === this.revision) return;
    const next = objects
      ? new Map(
          objects
            .filter((o) => o.kind === 'wall' || (o.kind === 'gate' && o.open === false))
            .map((o) => [
              o.id,
              {
                point: [...defensePosition(this.ground.world, o)] as Point,
                radius: o.point ? 2.4 / this.ground.metres : 0.5,
              },
            ]),
        )
      : undefined;
    const dirty = new Set<number>();
    const mark = (w: Wall) => {
      const [x, y] = w.point,
        r = w.radius + this.spacing * 2;
      for (
        let row = Math.max(0, Math.floor((y - r) / this.spacing));
        row <= Math.min(this.n - 1, Math.floor((y + r) / this.spacing));
        row++
      )
        for (
          let col = Math.max(0, Math.floor((x - r) / this.spacing));
          col <= Math.min(this.n - 1, Math.floor((x + r) / this.spacing));
          col++
        )
          dirty.add(row * this.n + col);
    };
    if (this.revision < 0 || !next || !this.walls) {
      for (let i = 0; i < this.baseCount; i++) dirty.add(i);
      this.stats.fullRebuilds++;
    } else {
      for (const [id, w] of this.walls) {
        const v = next.get(id);
        if (!v || gap(w.point, v.point) > 0 || w.radius !== v.radius) mark(w);
      }
      for (const [id, w] of next) {
        const v = this.walls.get(id);
        if (!v || gap(w.point, v.point) > 0 || w.radius !== v.radius) mark(w);
      }
      this.stats.localRebuilds++;
    }
    this.walls = next;
    this.revision = revision;
    this.cache.clear();
    this.anchors.clear();
    this.stats.updatedCells = dirty.size;
    for (const i of dirty) {
      const point = this.point(i);
      const x = (i % this.n) * this.spacing,
        y = Math.floor(i / this.n) * this.spacing;
      this.clearCells[i] = Number(
        this.ground.unobstructedBox([x, y, x + this.spacing, y + this.spacing]),
      );
      this.open[i] = Number(this.clearCells[i] || this.ground.traversable(point));
      if (this.open[i] && !this.pace[i]) this.pace[i] = this.ground.movementFactor(point);
      for (let dir = 0; dir < 8; dir++) {
        const j = this.adjacent(i, dir);
        if (j >= 0) this.links[j] &= ~(1 << (dir ^ 2));
      }
      this.links[i] = 0;
    }
    for (const i of dirty) {
      if (!this.open[i]) continue;
      const a = this.point(i);
      for (let dir = 0; dir < 8; dir++) {
        const j = this.adjacent(i, dir);
        if (
          j < 0 ||
          !this.open[j] ||
          (dirty.has(j) && j < i) ||
          !this.ground.clear(a, this.point(j))
        )
          continue;
        this.links[i] |= 1 << dir;
        this.links[j] |= 1 << (dir ^ 2);
        const cost = Math.round((dir < 4 ? 20 : 28) / (this.pace[i] + this.pace[j]));
        this.cost[i * 8 + dir] = this.cost[j * 8 + (dir ^ 2)] = cost;
      }
    }
    this.buildPortals(
      this.spacing * this.ground.metres > 6 ? [...localPortals, ...this.staticPortals] : [],
    );
  }
  private point(i: number): Point {
    return i >= this.baseCount ? this.portals[i - this.baseCount] : this.basePoints[i];
  }
  private adjacent(i: number, dir: number) {
    return this.neighbors[i * 8 + dir];
  }
  private *candidates([x, y]: Point, extras = true) {
    const col = Math.floor(x / this.spacing),
      row = Math.floor(y / this.spacing);
    for (let j = Math.max(0, row - SEARCH); j <= Math.min(this.n - 1, row + SEARCH); j++)
      for (let i = Math.max(0, col - SEARCH); i <= Math.min(this.n - 1, col + SEARCH); i++) {
        const id = j * this.n + i;
        if (this.open[id]) yield id;
        if (extras && this.portals.length) {
          const local = this.portalBins.get(id);
          if (local) yield* local;
        }
      }
  }
  private connect(a: number, b: number) {
    if (a === b || this.edges.get(a)?.some((e) => e.to === b)) return;
    const p = this.point(a),
      q = this.point(b),
      d = gap(p, q);
    if (!this.ground.clear(p, q)) return;
    const cost = Math.max(
      1,
      Math.round(
        (20 * d) / this.spacing / (this.ground.movementFactor(p) + this.ground.movementFactor(q)),
      ),
    );
    // All admitted edges fit into the integer circular queue.
    if (cost >= this.queues.length) return;
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      const list = this.edges.get(from) ?? [];
      list.push({ to, cost });
      this.edges.set(from, list);
    }
  }
  private buildPortals(chains: Point[][]) {
    this.portals = [];
    this.portalBins.clear();
    this.edges.clear();
    const ids = new Map<string, number>();
    for (const chain of chains) {
      let prev: number | undefined;
      for (const p of chain) {
        if (!this.ground.traversable(p)) {
          prev = undefined;
          continue;
        }
        const key = p.join(',');
        let id = ids.get(key);
        if (id === undefined) {
          if (this.portals.length >= PORTAL_LIMIT) break;
          const bin = Math.floor(p[1] / this.spacing) * this.n + Math.floor(p[0] / this.spacing);
          if ((this.portalBins.get(bin)?.length ?? 0) >= 64) {
            prev = undefined;
            continue;
          }
          id = this.baseCount + this.portals.length;
          ids.set(key, id);
          this.portals.push(p);

          const bucket = this.portalBins.get(bin) ?? [];
          bucket.push(id);
          this.portalBins.set(bin, bucket);
        }
        if (prev !== undefined) this.connect(prev, id);
        prev = id;
      }
    }
    // Attach a waypoint to nearby coarse nodes and other local waypoints.
    // Limit visibility checks in crowded bins while retaining approach sides.
    for (let id = this.baseCount; id < this.baseCount + this.portals.length; id++) {
      const p = this.point(id);
      const nearby = [...this.candidates(p)]
        .filter((i) => i !== id)
        .map((i) => ({ i, d: gap(p, this.point(i)) }))
        .sort((a, b) => a.d - b.d || a.i - b.i);
      let coarse = 0,
        local = 0;
      for (const { i } of nearby) {
        if (i < this.baseCount ? coarse >= 8 : local >= 8) continue;
        const before = this.edges.get(id)?.length ?? 0;
        this.connect(id, i);
        if ((this.edges.get(id)?.length ?? 0) > before) {
          if (i < this.baseCount) coarse++;
          else local++;
        }
        if (coarse >= 8 && local >= 8) break;
      }
    }
    this.stats.portalNodes = this.portals.length;
  }
  private anchor(from: Point, memoize: boolean) {
    if (!this.ground.inside(from)) return -1;
    const key = memoize ? from.join(',') : '';
    if (memoize) {
      const memo = this.anchors.get(key);
      if (memo !== undefined) return memo;
    }
    const current =
      Math.floor(from[1] / this.spacing) * this.n + Math.floor(from[0] / this.spacing);
    let chosen = -1,
      best = Infinity;
    if (
      this.open[current] &&
      (this.clearCells[current] || this.ground.clear(from, this.point(current)))
    ) {
      chosen = current;
      const p = this.point(current);
      best = (p[0] - from[0]) ** 2 + (p[1] - from[1]) ** 2;
    }
    if (chosen < 0 || this.portals.length)
      for (const i of this.candidates(from)) {
        if (i === chosen) continue;
        const p = this.point(i),
          d = (p[0] - from[0]) ** 2 + (p[1] - from[1]) ** 2;
        if (d >= best || !this.ground.clear(from, p)) continue;
        chosen = i;
        best = d;
      }
    if (memoize) {
      if (this.anchors.size >= 32768) this.anchors.clear();
      this.anchors.set(key, chosen);
    }
    return chosen;
  }
  field(points: Point[], slot?: FieldSlot) {
    const sources: number[] = [];
    const actual = new Map<number, Point>();
    for (const from of points) {
      const i = this.anchor(from, slot === 'shelter');
      if (i >= 0 && !this.sourceMarks[i]) {
        this.sourceMarks[i] = 1;
        sources.push(i);
        if (this.portals.length) actual.set(i, from);
      }
    }
    sources.sort((a, b) => a - b);
    for (const i of sources) this.sourceMarks[i] = 0;
    const old = slot && this.cache.get(slot);
    if (
      this.reuseFields &&
      old &&
      old.sources.length === sources.length &&
      sources.every((id, i) => old.sources[i] === id)
    ) {
      this.stats.fieldHits++;
      this.sourcePoints.set(old.distance, actual);
      return old.distance;
    }
    this.stats.fieldBuilds++;
    const distance = new Int32Array(this.baseCount + this.portals.length).fill(-1),
      queues = this.queues;
    let total = 0;
    const push = (i: number, cost: number) => {
      distance[i] = cost;
      queues[cost % queues.length].push(i);
      total++;
    };
    for (const i of sources) push(i, 0);
    for (let cost = 0; total; cost++) {
      const bucket = queues[cost % queues.length];
      while (bucket.length) {
        const i = bucket.pop()!;
        total--;
        if (distance[i] !== cost) continue;
        if (i < this.baseCount)
          for (let dir = 0; dir < 8; dir++) {
            if (!(this.links[i] & (1 << dir))) continue;
            const j = this.adjacent(i, dir),
              next = cost + this.cost[i * 8 + dir];
            if (distance[j] === -1 || next < distance[j]) push(j, next);
          }
        const extra = this.edges.get(i);
        if (extra)
          for (const edge of extra) {
            const next = cost + edge.cost;
            if (distance[edge.to] === -1 || next < distance[edge.to]) push(edge.to, next);
          }
      }
    }
    this.fieldRevision.set(distance, this.revision);
    this.sourcePoints.set(distance, actual);
    if (slot && this.reuseFields) this.cache.set(slot, { sources, distance });
    return distance;
  }
  target(from: Point, distance: Int32Array): Point | undefined {
    if (this.fieldRevision.get(distance) !== this.revision) return;
    let best = Infinity,
      chosen: Point | undefined;
    const actual = this.portals.length ? this.sourcePoints.get(distance) : undefined;
    for (const i of this.candidates(from)) {
      if (distance[i] === undefined || distance[i] < 0) continue;
      const source = actual?.get(i);
      if (source && gap(source, from) <= this.spacing * 1.5 && this.ground.clear(from, source)) {
        const score = (gap(source, from) / this.spacing) * 5.4;
        if (score < best) {
          best = score;
          chosen = source;
        }
      }
      const point = this.point(i),
        d = gap(point, from);
      if (d < (this.portals.length ? Math.min(0.08, 0.2 / this.ground.metres) : 0.08)) continue;
      const score = distance[i] + (d / this.spacing) * 5.4;
      if (score >= best || !this.ground.clear(from, point)) continue;
      best = score;
      chosen = point;
    }
    return chosen;
  }
}
