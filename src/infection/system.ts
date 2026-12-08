import { rasterSteps } from '../simulation/unit-rules.ts';
import { neighbors, pass } from '../world/grid.ts';
import { bestDownhill } from '../navigation/flow.ts';
import { pick } from '../core/random.ts';
import type { State, Unit } from '../simulation/types.ts';
import type { MovementIntent } from '../simulation/movement-intent.ts';
export { infect } from '../simulation/unit-rules.ts';
export function planZombie(s: State, u: Unit, field: Int32Array): MovementIntent | undefined {
  const steps = rasterSteps(s, u);
  let cell = u.i;
  for (let i = 0; i < steps; i++) {
    const ns = neighbors(s.g, cell).filter((i) => pass(s.g, i));
    if (!ns.length) break;
    cell = bestDownhill(cell, ns, field) ?? pick(ns, s.random);
  }
  if (cell !== u.i) return { unit: u, cell };
}
