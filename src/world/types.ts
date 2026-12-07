import type { RoadInfo } from './roads.ts';
import type { BuildingIdentity } from './buildings.ts';

export const Terrain = {
  Ground: 0,
  Road: 1,
  Building: 2,
  Water: 3,
  Forest: 4,
  Wall: 5,
  Grass: 6,
  Field: 7,
  Developed: 8,
  Rail: 9,
  Barrier: 10,
} as const;
export type TerrainType = (typeof Terrain)[keyof typeof Terrain];
export type Point = [number, number];
export type Bounds = [number, number, number, number];
export interface Feature {
  type: TerrainType;
  pts: Point[];
  closed: boolean;
  holes?: Point[][];
  width?: number;
  bridge?: boolean;
  tunnel?: boolean;
  name?: string;
  osmId?: number;
  building?: BuildingIdentity;
  road?: RoadInfo;
}
export interface World {
  n: number;
  cells: Uint8Array;
  features: Feature[];
  label: string;
  real: boolean;
  geography?: { bounds: Bounds };
}
export interface OsmPoint {
  lat: number;
  lon: number;
}
export interface OsmElement {
  type: string;
  id?: number;
  tags?: Record<string, string | undefined>;
  geometry?: OsmPoint[];
  members?: { type: string; ref: number; role: string; geometry?: OsmPoint[] }[];
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
}
export interface Place {
  name: string;
  detail: string;
  lat: number;
  lon: number;
}
export interface MapProvider {
  search(name: string): Promise<Place[]>;
  load(place: Place, km: number, progress?: (done: number, total: number) => void): Promise<World>;
}
