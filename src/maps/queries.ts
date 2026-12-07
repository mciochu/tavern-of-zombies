import type { Bounds, Place } from '../world/types.ts';
import { pl } from '../i18n/pl.ts';
const POLAND_WINDOW = [48.95, 13.95, 55, 24.3] as const;
export function placeQuery(name: string) {
  name = name.trim();
  if (name.length < 2 || name.length > 80 || /[\u0000-\u001f]/.test(name))
    throw Error(pl.invalidName);
  return (
    '[out:json][timeout:20];' +
    '(nwr["name"=' +
    JSON.stringify(name) +
    ']["place"~"^(city|town|village|hamlet|isolated_dwelling|suburb|locality)$"](' +
    POLAND_WINDOW.join(',') +
    '););out center 30;'
  );
}
export function mapQuery(place: Place, km: number): { bbox: Bounds; query: string } {
  if (
    !Number.isFinite(place.lat) ||
    !Number.isFinite(place.lon) ||
    place.lat < POLAND_WINDOW[0] ||
    place.lat > POLAND_WINDOW[2] ||
    place.lon < POLAND_WINDOW[1] ||
    place.lon > POLAND_WINDOW[3] ||
    ![0.6, 1.2, 2.4].includes(km)
  )
    throw Error(pl.invalidArea);
  const dy = km / 222.24,
    dx = dy / Math.cos((place.lat * Math.PI) / 180);
  const bbox: Bounds = [place.lat - dy, place.lon - dx, place.lat + dy, place.lon + dx],
    b = '(' + bbox.map((x) => x.toFixed(6)).join(',') + ')';
  return {
    bbox,
    query:
      '[out:json][timeout:20];(' +
      [
        'way["building"]',
        'way["highway"]',
        'way["waterway"]',
        'way["railway"]',
        'way["barrier"~"^(wall|fence|hedge|retaining_wall)$"]',
        'wr["natural"~"^(water|wood|grassland|scrub)$"]',
        'wr["landuse"~"^(forest|reservoir|grass|meadow|recreation_ground|village_green|farmland|farmyard|orchard|vineyard|plant_nursery|allotments|residential|industrial|commercial|retail)$"]',
        'wr["leisure"="park"]',
        'wr["amenity"="parking"]',
        'wr["water"]',
        'relation["type"="multipolygon"]["building"]',
      ]
        .map((selector) => selector + b + ';')
        .join('') +
      ');out geom;',
  };
}
