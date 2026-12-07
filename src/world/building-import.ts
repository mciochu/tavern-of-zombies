import { currentUse, structuralUse } from './buildings.ts';
import type { BuildingUse } from './buildings.ts';
import { footprintContains, polygonArea } from './polygon.ts';
import { isRing, rings } from './osm-geometry.ts';
import type { Feature, OsmElement, OsmPoint, Point } from './types.ts';

type Box = [number, number, number, number];
type Footprint = { feature: Feature; element: OsmElement; id: string };
const identity = (e: OsmElement) => (e.id === undefined ? undefined : e.type + '/' + e.id);
const binSize = 4;
const rank = { footprint: 2, poi: 1, site: 0 };
function box(points: Point[]): Box {
  const b: Box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of points) {
    b[0] = Math.min(b[0], x);
    b[1] = Math.min(b[1], y);
    b[2] = Math.max(b[2], x);
    b[3] = Math.max(b[3], y);
  }
  return b;
}
function* bins([x1, y1, x2, y2]: Box, size: number) {
  const width = Math.ceil(size / binSize);
  for (
    let y = Math.max(0, Math.floor(y1 / binSize));
    y <= Math.min(width - 1, Math.floor(y2 / binSize));
    y++
  )
    for (
      let x = Math.max(0, Math.floor(x1 / binSize));
      x <= Math.min(width - 1, Math.floor(x2 / binSize));
      x++
    )
      yield y * width + x;
}

export function assignBuildings(
  footprints: Footprint[],
  elements: OsmElement[],
  size: number,
  project: (line: OsmPoint[]) => Point[],
) {
  type Record = Footprint & {
    area: number;
    structural: ReturnType<typeof structuralUse>;
    uses: BuildingUse[];
  };
  const lookup = new Map<number, Record[]>();
  const records = footprints.map((item) => {
    const tags = item.element.tags ?? {};
    const kind = currentUse(tags);
    const structural = structuralUse(tags);
    const record = {
      ...item,
      area: polygonArea(item.feature.pts),
      structural,
      uses: kind
        ? [{ kind, name: tags.name, source: 'footprint' as const, osm: identity(item.element) }]
        : [],
    } satisfies Record;
    for (const key of bins(box(item.feature.pts), size)) {
      const bucket = lookup.get(key);
      if (bucket) bucket.push(record);
      else lookup.set(key, [record]);
    }
    return record;
  });
  const own = new Set(footprints.map((item) => item.element));
  const inside = (a: Point) => a[0] >= 0 && a[1] >= 0 && a[0] < size && a[1] < size;
  for (const item of elements) {
    if (own.has(item) || !item.tags) continue;
    const tags = item.tags;
    const kind = currentUse(tags);
    if (!kind) continue;
    if (item.type === 'node') {
      if (!Number.isFinite(item.lat) || !Number.isFinite(item.lon)) continue;
      const [point] = project([{ lat: item.lat!, lon: item.lon! }]);
      if (!point || !inside(point)) continue;
      const [key] = bins([...point, ...point], size);
      let winner: Record | undefined;
      for (const building of lookup.get(key) ?? []) {
        if ((!winner || building.area < winner.area) && footprintContains(building.feature, point))
          winner = building;
      }
      winner?.uses.push({ kind, name: tags.name, source: 'poi', osm: identity(item) });
      continue;
    }
    const way = item.geometry && isRing(item.geometry) ? [item.geometry] : [];
    const members =
      item.tags.type === 'multipolygon'
        ? item.members?.filter((m) => m.type === 'way' && m.geometry)
        : undefined;
    const outer = members
      ? rings(members.filter((m) => m.role !== 'inner').map((m) => m.geometry!))
      : way;
    const holes = members
      ? rings(members.filter((m) => m.role === 'inner').map((m) => m.geometry!)).map(project)
      : [];
    for (const ring of outer) {
      const pts = project(ring);
      if (pts.length < 4) continue;
      const candidates = new Set<Record>();
      for (const key of bins(box(pts), size)) {
        for (const building of lookup.get(key) ?? []) {
          if (candidates.has(building)) continue;
          if (building.feature.pts.every((p) => footprintContains({ pts, holes }, p)))
            candidates.add(building);
        }
      }
      for (const building of candidates) {
        if (
          building.structural === kind ||
          (kind === 'factory' && building.structural === 'industrial') ||
          (candidates.size === 1 && building.structural === 'unknown')
        ) {
          building.uses.push({ kind, name: tags.name, source: 'site', osm: identity(item) });
        }
      }
    }
  }

  for (const { feature, structural, id, uses, element } of records) {
    const ranked = uses.sort(
      (a, b) =>
        rank[b.source] - rank[a.source] || Number(Boolean(b.name)) - Number(Boolean(a.name)),
    );
    const distinct = ranked.filter(
      (use, i) =>
        !ranked.slice(0, i).some((other) => other.kind === use.kind && other.name === use.name),
    );
    if (structural !== 'unknown' && !distinct.some((use) => use.kind === structural))
      distinct.push({
        kind: structural,
        source: 'footprint',
        name: distinct.length ? undefined : element.tags?.name,
        osm: identity(element),
      });
    feature.building = { id, kind: distinct[0]?.kind ?? 'unknown', uses: distinct };
  }
}
