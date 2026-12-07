import assert from 'node:assert/strict';
import test from 'node:test';
import { GameSession } from '../src/simulation/game.ts';
import { demo, grid } from '../src/world/grid.ts';
import { Terrain } from '../src/world/types.ts';
import { Chunks } from '../src/world/chunks.ts';
import { geographic, project } from '../src/world/coordinates.ts';
import { raycast, lineOfSight } from '../src/world/collision.ts';

const advance = (game, steps) => {
  for (let i = 0; i < steps; i++) game.step();
};
test('snapshot JSON i powtórka odtwarzają pełny stan, w tym cache nawigacji i generator', () => {
  const world = demo(),
    config = { seed: 33, population: 250 };
  const game = new GameSession(world, config);
  assert.ok(game.place('safe', 4948));
  assert.ok(game.place('wall', 4950));
  assert.ok(game.start());
  advance(game, 12);
  const loaded = GameSession.load(JSON.parse(JSON.stringify(game.snapshot())));
  assert.equal(loaded.checksum(), game.checksum());
  advance(game, 29);
  advance(loaded, 29);
  const replay = GameSession.replay(world, config, game.commandLog(), game.tick);
  assert.deepEqual(loaded.snapshot(), game.snapshot());
  assert.equal(replay.checksum(), game.checksum());
});
test('polecenia są walidowane, kopiowane i emitowane po wykonaniu', () => {
  const game = new GameSession(grid(10), { population: 20 });
  const events = [];
  const remove = game.events.subscribe((event) => {
    events.push(event);
    assert.equal(game.objects.length, 1);
    assert.equal(game.start(), false);
    event.entry.command.i = 4;
  });
  assert.equal(game.dispatch({ type: 'place', i: 1, kind: '__proto__', player: 1 }), false);
  assert.equal(game.dispatch({ type: 'place', i: 1, kind: 'guard', player: 2 }), false);
  assert.equal(game.dispatch({ type: 'place', i: 1, kind: 'guard', player: 1 }), true);
  assert.equal(game.commandLog()[0].command.i, 1);
  assert.equal(events.length, 1);
  remove();
  game.close();
  assert.equal(game.start(), false);
});
test('walidacja odrzuca złą wersję, zdublowane encje i niedozwolone tereny', () => {
  const game = new GameSession(grid(10), { population: 2 });
  for (const corrupt of [
    (s) => {
      s.version = 2;
    },
    (s) => {
      s.units[1].id = s.units[0].id;
    },
    (s) => {
      s.world.cells[s.units[0].i] = Terrain.Building;
    },
  ]) {
    const snapshot = game.snapshot();
    corrupt(snapshot);
    assert.throws(() => GameSession.load(snapshot), /Nieprawidłowy zapis/);
  }
});
test('A* odświeża trasę po budowie i rozebraniu barykady', () => {
  const game = new GameSession(grid(5), { population: 8 });
  assert.deepEqual(game.route(0, 4), [0, 1, 2, 3, 4]);
  assert.ok(game.place('wall', 2));
  assert.ok(!game.route(0, 4).includes(2));
  assert.ok(game.remove(2));
  assert.deepEqual(game.route(0, 4), [0, 1, 2, 3, 4]);
});
test('sprawdzanie linii po skosie uwzględnia narożnik ściany', () => {
  const world = grid(6);
  assert.ok(lineOfSight(world, [0.5, 0.5], [5.5, 5.5]));
  assert.ok(lineOfSight(world, [0.5, 1.5], [1, 1]));
  world.cells[1] = Terrain.Wall;
  assert.equal(raycast(world, [0.5, 0.5], [5.5, 5.5]), 1);
  assert.equal(raycast(world, [-1, 0], [1, 0]), -1);
});
test('sektory obejmują krawędź mapy o wymiarze niepodzielnym przez rozmiar sektora', () => {
  const chunks = new Chunks(17, 8);
  assert.deepEqual(chunks.bounds(chunks.cellKey(17 * 17 - 1)), {
    x: 16,
    y: 16,
    width: 1,
    height: 1,
  });
  assert.deepEqual([...chunks.within(7, 7, 8, 8)], [0, 1, 3, 4]);
  assert.deepEqual([...chunks.within(100, 100, 101, 101)], []);
});
test('projekcja szerokości i długości jest odwracalna', () => {
  const bounds = [50, 20, 52, 24];
  assert.deepEqual(project(bounds, 51, 21), [0.25, 0.5]);
  assert.deepEqual(geographic(bounds, [0.25, 0.5]), [51, 21]);
});

test('obserwator efektów nie zmienia stanu ani deterministyczności nawet przy błędzie', () => {
  const world = grid(5),
    config = { population: 20, seed: 3 };
  const a = new GameSession(world, config),
    b = new GameSession(world, config);
  let shots = 0;
  b.onVisual = (event) => {
    if (event.kind === 'shot') shots++;
    throw Error('renderer');
  };
  for (const g of [a, b]) {
    assert.ok(g.place('guard', 12));
    assert.ok(g.start());
    advance(g, 10);
  }
  assert.ok(shots > 0);
  assert.equal(a.checksum(), b.checksum());
});
