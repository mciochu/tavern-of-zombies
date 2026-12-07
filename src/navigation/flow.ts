import { pass } from '../world/grid.ts';
import type { World } from '../world/types.ts';
export function flow(g: World, starts: readonly number[]): Int32Array {
  const d = new Int32Array(g.cells.length).fill(-1),
    q = new Int32Array(g.cells.length);
  let head = 0,
    tail = 0;
  for (const i of starts)
    if (pass(g, i) && d[i] < 0) {
      d[i] = 0;
      q[tail++] = i;
    }
  const n = g.n;
  function enqueue(i: number, distance: number) {
    if (d[i] < 0 && pass(g, i)) {
      d[i] = distance;
      q[tail++] = i;
    }
  }
  while (head < tail) {
    const i = q[head++];
    const x = i % n;
    const distance = d[i] + 1;
    if (x > 0) enqueue(i - 1, distance);
    if (x + 1 < n) enqueue(i + 1, distance);
    if (i >= n) enqueue(i - n, distance);
    if (i + n < d.length) enqueue(i + n, distance);
  }
  return d;
}
export function bestDownhill(i: number, options: number[], field: Int32Array): number | undefined {
  let best: number | undefined;
  let cost = field[i] < 0 ? Infinity : field[i];
  for (const next of options) {
    const score = field[next];
    if (score >= 0 && score < cost) {
      cost = score;
      best = next;
    }
  }
  return best;
}
