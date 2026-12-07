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

export class SurfaceRoutes {
  private ground: Ground;
  private n: number;
  private spacing: number;
  private open: Uint8Array;
  private links: Uint8Array;
  private revision = -1;

  constructor(ground: Ground) {
    this.ground = ground;
    const size = ground.world.n;
    this.n = Math.max(12, Math.min(210, Math.ceil((size * ground.metres) / 3.8)));
    this.spacing = size / this.n;
    this.open = new Uint8Array(this.n * this.n);
    this.links = new Uint8Array(this.open.length);
  }

  update(revision: number) {
    if (revision === this.revision) return;
    this.revision = revision;
    this.links.fill(0);
    for (let i = 0; i < this.open.length; i++)
      this.open[i] = Number(this.ground.traversable(this.point(i)));
    for (let i = 0; i < this.open.length; i++) {
      if (!this.open[i]) continue;
      const a = this.point(i);
      for (const dir of [0, 1, 4, 5]) {
        const j = this.adjacent(i, dir);
        if (j < 0 || !this.open[j] || !this.ground.clear(a, this.point(j))) continue;
        this.links[i] |= 1 << dir;
        this.links[j] |= 1 << (dir + 2);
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
    const queue = new Int32Array(this.open.length);
    let read = 0,
      write = 0;
    for (const from of points) {
      const current =
        Math.floor(from[1] / this.spacing) * this.n + Math.floor(from[0] / this.spacing);
      if (this.open[current] && this.ground.clear(from, this.point(current))) {
        if (distance[current] === -1) {
          distance[current] = 0;
          queue[write++] = current;
        }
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
      if (chosen >= 0 && distance[chosen] === -1) {
        distance[chosen] = 0;
        queue[write++] = chosen;
      }
    }
    while (read < write) {
      const i = queue[read++];
      for (let dir = 0; dir < directions.length; dir++) {
        if (!(this.links[i] & (1 << dir))) continue;
        const j = this.adjacent(i, dir);
        if (distance[j] !== -1) continue;
        distance[j] = distance[i] + 1;
        queue[write++] = j;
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
      const score = distance[i] + (gap / this.spacing) * 0.54;
      if (score >= best || !this.ground.clear(from, point)) continue;
      best = score;
      chosen = point;
    }
    return chosen;
  }
}
