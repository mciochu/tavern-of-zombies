import test from 'node:test';
import assert from 'node:assert/strict';
import { grid } from '../src/world/grid.ts';
import { Ground } from '../src/world/surface.ts';
import { Terrain } from '../src/world/types.ts';
import { SurfaceRoutes } from '../src/navigation/surface-routes.ts';
const big = () => ({
  ...grid(500),
  real: true,
  geography: { bounds: [50.955, 21.25, 51.045, 21.393] },
});
function river() {
  const w = big();
  w.features.push(
    {
      type: Terrain.Water,
      closed: true,
      pts: [
        [248, 0],
        [252, 0],
        [252, 500],
        [248, 500],
      ],
    },
    {
      type: Terrain.Road,
      closed: false,
      bridge: true,
      width: 4,
      pts: [
        [246, 250.3],
        [254, 250.3],
      ],
    },
  );
  return w;
}
test('10 km map: a four-metre bridge connects distant banks', () => {
  const ground = new Ground(river()),
    routes = new SurfaceRoutes(ground);
  routes.update(0);
  const field = routes.field([[320, 250.3]]);
  const target = routes.target([180, 250.3], field);
  assert.ok(target, 'bridge must connect both banks despite coarse sampling');
  assert.ok(ground.clear([180, 250.3], target));
});

test('bridge route can be followed across both banks without cutting water', () => {
  const ground = new Ground(river()),
    routes = new SurfaceRoutes(ground);
  routes.update(0, []);
  const end = [260, 250.3],
    field = routes.field([end], 'shelter');
  let point = [240, 250.3];
  for (
    let i = 0;
    i < 500 && Math.hypot(point[0] - end[0], point[1] - end[1]) * ground.metres > 1;
    i++
  ) {
    const target = routes.target(point, field);
    assert.ok(target);
    const dx = target[0] - point[0],
      dy = target[1] - point[1],
      d = Math.hypot(dx, dy);
    const step = Math.min(d, 2 / ground.metres);
    const next = [point[0] + (dx / d) * step, point[1] + (dy / d) * step];
    assert.ok(ground.clear(point, next));
    point = next;
  }
  assert.ok(
    Math.hypot(point[0] - end[0], point[1] - end[1]) * ground.metres <= 1,
    JSON.stringify(point),
  );
});
test('cache reuse yields identical costs and targets and responds to moved sources', () => {
  const ground = new Ground(river()),
    a = new SurfaceRoutes(ground),
    b = new SurfaceRoutes(ground, false);
  a.update(0, []);
  b.update(0, []);
  const points = [
      [260, 250.3],
      [320, 270],
    ],
    f = a.field(points, 'shelter');
  assert.deepEqual(f, b.field(points, 'shelter'));
  assert.equal(a.field(points, 'shelter'), f);
  assert.equal(a.stats.fieldHits, 1);
  const changed = [[100, 100]];
  assert.deepEqual(a.field(changed, 'shelter'), b.field(changed, 'shelter'));
  assert.equal(a.stats.fieldBuilds, 2);
});
test('local graph repair equals full rebuild and rejects old fields after a gate toggle', () => {
  const ground = new Ground(river()),
    routes = new SurfaceRoutes(ground);
  const gate = { id: 1, kind: 'gate', open: true, i: 125250, point: [250, 250.3], hp: 35, base: 0 };
  const goal = [[320, 250.3]],
    start = [180, 250.3];
  routes.update(0, [gate]);
  const open = routes.field(goal, 'shelter');
  assert.ok(routes.target(start, open));
  gate.open = false;
  ground.updateWalls([gate]);
  routes.update(1, [gate]);
  assert.equal(routes.target(start, open), undefined);
  const closed = routes.field(goal, 'shelter');
  assert.equal(routes.target(start, closed), undefined);
  const full = new SurfaceRoutes(ground);
  full.update(1, [gate]);
  assert.deepEqual(closed, full.field(goal));
  assert.equal(routes.stats.fullRebuilds, 1);
  assert.equal(routes.stats.localRebuilds, 1);
  assert.ok(routes.stats.updatedCells < 100);
  gate.open = true;
  ground.updateWalls([gate]);
  routes.update(2, [gate]);
  assert.deepEqual(routes.field(goal, 'shelter'), open);
  assert.ok(routes.target(start, routes.field(goal, 'shelter')));
});
test('closed 20m enclosure on a 10km map isolates inner target; explicit gate joins it', async () => {
  const { GameSession } = await import('../src/simulation/game.ts');
  const { zoneEntrance } = await import('../src/defense/zones.ts');
  const g = new GameSession(big(), { population: 1, seed: 1, budget: 2000 });
  const points = [
    [250, 250],
    [251, 250],
    [251, 251],
    [250, 251],
  ];
  assert.ok(g.fortify(points, true));
  const z = g.zones[0],
    gate = g.objects.find((o) => o.kind === 'gate'),
    routes = new SurfaceRoutes(g.ground);
  const chains = () => {
    const p = zoneEntrance(g, z);
    return p ? [[p.outside, p.point, p.inside, z.target]] : [[z.target]];
  };
  routes.update(g.terrainRevision, g.objects, chains());
  const from = [240, 250],
    open = routes.field([z.target], 'civil');
  assert.ok(routes.target(from, open));
  assert.ok(g.toggleGateAt(gate.point));
  routes.update(g.terrainRevision, g.objects, chains());
  assert.equal(routes.target(from, routes.field([z.target], 'civil')), undefined);
  assert.ok(g.toggleGateAt(gate.point));
  routes.update(g.terrainRevision, g.objects, chains());
  assert.ok(routes.target(from, routes.field([z.target], 'civil')));
});
test('unreachable field returns without a route, deterministic ties and bounded portal count', () => {
  const w = river();
  w.features = w.features.filter((f) => !f.bridge);
  const ground = new Ground(w),
    a = new SurfaceRoutes(ground),
    b = new SurfaceRoutes(ground);
  a.update(0, []);
  b.update(0, []);
  const targets = [
    [320, 250.3],
    [320, 251],
  ];
  const fa = a.field(targets),
    fb = b.field(targets);
  assert.deepEqual(fa, fb);
  assert.equal(a.target([180, 250.3], fa), undefined);
  assert.deepEqual(a.target([330, 250], fa), b.target([330, 250], fb));
  assert.ok(a.stats.portalNodes <= 12000);
});

test('untagged narrow building passage on 10 km map stays navigable', () => {
  const w = big();
  w.features.push(
    {
      type: Terrain.Building,
      closed: true,
      pts: [
        [248, 0],
        [252, 0],
        [252, 250.2],
        [248, 250.2],
      ],
    },
    {
      type: Terrain.Building,
      closed: true,
      pts: [
        [248, 250.4],
        [252, 250.4],
        [252, 500],
        [248, 500],
      ],
    },
  );
  const ground = new Ground(w),
    routes = new SurfaceRoutes(ground);
  routes.update(0, []);
  const end = [260, 250.3],
    field = routes.field([end], 'shelter');
  let point = [240, 250.3];
  for (
    let i = 0;
    i < 500 && Math.hypot(point[0] - end[0], point[1] - end[1]) * ground.metres > 1;
    i++
  ) {
    const target = routes.target(point, field);
    assert.ok(target, 'untagged passage disconnected');
    const dx = target[0] - point[0],
      dy = target[1] - point[1],
      d = Math.hypot(dx, dy),
      step = Math.min(d, 2 / ground.metres);
    const next = [point[0] + (dx / d) * step, point[1] + (dy / d) * step];
    assert.ok(ground.clear(point, next));
    point = next;
  }
  assert.ok(
    Math.hypot(point[0] - end[0], point[1] - end[1]) * ground.metres <= 1,
    JSON.stringify(point),
  );
});
test('bridge portal works independently of world raster resolution', () => {
  const w = river(),
    small = {
      ...w,
      n: 100,
      cells: new Uint8Array(10000),
      features: w.features.map((f) => ({ ...f, pts: f.pts.map((p) => p.map((v) => v / 5)) })),
    };
  const ground = new Ground(small),
    routes = new SurfaceRoutes(ground);
  routes.update(0, []);
  assert.ok(routes.target([36, 50.06], routes.field([[64, 50.06]])));
});

test('local edits, movement and destruction match full reconstruction at every revision', () => {
  const ground = new Ground(river()),
    local = new SurfaceRoutes(ground);
  const objects = [];
  local.update(0, objects);
  for (let rev = 1; rev <= 8; rev++) {
    if (rev <= 4)
      objects.push({
        id: rev,
        kind: 'wall',
        point: [180 + rev * 3, 245 + rev * 1.1],
        i: 0,
        base: 0,
        hp: 35,
      });
    else if (rev === 5) objects[0].point = [250, 250.3];
    else objects.shift();
    ground.updateWalls(objects);
    local.update(rev, objects);
    const fresh = new SurfaceRoutes(ground);
    fresh.update(rev, objects);
    const goals = [
      [320, 250.3],
      [330, 290],
    ];
    assert.deepEqual(local.field(goals, 'shelter'), fresh.field(goals));
  }
  assert.equal(local.stats.fullRebuilds, 1);
  assert.equal(local.stats.localRebuilds, 8);
});
test('large-map portal graph is derived from save and replay, not hidden cache history', async () => {
  const { GameSession } = await import('../src/simulation/game.ts');
  const w = river(),
    config = { population: 20, seed: 42 },
    g = new GameSession(w, config);
  assert.ok(g.placeAt('safe', [260, 250.3]));
  g.start();
  for (let i = 0; i < 4; i++) g.step();
  const restored = GameSession.load(g.snapshot());
  for (let i = 0; i < 5; i++) {
    g.step();
    restored.step();
  }
  assert.equal(restored.checksum(), g.checksum());
  assert.equal(GameSession.replay(w, config, g.commandLog(), g.tick).checksum(), g.checksum());
});
