import { performance } from 'node:perf_hooks';
import { GameSession } from '../src/simulation/game.ts';
import { startingMap } from '../src/maps/starting-map.ts';
import { planFortification } from '../src/defense/zones.ts';
const world = startingMap();
for (const population of [650, 5000]) {
  const seed = 42;
  for (const mode of ['baseline', 'open', 'closed']) {
    const g = new GameSession(world, { population, seed });
    if (mode !== 'baseline') {
      let points;
      for (let y = 0.12; y < 0.28 && !points; y += 0.02)
        for (let x = 0.25; x < 0.65 && !points; x += 0.02) {
          const p = [
            [x, y],
            [x + 0.045, y],
            [x + 0.045, y + 0.045],
            [x, y + 0.045],
          ].map(([x, y]) => [x * world.n, y * world.n]);
          if (!planFortification(g, p, true).error) points = p;
        }
      if (!points || !g.fortify(points, true)) throw Error('Brak obwodu testowego');
      if (mode === 'closed' && !g.toggleGateAt(g.objects.find((o) => o.kind === 'gate').point))
        throw Error('Brama');
    }
    g.start();
    const times = [];
    for (let i = 0; i < 20 && g.phase === 'run'; i++) {
      const start = performance.now();
      g.step();
      times.push(performance.now() - start);
    }
    const rest = times.slice(1);
    console.log(
      JSON.stringify({
        population,
        mode,
        segments: g.objects.length,
        steps: times.length,
        firstMs: times[0],
        meanMs: rest.reduce((a, b) => a + b, 0) / rest.length,
      }),
    );
  }
}
