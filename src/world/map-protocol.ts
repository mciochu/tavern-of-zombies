import type { Bounds, OsmElement, World } from './types.ts';

export interface MapRequest {
  id: number;
  elements: OsmElement[];
  bounds: Bounds;
  label: string;
}
export type MapResponse = { id: number; world: World } | { id: number; error: string };
