import { importMap } from './import-osm.ts';
import type { MapRequest, MapResponse } from './map-protocol.ts';

// The standalone bundle runs in a dedicated worker.
const worker = globalThis as unknown as {
  onmessage: (event: MessageEvent<MapRequest>) => void;
  postMessage(message: MapResponse, transfer: Transferable[]): void;
};
worker.onmessage = ({ data }) => {
  try {
    const world = importMap(data.elements, data.bounds, data.label, data.resolution);
    worker.postMessage({ id: data.id, world }, [world.cells.buffer]);
  } catch (error) {
    worker.postMessage(
      { id: data.id, error: error instanceof Error ? error.message : String(error) },
      [],
    );
  }
};
