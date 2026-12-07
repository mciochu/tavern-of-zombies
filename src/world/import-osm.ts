import { grid, index } from './grid.ts';
import { isRing, rings, surface, widthMetres } from './osm-geometry.ts';
import { cellMetres, project } from './coordinates.ts';
import { Terrain } from './types.ts';
import type { World, Point, TerrainType, OsmElement, Bounds, Feature, OsmPoint } from './types.ts';
import { assignBuildings } from './building-import.ts';
import { paintRoadLine, putRoad } from './road-raster.ts';
import { roadInfo } from './roads.ts';
import { polygon } from './polygon.ts';
export { polygon } from './polygon.ts';
export function raster(
  g: World,
  pts: Point[],
  type: TerrainType,
  closed: boolean,
  holes: Point[][] = [],
  bridge = false,
) {
  const put = (x: number, y: number) => {
    const i = index(g, x, y);
    if (i < 0) return;
    if (type === Terrain.Road) {
      putRoad(g, i, bridge);
      return;
    }
    if (type !== Terrain.Forest || g.cells[i] === Terrain.Ground) g.cells[i] = type;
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
        if (
          polygon(pts, x + 0.5, y + 0.5) &&
          !holes.some((hole) => polygon(hole, x + 0.5, y + 0.5))
        )
          put(x, y);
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
  const toPoints = (line: OsmPoint[]): Point[] =>
    line
      .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon))
      .map(({ lat, lon }) => {
        const [x, y] = project(bbox, lat, lon);
        return [x * resolution, y * resolution];
      });
  const bridged = (tags: OsmElement['tags']) => Boolean(tags?.bridge && tags.bridge !== 'no');
  const underground = (tags: OsmElement['tags']) =>
    Boolean((tags?.tunnel && tags.tunnel !== 'no') || tags?.location === 'underground');
  const features: Feature[] = [];
  const footprints: Parameters<typeof assignBuildings>[0] = [];
  function add(feature: Feature, element: OsmElement, part = 0) {
    features.push(feature);
    if (feature.type === Terrain.Building && feature.closed)
      footprints.push({
        feature,
        element,
        id: element.type + '/' + (element.id ?? 'local-' + features.length) + ':' + part,
      });
  }
  const included = new Set<string>();
  for (const element of elements) {
    if (
      element.type !== 'relation' ||
      element.tags?.type !== 'multipolygon' ||
      !element.members?.length
    )
      continue;
    const type = surface(element.tags);
    if (
      type === undefined ||
      (type === Terrain.Road && !element.tags['area:highway'] && element.tags.area !== 'yes') ||
      type === Terrain.Rail ||
      type === Terrain.Barrier
    )
      continue;
    const ways = element.members.filter(
      (member) => member.type === 'way' && member.geometry?.length,
    );
    const outer = rings(ways.filter((m) => m.role !== 'inner').map((m) => m.geometry!)).map(
      toPoints,
    );
    const inner = rings(ways.filter((m) => m.role === 'inner').map((m) => m.geometry!)).map(
      toPoints,
    );
    for (const [part, pts] of outer.entries()) {
      if (pts.length < 4) continue;
      add(
        {
          type,
          pts,
          closed: true,
          holes: inner.filter((hole) => hole.length >= 4 && polygon(pts, ...hole[0])),
          name: element.tags.name,
          osmId: element.id,
          bridge: bridged(element.tags) || undefined,
          tunnel: underground(element.tags) || undefined,
          road: type === Terrain.Road ? roadInfo(element.tags) : undefined,
        },
        element,
        part,
      );
    }
    if (outer.length) {
      for (const member of ways) included.add(type + ':' + member.ref);
    }
  }
  for (const element of elements) {
    if (element.type !== 'way' || !element.geometry || !element.tags) continue;
    const tags = element.tags;
    const type = surface(tags);
    if (type === undefined || included.has(type + ':' + element.id)) continue;
    const pts = toPoints(element.geometry);
    if (pts.length < 2) continue;
    const closed =
      isRing(element.geometry) &&
      (type !== Terrain.Road || tags.area === 'yes' || Boolean(tags['area:highway'])) &&
      type !== Terrain.Rail &&
      type !== Terrain.Barrier;
    if (
      !closed &&
      ![Terrain.Road, Terrain.Water, Terrain.Rail, Terrain.Barrier].some(
        (linear) => linear === type,
      )
    )
      continue;
    add(
      {
        type,
        pts,
        closed,
        width: closed ? undefined : widthMetres(type, tags),
        road: type === Terrain.Road ? roadInfo(tags) : undefined,
        bridge: bridged(tags) || undefined,
        tunnel: underground(tags) || undefined,
        name: tags.name,
        osmId: element.id,
      },
      element,
    );
  }
  assignBuildings(footprints, elements, resolution, toPoints);
  const priority = [0, 5, 8, 4, 3, 10, 1, 2, 0, 6, 9];
  g.features = features.sort(
    (a, b) => (a.bridge ? 11 : priority[a.type]) - (b.bridge ? 11 : priority[b.type]),
  );
  const metres = cellMetres(g);
  const average = (metres[0] + metres[1]) / 2;
  for (const f of g.features) {
    if (f.tunnel) continue;
    if (f.type === Terrain.Road && !f.closed)
      paintRoadLine(g, f.pts, (f.width ?? 5) / (2 * average), Boolean(f.bridge));
    else raster(g, f.pts, f.type, f.closed, f.holes, Boolean(f.bridge));
  }
  return g;
}
