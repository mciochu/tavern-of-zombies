import { performance } from 'node:perf_hooks';
import assert from 'node:assert/strict';
import { startingMap } from '../src/maps/starting-map.ts';
import { Ground } from '../src/world/surface.ts';
import { SurfaceRoutes } from '../src/navigation/surface-routes.ts';
const ground = new Ground(startingMap()),
  a = new SurfaceRoutes(ground, true),
  b = new SurfaceRoutes(ground, false);
a.update(0, []);
b.update(0, []);
const p = [...Array(100)]
  .map((_, i) => [
    (((i % 10) + 0.5) * ground.world.n) / 10,
    ((Math.floor(i / 10) + 0.5) * ground.world.n) / 10,
  ])
  .filter((p) => ground.traversable(p));
assert.ok(p.length);
const runs = [];
for (const [cache, r] of [
  [false, b],
  [true, a],
]) {
  const begin = performance.now();
  let field;
  for (let i = 0; i < 100; i++) field = r.field(p, 'shelter');
  runs.push({ cache, ms: performance.now() - begin, stats: { ...r.stats }, field });
}
assert.deepEqual(runs[0].field, runs[1].field);
for (const { field, ...r } of runs) console.log(JSON.stringify(r));
