import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSession } from '../src/simulation/game.ts';
import { grid } from '../src/world/grid.ts';
import { Terrain } from '../src/world/types.ts';
import { positionCell } from '../src/world/surface.ts';
import { SpatialIndex } from '../src/entities/spatial-index.ts';
import { combat } from '../src/combat/system.ts';
import {
  infectContacts,
  panic,
  travelDistance,
  rasterSteps,
  evacuate,
  damageZombie,
} from '../src/simulation/unit-rules.ts';
import { periodsDue, intervalProbability } from '../src/simulation/time.ts';
import { scenario, TYPES, BEHAVIOR } from '../src/scenario/config.ts';
import { FixedClock } from '../src/core/clock.ts';
import { metresPerCell } from '../src/simulation/geometry.ts';
const real = () => ({
  ...grid(100),
  real: true,
  geography: { bounds: [50.9716, 21.3161, 50.977, 21.3247] },
});
const worlds = [() => grid(100), real];
function move(g, u, point) {
  u.i = u.previous = positionCell(g.g, point);
  if (g.ground) u.motion = { point: [...point], previous: [...point], heading: 0 };
}
test('deadlines count all elapsed periods at 8/100/125/250/1000 ms, no drift', () => {
  for (const step of [8, 100, 125, 250, 1000]) {
    for (const period of [250, 375, 625, 1000]) {
      const ticks = 3000 / step;
      const count = Array.from({ length: ticks }, (_, i) => periodsDue(i + 1, step, period)).reduce(
        (a, b) => a + b,
        0,
      );
      assert.equal(count, Math.floor(3000 / period));
    }
  }
  assert.equal(scenario({ tickMs: 250 }).maxTicks, 1200);
  assert.equal(scenario({ tickMs: 250, maxTicks: 50 }).maxTicks, 50);
});
test('infection probability at equal exposure duration is invariant', () => {
  const p = 0.25,
    ms = 125;
  for (const tick of [25, 125, 250, 500, 1000]) {
    const survived = (1 - intervalProbability(p, tick, ms)) ** (1000 / tick);
    assert.ok(Math.abs(survived - (1 - p) ** 8) < 1e-12);
  }
});
test('common combat cadence and range on raster and vector; coarse steps count every shot', () => {
  for (const world of worlds)
    for (const tickMs of [100, 125, 250, 1000]) {
      const g = new GameSession(world(), { population: 1, tickMs });
      assert.ok(g.placeAt('guard', [50.5, 50.5]));
      const u = g.units[0];
      u.kind = 'zombie';
      u.hp = 1000;
      move(g, u, [50.5 + 12 / metresPerCell(g), 50.5]);
      let shots = 0;
      g.onVisual = (e) => {
        if (e.kind === 'shot') shots++;
      };
      const b = new SpatialIndex(g.g, g.units);
      for (g.tick = 1; g.tick <= 3000 / tickMs; g.tick++) combat(g, b);
      assert.equal(shots, 12);
      assert.equal(u.hp, 1000 - 12 * TYPES.guard.damage);
      move(g, u, [50.5 + 60 / metresPerCell(g), 50.5]);
      for (g.tick = 3000 / tickMs + 1; g.tick <= 4000 / tickMs; g.tick++)
        combat(g, new SpatialIndex(g.g, g.units));
      assert.equal(shots, 12);
    }
});
test('raster and vector combat cannot shoot through buildings; same range and cost', () => {
  for (const world of worlds) {
    const w = world();
    if (w.real)
      w.features.push({
        type: Terrain.Building,
        pts: [
          [51, 49],
          [52, 49],
          [52, 52],
          [51, 52],
        ],
        closed: true,
      });
    else w.cells[50 * w.n + 51] = Terrain.Building;
    const g = new GameSession(w, { population: 1 });
    assert.ok(g.placeAt('guard', [50.5, 50.5]));
    const u = g.units[0];
    u.kind = 'zombie';
    u.hp = 2;
    move(g, u, [52.5, 50.5]);
    g.tick = 2;
    combat(g, new SpatialIndex(g.g, g.units));
    assert.equal(u.hp, 2);
    assert.equal(g.dead, 0);
    assert.equal(g.budget, 915);
  }
});
test('shared infection and evacuation are single transitions and update the spatial index', () => {
  for (const world of worlds) {
    const g = new GameSession(world(), { population: 3 });
    const [z, c, safe] = g.units;
    z.kind = 'zombie';
    move(g, z, [50.5, 50.5]);
    move(g, c, [50.5, 50.5]);
    move(g, safe, [70.5, 70.5]);
    g.random = () => 0;
    const buckets = new SpatialIndex(g.g, g.units);
    let infections = 0;
    g.onVisual = (e) => {
      if (e.kind === 'infection') infections++;
    };
    infectContacts(g, z, buckets);
    infectContacts(g, z, buckets);
    assert.equal(c.kind, 'zombie');
    assert.equal(infections, 1);
    assert.equal(evacuate(g, safe, buckets), true);
    assert.equal(evacuate(g, safe, buckets), false);
    assert.equal(g.saved, 1);
    assert.equal(damageZombie(g, c, buckets, 2), true);
    assert.equal(damageZombie(g, c, buckets, 2), false);
    assert.equal(g.dead, 1);
  }
});
test('infection cannot cross a narrow vector wall even inside contact radius', () => {
  const w = real();
  w.features.push({
    type: Terrain.Building,
    pts: [
      [50.45, 50],
      [50.55, 50],
      [50.55, 51],
      [50.45, 51],
    ],
    closed: true,
  });
  const g = new GameSession(w, { population: 2 });
  const [z, c] = g.units;
  z.kind = 'zombie';
  move(g, z, [50.3, 50.5]);
  move(g, c, [50.7, 50.5]);
  g.random = () => 0;
  infectContacts(g, z, new SpatialIndex(g.g, g.units));
  assert.equal(c.kind, 'civil');
});
test('panic duration and movement metres are independent of tickMs within one tick', () => {
  for (const tickMs of [25, 100, 125, 250, 1000]) {
    const g = new GameSession(grid(100), { population: 1, tickMs });
    const u = g.units[0];
    u.i = 5050;
    panic(g, u, true);
    const duration = u.panic * tickMs;
    assert.ok(
      duration >= BEHAVIOR.civilian.panicMs && duration < BEHAVIOR.civilian.panicMs + tickMs,
    );
    while (u.panic) panic(g, u, false);
    assert.equal(u.panic, 0);
    for (const kind of ['civil', 'zombie']) {
      u.kind = kind;
      u.travelMetres = 0;
      let cells = 0,
        metres = 0;
      for (let i = 0; i < 6000 / tickMs; i++) {
        cells += rasterSteps(g, u);
        metres += travelDistance(g, u);
      }
      assert.ok(Math.abs(cells * 6 + u.travelMetres - metres) < 1e-8);
      assert.ok(Math.abs(metres - 6 * (kind === 'civil' ? 7 : 5)) < 1e-8);
    }
  }
});
test('old snapshot without ruleset or movement credit migrates and resumes; invalid credit rejected', () => {
  const g = new GameSession(grid(100), { population: 30, tickMs: 100 });
  g.start();
  g.step();
  const old = g.snapshot();
  delete old.rulesetVersion;
  for (const u of old.units) delete u.travelMetres;
  const a = GameSession.load(old);
  assert.equal(a.snapshot().rulesetVersion, 4);
  assert.deepEqual(a.counts(), g.counts());
  const b = GameSession.load(a.snapshot());
  a.step();
  b.step();
  assert.equal(a.checksum(), b.checksum());
  const bad = g.snapshot();
  bad.units[0].travelMetres = 6;
  assert.throws(() => GameSession.load(bad), /Nieprawidłowy zapis/);
});
test('clock at 30 and 60 FPS and visual observers yield same checksum at fixed tick count', () => {
  for (const world of worlds) {
    function run(fps, observe) {
      const g = new GameSession(world(), { population: 30, seed: 42 });
      g.start();
      if (observe) g.onVisual = () => {};
      const clock = new FixedClock(g.scenario.tickMs);
      for (let frame = 0; frame < fps * 4; frame++)
        clock.advance((frame * 1000) / fps, 1, true, () => {
          if (g.tick < 30) g.step();
        });
      assert.equal(g.tick, 30);
      return g.checksum();
    }
    assert.equal(run(30, false), run(60, true));
  }
});
test('new rules save/replay remains deterministic on both geometry adapters', () => {
  for (const world of worlds) {
    const w = world(),
      config = { population: 30, seed: 42, tickMs: 250 },
      g = new GameSession(w, config);
    g.placeAt('guard', [50.5, 50.5]);
    g.start();
    for (let i = 0; i < 8; i++) g.step();
    const loaded = GameSession.load(JSON.parse(JSON.stringify(g.snapshot())));
    for (let i = 0; i < 8; i++) {
      g.step();
      loaded.step();
    }
    assert.equal(loaded.checksum(), g.checksum());
    assert.equal(GameSession.replay(w, config, g.commandLog(), g.tick).checksum(), g.checksum());
  }
});

test('wall damage is time based on both map adapters, with no damage after destruction', async () => {
  const { attackNearbyWall } = await import('../src/defense/construction.ts');
  for (const world of worlds)
    for (const tickMs of [125, 250, 1000]) {
      const g = new GameSession(world(), { population: 1, tickMs });
      move(g, g.units[0], [70.5, 70.5]);
      assert.ok(g.placeAt('wall', [50.5, 50.5]));
      const u = g.units[0];
      u.kind = 'zombie';
      move(g, u, [50.5 - (g.ground ? 3 / g.ground.metres : 1), 50.5]);
      g.phase = 'run';
      for (g.tick = 1; g.tick <= 3000 / tickMs; g.tick++) attackNearbyWall(g, u);
      assert.equal(g.objects[0].hp, 35 - 12);
      for (; g.tick <= 10000 / tickMs; g.tick++) attackNearbyWall(g, u);
      assert.equal(g.objects.length, 0);
      assert.equal(g.budget, 988);
    }
});
test('equally distant targets resolve by stable ID on both adapters', () => {
  for (const world of worlds) {
    const g = new GameSession(world(), { population: 2 });
    assert.ok(g.placeAt('guard', [50.5, 50.5]));
    const [a, b] = g.units;
    for (const u of [a, b]) {
      u.kind = 'zombie';
      u.hp = 2;
      move(g, u, [52.5, 50.5]);
    }
    g.tick = 2;
    combat(g, new SpatialIndex(g.g, [b, a]));
    assert.equal(a.kind, 'dead');
    assert.equal(b.kind, 'zombie');
    assert.equal(g.dead, 1);
  }
});
