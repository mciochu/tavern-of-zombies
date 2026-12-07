import { performance } from 'node:perf_hooks';
import { Game } from '../src/simulation/game.ts';
import { demo, grid } from '../src/world/grid.ts';
import { Terrain } from '../src/world/types.ts';
const populations = [100, 1000, 5000, 10000, 25000, 50000, 100000];
const layouts = ['wieś', 'miasto', 'pole', 'las', 'uliczki', 'most', 'barykady', 'tłum'];
const steps = Number(process.env.BENCH_TICKS ?? 15);
function map(layout) {
  const g = layout === 'wieś' ? demo() : grid(100);
  for (let y = 0; y < g.n; y++)
    for (let x = 0; x < g.n; x++) {
      const i = y * g.n + x;
      if (layout === 'miasto' && x % 8 < 6 && y % 8 < 6) g.cells[i] = Terrain.Building;
      if (layout === 'las' && (x * 23 + y * 31) % 17 < 11) g.cells[i] = Terrain.Forest;
      if (layout === 'uliczki' && x % 5 !== 0 && y % 11 !== 0) g.cells[i] = Terrain.Building;
      if (layout === 'most' && x >= 46 && x <= 54)
        g.cells[i] = y === 50 ? Terrain.Road : Terrain.Water;
      if (layout === 'tłum' && (x < 44 || x > 55 || y < 44 || y > 55))
        g.cells[i] = Terrain.Building;
    }
  return g;
}
for (const population of populations) {
  for (const layout of layouts) {
    globalThis.gc?.();
    const before = process.memoryUsage();
    let game;
    const g = map(layout);
    const start = performance.now();
    try {
      game = new Game(g, { population, seed: 42, budget: 5000 });
    } catch (error) {
      console.log(JSON.stringify({ population, layout, error: error.message }));
      continue;
    }
    if (layout === 'barykady') for (let y = 0; y < g.n - 1; y++) game.place('wall', y * g.n + 50);
    game.start();
    const initMs = performance.now() - start;
    const tickTimes = [];
    const metrics = new Map();
    game.onMetric = (name, ms) => metrics.set(name, (metrics.get(name) ?? 0) + ms);
    for (let i = 0; i < steps && game.phase === 'run'; i++) {
      const t = performance.now();
      game.step();
      tickTimes.push(performance.now() - t);
    }
    const p95 = tickTimes.slice().sort((a, b) => a - b)[Math.ceil(tickTimes.length * 0.95) - 1];
    const after = process.memoryUsage();
    console.log(
      JSON.stringify({
        population,
        layout,
        initMs,
        ticks: tickTimes.length,
        msPerTick: tickTimes.reduce((a, b) => a + b, 0) / tickTimes.length,
        p95,
        heapDelta: after.heapUsed - before.heapUsed,
        arrayBufferDelta: after.arrayBuffers - before.arrayBuffers,
        systemsMs: Object.fromEntries(metrics),
        ...game.counts(),
      }),
    );
  }
}
