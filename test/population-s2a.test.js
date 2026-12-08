import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSession } from '../src/simulation/game.ts';
import { grid } from '../src/world/grid.ts';
import { positionCell } from '../src/world/surface.ts';
import { resolveProtection, zoneCapacity } from '../src/simulation/protection.ts';
import { destroyWall } from '../src/defense/construction.ts';
import { SpatialIndex } from '../src/entities/spatial-index.ts';
import { damageZombie, evacuate, tryInfect } from '../src/simulation/unit-rules.ts';
import { BEHAVIOR } from '../src/scenario/config.ts';
import { describe } from '../src/ui/inspector.ts';
const real = () => ({
  ...grid(100),
  real: true,
  geography: { bounds: [50.9716, 21.3161, 50.977, 21.3247] },
});
function move(g, u, point) {
  u.i = u.previous = positionCell(g.g, point);
  if (g.ground) u.motion = { point: [...point], previous: [...point], heading: 0 };
}
function balance(g) {
  const c = g.counts();
  assert.equal(c.civil + c.protected + c.zombie + c.saved + c.dead, g.initial);
  assert.equal(
    new Set([...g.units, ...g.terminalPeople].map((u) => u.id)).size,
    g.units.length + g.terminalPeople.length,
  );
}
function zoneFixture() {
  const g = new GameSession(real(), { population: 5, seed: 1, budget: 2000 });
  for (const u of g.units) move(g, u, [80, 80]);
  assert.ok(
    g.fortify(
      [
        [10, 10],
        [14, 10],
        [14, 14],
        [10, 14],
      ],
      true,
    ),
  );
  const zone = g.zones[0],
    gate = g.objects.find((o) => o.kind === 'gate');
  assert.ok(g.toggleGateAt(gate.point));
  g.start();
  const c = g.units[0];
  for (const u of g.units) {
    u.kind = u === c ? 'civil' : 'zombie';
    u.hp = u === c ? 1 : 2;
  }
  move(g, c, zone.target);
  return { g, c, zone, gate };
}
test('secured residents remain active, can be released without teleportation and reprotected', () => {
  const { g, c, zone, gate } = zoneFixture();
  resolveProtection(g);
  const id = c.id,
    p = [...c.motion.point];
  assert.deepEqual(c.protection, { kind: 'zone', id: zone.id });
  assert.equal(g.counts().protected, 1);
  assert.equal(g.saved, 0);
  assert.equal(g.units.length, 5);
  balance(g);
  assert.ok(g.toggleGateAt(gate.point));
  assert.equal(c.protection, undefined);
  assert.deepEqual(c.motion.point, p);
  assert.ok(g.toggleGateAt(gate.point));
  assert.deepEqual(c.protection, { kind: 'zone', id: zone.id });
  destroyWall(
    g,
    g.objects.find((o) => o.kind === 'wall'),
  );
  resolveProtection(g);
  assert.equal(c.protection, undefined);
  assert.equal(c.id, id);
  assert.deepEqual(c.motion.point, p);
  balance(g);
});
test('all civilians protected is not a loss or automatic victory while zombies remain', () => {
  const { g, c } = zoneFixture();
  resolveProtection(g);
  g.step();
  assert.equal(g.counts().civil, 0);
  assert.equal(g.counts().protected, 1);
  assert.equal(g.phase, 'run');
  assert.equal(c.kind, 'civil');
  balance(g);
});
test('finite shelter capacity keeps overflow active and uses freed slot', () => {
  const g = new GameSession(grid(100), { population: BEHAVIOR.shelterCapacity + 4 });
  assert.ok(g.place('safe', 5050));
  g.phase = 'run';
  for (const u of g.units) move(g, u, [50.5, 50.5]);
  resolveProtection(g);
  assert.equal(g.counts().protected, BEHAVIOR.shelterCapacity);
  assert.equal(g.counts().civil, 4);
  assert.equal(g.saved, 0);
  balance(g);
  const first = g.units[0],
    waiting = g.units[BEHAVIOR.shelterCapacity];
  move(g, first, [10.5, 10.5]);
  resolveProtection(g);
  assert.equal(first.protection, undefined);
  assert.ok(waiting.protection);
  balance(g);
});
test('protected civilian can become infected; ID is preserved and capacity is released', () => {
  const g = new GameSession(grid(100), { population: 2 });
  assert.ok(g.place('safe', 5050));
  g.phase = 'run';
  const [c, z] = g.units;
  move(g, c, [50.5, 50.5]);
  move(g, z, [50.5, 50.5]);
  z.kind = 'zombie';
  z.hp = 2;
  resolveProtection(g);
  assert.ok(c.protection);
  const id = c.id;
  g.random = () => 0;
  assert.ok(tryInfect(g, c, new SpatialIndex(g.g, g.units)));
  assert.equal(c.id, id);
  assert.equal(c.protection, undefined);
  assert.equal(g.counts().protected, 0);
  balance(g);
});
test('terminal records persist and are not movement or infection targets', () => {
  const g = new GameSession(grid(100), { population: 3 });
  g.phase = 'run';
  const [c, z, other] = g.units;
  move(g, c, [20.5, 20.5]);
  move(g, z, [40.5, 40.5]);
  move(g, other, [80.5, 80.5]);
  z.kind = 'zombie';
  z.hp = 2;
  const b = new SpatialIndex(g.g, g.units);
  assert.ok(evacuate(g, c, b));
  assert.ok(damageZombie(g, z, b, 2));
  g.step();
  assert.equal(g.units.length, 1);
  assert.equal(g.terminalPeople.length, 2);
  assert.equal(g.terminalPeople.find((p) => p.id === c.id).kind, 'saved');
  assert.equal(g.terminalPeople.find((p) => p.id === z.id).kind, 'dead');
  assert.equal(g.saved, 1);
  assert.equal(g.dead, 1);
  balance(g);
  const restored = GameSession.load(g.snapshot());
  assert.equal(restored.checksum(), g.checksum());
  balance(restored);
  assert.match(describe(restored, { kind: 'unit', id: c.id }).title, /Ewakuowany/);
  const bad = g.snapshot();
  bad.terminalPeople[0].id = other.id;
  assert.throws(() => GameSession.load(bad), /Nieprawidłowy zapis/);
});
test('old saved/dead aggregate migrates without inventing identities or resurrection', () => {
  const g = new GameSession(grid(100), { population: 5 });
  g.start();
  const old = g.snapshot();
  old.rulesetVersion = 4;
  delete old.terminalPeople;
  delete old.legacyTerminal;
  old.units = old.units.slice(2);
  old.saved = 1;
  old.dead = 1;
  const restored = GameSession.load(old);
  balance(restored);
  assert.equal(restored.units.length, 3);
  assert.equal(restored.terminalPeople.length, 0);
  assert.deepEqual(restored.snapshot().legacyTerminal, { saved: 1, dead: 1 });
  assert.deepEqual(GameSession.load(restored.snapshot()).counts(), restored.counts());
});
test('protected snapshot preserves IDs, positions, capacity and deterministic continuation', () => {
  const { g, c, zone } = zoneFixture();
  resolveProtection(g);
  assert.ok(zoneCapacity(g, zone) >= 1);
  const copy = GameSession.load(g.snapshot());
  assert.deepEqual(copy.units[0].protection, c.protection);
  for (let i = 0; i < 5; i++) {
    g.step();
    copy.step();
    balance(g);
    balance(copy);
  }
  assert.equal(g.checksum(), copy.checksum());
  const invalid = g.snapshot();
  invalid.units[0].protection = { kind: 'zone', id: 99999 };
  assert.throws(() => GameSession.load(invalid), /Nieprawidłowy zapis/);
});
test('new seeded replay preserves full population ledger', () => {
  const w = grid(100),
    config = { population: 40, seed: 42 },
    g = new GameSession(w, config);
  assert.ok(g.place('guard', 5050));
  assert.ok(g.place('safe', 5151));
  g.start();
  for (let i = 0; i < 80 && g.phase === 'run'; i++) {
    g.step();
    balance(g);
  }
  assert.equal(GameSession.replay(w, config, g.commandLog(), g.tick).checksum(), g.checksum());
});

test('zone overcapacity retains all people and never reports more protected than capacity', () => {
  const g = new GameSession(real(), { population: 200, budget: 2000 });
  for (const u of g.units) move(g, u, [80, 80]);
  assert.ok(
    g.fortify(
      [
        [10, 10],
        [14, 10],
        [14, 14],
        [10, 14],
      ],
      true,
    ),
  );
  const zone = g.zones[0];
  assert.ok(g.toggleGateAt(g.objects.find((o) => o.kind === 'gate').point));
  g.phase = 'run';
  for (const u of g.units) move(g, u, zone.target);
  const cap = zoneCapacity(g, zone);
  assert.ok(cap < g.initial);
  resolveProtection(g);
  assert.equal(g.counts().protected, cap);
  assert.equal(g.counts().civil, g.initial - cap);
  balance(g);
  const bad = g.snapshot();
  bad.units[cap].protection = { kind: 'zone', id: zone.id };
  assert.throws(() => GameSession.load(bad), /Nieprawidłowy zapis/);
});
test('a destroyed perimeter is resolved in the same tick for already protected people', () => {
  const { g, c, zone } = zoneFixture();
  resolveProtection(g);
  const position = [...c.motion.point],
    id = c.id;
  const wall = g.objects.find(
    (o) =>
      o.kind === 'wall' && o.point[1] === 10 && Math.abs(o.point[0] - 10.666666666666666) < 0.01,
  );
  assert.ok(wall);
  wall.hp = 1;
  const z = g.units[1];
  move(g, z, [10.666666666666666, 9.5]);
  g.tick = 1;
  g.step();
  assert.equal(c.protection, undefined);
  assert.equal(c.id, id);
  assert.deepEqual(c.motion.point, position);
  assert.equal(g.saved, 0);
  balance(g);
});
