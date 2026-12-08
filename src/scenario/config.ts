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
  civilian: Object.freeze({ panicMs: 750, health: 1 }),
  zombie: Object.freeze({
    health: 2,
    infectionChance: 0.25,
    infectionReferenceMs: 125,
    wallAttackMs: 250,
    wallAttackMetres: 4.2,
    speedMps: 5,
    contactMetres: 4.5,
    sightMetres: 20,
    initialPerDifficulty: 3,
  }),
  flowPeriodMs: 625,
  wanderPeriodMs: 1000,
  civilianSpeedMps: 7,
  panicSpeedMps: 9,
  threatMetres: 14,
  shelterMetres: 2.4,
  shelterCapacity: 20,
  zoneSquareMetresPerPerson: 4,
});
export const TYPES: Readonly<Record<DefenseKind, Readonly<DefenseSpec>>> = Object.freeze({
  wall: { cost: 12, hp: 35 },
  gate: { cost: 20, hp: 35 },
  guard: { cost: 85, rangeMetres: 30, damage: 2, cooldownMs: 250 },
  heavy: { cost: 180, rangeMetres: 48, damage: 4, cooldownMs: 375 },
  safe: { cost: 120 },
});
export function scenario(overrides: Partial<Scenario>): Scenario {
  const s = { ...DEFAULT_SCENARIO, ...overrides };
  if (overrides.maxTicks === undefined && Number.isFinite(s.tickMs) && s.tickMs > 0)
    s.maxTicks = Math.ceil((DEFAULT_SCENARIO.maxTicks * TICK_MS) / s.tickMs);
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
