import { Terrain } from '../../world/types.ts';
import type { TerrainType } from '../../world/types.ts';
import type { RoadKind, RoadSurface } from '../../world/roads.ts';
export const operational: Record<TerrainType, string> = {
  [Terrain.Ground]: '#51594b',
  [Terrain.Grass]: '#566348',
  [Terrain.Field]: '#68634b',
  [Terrain.Developed]: '#535650',
  [Terrain.Forest]: '#354b38',
  [Terrain.Road]: '#838781',
  [Terrain.Rail]: '#88877a',
  [Terrain.Barrier]: '#9f947e',
  [Terrain.Water]: '#344f60',
  [Terrain.Building]: '#a8a699',
  [Terrain.Wall]: '#d3ae79',
};
const roads: Record<RoadKind, string> = {
  major: '#a2a19a',
  local: '#858a86',
  service: '#747a75',
  track: '#8a8068',
  path: '#9a907a',
  pedestrian: '#99988a',
};
export function roadColor(kind: RoadKind, surface?: RoadSurface) {
  return surface === 'gravel'
    ? '#9a8b71'
    : surface === 'rough'
      ? '#776d58'
      : surface === 'earth'
        ? '#847963'
        : roads[kind];
}
