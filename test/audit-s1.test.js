import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSession } from '../src/simulation/game.ts';
import { grid } from '../src/world/grid.ts';
import { destroyWall } from '../src/defense/construction.ts';
import { planFortification, zoneStatus } from '../src/defense/zones.ts';
const config = { population: 5, seed: 1 };
const real = () => ({
  ...grid(),
  real: true,
  geography: { bounds: [50.9716, 21.3161, 50.977, 21.3247] },
});
const polygon = [
  [10, 10],
  [14, 10],
  [14, 14],
  [10, 14],
];
test('AUD-F01: ostatni usunięty segment planu usuwa strefę i pozwala ją odbudować', () => {
  const g = new GameSession(real(), config);
  assert.ok(g.fortify(polygon, true));
  for (const o of [...g.objects]) assert.ok(g.removeAt(o.point));
  assert.equal(g.objects.length, 0);
  assert.equal(g.zones?.length ?? 0, 0);
  assert.equal(g.budget, g.scenario.budget);
  assert.ok(g.fortify(polygon, true));
});
test('AUD-F02: identyczna pozycja dwóch konstrukcji jest nieprawidłowym zapisem', () => {
  const g = new GameSession(real(), config);
  assert.ok(g.fortify(polygon, true));
  const s = g.snapshot();
  s.objects.push({ ...s.objects[0] });
  assert.throws(() => GameSession.load(s), /Nieprawidłowy zapis/);
  // Nakładające się koła sąsiednich segmentów legalnego obwodu pozostają poprawne.
  assert.equal(GameSession.load(g.snapshot()).checksum(), g.checksum());
});

test('ID konstrukcji i stref pozostają stabilne, a usunięte ID nie wracają', () => {
  const g = new GameSession(real(), config);
  assert.ok(g.fortify(polygon, true));
  const ids = g.objects.map((o) => o.id),
    z = g.zones[0].id;
  assert.equal(new Set(ids).size, ids.length);
  const gate = g.objects.find((o) => o.kind === 'gate');
  assert.ok(g.dispatch({ type: 'toggleGateId', id: gate.id, player: 1 }));
  assert.ok(g.dispatch({ type: 'removeZone', id: z, player: 1 }));
  assert.equal(g.objects.length, 0);
  const restored = GameSession.load(g.snapshot());
  assert.equal(restored.checksum(), g.checksum());
  for (const session of [g, restored]) assert.ok(session.fortify(polygon, true));
  assert.ok(g.objects.every((o) => o.id > Math.max(...ids)));
  assert.ok(g.zones[0].id > z);
  assert.equal(restored.checksum(), g.checksum());
  assert.equal(GameSession.replay(real(), config, g.commandLog(), 0).checksum(), g.checksum());
});
test('stary zapis v1 dostaje ID bez zmiany pierwotnego pliku i zachowuje saldo', () => {
  const g = new GameSession(real(), config);
  assert.ok(g.fortify(polygon, true));
  const s = g.snapshot();
  delete s.planHistory;
  delete s.nextDefenseId;
  delete s.nextZoneId;
  for (const o of s.objects) delete o.id;
  const old = structuredClone(s);
  const loaded = GameSession.load(s);
  assert.deepEqual(s, old);
  assert.equal(loaded.budget, g.budget);
  assert.deepEqual(
    loaded.objects.map((o) => o.id),
    g.objects.map((o) => o.id),
  );
  assert.equal(GameSession.load(loaded.snapshot()).checksum(), loaded.checksum());
});
test('odrzucone komendy ID i współrzędne poza mapą nie zmieniają snapshotu', () => {
  const g = new GameSession(grid(10), config);
  assert.ok(g.place('guard', 12));
  const before = g.checksum();
  for (const cmd of [
    { type: 'removeDefense', id: 999, player: 1 },
    { type: 'removeDefense', id: g.objects[0].id, player: 2 },
    { type: 'toggleGateId', id: g.objects[0].id, player: 1 },
    { type: 'removeZone', id: 1, player: 1 },
  ])
    assert.equal(g.dispatch(cmd), false);
  assert.equal(g.placeAt('guard', [10, 1]), false);
  assert.equal(g.removeAt([Infinity, 1]), false);
  assert.equal(g.checksum(), before);
});
test('nieprawidłowy identyfikator lub licznik zapisu są odrzucane', () => {
  const g = new GameSession(grid(10), config);
  g.place('guard', 12);
  g.place('guard', 13);
  for (const corrupt of [
    (s) => (s.objects[1].id = s.objects[0].id),
    (s) => (s.nextDefenseId = 1),
    (s) => delete s.objects[0].id,
    (s) => delete s.nextZoneId,
  ]) {
    const s = g.snapshot();
    corrupt(s);
    assert.throws(() => GameSession.load(s), /Nieprawidłowy zapis/);
  }
});
test('zniszczenie podczas epidemii zachowuje naruszoną strefę, nie zwraca środków', () => {
  const g = new GameSession(real(), config);
  assert.ok(g.fortify(polygon, true));
  const z = g.zones[0],
    budget = g.budget;
  assert.ok(g.start());
  for (const o of [...g.objects]) destroyWall(g, o);
  assert.equal(g.zones.length, 1);
  assert.equal(zoneStatus(g, z), 'breached');
  assert.equal(g.budget, budget);
  assert.equal(g.dispatch({ type: 'removeZone', id: z.id, player: 1 }), false);
  assert.equal(GameSession.load(g.snapshot()).checksum(), g.checksum());
});
test('stary zapis ze strefą widmo migruje do prawidłowego planu', () => {
  const g = new GameSession(real(), config);
  g.fortify(polygon, true);
  const s = g.snapshot();
  s.objects = [];
  s.budget = g.scenario.budget;
  delete s.planHistory;
  delete s.nextDefenseId;
  delete s.nextZoneId;
  const loaded = GameSession.load(s);
  assert.equal(loaded.zones.length, 0);
  assert.ok(loaded.fortify(polygon, true));
  assert.ok(loaded.zones[0].id > s.zones[0].id);
});

test('CommandResult wyjaśnia odrzucenie i rozlicza dokładny koszt oraz ID', () => {
  const g = new GameSession(grid(10), { ...config, budget: 85 });
  const first = g.execute({ type: 'place', kind: 'guard', i: 12, player: 1 });
  assert.deepEqual(first, { ok: true, actualCost: 85, affectedIds: [1] });
  const before = g.checksum();
  assert.deepEqual(g.execute({ type: 'place', kind: 'guard', i: 13, player: 1 }), {
    ok: false,
    reason: 'insufficientFunds',
    actualCost: 0,
  });
  assert.equal(g.execute({ type: 'removeDefense', id: 1, player: 2 }).reason, 'forbidden');
  assert.equal(g.checksum(), before);
  assert.deepEqual(g.execute({ type: 'removeDefense', id: 1, player: 1 }), {
    ok: true,
    actualCost: -85,
    affectedIds: [1],
  });
  assert.equal(g.execute({ type: 'removeDefense', id: 1, player: 1 }).reason, 'missingObject');
});

test('duplikat geometrii jest odrzucany również przy różnych ID i w starym formacie', () => {
  const g = new GameSession(real(), config);
  assert.ok(g.fortify(polygon, true));
  const s = g.snapshot();
  s.objects.push({ ...s.objects[0], id: s.nextDefenseId++ });
  assert.throws(() => GameSession.load(s), /Nieprawidłowy zapis/);
  delete s.planHistory;
  delete s.nextDefenseId;
  delete s.nextZoneId;
  for (const o of s.objects) delete o.id;
  assert.throws(() => GameSession.load(s), /Nieprawidłowy zapis/);
});
test('błędna referencja do strefy jest odrzucana', () => {
  const g = new GameSession(real(), config);
  assert.ok(g.fortify(polygon, true));
  const s = g.snapshot();
  s.objects[0].zoneId = 999;
  assert.throws(() => GameSession.load(s), /Nieprawidłowy zapis/);
});
test('po zakończeniu operacji żadna komenda nie zmienia stanu', () => {
  const g = new GameSession(grid(10), { ...config, maxTicks: 1 });
  g.place('gate', 12);
  g.start();
  g.step();
  assert.equal(g.phase, 'end');
  const before = g.checksum();
  assert.equal(
    g.execute({ type: 'toggleGateId', id: g.objects[0].id, player: 1 }).reason,
    'wrongPhase',
  );
  assert.equal(g.execute({ type: 'place', kind: 'guard', i: 13, player: 1 }).reason, 'wrongPhase');
  assert.equal(g.checksum(), before);
});
