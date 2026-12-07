import { backgroundImport } from './background-import.ts';
import type { MapImporter } from './background-import.ts';
import type { MapProvider, Place, OsmElement } from '../world/types.ts';
import { geometryQuery, placeQuery, mapQuery, quarter } from './queries.ts';
import { pl } from '../i18n/pl.ts';
interface OsmResponse {
  elements: OsmElement[];
  remark?: string;
}
const ENDPOINTS = [
  'https://ovp.dresel.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter',
] as const;
type Cache = Pick<Storage, 'getItem' | 'setItem'>;
function decode(value: unknown): OsmResponse {
  if (
    !value ||
    typeof value !== 'object' ||
    !('elements' in value) ||
    !Array.isArray(value.elements)
  )
    throw Error(pl.invalidData);
  return value as OsmResponse;
}
export class OverpassProvider implements MapProvider {
  private next = 0;
  private queue: Promise<unknown> = Promise.resolve();
  private readonly fetcher: typeof fetch;
  private readonly cache?: Cache;
  private readonly endpoints: readonly string[];
  private readonly importer: MapImporter;
  constructor(
    fetcher: typeof fetch = fetch,
    cache?: Cache,
    endpoint: string | readonly string[] = ENDPOINTS,
    importer: MapImporter = backgroundImport,
  ) {
    this.fetcher = fetcher.bind(globalThis);
    this.cache = cache;
    this.endpoints = typeof endpoint === 'string' ? [endpoint] : [...endpoint];
    this.importer = importer;
  }
  private request(query: string): Promise<OsmResponse> {
    const work = this.queue.then(() => this.perform(query));
    this.queue = work.catch(() => {});
    return work;
  }
  private async perform(query: string): Promise<OsmResponse> {
    const key = 'toz:osm:v2:' + query;
    try {
      const raw = this.cache?.getItem(key);
      if (raw) {
        const item = JSON.parse(raw);
        if (Date.now() - item.time < 86400000) return decode(item.data);
      }
    } catch {}
    const now = Date.now();
    if (now < this.next) await new Promise((r) => setTimeout(r, this.next - now));
    this.next = Date.now() + 2500;
    const encoded = new URLSearchParams({ data: query });
    let failure: unknown;
    for (const endpoint of this.endpoints) {
      try {
        const url = new URL(endpoint);
        url.search = encoded.toString();
        const response = await this.fetcher(url, { signal: AbortSignal.timeout(24000) });
        if (!response.ok) throw Error('Serwer map: HTTP ' + response.status + '. Spróbuj później.');
        const data = decode(await response.json());
        if (data.remark) throw Error(pl.incompleteMap);
        try {
          this.cache?.setItem(key, JSON.stringify({ time: Date.now(), data }));
        } catch {}
        return data;
      } catch (error) {
        failure = error;
      }
    }
    throw new Error(
      'Dostawcy map chwilowo nie odpowiadają. Spróbuj później lub wybierz mapę demo.',
      {
        cause: failure,
      },
    );
  }
  async search(name: string): Promise<Place[]> {
    const data = await this.request(placeQuery(name));
    return data.elements.flatMap((o) => {
      const lat = o.lat ?? o.center?.lat,
        lon = o.lon ?? o.center?.lon;
      if (
        typeof lat !== 'number' ||
        typeof lon !== 'number' ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lon)
      )
        return [];
      return [
        {
          name: o.tags?.name ?? name,
          detail: [o.tags?.place, o.tags?.['addr:province'], o.tags?.['addr:district']]
            .filter(Boolean)
            .join(' · '),
          lat,
          lon,
        },
      ];
    });
  }
  async load(place: Place, km: number, progress?: (done: number, total: number) => void) {
    const { bbox, query } = mapQuery(place, km);
    const sectors = km >= 10 ? quarter(bbox) : [bbox];
    const byId = new Map<string, OsmElement>();
    const withoutId: OsmElement[] = [];
    const append = (data: OsmResponse) => {
      for (const element of data.elements) {
        if (element.id === undefined) {
          withoutId.push(element);
        } else {
          const key = element.type + '/' + element.id;
          const previous = byId.get(key);
          if (
            !previous ||
            (element.geometry?.length ?? element.members?.length ?? 0) >
              (previous.geometry?.length ?? previous.members?.length ?? 0)
          )
            byId.set(key, element);
        }
      }
    };
    for (const [index, sector] of sectors.entries()) {
      progress?.(index, sectors.length);
      try {
        append(await this.request(sectors.length === 1 ? query : geometryQuery(sector)));
      } catch (error) {
        if (km < 5) throw error;
        for (const piece of quarter(sector)) append(await this.request(geometryQuery(piece)));
      }
    }
    const elements = [...byId.values(), ...withoutId];
    if (!elements.length) throw Error(pl.emptyMap);
    progress?.(sectors.length, sectors.length);
    return this.importer(
      elements,
      bbox,
      place.name + ' · ' + km + ' km',
      km >= 5 ? Math.round(km * 40) : 100,
    );
  }
}
