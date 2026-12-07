import type { Bounds, Place } from '../world/types.ts';
import { pl } from '../i18n/pl.ts';
const area = 'area["ISO3166-1"="PL"]["admin_level"="2"]->.pl;';
export function placeQuery(name: string) {
  name = name.trim();
  if (name.length < 2 || name.length > 80 || /[\u0000-\u001f]/.test(name))
    throw Error(pl.invalidName);
  return (
    '[out:json][timeout:35];' +
    area +
    '(nwr["place"~"^(city|town|village|hamlet|isolated_dwelling|suburb|locality)$"]["name"=' +
    JSON.stringify(name) +
    '](area.pl););out center 30;'
  );
}
export function mapQuery(place: Place, km: number): { bbox: Bounds; query: string } {
  if (
    !Number.isFinite(place.lat) ||
    !Number.isFinite(place.lon) ||
    place.lat < 49 ||
    place.lat > 55 ||
    place.lon < 14 ||
    place.lon > 24.3 ||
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
      '[out:json][timeout:50];' +
      area +
      '(way["building"](area.pl)' +
      b +
      ';way["highway"](area.pl)' +
      b +
      ';way["natural"~"^(water|wood)$"](area.pl)' +
      b +
      ';way["landuse"="forest"](area.pl)' +
      b +
      ';way["waterway"](area.pl)' +
      b +
      ';);out geom;',
  };
}
