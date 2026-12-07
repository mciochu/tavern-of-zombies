import { importMap } from '../world/import-osm.ts';
import type { Bounds, OsmElement, World } from '../world/types.ts';
import type { MapRequest, MapResponse } from '../world/map-protocol.ts';

declare const __MAP_WORKER_SOURCE__: string;
export type MapImporter = (
  elements: OsmElement[],
  bounds: Bounds,
  label: string,
  resolution?: number,
) => World | Promise<World>;
let sequence = 0;

export async function backgroundImport(
  elements: OsmElement[],
  bounds: Bounds,
  label: string,
  resolution = 100,
) {
  if (
    typeof Worker === 'undefined' ||
    typeof __MAP_WORKER_SOURCE__ === 'undefined' ||
    (elements.length < 500 && resolution < 200)
  )
    return importMap(elements, bounds, label, resolution);
  const url = URL.createObjectURL(new Blob([__MAP_WORKER_SOURCE__], { type: 'text/javascript' }));
  let worker: Worker | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const active = new Worker(url);
    worker = active;
    const id = ++sequence;
    const request: MapRequest = { id, elements, bounds, label, resolution };
    return await new Promise<World>((resolve, reject) => {
      active.onmessage = ({ data }: MessageEvent<MapResponse>) => {
        if (data.id !== id) return;
        if ('world' in data) resolve(data.world);
        else reject(new Error(data.error));
      };
      active.onerror = reject;
      active.onmessageerror = reject;
      timeout = setTimeout(() => reject(new Error('Przekroczono czas importu mapy')), 30000);
      active.postMessage(request);
    });
  } catch {
    return importMap(elements, bounds, label, resolution);
  } finally {
    clearTimeout(timeout);
    worker?.terminate();
    URL.revokeObjectURL(url);
  }
}
