import { performance } from 'node:perf_hooks';
import { GameSession } from '../src/simulation/game.ts';
import { startingMap } from '../src/maps/starting-map.ts';
import { planFortification } from '../src/defense/zones.ts';
import { checksum } from '../src/simulation/snapshot.ts';
// Full operation by default. Optional tick cap is reported, not treated
// as completion. Same script runs on the previous release for comparison.
const population = Number(process.argv[2] ?? 650),
  limit = Number(process.argv[3] ?? 2400),
  mode = process.argv[4] ?? 'open';
const w = startingMap(),
  g = new GameSession(w, { population, seed: 42 });
if (mode !== 'baseline') {
  let points;
  for (let y = 0.12; y < 0.28 && !points; y += 0.02)
    for (let x = 0.25; x < 0.65 && !points; x += 0.02) {
      const p = [
        [x, y],
        [x + 0.045, y],
        [x + 0.045, y + 0.045],
        [x, y + 0.045],
      ].map(([x, y]) => [x * w.n, y * w.n]);
      if (!planFortification(g, p, true).error) points = p;
    }
  if (!points || !g.fortify(points, true)) throw Error('fixture zone');
  if (mode === 'closed' && !g.toggleGateAt(g.objects.find((o) => o.kind === 'gate').point))
    throw Error('gate');
}
g.start();
const metrics = {},
  times = [];
g.onMetric = (name, ms) => {
  metrics[name] = (metrics[name] ?? 0) + ms;
};
const before = process.memoryUsage();
for (let i = 0; i < limit && g.phase === 'run'; i++) {
  const t = performance.now();
  g.step();
  times.push(performance.now() - t);
}
const sorted = [...times].sort((a, b) => a - b),
  p = (q) => sorted[Math.max(0, Math.ceil(q * sorted.length) - 1)];
const snapshot = g.snapshot();
delete snapshot.rulesetVersion;
console.log(
  JSON.stringify({
    population,
    seed: 42,
    mode,
    limit,
    ticks: g.tick,
    phase: g.phase,
    outcome: g.outcome,
    firstMs: times[0],
    p50: p(0.5),
    p95: p(0.95),
    p99: p(0.99),
    max: p(1),
    mean: times.reduce((a, b) => a + b, 0) / times.length,
    metrics,
    heapDelta: process.memoryUsage().heapUsed - before.heapUsed,
    counts: g.counts(),
    checksum: checksum(snapshot),
    navigation: g.navigationDiagnostics,
  }),
);
