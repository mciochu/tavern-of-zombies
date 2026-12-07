import { highway, metresTag, roadWidth } from './roads.ts';
import { Terrain } from './types.ts';
import type { OsmElement, OsmPoint, TerrainType } from './types.ts';

type Tags = NonNullable<OsmElement['tags']>;
export function surface(tags: Tags): TerrainType | undefined {
  if (tags.building && tags.building !== 'no') return Terrain.Building;
  if (highway(tags)) return Terrain.Road;
  if (tags.water || tags.natural === 'water' || tags.landuse === 'reservoir' || tags.waterway)
    return Terrain.Water;
  if (tags.natural === 'wood' || tags.landuse === 'forest') return Terrain.Forest;
  if (
    tags.natural === 'grassland' ||
    tags.natural === 'scrub' ||
    tags.leisure === 'park' ||
    ['grass', 'meadow', 'recreation_ground', 'village_green'].includes(tags.landuse ?? '')
  )
    return Terrain.Grass;
  if (
    ['farmland', 'farmyard', 'orchard', 'vineyard', 'plant_nursery', 'allotments'].includes(
      tags.landuse ?? '',
    )
  )
    return Terrain.Field;
  if (
    ['residential', 'industrial', 'commercial', 'retail'].includes(tags.landuse ?? '') ||
    tags.amenity === 'parking'
  )
    return Terrain.Developed;
  if (tags.railway && !['abandoned', 'disused', 'razed'].includes(tags.railway))
    return Terrain.Rail;
  if (['wall', 'fence', 'hedge', 'retaining_wall'].includes(tags.barrier ?? ''))
    return Terrain.Barrier;
}

export function widthMetres(type: TerrainType, tags: Tags) {
  if (type === Terrain.Road) return roadWidth(tags);
  const mapped = metresTag(tags.width);
  if (mapped !== undefined) return mapped;
  if (type === Terrain.Water) {
    if (tags.waterway === 'river') return 9;
    if (tags.waterway === 'canal') return 4;
    return tags.waterway === 'stream' ? 1.8 : 0.8;
  }
  return type === Terrain.Rail ? 2 : 0.4;
}

const equal = (a: OsmPoint, b: OsmPoint) => a.lat === b.lat && a.lon === b.lon;
export const isRing = (points: OsmPoint[]) =>
  points.length >= 4 && equal(points[0], points[points.length - 1]);

export function rings(parts: OsmPoint[][]): OsmPoint[][] {
  const remaining = parts.filter((part) => part.length >= 2).map((part) => part.slice());
  const result: OsmPoint[][] = [];
  while (remaining.length) {
    const ring = remaining.pop()!;
    while (!isRing(ring)) {
      const last = ring[ring.length - 1];
      const index = remaining.findIndex(
        (part) => equal(last, part[0]) || equal(last, part[part.length - 1]),
      );
      if (index < 0) break;
      const [part] = remaining.splice(index, 1);
      const points = equal(last, part[0]) ? part : part.reverse();
      for (let i = 1; i < points.length; i++) ring.push(points[i]);
    }
    if (isRing(ring)) result.push(ring);
  }
  return result;
}
