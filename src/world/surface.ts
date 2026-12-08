import { pointSegmentDistance2 } from './line.ts';
import { roadSpeed } from './roads.ts';
import { footprintContains, polygon, polygonArea } from './polygon.ts';
import { cellMetres } from './coordinates.ts';
import { Terrain } from './types.ts';
import type { Point, World, Feature, TerrainType } from './types.ts';
import type { Defense } from '../simulation/types.ts';

type Box = [left: number, top: number, right: number, bottom: number];
type Edge = [Point, Point];
interface Shape {
  order: number;
  feature: Feature;
  box: Box;
  edges: Edge[];
  radius: number;
}
const bin = 5;
const EPS = 1e-9;

function distance2(x: number, y: number, [a, b]: Edge) {
  return pointSegmentDistance2(x, y, a, b);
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
function boundsOf(points: readonly Point[], radius: number): Box {
  const box: Box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of points) {
    box[0] = Math.min(box[0], x - radius);
    box[1] = Math.min(box[1], y - radius);
    box[2] = Math.max(box[2], x + radius);
    box[3] = Math.max(box[3], y + radius);
  }
  return box;
}
const isObstacle = (type: TerrainType) =>
  type === Terrain.Building || type === Terrain.Barrier || type === Terrain.Water;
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
export function defensePosition(world: World, object: Pick<Defense, 'i' | 'point'>): Point {
  return object.point ?? unitPosition(world, object.i);
}

export function terrainMovementFactor(type: number, road?: Parameters<typeof roadSpeed>[0]) {
  return type === Terrain.Road
    ? roadSpeed(road)
    : type === Terrain.Forest
      ? 0.66
      : type === Terrain.Field
        ? 0.85
        : 1;
}

export class Ground {
  readonly world: World;
  readonly metres: number;
  private readonly bins = new Map<number, Shape[]>();
  private readonly obstacles = new Map<number, Shape[]>();
  private readonly wallBins = new Map<number, Defense[]>();
  private readonly columns: number;

  constructor(world: World) {
    this.world = world;
    const [east, north] = cellMetres(world);
    this.metres = Math.max(0.01, (east + north) / 2);
    this.columns = Math.ceil(world.n / bin);
    for (const [order, feature] of world.features.entries()) {
      if (feature.tunnel || feature.pts.length < 2) continue;
      const radius = feature.closed
        ? 0
        : (feature.width ?? (feature.type === Terrain.Road ? 5 : 1)) / (2 * this.metres);
      if (feature.closed) {
        this.addShape({
          order,
          feature,
          radius,
          box: boundsOf(feature.pts, radius),
          edges: [
            ...edges(feature.pts, true),
            ...(feature.holes ?? []).flatMap((hole) => edges(hole, true)),
          ],
        });
      } else {
        for (const edge of edges(feature.pts, false))
          this.addShape({ order, feature, radius, box: boundsOf(edge, radius), edges: [edge] });
      }
    }
  }

  private addShape(shape: Shape) {
    const solid = isObstacle(shape.feature.type) || shape.feature.bridge;
    for (const key of this.keys(shape.box)) {
      const coverage = this.bins.get(key);
      if (coverage) coverage.push(shape);
      else this.bins.set(key, [shape]);
      if (solid) {
        const blocked = this.obstacles.get(key);
        if (blocked) blocked.push(shape);
        else this.obstacles.set(key, [shape]);
      }
    }
  }

  updateWalls(objects: readonly Defense[]) {
    this.wallBins.clear();
    for (const object of objects) {
      if (object.kind !== 'wall' && !(object.kind === 'gate' && object.open === false)) continue;
      const centre = defensePosition(this.world, object),
        radius = object.point ? 2.4 / this.metres : 0.5;
      for (const key of this.keys(boundsOf([centre], radius))) {
        const bucket = this.wallBins.get(key);
        if (bucket) bucket.push(object);
        else this.wallBins.set(key, [object]);
      }
    }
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
  private pointShapes(x: number, y: number, solid = false) {
    return (
      (solid ? this.obstacles : this.bins).get(
        Math.floor(y / bin) * this.columns + Math.floor(x / bin),
      ) ?? []
    );
  }
  featuresIn(bounds: Box) {
    const result = new Map<Feature, number>();
    for (const key of this.keys(bounds))
      for (const shape of this.bins.get(key) ?? [])
        if (overlaps(shape.box, bounds)) result.set(shape.feature, shape.order);
    return [...result].sort((a, b) => a[1] - b[1]).map(([feature]) => feature);
  }
  buildingAt(point: Point): Feature | undefined {
    if (!this.inside(point)) return;
    let result: Feature | undefined;
    let min = Infinity;
    for (const shape of this.pointShapes(...point, true)) {
      const { feature } = shape;
      if (
        feature.type !== Terrain.Building ||
        !feature.closed ||
        !footprintContains(feature, point)
      )
        continue;
      const area = polygonArea(feature.pts);
      if (area < min) {
        result = feature;
        min = area;
      }
    }
    return result;
  }

  surfaceAt([x, y]: Point): { type: TerrainType; road?: Feature } {
    let terrain: TerrainType = Terrain.Ground;
    let last = -1,
      water = false;
    let bridge: Feature | undefined, road: Feature | undefined;
    const here: Box = [x, y, x, y];
    for (const shape of this.pointShapes(x, y)) {
      if (!overlaps(shape.box, here) || !contains(shape, x, y)) continue;
      const feature = shape.feature,
        type = feature.type;
      if (type === Terrain.Building || type === Terrain.Barrier) return { type };
      water ||= type === Terrain.Water;
      if (type === Terrain.Road) {
        if (feature.bridge && (!bridge || roadSpeed(feature.road) > roadSpeed(bridge.road)))
          bridge = feature;
        if (!road || roadSpeed(feature.road) > roadSpeed(road.road)) road = feature;
      }
      if (shape.order >= last) {
        terrain = type;
        last = shape.order;
      }
    }
    if (bridge) return { type: Terrain.Road, road: bridge };
    if (water) return { type: Terrain.Water };
    if (road) return { type: Terrain.Road, road };
    return { type: terrain };
  }
  terrain(point: Point) {
    return this.surfaceAt(point).type;
  }
  movementFactor(point: Point) {
    const { type, road } = this.surfaceAt(point);
    return terrainMovementFactor(type, road?.road);
  }
  private wallHit(edge: Edge, ignored?: ReadonlySet<number>) {
    for (const key of this.keys(boundsOf(edge, 0))) {
      for (const wall of this.wallBins.get(key) ?? []) {
        if (ignored?.has(wall.id)) continue;
        const centre = defensePosition(this.world, wall),
          radius = wall.point ? 2.4 / this.metres : 0.5;
        if (distance2(...centre, edge) <= radius * radius) return true;
      }
    }
    return false;
  }
  // Conservative certificate for a routing cell. A false result merely
  // requires the normal exact segment test. No collision may be ignored.
  unobstructedBox(box: Box) {
    for (const key of this.keys(box)) {
      if ((this.obstacles.get(key) ?? []).some((shape) => overlaps(shape.box, box))) return false;
      if (
        (this.wallBins.get(key) ?? []).some((wall) => {
          const radius = wall.point ? 2.4 / this.metres : 0.5;
          return overlaps(boundsOf([defensePosition(this.world, wall)], radius), box);
        })
      )
        return false;
    }
    return true;
  }
  clear(
    from: Point,
    to: Point,
    includeWalls = true,
    blockWater = true,
    ignored?: ReadonlySet<number>,
  ) {
    if (!this.inside(from) || !this.inside(to)) return false;
    const bounds: Box = [
      Math.min(from[0], to[0]),
      Math.min(from[1], to[1]),
      Math.max(from[0], to[0]),
      Math.max(from[1], to[1]),
    ];
    const edge: Edge = [from, to];
    const seen = new Set<Shape>();
    let water = false;
    let crossesBridge = false;
    for (const key of this.keys(bounds)) {
      for (const shape of this.obstacles.get(key) ?? []) {
        const type = shape.feature.type;
        if (!blockWater && (type === Terrain.Water || shape.feature.bridge)) continue;
        if (!overlaps(shape.box, bounds) || seen.has(shape)) continue;
        seen.add(shape);
        const hit =
          contains(shape, ...from) ||
          contains(shape, ...to) ||
          shape.edges.some((other) => segmentDistance2(edge, other) <= shape.radius ** 2 + EPS);
        if (!hit) continue;
        if (type === Terrain.Building || type === Terrain.Barrier) return false;
        if (type === Terrain.Water) water = true;
        else if (shape.feature.bridge) crossesBridge = true;
      }
    }
    if (water && !crossesBridge) return false;
    if (water) {
      const steps = Math.max(
        1,
        Math.ceil((Math.hypot(to[0] - from[0], to[1] - from[1]) * this.metres) / 0.4),
      );
      for (let i = 0; i <= steps; i++) {
        const point: Point = [
          from[0] + ((to[0] - from[0]) * i) / steps,
          from[1] + ((to[1] - from[1]) * i) / steps,
        ];
        if (!this.walkable(point)) return false;
      }
    }
    return !includeWalls || !this.wallHit(edge, ignored);
  }
  lineOfSight(from: Point, to: Point) {
    return this.clear(from, to, true, false);
  }
  room(point: Point, radius: number, ignored?: ReadonlySet<number>) {
    if (!this.traversable(point, ignored)) return false;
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
    ].every(([a, b]) => this.clear(point, [a, b], true, true, ignored));
  }
  private walkable([x, y]: Point) {
    let water = false,
      bridge = false;
    const point: Box = [x, y, x, y];
    for (const shape of this.pointShapes(x, y, true)) {
      if (!overlaps(shape.box, point) || !contains(shape, x, y)) continue;
      const type = shape.feature.type;
      if (type === Terrain.Building || type === Terrain.Barrier) return false;
      water ||= type === Terrain.Water;
      bridge ||= type === Terrain.Road && Boolean(shape.feature.bridge);
    }
    return !water || bridge;
  }
  traversable(point: Point, ignored?: ReadonlySet<number>) {
    return this.inside(point) && this.walkable(point) && !this.wallHit([point, point], ignored);
  }
}
