import type { Scenario, DefenseKind, DefenseSpec } from '../simulation/types.ts';
export const DEFAULT_SCENARIO: Readonly<Scenario> = Object.freeze({
  population: 650,
  seed: 12,
  difficulty: 1,
  budget: 1000,
  maxTicks: 2400,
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
    s.population > 50000 ||
    !Number.isFinite(s.seed) ||
    !Number.isFinite(s.difficulty) ||
    s.difficulty <= 0 ||
    s.difficulty > 3 ||
    !Number.isInteger(s.budget) ||
    s.budget < 0 ||
    !Number.isInteger(s.maxTicks) ||
    s.maxTicks < 1
  )
    throw new Error('Invalid scenario');
  return s;
}
