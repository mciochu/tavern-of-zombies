import { polygon } from './import-osm.ts';
import { cellMetres } from './coordinates.ts';
import { Terrain } from './types.ts';
import type { Point, World, Feature, TerrainType } from './types.ts';
import type { Defense } from '../simulation/types.ts';

type Box = [left: number, top: number, right: number, bottom: number];
type Edge = [Point, Point];
interface Shape {
  feature: Feature;
  box: Box;
  edges: Edge[];
  radius: number;
}
const bin = 5;
const EPS = 1e-9;

function distance2(x: number, y: number, [a, b]: Edge) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / length)) : 0;
  return (x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2;
}
function orientation(a: Point, b: Point, c: Point) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
function segmentDistance2(edge: Edge, other: Edge) {
  const [a, b] = edge,
    [c, d] = other;
  const ac = orientation(a, b, c),
    ad = orientation(a, b, d);
  const ca = orientation(c, d, a),
    cb = orientation(c, d, b);
  if (ac * ad < 0 && ca * cb < 0) return 0;
  return Math.min(
    distance2(...a, other),
    distance2(...b, other),
    distance2(...c, edge),
    distance2(...d, edge),
  );
}
function overlaps(a: Box, b: Box) {
  return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
}
function edges(points: Point[], closed: boolean): Edge[] {
  const result: Edge[] = [];
  for (let i = 1; i < points.length; i++) result.push([points[i - 1], points[i]]);
  if (closed && points.length > 2) {
    const first = points[0],
      last = points[points.length - 1];
    if (first[0] !== last[0] || first[1] !== last[1]) result.push([last, first]);
  }
  return result;
}
function contains(shape: Shape, x: number, y: number) {
  const { feature, radius } = shape;
  if (feature.closed)
    return polygon(feature.pts, x, y) && !feature.holes?.some((hole) => polygon(hole, x, y));
  return shape.edges.some((edge) => distance2(x, y, edge) <= radius * radius);
}

export function unitPosition(world: World, i: number): Point {
  return [(i % world.n) + 0.5, Math.floor(i / world.n) + 0.5];
}
export function positionCell(world: World, [x, y]: Point) {
  return Math.floor(y) * world.n + Math.floor(x);
}
export function defensePosition(world: World, object: Defense): Point {
  return object.point ?? unitPosition(world, object.i);
}

export class Ground {
  readonly world: World;
  readonly metres: number;
  private readonly bins = new Map<number, Shape[]>();
  private walls: readonly Defense[] = [];
  private readonly columns: number;

  constructor(world: World) {
    this.world = world;
    const [east, north] = cellMetres(world);
    this.metres = Math.max(0.01, (east + north) / 2);
    this.columns = Math.ceil(world.n / bin);
    for (const feature of world.features) {
      if (feature.tunnel || feature.pts.length < 2) continue;
      const radius = feature.closed
        ? 0
        : (feature.width ?? (feature.type === Terrain.Road ? 5 : 1)) / (2 * this.metres);
      const box: Box = [Infinity, Infinity, -Infinity, -Infinity];
      for (const [x, y] of feature.pts) {
        box[0] = Math.min(box[0], x - radius);
        box[1] = Math.min(box[1], y - radius);
        box[2] = Math.max(box[2], x + radius);
        box[3] = Math.max(box[3], y + radius);
      }
      const shape = {
        feature,
        box,
        radius,
        edges: [
          ...edges(feature.pts, feature.closed),
          ...(feature.holes ?? []).flatMap((hole) => edges(hole, true)),
        ],
      };
      for (const key of this.keys(box)) {
        const bucket = this.bins.get(key);
        if (bucket) bucket.push(shape);
        else this.bins.set(key, [shape]);
      }
    }
  }

  updateWalls(objects: readonly Defense[]) {
    this.walls = objects.filter((object) => object.kind === 'wall');
  }
  inside([x, y]: Point) {
    return x >= 0 && y >= 0 && x < this.world.n && y < this.world.n;
  }
  private *keys([left, top, right, bottom]: Box) {
    for (
      let y = Math.max(0, Math.floor(top / bin));
      y <= Math.min(this.columns - 1, Math.floor(bottom / bin));
      y++
    )
      for (
        let x = Math.max(0, Math.floor(left / bin));
        x <= Math.min(this.columns - 1, Math.floor(right / bin));
        x++
      )
        yield y * this.columns + x;
  }
  private pointShapes(x: number, y: number) {
    return this.bins.get(Math.floor(y / bin) * this.columns + Math.floor(x / bin)) ?? [];
  }
  terrain([x, y]: Point): TerrainType {
    let terrain: TerrainType = Terrain.Ground;
    let water = false,
      bridge = false;
    for (const shape of this.pointShapes(x, y)) {
      if (!overlaps(shape.box, [x, y, x, y]) || !contains(shape, x, y)) continue;
      const type = shape.feature.type;
      if (type === Terrain.Building || type === Terrain.Barrier) return type;
      water ||= type === Terrain.Water;
      bridge ||= type === Terrain.Road && Boolean(shape.feature.bridge);
      terrain = type;
    }
    return bridge ? Terrain.Road : water ? Terrain.Water : terrain;
  }
  private wallHit(edge: Edge) {
    for (const wall of this.walls) {
      const centre = defensePosition(this.world, wall);
      const radius = wall.point ? 2.4 / this.metres : 0.5;
      if (distance2(...centre, edge) <= radius * radius) return true;
    }
    return false;
  }
  clear(from: Point, to: Point, includeWalls = true, blockWater = true) {
    if (!this.inside(from) || !this.inside(to)) return false;
    const bounds: Box = [
      Math.min(from[0], to[0]),
      Math.min(from[1], to[1]),
      Math.max(from[0], to[0]),
      Math.max(from[1], to[1]),
    ];
    const edge: Edge = [from, to];
    const seen = new Set<Shape>();
    const waters: Shape[] = [];
    let crossesBridge = false;
    for (const key of this.keys(bounds)) {
      for (const shape of this.bins.get(key) ?? []) {
        const type = shape.feature.type;
        if (!blockWater && (type === Terrain.Water || shape.feature.bridge)) continue;
        if (
          (type !== Terrain.Building &&
            type !== Terrain.Barrier &&
            type !== Terrain.Water &&
            !shape.feature.bridge) ||
          !overlaps(shape.box, bounds) ||
          seen.has(shape)
        )
          continue;
        seen.add(shape);
        const hit =
          contains(shape, ...from) ||
          contains(shape, ...to) ||
          shape.edges.some((other) => segmentDistance2(edge, other) <= shape.radius ** 2 + EPS);
        if (!hit) continue;
        if (type === Terrain.Building || type === Terrain.Barrier) return false;
        if (type === Terrain.Water) waters.push(shape);
        else if (shape.feature.bridge) crossesBridge = true;
      }
    }
    if (waters.length && !crossesBridge) return false;
    if (waters.length) {
      const steps = Math.max(
        1,
        Math.ceil((Math.hypot(to[0] - from[0], to[1] - from[1]) * this.metres) / 0.4),
      );
      for (let i = 0; i <= steps; i++) {
        const point: Point = [
          from[0] + ((to[0] - from[0]) * i) / steps,
          from[1] + ((to[1] - from[1]) * i) / steps,
        ];
        if (this.terrain(point) === Terrain.Water) return false;
      }
    }
    return !includeWalls || !this.wallHit(edge);
  }
  lineOfSight(from: Point, to: Point) {
    return this.clear(from, to, true, false);
  }
  room(point: Point, radius: number) {
    if (!this.traversable(point)) return false;
    const [x, y] = point;
    return [
      [x - radius, y],
      [x + radius, y],
      [x, y - radius],
      [x, y + radius],
      [x - radius * 0.707, y - radius * 0.707],
      [x - radius * 0.707, y + radius * 0.707],
      [x + radius * 0.707, y - radius * 0.707],
      [x + radius * 0.707, y + radius * 0.707],
    ].every(([a, b]) => this.clear(point, [a, b]));
  }
  traversable(point: Point) {
    if (!this.inside(point)) return false;
    const terrain = this.terrain(point);
    return (
      terrain !== Terrain.Building &&
      terrain !== Terrain.Water &&
      terrain !== Terrain.Barrier &&
      !this.wallHit([point, point])
    );
  }
}
