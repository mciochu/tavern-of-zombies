import { neighbors, pass } from '../world/grid.ts';
import { Terrain } from '../world/types.ts';
import type { World } from '../world/types.ts';
import { PriorityQueue } from './priority-queue.ts';
const costs: Readonly<Record<number, number>> = {
  [Terrain.Road]: 1,
  [Terrain.Ground]: 2,
  [Terrain.Forest]: 4,
};

export function movementCost(world: World, i: number) {
  return pass(world, i) ? (costs[world.cells[i]] ?? 2) : Infinity;
}
export function aStar(world: World, start: number, goal: number): number[] | undefined {
  if (!pass(world, start) || !pass(world, goal)) return;
  const n = world.n;
  const gx = goal % n,
    gy = Math.floor(goal / n);
  const heuristic = (i: number) => Math.abs((i % n) - gx) + Math.abs(Math.floor(i / n) - gy);
  const cost = new Float64Array(world.cells.length).fill(Infinity);
  const previous = new Int32Array(world.cells.length).fill(-1);
  const queue = new PriorityQueue();
  cost[start] = 0;
  queue.push(start, heuristic(start));
  for (let entry = queue.pop(); entry; entry = queue.pop()) {
    const { cell, score } = entry;
    if (score !== cost[cell] + heuristic(cell)) continue;
    if (cell === goal) {
      const result = [];
      for (let i = goal; i !== -1; i = previous[i]) result.push(i);
      return result.reverse();
    }
    for (const next of neighbors(world, cell)) {
      const nextCost = cost[cell] + movementCost(world, next);
      if (nextCost >= cost[next]) continue;
      cost[next] = nextCost;
      previous[next] = cell;
      queue.push(next, nextCost + heuristic(next));
    }
  }
}

export class RouteCache {
  readonly world: World;
  private revision = -1;
  private readonly routes = new Map<string, number[] | undefined>();
  constructor(world: World) {
    this.world = world;
  }
  route(start: number, goal: number, revision: number) {
    if (revision !== this.revision) {
      this.routes.clear();
      this.revision = revision;
    }
    const key = start + ':' + goal;
    if (!this.routes.has(key)) {
      if (this.routes.size === 128) this.routes.delete(this.routes.keys().next().value!);
      this.routes.set(key, aStar(this.world, start, goal));
    }
    return this.routes.get(key)?.slice();
  }
}
