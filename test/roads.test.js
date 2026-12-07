import assert from 'node:assert/strict';
import test from 'node:test';
import { BUILDING_COLORS } from '../src/render/building-colors.ts';
import { BUILDINGS } from '../src/world/buildings.ts';
import { roadInfo, roadWidth } from '../src/world/roads.ts';
import { geographic } from '../src/world/coordinates.ts';
import { importMap } from '../src/world/import-osm.ts';
import { Terrain } from '../src/world/types.ts';
import { Ground } from '../src/world/surface.ts';
import { SurfaceRoutes } from '../src/navigation/surface-routes.ts';
import { grid } from '../src/world/grid.ts';
import { paintRoadLine } from '../src/world/road-raster.ts';

const bbox = [50.9716, 21.3161, 50.977, 21.3247];
const latLon = ([x, y]) => {
  const [lat, lon] = geographic(bbox, [x / 100, y / 100]);
  return { lat, lon };
};
const way = (id, tags, points) => ({ type: 'way', id, tags, geometry: points.map(latLon) });
const square = (left, top, right, bottom) => [
  [left, top],
  [right, top],
  [right, bottom],
  [left, bottom],
  [left, top],
];

test('szerokość z OSM wygrywa z szerokością szacowaną i liczbą pasów', () => {
  assert.equal(roadWidth({ highway: 'primary', width: '8.5 m', lanes: '4' }), 8.5);
  assert.equal(roadWidth({ highway: 'primary', est_width: '7,4' }), 7.4);
  assert.equal(roadWidth({ highway: 'primary_link', lanes: '2' }), 7);
  assert.ok(roadWidth({ highway: 'footway' }) < roadWidth({ highway: 'service' }));
  assert.deepEqual(roadInfo({ highway: 'track', surface: 'gravel' }), {
    kind: 'track',
    surface: 'gravel',
  });
});

test('plac pieszy używa wielokąta, a drogi w budowie i tunele nie dodają przejazdu', () => {
  const g = importMap(
    [
      way(1, { 'area:highway': 'pedestrian', name: 'Rynek' }, square(30, 40, 50, 54)),
      way(2, { highway: 'construction' }, [
        [4, 25],
        [91, 25],
      ]),
      way(3, { highway: 'primary', tunnel: 'yes' }, [
        [4, 20],
        [91, 20],
      ]),
    ],
    bbox,
    'fixture',
  );
  const ground = new Ground(g);
  assert.equal(g.features.find((f) => f.osmId === 1).closed, true);
  assert.equal(ground.surfaceAt([42, 46]).road.name, 'Rynek');
  assert.equal(ground.terrain([42, 25]), Terrain.Ground);
  assert.equal(ground.terrain([42, 20]), Terrain.Ground);
  assert.equal(g.cells[20 * 100 + 42], Terrain.Ground);
});

test('raster zachowuje ciągłość długiej drogi i umożliwia przejście tylko po moście', () => {
  const g = grid(100);
  paintRoadLine(
    g,
    [
      [-12000, 50.25],
      [16000, 50.25],
    ],
    0.25,
    false,
  );
  assert.ok(g.cells.slice(5000, 5100).every((cell) => cell === Terrain.Road));
  const map = importMap(
    [
      way(1, { natural: 'water' }, square(45, 30, 55, 70)),
      way(2, { highway: 'residential', bridge: 'yes', width: '6' }, [
        [30, 45],
        [70, 45],
      ]),
      way(3, { highway: 'track', width: '3' }, [
        [30, 55],
        [70, 55],
      ]),
    ],
    bbox,
    'fixture',
  );
  const ground = new Ground(map);
  assert.ok(ground.clear([39, 45], [61, 45]));
  assert.ok(!ground.clear([39, 55], [61, 55]));
  assert.equal(map.cells[45 * 100 + 50], Terrain.Road);
  assert.equal(map.cells[55 * 100 + 50], Terrain.Water);
});

test('nawierzchnia wpływa na prędkość i szacowany czas dotarcia', () => {
  const map = importMap(
    [
      way(1, { highway: 'primary', width: '30', surface: 'asphalt' }, [
        [7, 35],
        [90, 35],
      ]),
      way(2, { highway: 'track', width: '30', surface: 'sand' }, [
        [7, 65],
        [90, 65],
      ]),
    ],
    bbox,
    'fixture',
  );
  const ground = new Ground(map);
  assert.ok(ground.movementFactor([50, 35]) > 1.2);
  assert.ok(ground.movementFactor([50, 65]) < 1);
  const routes = new SurfaceRoutes(ground);
  routes.update(0);
  const n = Math.max(12, Math.min(210, Math.ceil((map.n * ground.metres) / 3.8)));
  const index = (x, y) => Math.floor((y * n) / map.n) * n + Math.floor((x * n) / map.n);
  assert.ok(routes.field([[15, 35]])[index(75, 35)] < routes.field([[15, 65]])[index(75, 65)]);
});

test('paleta budynków obejmuje wszystkie typy i odróżnia kluczowe funkcje', () => {
  assert.deepEqual(Object.keys(BUILDING_COLORS).sort(), Object.keys(BUILDINGS).sort());
  assert.equal(
    new Set(
      ['home', 'shop', 'bakery', 'factory', 'school', 'library', 'unknown'].map(
        (k) => BUILDING_COLORS[k],
      ),
    ).size,
    7,
  );
});
