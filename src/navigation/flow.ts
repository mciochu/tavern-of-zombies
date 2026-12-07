import { neighbors, pass } from '../world/grid.ts';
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
  while (head < tail) {
    const i = q[head++];
    for (const j of neighbors(g, i))
      if (pass(g, j) && d[j] < 0) {
        d[j] = d[i] + 1;
        q[tail++] = j;
      }
  }
  return d;
}
export function downhill(i: number, options: number[], field: Int32Array): number[] {
  return options
    .filter((j) => field[j] >= 0 && (field[i] < 0 || field[j] < field[i]))
    .sort((a, b) => field[a] - field[b]);
}
