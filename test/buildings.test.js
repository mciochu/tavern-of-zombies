import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDINGS } from '../src/world/buildings.ts';
import { importMap } from '../src/world/import-osm.ts';
import { Ground } from '../src/world/surface.ts';
import { geometryQuery, mapQuery, quarter } from '../src/maps/queries.ts';
import { cellMetres } from '../src/world/coordinates.ts';

const bbox = [50, 21, 51, 22];
const polygon = (id, x0, y0, x1, y1, tags) => ({
  type: 'way',
  id,
  tags,
  geometry: [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
    [x0, y0],
  ].map(([lon, lat]) => ({ lon, lat })),
});

test('biblioteka i fabryka są oznaczane z tagów budynku', () => {
  const map = importMap(
    [
      polygon(1, 21.1, 50.1, 21.15, 50.15, {
        building: 'yes',
        amenity: 'library',
        name: 'Biblioteka',
      }),
      polygon(2, 21.2, 50.1, 21.25, 50.15, { building: 'industrial', man_made: 'works' }),
      polygon(3, 21.3, 50.1, 21.35, 50.15, { building: 'yes' }),
    ],
    bbox,
    'fixture',
  );
  assert.deepEqual(
    map.features.map((f) => f.building.kind),
    ['library', 'factory', 'unknown'],
  );
  assert.ok(BUILDINGS.factory.roles.includes('production'));
  assert.ok(BUILDINGS.library.roles.includes('knowledge'));
  assert.equal(new Ground(map).buildingAt([11, 88])?.building.id, 'way/1:0');
});

test('piekarnia i sklep wewnątrz zachowują współdzielony obrys i osobne funkcje', () => {
  const map = importMap(
    [
      polygon(5, 21.1, 50.1, 21.15, 50.15, { building: 'residential' }),
      {
        type: 'node',
        id: 10,
        lat: 50.115,
        lon: 21.115,
        tags: { shop: 'bakery', name: 'Piekarnia' },
      },
      {
        type: 'node',
        id: 11,
        lat: 50.125,
        lon: 21.125,
        tags: { shop: 'convenience', name: 'Sklep' },
      },
      {
        type: 'node',
        id: 12,
        lat: 50.25,
        lon: 21.25,
        tags: { amenity: 'library', name: 'Poza budynkiem' },
      },
    ],
    bbox,
    'fixture',
  );
  const building = map.features[0].building;
  assert.equal(map.features.length, 1);
  assert.equal(building.kind, 'bakery');
  assert.deepEqual(
    building.uses.map((use) => [use.kind, use.source]),
    [
      ['bakery', 'poi'],
      ['grocery', 'poi'],
      ['home', 'footprint'],
    ],
  );
});

test('teren szkoły nadaje nazwę budynkowi szkoły bez przemianowywania garażu', () => {
  const map = importMap(
    [
      polygon(1, 21.12, 50.12, 21.16, 50.16, { building: 'school' }),
      polygon(2, 21.17, 50.17, 21.18, 50.18, { building: 'garage' }),
      polygon(3, 21.1, 50.1, 21.2, 50.2, { amenity: 'school', name: 'Szkoła podstawowa' }),
    ],
    bbox,
    'fixture',
  );
  assert.equal(map.features.length, 2);
  assert.equal(map.features[0].building.uses[0].name, 'Szkoła podstawowa');
  assert.equal(map.features[1].building.kind, 'garage');
});

test('10 km to cztery kwadranty jednego obszaru, z klasami obiektów w zapytaniu', () => {
  const { bbox, query } = mapQuery({ lat: 50.9743388, lon: 21.3203588 }, 10);
  const [south, west, north, east] = bbox;
  const [sw, se, nw, ne] = quarter(bbox);
  assert.deepEqual([sw[0], sw[1], ne[2], ne[3]], [south, west, north, east]);
  assert.equal(sw[3], se[1]);
  assert.equal(sw[2], nw[0]);
  assert.equal(se[2], ne[0]);
  assert.equal(nw[3], ne[1]);
  assert.match(query, /library/);
  assert.match(geometryQuery(se), /nwr\["shop"\]/);
  const metres = cellMetres({ n: 400, geography: { bounds: bbox } });
  assert.ok(metres.every((value) => Math.abs(value * 400 - 10000) < 20));
  assert.throws(() => mapQuery({ lat: 51, lon: 21 }, 12));
});
