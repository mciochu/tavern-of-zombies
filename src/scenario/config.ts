import { TICK_MS } from '../core/clock.ts';
import type { Scenario, DefenseKind, DefenseSpec } from '../simulation/types.ts';
export const DEFAULT_SCENARIO: Readonly<Scenario> = Object.freeze({
  population: 650,
  seed: 12,
  difficulty: 1,
  budget: 1000,
  maxTicks: 2400,
  tickMs: TICK_MS,
});
export const BEHAVIOR = Object.freeze({
  civilian: Object.freeze({ panicTicks: 6, health: 1 }),
  zombie: Object.freeze({
    health: 2,
    infectionChance: 0.25,
    moveEvery: 2,
    initialPerDifficulty: 3,
  }),
  flowEvery: 5,
});
export const TYPES: Readonly<Record<DefenseKind, Readonly<DefenseSpec>>> = Object.freeze({
  wall: { cost: 12, hp: 35 },
  gate: { cost: 20, hp: 35 },
  guard: { cost: 85, range: 5, damage: 2, rate: 2 },
  heavy: { cost: 180, range: 8, damage: 4, rate: 3 },
  safe: { cost: 120, range: 5 },
});
export function scenario(overrides: Partial<Scenario>): Scenario {
  const s = { ...DEFAULT_SCENARIO, ...overrides };
  if (
    !Number.isInteger(s.population) ||
    s.population < 1 ||
    s.population > 100000 ||
    !Number.isFinite(s.seed) ||
    !Number.isFinite(s.difficulty) ||
    s.difficulty <= 0 ||
    s.difficulty > 3 ||
    !Number.isInteger(s.budget) ||
    s.budget < 0 ||
    !Number.isInteger(s.maxTicks) ||
    s.maxTicks < 1 ||
    !Number.isInteger(s.tickMs) ||
    s.tickMs < 8 ||
    s.tickMs > 1000
  )
    throw new Error('Invalid scenario');
  for (const key of Object.keys(s))
    if (!Object.hasOwn(DEFAULT_SCENARIO, key)) throw new Error('Unknown scenario option');
  return s;
}
