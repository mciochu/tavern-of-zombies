import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/simulation/game.ts';
import { grid, index, demo, pass } from '../src/world/grid.ts';
import { flow } from '../src/navigation/flow.ts';
import { importMap } from '../src/world/import-osm.ts';
test('flow omija ścianę', () => {
  const g = grid(5);
  g.cells[index(g, 2, 2)] = 2;
  assert.equal(flow(g, [index(g, 3, 2)])[index(g, 1, 2)], 4);
});
test('budżet i zwrot zachowują rodzaj terenu, źródło nie jest zmieniane', () => {
  const g = grid(10);
  g.cells[12] = 1;
  const a = new Game(g, { population: 10 });
  assert.ok(a.place('wall', 12));
  assert.equal(a.budget, 988);
  assert.equal(g.cells[12], 1);
  assert.equal(a.g.cells[12], 5);
  assert.ok(a.remove(12));
  assert.equal(a.budget, 1000);
  assert.equal(a.g.cells[12], 1);
});
test('import rozpoznaje budynek', () => {
  const g = importMap(
    [
      {
        type: 'way',
        tags: { building: 'yes' },
        geometry: [
          { lat: 0.2, lon: 0.2 },
          { lat: 0.2, lon: 0.4 },
          { lat: 0.4, lon: 0.4 },
          { lat: 0.4, lon: 0.2 },
          { lat: 0.2, lon: 0.2 },
        ],
      },
    ],
    [0, 0, 1, 1],
    'fixture',
  );
  assert.equal(g.cells[index(g, 30, 70)], 2);
  assert.equal(g.real, true);
});
test('zachowanie populacji i deterministyczność', () => {
  const make = () => {
    const a = new Game(demo(), { population: 200, seed: 42 });
    a.place('safe', 4948);
    a.start();
    for (let i = 0; i < 200; i++) a.step();
    assert.ok(a.units.every((u) => pass(a.g, u.i)));
    return a.counts();
  };
  const a = make();
  assert.deepEqual(a, make());
  assert.equal(a.civil + a.protected + a.zombie + a.saved + a.dead, 200);
});
test('zakaz budowy podczas epidemii', () => {
  const a = new Game(grid(10), { population: 30 });
  a.start();
  assert.equal(a.place('guard', 1), false);
});
test('mała populacja: dokładna liczba początkowych zakażeń', () => {
  const a = new Game(grid(10), { population: 3 });
  a.start();
  assert.equal(a.counts().zombie, 3);
});
test('brak środków, nieprawidłowy indeks i duplikat', () => {
  const a = new Game(grid(10), { population: 4, budget: 85 });
  assert.equal(a.place('wall', -1), false);
  assert.ok(a.place('guard', 1));
  assert.equal(a.place('guard', 1), false);
  assert.equal(a.place('wall', 2), false);
  assert.equal(a.budget, 0);
});
test('schron chroni cywila', () => {
  const a = new Game(grid(10), { population: 10 });
  a.start();
  const u = a.units.find((u) => u.kind === 'civil');
  a.objects.push({ id: 1, kind: 'safe', i: u.i, hp: 0, base: 0 });
  a.random = () => 0.99;
  a.step();
  assert.ok(a.counts().protected > 0);
  assert.equal(a.saved, 0);
});
test('barykada nie blokuje jednostki na jej polu', () => {
  const a = new Game(grid(10), { population: 10 });
  const i = a.units[0].i;
  assert.ok(a.place('wall', i));
  assert.ok(a.units.every((u) => u.i !== i));
});
