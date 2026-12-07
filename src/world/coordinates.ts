import type { Bounds, Point, World } from './types.ts';
const radians = Math.PI / 180;
const metresPerDegree = 111195;

export function project(bounds: Bounds, lat: number, lon: number): Point {
  const [south, west, north, east] = bounds;
  return [(lon - west) / (east - west), (north - lat) / (north - south)];
}

export function geographic(bounds: Bounds, [x, y]: Point): Point {
  const [south, west, north, east] = bounds;
  return [north - y * (north - south), west + x * (east - west)];
}

export function cellMetres(world: World): Point {
  const bounds = world.geography?.bounds;
  if (!bounds) return [1, 1];
  const [south, west, north, east] = bounds;
  return [
    ((east - west) * metresPerDegree * Math.cos(((south + north) / 2) * radians)) / world.n,
    ((north - south) * metresPerDegree) / world.n,
  ];
}
