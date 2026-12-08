import test from 'node:test';
import assert from 'node:assert/strict';
import { GameSession } from '../src/simulation/game.ts';
import { grid } from '../src/world/grid.ts';
import { Terrain } from '../src/world/types.ts';
import { planFortification } from '../src/defense/zones.ts';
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
const cmd = (g, type, extra = {}) => g.execute({ type, player: 1, ...extra });
test('move keeps ID, cost, terrain and rejects occupied or invalid destination atomically', () => {
  const g = new GameSession(grid(10), config);
  g.place('guard', 12);
  g.place('guard', 13);
  const id = g.objects[0].id;
  const before = g.checksum();
  assert.equal(cmd(g, 'moveDefense', { id, destination: [3.5, 1.5] }).ok, false);
  assert.equal(cmd(g, 'moveDefense', { id, destination: [-1, 1] }).ok, false);
  assert.equal(g.checksum(), before);
  assert.deepEqual(cmd(g, 'moveDefense', { id, destination: [4.5, 1.5] }), {
    ok: true,
    actualCost: 0,
    affectedIds: [id],
  });
  assert.equal(g.objects[0].i, 14);
  assert.equal(g.objects[0].id, id);
});
test('closed raster gate moves collision and undo restores it', () => {
  const g = new GameSession(grid(10), { population: 1, seed: 1 });
  g.place('gate', 55);
  const id = g.objects[0].id;
  assert.ok(cmd(g, 'toggleGateId', { id }).ok);
  assert.ok(cmd(g, 'moveDefense', { id, destination: [6.5, 5.5] }).ok);
  assert.equal(g.g.cells[55], Terrain.Ground);
  assert.equal(g.g.cells[56], Terrain.Wall);
  assert.ok(cmd(g, 'undoPlan').ok);
  assert.equal(g.g.cells[55], Terrain.Wall);
  assert.equal(g.g.cells[56], Terrain.Ground);
  assert.ok(cmd(g, 'redoPlan').ok);
  assert.equal(g.objects[0].id, id);
});
test('undo restores displaced legacy raster people, redo restores wall', () => {
  const g = new GameSession(grid(10), config);
  const u = g.units[0],
    i = u.i,
    original = structuredClone(g.units);
  assert.ok(g.place('wall', i));
  const after = structuredClone(g.units);
  assert.ok(cmd(g, 'undoPlan').ok);
  assert.deepEqual(g.units, original);
  assert.equal(g.g.cells[i], Terrain.Ground);
  assert.ok(cmd(g, 'redoPlan').ok);
  assert.deepEqual(g.units, after);
  assert.equal(g.g.cells[i], Terrain.Wall);
});
test('undo/redo restores geometry, budget and IDs after save; new branch never reuses IDs', () => {
  const g = new GameSession(real(), config);
  assert.ok(g.fortify(polygon, true));
  const before = structuredClone(g.objects);
  const cost = g.budget,
    old = g.nextDefenseId;
  assert.ok(cmd(g, 'undoPlan').ok);
  assert.equal(g.objects.length, 0);
  assert.equal(g.budget, 1000);
  const loaded = GameSession.load(JSON.parse(JSON.stringify(g.snapshot())));
  assert.equal(loaded.checksum(), g.checksum());
  assert.ok(loaded.canRedo);
  assert.ok(cmd(loaded, 'redoPlan').ok);
  assert.deepEqual(loaded.objects, before);
  assert.equal(loaded.budget, cost);
  assert.ok(cmd(loaded, 'undoPlan').ok);
  assert.ok(loaded.fortify(polygon, true));
  assert.ok(loaded.objects.every((o) => o.id >= old));
  assert.equal(loaded.canRedo, false);
  assert.equal(
    GameSession.replay(real(), config, loaded.commandLog(), 0).checksum(),
    loaded.checksum(),
  );
});
test('zone edit is atomic, keeps zone and gate IDs, validates budget and retains unchanged segments', () => {
  const g = new GameSession(real(), config);
  assert.ok(g.fortify(polygon, true));
  const z = g.zones[0].id,
    gate = g.objects.find((o) => o.kind === 'gate').id;
  const edited = [
    [10, 10],
    [14, 10],
    [15, 14],
    [10, 14],
  ];
  const preview = planFortification(g, edited, true, z);
  assert.equal(preview.error, undefined);
  const before = g.checksum(),
    old = g.budget;
  assert.equal(
    cmd(g, 'editZone', {
      id: z,
      points: [
        [10, 10],
        [14, 14],
        [14, 10],
        [10, 14],
      ],
    }).ok,
    false,
  );
  assert.equal(g.checksum(), before);
  assert.equal(cmd(g, 'moveDefense', { id: gate, destination: [20, 20] }).ok, false);
  const r = cmd(g, 'editZone', { id: z, points: edited });
  assert.ok(r.ok);
  assert.equal(r.actualCost, preview.netCost);
  assert.equal(g.budget, old - preview.netCost);
  assert.equal(g.zones[0].id, z);
  assert.equal(g.objects.find((o) => o.kind === 'gate').id, gate);
  assert.deepEqual(g.zones[0].points, edited);
  assert.ok(cmd(g, 'undoPlan').ok);
  assert.deepEqual(g.zones[0].points, polygon);
  assert.ok(cmd(g, 'redoPlan').ok);
  assert.deepEqual(g.zones[0].points, edited);
  assert.equal(GameSession.load(g.snapshot()).checksum(), g.checksum());
});
test('refund is atomic, undoable and never gives double refund; run locks plan tools', () => {
  const g = new GameSession(real(), config);
  g.fortify(polygon, true);
  const spent = g.budget;
  assert.ok(cmd(g, 'refundPlan').ok);
  assert.equal(g.budget, 1000);
  assert.equal(g.objects.length, 0);
  const before = g.checksum();
  assert.equal(cmd(g, 'refundPlan').ok, false);
  assert.equal(g.checksum(), before);
  assert.ok(cmd(g, 'undoPlan').ok);
  assert.equal(g.budget, spent);
  assert.ok(g.start());
  for (const type of ['undoPlan', 'redoPlan', 'refundPlan']) assert.equal(cmd(g, type).ok, false);
});
test('snapshot rejects invalid history budget or geometry', () => {
  const g = new GameSession(grid(10), config);
  g.place('guard', 12);
  g.place('guard', 13);
  for (const mutate of [
    (s) => s.planHistory.past[0].budget++,
    (s) => (s.planHistory.past[1].objects[0].id = 999),
    (s) => (s.planHistory.past[0].positions[0][1] = -1),
  ]) {
    const s = g.snapshot();
    mutate(s);
    assert.throws(() => GameSession.load(s), /Nieprawidłowy zapis/);
  }
});
test('plan history bounded and failed operations do not erase redo', () => {
  const g = new GameSession(grid(10), config);
  for (let i = 0; i < 35; i++) {
    assert.ok(g.place('guard', 12));
    assert.ok(g.remove(12));
  }
  assert.equal(g.snapshot().planHistory.past.length, 32);
  assert.ok(cmd(g, 'undoPlan').ok);
  assert.equal(g.place('guard', -1), false);
  assert.equal(g.canRedo, true);
});

test('repeat operation restores committed plan not damage, including undo/redo edits', () => {
  const world = real(),
    g = new GameSession(world, config);
  g.fortify(polygon, true);
  const id = g.zones[0].id;
  assert.ok(
    cmd(g, 'editZone', {
      id,
      points: [
        [10, 10],
        [14, 10],
        [15, 14],
        [10, 14],
      ],
    }).ok,
  );
  assert.ok(cmd(g, 'undoPlan').ok);
  assert.ok(cmd(g, 'redoPlan').ok);
  const planned = g.snapshot();
  assert.ok(g.start());
  g.step();
  const again = g.repeatPlan(world);
  assert.equal(again.phase, 'plan');
  assert.deepEqual(again.snapshot(), planned);
  const loaded = GameSession.load(g.snapshot());
  assert.deepEqual(loaded.repeatPlan(world).snapshot(), planned);
});

test('edit can add and remove vertices, previews exact delta and keeps ownership', () => {
  const g = new GameSession(real(), config);
  assert.ok(g.fortify(polygon, true));
  const id = g.zones[0].id;
  const points = [
    [10, 10],
    [14, 10],
    [14, 12],
    [14, 14],
    [10, 14],
  ];
  const plan = planFortification(g, points, true, id);
  assert.equal(plan.error, undefined);
  assert.ok(cmd(g, 'editZone', { id, points }).ok);
  assert.equal(g.zones[0].points.length, 5);
  assert.ok(g.objects.every((o) => o.owner === 1));
  assert.ok(cmd(g, 'editZone', { id, points: polygon }).ok);
  assert.equal(g.zones[0].points.length, 4);
});

test('move and undo invalidate both affected raster terrain chunks', () => {
  const g = new GameSession(grid(10), { population: 1, seed: 1 });
  g.place('gate', 55);
  const id = g.objects[0].id;
  cmd(g, 'toggleGateId', { id });
  cmd(g, 'moveDefense', { id, destination: [6.5, 5.5] });
  assert.equal(g.terrainEdits.get(55), g.terrainRevision);
  assert.equal(g.terrainEdits.get(56), g.terrainRevision);
  cmd(g, 'undoPlan');
  assert.equal(g.terrainEdits.get(55), g.terrainRevision);
  assert.equal(g.terrainEdits.get(56), g.terrainRevision);
  cmd(g, 'refundPlan');
  assert.equal(g.terrainEdits.get(55), g.terrainRevision);
});
