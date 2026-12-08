import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSession } from '../src/simulation/game.ts';
import { grid } from '../src/world/grid.ts';
import { positionCell } from '../src/world/surface.ts';
import { zoneStatus } from '../src/defense/zones.ts';
const real = () => ({
  ...grid(100),
  real: true,
  geography: { bounds: [50.9716, 21.3161, 50.977, 21.3247] },
});
function move(g, u, p) {
  u.i = u.previous = positionCell(g.g, p);
  if (g.ground) u.motion = { point: [...p], previous: [...p], heading: 0 };
}
function fixture(world, population = 3) {
  const g = new GameSession(world, { population, seed: 1, difficulty: 3 });
  g.start();
  g.phase = 'run';
  for (const u of g.units) {
    u.kind = 'civil';
    u.hp = 1;
    u.panic = 0;
  }
  g.random = () => 0;
  return g;
}
test('infection propagates at most one generation per tick', () => {
  const g = fixture(grid(100)),
    [a, b, c] = g.units;
  a.kind = 'zombie';
  a.hp = 2;
  move(g, a, [50.5, 50.5]);
  move(g, b, [51.5, 50.5]);
  move(g, c, [52.5, 50.5]);
  g.step();
  assert.equal(b.kind, 'zombie');
  assert.equal(c.kind, 'civil');
  g.step();
  assert.equal(c.kind, 'zombie');
});
test('wall breach during same tick prevents a secured-zone rescue even when civilian ID is lower', () => {
  const g = new GameSession(real(), { population: 5, seed: 1 });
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
  const [c, z, ...rest] = g.units;
  c.kind = 'civil';
  c.hp = 1;
  z.kind = 'zombie';
  z.hp = 2;
  move(g, c, zone.target);
  move(g, z, [10.666666666666666, 9.5]);
  for (const u of rest) {
    u.kind = 'civil';
    u.hp = 1;
    move(g, u, [80, 80]);
  }
  const wall = g.objects.find(
    (o) =>
      o.kind === 'wall' && o.point[1] === 10 && Math.abs(o.point[0] - 10.666666666666666) < 0.01,
  );
  assert.ok(wall);
  wall.hp = 1;
  g.tick = 1;
  g.random = () => 0;
  assert.equal(zoneStatus(g, zone), 'secured');
  g.step();
  assert.equal(zoneStatus(g, zone), 'breached');
  assert.equal(g.saved, 0);
  assert.equal(c.kind, 'civil');
});

test('both adapters: dead attacker cannot infect, and final rescue wins only after contacts', () => {
  for (const w of [grid(100), real()]) {
    const g = fixture(w),
      [z, c, s] = g.units;
    g.phase = 'plan';
    move(g, z, [50.5, 50.5]);
    move(g, c, [50.5, 50.5]);
    move(g, s, [80.5, 80.5]);
    assert.ok(g.placeAt('guard', [50.5, 48.5]));
    assert.ok(g.placeAt('safe', [50.5, 50.5]));
    g.phase = 'run';
    g.tick = 1;
    z.kind = 'zombie';
    z.hp = 2;
    const events = [];
    g.onVisual = (e) => events.push(e.kind);
    g.step();
    assert.equal(z.kind, 'dead');
    assert.equal(c.kind, 'civil');
    assert.ok(c.protection);
    assert.equal(g.dead, 1);
    assert.equal(g.saved, 0);
    assert.equal(g.counts().protected, 1);
    assert.deepEqual(events, ['shot', 'protection']);
    assert.equal(g.counts().civil + g.counts().protected + g.counts().zombie + g.saved + g.dead, 3);
  }
});
test('both adapters: infection precedes rescue of a person in contact at shelter', () => {
  for (const w of [grid(100), real()]) {
    const g = fixture(w),
      [z, c, s] = g.units;
    g.phase = 'plan';
    move(g, z, [50.5, 50.5]);
    move(g, c, [50.5, 50.5]);
    move(g, s, [80.5, 80.5]);
    assert.ok(g.placeAt('safe', [50.5, 50.5]));
    g.phase = 'run';
    z.kind = 'zombie';
    z.hp = 2;
    g.step();
    assert.equal(c.kind, 'zombie');
    assert.equal(g.saved, 0);
  }
});
test('vector contact uses post-movement positions and does not cascade', () => {
  const g = fixture(real()),
    [a, b, c] = g.units;
  a.kind = 'zombie';
  a.hp = 2;
  const m = g.ground.metres;
  // Civilian B is stationary at a shelter; zombie starts just outside
  // contact range, then crosses its edge during movement.
  g.phase = 'plan';
  move(g, b, [50.5, 50.5]);
  move(g, a, [50.5 - 4.9 / m, 50.5]);
  move(g, c, [50.5 + 3 / m, 50.5]);
  assert.ok(g.placeAt('safe', [50.5, 50.5]));
  g.phase = 'run';
  g.step();
  assert.equal(b.kind, 'zombie');
  assert.equal(c.kind, 'civil');
  assert.equal(g.saved, 0);
});
test('vector planning reads unchanged positions; all decisions precede application', () => {
  const g = fixture(real()),
    [a, b, c] = g.units;
  a.kind = 'zombie';
  a.hp = 2;
  move(g, a, [50.5, 50.5]);
  move(g, b, [52, 50.5]);
  move(g, c, [80, 80]);
  const positions = g.units.map((u) => [...u.motion.point]),
    names = [];
  g.onMetric = (name) => {
    names.push(name);
    if (name === 'decisions')
      assert.deepEqual(
        g.units.map((u) => u.motion.point),
        positions,
      );
    if (name === 'movement')
      assert.notDeepEqual(
        g.units.map((u) => u.motion.point),
        positions,
      );
  };
  g.step();
  assert.deepEqual(names, [
    'spatial',
    'navigation',
    'decisions',
    'movement',
    'combat',
    'wallDamage',
    'infection',
    'protection',
  ]);
});
test('old ruleset 2 snapshot resumes under current ruleset without losing people; current replay deterministic', () => {
  for (const w of [grid(100), real()]) {
    const config = { population: 40, seed: 42 },
      g = new GameSession(w, config);
    g.start();
    for (let i = 0; i < 6; i++) g.step();
    const s = g.snapshot();
    s.rulesetVersion = 2;
    const loaded = GameSession.load(s);
    assert.deepEqual(loaded.counts(), g.counts());
    assert.equal(loaded.snapshot().rulesetVersion, 5);
    for (let i = 0; i < 6; i++) {
      g.step();
      loaded.step();
    }
    assert.equal(g.checksum(), loaded.checksum());
    assert.equal(GameSession.replay(w, config, g.commandLog(), g.tick).checksum(), g.checksum());
  }
});

test('infection within a closed perimeter blocks all rescue before scoring', () => {
  const g = new GameSession(real(), { population: 5, seed: 1 });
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
  g.start();
  const [z, c, b, ...rest] = g.units;
  for (const u of g.units) {
    u.kind = 'civil';
    u.hp = 1;
    move(g, u, [80, 80]);
  }
  z.kind = 'zombie';
  z.hp = 2;
  move(g, z, [12, 12]);
  move(g, c, [12.2, 12]);
  move(g, b, [13, 13]);
  g.random = () => 0;
  assert.equal(zoneStatus(g, zone), 'infected');
  g.step();
  assert.equal(c.kind, 'zombie');
  assert.equal(b.kind, 'civil');
  assert.equal(g.saved, 0);
  assert.equal(zoneStatus(g, zone), 'infected');
  assert.equal(g.counts().civil + g.counts().protected + g.counts().zombie + g.saved + g.dead, 5);
});

test('killing the last zombie within a closed zone enables rescue in that same tick', () => {
  const g = new GameSession(real(), { population: 5, seed: 1 });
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
  assert.ok(g.placeAt('guard', [12, 12.9]));
  g.start();
  const [z, c, ...rest] = g.units;
  for (const u of g.units) {
    u.kind = 'civil';
    u.hp = 1;
    move(g, u, [80, 80]);
  }
  z.kind = 'zombie';
  z.hp = 2;
  move(g, z, [12, 12]);
  move(g, c, [12.2, 12]);
  g.tick = 1;
  g.random = () => 0;
  assert.equal(zoneStatus(g, zone), 'infected');
  g.step();
  assert.equal(zoneStatus(g, zone), 'secured');
  assert.equal(z.kind, 'dead');
  assert.equal(c.kind, 'civil');
  assert.ok(c.protection);
  assert.equal(g.saved, 0);
  assert.equal(g.counts().protected, 1);
});
test('new infection inside an open zone is visible before the final protection phase', () => {
  const g = new GameSession(real(), { population: 5, seed: 1 });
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
  g.start();
  const zone = g.zones[0],
    [z, c, ...rest] = g.units;
  for (const u of g.units) {
    u.kind = 'civil';
    u.hp = 1;
    move(g, u, [80, 80]);
  }
  z.kind = 'zombie';
  z.hp = 2;
  move(g, z, [12, 9.95]);
  move(g, c, [12, 10.35]);
  g.random = () => 0;
  const states = [];
  g.onMetric = (name) => {
    if (['navigation', 'movement', 'infection', 'protection'].includes(name))
      states.push([name, zoneStatus(g, zone)]);
  };
  assert.equal(zoneStatus(g, zone), 'open');
  g.step();
  assert.equal(c.kind, 'zombie');
  assert.equal(zoneStatus(g, zone), 'infected');
  assert.equal(g.saved, 0);
  assert.deepEqual(
    states.map((a) => a[0]),
    ['navigation', 'movement', 'infection', 'protection'],
  );
  assert.equal(states[0][1], 'open');
  assert.equal(states[2][1], 'infected');
  assert.equal(states[3][1], 'infected');
});
