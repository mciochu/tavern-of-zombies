import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSession } from '../src/simulation/game.ts';
import { grid } from '../src/world/grid.ts';
import { Terrain } from '../src/world/types.ts';
import { defensePosition, positionCell } from '../src/world/surface.ts';
import { destroyWall } from '../src/defense/construction.ts';
import { zoneStatus, planFortification } from '../src/defense/zones.ts';
function real() {
  return { ...grid(), real: true, geography: { bounds: [50.9716, 21.3161, 50.977, 21.3247] } };
}
const polygon = [
  [10, 10],
  [14, 10],
  [14, 14],
  [10, 14],
];
test('brama na siatce blokuje nawigację, odblokowuje ją i zapisuje stan', () => {
  const g = new GameSession(grid(10), { population: 1, seed: 1 });
  const i = 55;
  assert.ok(g.place('gate', i));
  assert.equal(g.g.cells[i], Terrain.Ground);
  assert.ok(g.toggleGateAt([5.5, 5.5]));
  assert.equal(g.g.cells[i], Terrain.Wall);
  const loaded = GameSession.load(g.snapshot());
  assert.equal(loaded.objects[0].open, false);
  assert.ok(loaded.toggleGateAt([5.5, 5.5]));
  assert.equal(loaded.g.cells[i], Terrain.Ground);
});
test('brama nie zamyka się na jednostce i nie może być sterowana przez obcego gracza', () => {
  const g = new GameSession(grid(10), { population: 1 });
  const i = g.units[0].i;
  assert.ok(g.place('gate', i));
  assert.equal(g.toggleGateAt(defensePosition(g.g, g.objects[0])), false);
  assert.equal(g.dispatch({ type: 'toggleGate', i, player: 2 }), false);
});
test('obwód jest atomowy, fizycznie zamknięty i ma dokładnie jedną bramę', () => {
  const g = new GameSession(real(), { population: 5, seed: 1 });
  const plan = planFortification(g, polygon, true);
  assert.equal(plan.error, undefined);
  assert.ok(g.fortify(polygon, true));
  const z = g.zones[0];
  assert.equal(g.objects.length, z.segments);
  assert.equal(g.budget, 1000 - plan.cost);
  const gate = g.objects.find((o) => o.kind === 'gate');
  assert.equal(g.objects.filter((o) => o.kind === 'gate').length, 1);
  assert.equal(zoneStatus(g, z), 'open');
  const [x, y] = gate.point;
  assert.ok(g.ground.clear([x, y - 1], [x, y + 1]));
  assert.ok(g.toggleGateAt(gate.point));
  assert.equal(zoneStatus(g, z), 'secured');
  assert.ok(!g.ground.clear([x, y - 1], [x, y + 1]));
  assert.ok(!g.ground.clear([9, 12], [11, 12]));
  assert.equal(GameSession.load(g.snapshot()).checksum(), g.checksum());
  assert.equal(
    GameSession.replay(real(), { population: 5, seed: 1 }, g.commandLog(), 0).checksum(),
    g.checksum(),
  );
  destroyWall(
    g,
    g.objects.find((o) => o.kind === 'wall'),
  );
  assert.equal(zoneStatus(g, z), 'breached');
});
test('strefa odrzuca samoprzecięcia, brak środków i nie zmienia stanu', () => {
  const g = new GameSession(real(), { population: 5, seed: 1, budget: 10 });
  const before = g.checksum();
  assert.equal(g.fortify(polygon, true), false);
  assert.equal(
    g.fortify(
      [
        [10, 10],
        [14, 14],
        [10, 14],
        [14, 10],
      ],
      true,
    ),
    false,
  );
  assert.equal(g.checksum(), before);
});
test('strefa chroni tylko po zamknięciu i bez zombie w środku', () => {
  const g = new GameSession(real(), { population: 5, seed: 1 });
  assert.ok(g.fortify(polygon, true));
  const z = g.zones[0],
    gate = g.objects.find((o) => o.kind === 'gate');
  assert.ok(g.start());
  const civil = g.units.find((u) => u.kind === 'civil'),
    zombie = g.units.find((u) => u.kind === 'zombie');
  function move(u, p) {
    u.motion.point = [...p];
    u.motion.previous = [...p];
    u.i = u.previous = positionCell(g.g, p);
  }
  move(civil, z.target);
  move(zombie, [80, 80]);
  for (const u of g.units.filter((u) => u !== civil && u !== zombie)) move(u, [81, 81]);
  assert.equal(zoneStatus(g, z), 'open');
  g.step();
  assert.equal(g.saved, 0);
  move(civil, z.target);
  assert.ok(g.toggleGateAt(gate.point));
  move(zombie, z.target);
  assert.equal(zoneStatus(g, z), 'infected');
  move(zombie, [80, 80]);
  assert.equal(zoneStatus(g, z), 'secured');
  g.step();
  assert.equal(g.saved, 0);
  assert.equal(g.counts().protected, 1);
});
test('linia barykad blokuje przejście, a zbyt długi odcinek nie pobiera budżetu', () => {
  const g = new GameSession(real(), { population: 5, seed: 1 });
  assert.ok(
    g.fortify(
      [
        [10, 10],
        [14, 10],
      ],
      false,
    ),
  );
  assert.ok(!g.ground.clear([12, 9], [12, 11]));
  const before = g.checksum();
  assert.equal(
    g.fortify(
      [
        [1, 1],
        [99, 99],
      ],
      false,
    ),
    false,
  );
  assert.equal(g.checksum(), before);
});

test('cywil przechodzi otwartą bramą i czeka na zamknięcie', () => {
  const g = new GameSession(real(), { population: 5, seed: 1 });
  assert.ok(g.fortify(polygon, true));
  const z = g.zones[0],
    gate = g.objects.find((o) => o.kind === 'gate');
  assert.ok(g.start());
  const c = g.units.find((u) => u.kind === 'civil');
  const [x, y] = gate.point;
  const p = [x, y - 1.1];
  for (const u of g.units) {
    const point = u === c ? p : [80 + u.id * 0.2, 80];
    u.motion.point = [...point];
    u.motion.previous = [...point];
    u.i = u.previous = positionCell(g.g, point);
  }
  for (let i = 0; i < 24; i++) g.step();
  assert.ok(c.motion.point[1] > y);
  assert.equal(g.saved, 0);
  assert.ok(g.toggleGateAt(gate.point));
  g.step();
  assert.equal(g.saved, 0);
  assert.equal(g.counts().protected, 1);
});
