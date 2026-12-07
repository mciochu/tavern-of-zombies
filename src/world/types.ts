export const Terrain = { Ground: 0, Road: 1, Building: 2, Water: 3, Forest: 4, Wall: 5 } as const;
export type TerrainType = (typeof Terrain)[keyof typeof Terrain];
export type Point = [number, number];
export type Bounds = [number, number, number, number];
export interface Feature {
  type: TerrainType;
  pts: Point[];
  closed: boolean;
}
export interface World {
  n: number;
  cells: Uint8Array;
  features: Feature[];
  label: string;
  real: boolean;
  geography?: { bounds: Bounds };
}
export interface OsmElement {
  type: string;
  id?: number;
  tags?: Record<string, string | undefined>;
  geometry?: { lat: number; lon: number }[];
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
  load(place: Place, km: number): Promise<World>;
}
