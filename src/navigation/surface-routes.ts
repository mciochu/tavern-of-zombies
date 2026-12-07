import type { Point } from '../world/types.ts';
import type { Ground } from '../world/surface.ts';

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
const LINK_DIRECTIONS = [0, 1, 4, 5];

export class SurfaceRoutes {
  private ground: Ground;
  private n: number;
  private spacing: number;
  private open: Uint8Array;
  private links: Uint8Array;
  private pace: Float32Array;
  private cost: Uint8Array;
  private revision = -1;

  constructor(ground: Ground) {
    this.ground = ground;
    const size = ground.world.n;
    this.n = Math.max(12, Math.min(210, Math.ceil((size * ground.metres) / 3.8)));
    this.spacing = size / this.n;
    this.open = new Uint8Array(this.n * this.n);
    this.links = new Uint8Array(this.open.length);
    this.pace = new Float32Array(this.open.length);
    this.cost = new Uint8Array(this.open.length * directions.length);
  }

  update(revision: number) {
    if (revision === this.revision) return;
    this.revision = revision;
    this.links.fill(0);
    for (let i = 0; i < this.open.length; i++) {
      const point = this.point(i);
      this.open[i] = Number(this.ground.traversable(point));
      if (this.open[i] && !this.pace[i]) this.pace[i] = this.ground.movementFactor(point);
    }
    for (let i = 0; i < this.open.length; i++) {
      if (!this.open[i]) continue;
      const a = this.point(i);
      for (const dir of LINK_DIRECTIONS) {
        const j = this.adjacent(i, dir);
        if (j < 0 || !this.open[j] || !this.ground.clear(a, this.point(j))) continue;
        this.links[i] |= 1 << dir;
        this.links[j] |= 1 << (dir + 2);
        const cost = Math.round((dir < 4 ? 20 : 28) / (this.pace[i] + this.pace[j]));
        this.cost[i * directions.length + dir] = cost;
        this.cost[j * directions.length + dir + 2] = cost;
      }
    }
  }

  private point(i: number): Point {
    return [((i % this.n) + 0.5) * this.spacing, (Math.floor(i / this.n) + 0.5) * this.spacing];
  }
  private adjacent(i: number, dir: number) {
    const [dx, dy] = directions[dir];
    const x = (i % this.n) + dx,
      y = Math.floor(i / this.n) + dy;
    return x >= 0 && y >= 0 && x < this.n && y < this.n ? y * this.n + x : -1;
  }
  private *candidates([x, y]: Point) {
    const col = Math.floor(x / this.spacing),
      row = Math.floor(y / this.spacing);
    for (let j = Math.max(0, row - SEARCH); j <= Math.min(this.n - 1, row + SEARCH); j++)
      for (let i = Math.max(0, col - SEARCH); i <= Math.min(this.n - 1, col + SEARCH); i++)
        if (this.open[j * this.n + i]) yield j * this.n + i;
  }

  field(points: Point[]) {
    const distance = new Int32Array(this.open.length).fill(-1);
    const queues = Array.from({ length: 32 }, () => [] as number[]);
    let total = 0;
    const push = (i: number, cost: number) => {
      distance[i] = cost;
      queues[cost % queues.length].push(i);
      total++;
    };
    for (const from of points) {
      const current =
        Math.floor(from[1] / this.spacing) * this.n + Math.floor(from[0] / this.spacing);
      if (this.open[current] && this.ground.clear(from, this.point(current))) {
        if (distance[current] === -1) push(current, 0);
        continue;
      }
      let best = Infinity,
        chosen = -1;
      for (const i of this.candidates(from)) {
        const point = this.point(i);
        const d = (point[0] - from[0]) ** 2 + (point[1] - from[1]) ** 2;
        if (d >= best || !this.ground.clear(from, point)) continue;
        chosen = i;
        best = d;
      }
      if (chosen >= 0 && distance[chosen] === -1) push(chosen, 0);
    }
    // Integer costs are bounded by 22, so a circular queue can visit cells by travel time.
    for (let cost = 0; total; cost++) {
      const bucket = queues[cost % queues.length];
      while (bucket.length) {
        const i = bucket.pop()!;
        total--;
        if (distance[i] !== cost) continue;
        for (let dir = 0; dir < directions.length; dir++) {
          if (!(this.links[i] & (1 << dir))) continue;
          const j = this.adjacent(i, dir);
          const edge = this.cost[i * directions.length + dir];
          const next = cost + edge;
          if (distance[j] === -1 || next < distance[j]) push(j, next);
        }
      }
    }
    return distance;
  }

  target(from: Point, distance: Int32Array): Point | undefined {
    let best = Infinity;
    let chosen: Point | undefined;
    for (const i of this.candidates(from)) {
      if (distance[i] < 0) continue;
      const point = this.point(i);
      const gap = Math.hypot(point[0] - from[0], point[1] - from[1]);
      if (gap < 0.08) continue;
      const score = distance[i] + (gap / this.spacing) * 5.4;
      if (score >= best || !this.ground.clear(from, point)) continue;
      best = score;
      chosen = point;
    }
    return chosen;
  }
}
