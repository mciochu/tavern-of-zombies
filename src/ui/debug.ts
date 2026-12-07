import type { FixedClock } from '../core/clock.ts';
import type { CanvasRenderer } from '../render/canvas.ts';
import type { GameSession } from '../simulation/game.ts';

export function debugOverlay(renderer: CanvasRenderer) {
  if (new URLSearchParams(location.search).get('debug') !== '1') return;
  renderer.debug = true;
  const panel = document.createElement('pre');
  panel.style.cssText =
    'position:fixed;right:8px;top:8px;padding:8px;background:#102019;color:#cbf5d2;z-index:5;pointer-events:none;margin:0;font:11px monospace';
  document.body.append(panel);
  const metrics = new Map<string, number>();
  let frames = 0,
    last = performance.now(),
    lastTick = 0,
    current: GameSession;
  return (now: number, game: GameSession, clock: FixedClock, renderMs: number) => {
    if (current !== game) {
      current = game;
      lastTick = game.tick;
      metrics.clear();
      game.onMetric = (name, time) => metrics.set(name, time);
    }
    frames++;
    const elapsed = now - last;
    if (elapsed < 500) return;
    panel.textContent = [
      `FPS ${Math.round((frames * 1000) / elapsed)} · TPS ${Math.round(((game.tick - lastTick) * 1000) / elapsed)}`,
      `Encje ${game.units.length} · sektory w widoku ${renderer.visibleChunks}`,
      `Zapytania ${game.spatialQueries} · zaległy czas ${clock.droppedMs.toFixed(0)} ms`,
      ...[...metrics].map(([name, time]) => `${name} ${time.toFixed(2)} ms`),
      `Canvas ${renderMs.toFixed(2)} ms`,
    ].join('\n');
    frames = 0;
    last = now;
    lastTick = game.tick;
  };
}
