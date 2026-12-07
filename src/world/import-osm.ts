import { grid, index } from './grid.ts';
import { project } from './coordinates.ts';
import { Terrain } from './types.ts';
import type { World, Point, TerrainType, OsmElement, Bounds } from './types.ts';
export function polygon(p: Point[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i],
      b = p[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0])
      inside = !inside;
  }
  return inside;
}
export function raster(g: World, pts: Point[], type: TerrainType, closed: boolean) {
  const put = (x: number, y: number) => {
    const i = index(g, x, y);
    if (
      i >= 0 &&
      (type !== Terrain.Road ||
        (g.cells[i] !== Terrain.Building && g.cells[i] !== Terrain.Water)) &&
      (type !== Terrain.Forest || g.cells[i] === Terrain.Ground)
    )
      g.cells[i] = type;
  };
  if (closed) {
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const [x, y] of pts) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(g.n - 1, Math.ceil(maxY)); y++)
      for (let x = Math.max(0, Math.floor(minX)); x <= Math.min(g.n - 1, Math.ceil(maxX)); x++)
        if (polygon(pts, x + 0.5, y + 0.5)) put(x, y);
  }
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i],
      steps = Math.min(1000, Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2)));
    for (let k = 0; k <= steps; k++)
      put(
        Math.floor(a[0] + ((b[0] - a[0]) * k) / steps),
        Math.floor(a[1] + ((b[1] - a[1]) * k) / steps),
      );
  }
}
export function importMap(
  elements: OsmElement[],
  bbox: Bounds,
  label: string,
  resolution = 100,
): World {
  const [s, w, n, e] = bbox;
  if (!bbox.every(Number.isFinite) || s >= n || w >= e) throw new Error('Invalid bounds');
  const g = grid(resolution);
  g.geography = { bounds: [...bbox] };
  g.real = true;
  g.label = label;
  const priority: Record<number, number> = { 4: 0, 1: 1, 3: 2, 2: 3 };
  const sorted = elements
    .filter((o) => o.type === 'way' && (o.geometry?.length ?? 0) > 1)
    .map((o) => {
      const t = o.tags ?? {};
      const type: TerrainType = t.building
        ? Terrain.Building
        : t.highway
          ? Terrain.Road
          : t.natural === 'water' || t.waterway
            ? Terrain.Water
            : Terrain.Forest;
      return { o, type };
    })
    .sort((a, b) => priority[a.type] - priority[b.type]);
  for (const { o, type } of sorted) {
    const pts: Point[] = (o.geometry ?? [])
      .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon))
      .map((p) => {
        const [x, y] = project(bbox, p.lat, p.lon);
        return [x * g.n, y * g.n];
      });
    if (pts.length < 2) continue;
    const closed =
      pts[0][0] === pts[pts.length - 1][0] &&
      pts[0][1] === pts[pts.length - 1][1] &&
      type !== Terrain.Road;
    g.features.push({ type, pts, closed });
    raster(g, pts, type, closed);
  }
  return g;
}
