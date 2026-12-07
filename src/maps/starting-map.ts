import data from './janik.json' with { type: 'json' };
import { importMap } from '../world/import-osm.ts';
import type { Bounds } from '../world/types.ts';

export function startingMap() {
  const [south, west, north, east] = data.bbox;
  const bounds: Bounds = [south, west, north, east];
  return importMap(data.elements, bounds, data.label);
}
