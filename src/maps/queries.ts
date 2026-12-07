import type { Bounds, Place } from '../world/types.ts';
import { BUSINESS_AMENITIES } from '../world/buildings.ts';
import { pl } from '../i18n/pl.ts';
export const MAP_SIZES = [0.6, 1.2, 2.4, 5, 10] as const;
const POLAND_WINDOW = [48.95, 13.95, 55, 24.3] as const;
export function placeQuery(name: string) {
  name = name.trim();
  if (name.length < 2 || name.length > 80 || /[\u0000-\u001f]/.test(name))
    throw Error(pl.invalidName);
  return (
    '[out:json][timeout:20];(nwr["name"=' +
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
    !MAP_SIZES.some((size) => size === km)
  )
    throw Error(pl.invalidArea);
  const dy = km / 222.24;
  const dx = dy / Math.cos((place.lat * Math.PI) / 180);
  const bbox: Bounds = [place.lat - dy, place.lon - dx, place.lat + dy, place.lon + dx];
  return { bbox, query: geometryQuery(bbox) };
}
const amenities = Object.keys(BUSINESS_AMENITIES).join('|');

export function geometryQuery(bounds: Bounds) {
  const box = '(' + bounds.map((value) => value.toFixed(7)).join(',') + ')';
  const selectors = [
    'way["building"]',
    'way["highway"]',
    'wr["area:highway"]',
    'relation["highway"]["area"="yes"]["type"="multipolygon"]',
    'way["waterway"]',
    'way["railway"]',
    'way["barrier"~"^(wall|fence|hedge|retaining_wall)$"]',
    'wr["natural"~"^(water|wood|grassland|scrub)$"]',
    'wr["landuse"~"^(forest|reservoir|grass|meadow|recreation_ground|village_green|farmland|farmyard|orchard|vineyard|plant_nursery|allotments|residential|industrial|commercial|retail)$"]',
    'wr["leisure"="park"]',
    'wr["amenity"="parking"]',
    'wr["water"]',
    'relation["type"="multipolygon"]["building"]',
    'nwr["shop"]',
    'nwr["amenity"~"^(' + amenities + ')$"]',
    'nwr["man_made"="works"]',
    'nwr["industrial"]',
    'nwr["craft"]',
    'nwr["office"]',
    'nwr["healthcare"]',
    'nwr["tourism"~"^(hotel|guest_house|hostel|motel)$"]',
    'nwr["leisure"~"^(sports_centre|sports_hall|stadium|fitness_centre)$"]',
    'nwr["railway"~"^(station|halt)$"]',
    'nwr["public_transport"="station"]',
  ];
  return '[out:json][timeout:20];(' + selectors.map((s) => s + box + ';').join('') + ');out geom;';
}

export function quarter([south, west, north, east]: Bounds): Bounds[] {
  const lat = (south + north) / 2,
    lon = (west + east) / 2;
  return [
    [south, west, lat, lon],
    [south, lon, lat, east],
    [lat, west, north, lon],
    [lat, lon, north, east],
  ];
}
