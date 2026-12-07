import type { Point } from './types.ts';
export function polygon(points: readonly Point[], x: number, y: number) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i],
      b = points[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0])
      inside = !inside;
  }
  return inside;
}
export function footprintContains(feature: { pts: Point[]; holes?: Point[][] }, point: Point) {
  return polygon(feature.pts, ...point) && !feature.holes?.some((hole) => polygon(hole, ...point));
}
export function polygonArea(points: readonly Point[]) {
  let area = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++)
    area += points[j][0] * points[i][1] - points[i][0] * points[j][1];
  return Math.abs(area) / 2;
}
