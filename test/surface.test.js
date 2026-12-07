import assert from 'node:assert/strict';
import test from 'node:test';
import { grid } from '../src/world/grid.ts';
import { Terrain } from '../src/world/types.ts';
import { Ground } from '../src/world/surface.ts';
import { importMap } from '../src/world/import-osm.ts';
import { GameSession } from '../src/simulation/game.ts';

const outline = (type, pts, extra = {}) => ({ type, pts, closed: true, ...extra });
function world(features) {
  return {
    ...grid(),
    real: true,
    geography: { bounds: [50.9716, 21.3161, 50.977, 21.3247] },
    features,
  };
}
const building = outline(Terrain.Building, [
  [20.15, 20.15],
  [25.5, 20.15],
  [20.15, 25.5],
]);

test('rzeczywisty obrys rozróżnia punkty w tej samej komórce i blokuje przecięcie', () => {
  const shape = outline(Terrain.Building, [
    [18, 18],
    [22, 18],
    [18, 22],
  ]);
  const ground = new Ground(world([shape]));
  assert.equal(ground.terrain([20.1, 19.1]), Terrain.Building);
  assert.equal(ground.terrain([20.9, 19.9]), Terrain.Ground);
  assert.ok(!ground.clear([17.9, 20], [20.8, 20]));
  assert.ok(ground.clear([20.9, 20], [20.9, 21]));
});

test('most przechodzi nad wodą, tunel i prawdziwy prześwit podwórza nie blokują', () => {
  const water = outline(Terrain.Water, [
    [49, 40],
    [52, 40],
    [52, 60],
    [49, 60],
  ]);
  const bridge = {
    type: Terrain.Road,
    pts: [
      [45, 50],
      [55, 50],
    ],
    closed: false,
    bridge: true,
    width: 8,
  };
  const courtyard = outline(
    Terrain.Building,
    [
      [60, 40],
      [70, 40],
      [70, 50],
      [60, 50],
    ],
    {
      holes: [
        [
          [63, 43],
          [67, 43],
          [67, 47],
          [63, 47],
        ],
      ],
    },
  );
  const tunnel = {
    type: Terrain.Barrier,
    pts: [
      [10, 10],
      [10, 20],
    ],
    closed: false,
    tunnel: true,
  };
  const ground = new Ground(world([water, bridge, courtyard, tunnel]));
  assert.equal(ground.terrain([50, 50]), Terrain.Road);
  assert.ok(ground.clear([48, 50], [53, 50]));
  assert.ok(!ground.clear([48, 48], [53, 48]));
  assert.ok(ground.clear([64, 44], [66, 46]));
  assert.ok(!ground.clear([62, 44], [65, 44]));
  assert.ok(ground.clear([9, 15], [11, 15]));
});
test('import rozpoznaje szerokość drogi, pola i relację z dziurą', () => {
  const p = (lon, lat) => ({ lon, lat });
  const a = p(21.1, 50.1),
    b = p(21.8, 50.1),
    c = p(21.8, 50.8),
    d = p(21.1, 50.8);
  const x = p(21.3, 50.3),
    y = p(21.6, 50.3),
    z = p(21.6, 50.6),
    w = p(21.3, 50.6);
  const member = (ref, role, geometry) => ({ type: 'way', ref, role, geometry });
  const g = importMap(
    [
      {
        type: 'relation',
        id: 10,
        tags: { type: 'multipolygon', natural: 'water' },
        members: [
          member(1, 'outer', [a, b, c]),
          member(2, 'outer', [a, d, c]),
          member(3, 'inner', [x, y, z, w, x]),
        ],
      },
      {
        type: 'way',
        id: 11,
        tags: { highway: 'residential', width: '8 m' },
        geometry: [p(21.05, 50.05), p(21.9, 50.05)],
      },
      {
        type: 'way',
        id: 12,
        tags: { landuse: 'farmland' },
        geometry: [p(21.85, 50.83), p(21.95, 50.83), p(21.95, 50.9), p(21.85, 50.83)],
      },
    ],
    [50, 21, 51, 22],
    'fixture',
  );
  assert.equal(g.features.find((f) => f.type === Terrain.Road).width, 8);
  assert.equal(g.features.find((f) => f.type === Terrain.Water).holes.length, 1);
  assert.ok(g.features.some((f) => f.type === Terrain.Field));
  const ground = new Ground(g);
  assert.equal(ground.terrain([45, 55]), Terrain.Ground);
  assert.equal(ground.terrain([20, 75]), Terrain.Water);
});
test('konstrukcje zachowują współrzędne, a symulacja nie skacze po kaflach', () => {
  const g = world([building]);
  const game = new GameSession(g, { population: 35, seed: 42 });
  assert.equal(game.placeAt('safe', [21, 21]), false);
  assert.ok(game.placeAt('guard', [50.12, 45.84]));
  assert.deepEqual(game.objects[0].point, [50.12, 45.84]);
  assert.ok(game.removeAt([50.2, 45.77]));
  assert.ok(game.placeAt('safe', [75.22, 55.42]));
  assert.ok(game.start());
  for (let i = 0; i < 8; i++) game.step();
  assert.ok(
    game.units.some(
      (u) => u.motion.point[0] % 1 !== 0.5 && u.motion.point[0] !== u.motion.previous[0],
    ),
  );
  assert.ok(game.units.every((u) => game.ground.clear(u.motion.previous, u.motion.point)));
  const loaded = GameSession.load(JSON.parse(JSON.stringify(game.snapshot())));
  for (let i = 0; i < 8; i++) {
    game.step();
    loaded.step();
  }
  assert.equal(game.checksum(), loaded.checksum());
  assert.equal(
    game.checksum(),
    GameSession.replay(g, game.scenario, game.commandLog(), game.tick).checksum(),
  );
});
test('zapis sprzed aktualizacji mapy nadal odtwarza jednostki i konstrukcje', () => {
  const g = world([building]);
  const game = new GameSession(g, { population: 8 });
  const legacy = game.snapshot();
  for (const unit of legacy.units) delete unit.motion;
  const restored = GameSession.load(legacy);
  assert.ok(restored.units.every((u) => restored.ground.traversable(u.motion.point)));
  assert.equal(restored.units.length, 8);
});
