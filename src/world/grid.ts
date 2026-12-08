import { Terrain } from './types.ts';
import type { World } from './types.ts';
export function grid(n = 100): World {
  if (!Number.isInteger(n) || n < 1 || n > 1000) throw new Error('Invalid map size');
  return {
    n,
    cells: new Uint8Array(n * n),
    features: [],
    label: 'Mapa demonstracyjna',
    real: false,
  };
}
export function cloneWorld(g: World): World {
  return { ...g, cells: g.cells.slice() };
}
export function index(g: World, x: number, y: number): number {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x < g.n && y < g.n
    ? y * g.n + x
    : -1;
}
export function neighbors(g: World, i: number): number[] {
  const x = i % g.n,
    y = Math.floor(i / g.n);
  return [index(g, x - 1, y), index(g, x + 1, y), index(g, x, y - 1), index(g, x, y + 1)].filter(
    (v) => v >= 0,
  );
}
export function pass(g: World, i: number): boolean {
  return (
    Number.isInteger(i) &&
    i >= 0 &&
    i < g.cells.length &&
    g.cells[i] !== Terrain.Building &&
    g.cells[i] !== Terrain.Water &&
    g.cells[i] !== Terrain.Wall &&
    g.cells[i] !== Terrain.Barrier
  );
}
export function demo(): World {
  const g = grid();
  for (let y = 0; y < g.n; y++)
    for (let x = 0; x < g.n; x++) {
      const i = index(g, x, y);
      if (x === 48 || x === 49 || y === 48 || y === 49 || x === 20 || y === 73)
        g.cells[i] = Terrain.Road;
      else if (x > 76 && y < 28) g.cells[i] = Terrain.Forest;
      else if (x > 84 && y > 35 && y < 80) g.cells[i] = Terrain.Water;
      else if (
        x % 13 >= 3 &&
        x % 13 <= 6 &&
        y % 12 >= 3 &&
        y % 12 <= 6 &&
        x > 8 &&
        x < 76 &&
        y > 9 &&
        y < 88
      )
        g.cells[i] = Terrain.Building;
    }
  return g;
}
