import type { Ground } from '../world/surface.ts';
import type { Point, World } from '../world/types.ts';
import type { Random } from '../core/random.ts';
export type Phase = 'plan' | 'run' | 'end';
export type Outcome = 'contained' | 'timeout' | 'lost';
export type UnitKind = 'civil' | 'zombie' | 'dead' | 'saved';
export type DefenseKind = 'wall' | 'gate' | 'guard' | 'heavy' | 'safe';
export interface Motion {
  point: Point;
  previous: Point;
  heading: number;
}
export type Protection = { kind: 'zone' | 'shelter'; id: number };
export interface TerminalPerson {
  id: number;
  kind: 'dead' | 'saved';
  tick: number;
  i: number;
  point?: Point;
}
export interface Unit {
  protection?: Protection;
  motion?: Motion;
  id: number;
  previous: number;
  i: number;
  kind: UnitKind;
  hp: number;
  panic: number;
  // Fractional metres until the next legacy raster cell step.
  travelMetres?: number;
}
export interface SafeZone {
  id: number;
  points: Point[];
  target: Point;
  segments: number;
}
export type DefenseId = number;
export interface Defense {
  id: DefenseId;
  open?: boolean;
  zoneId?: number;
  point?: Point;
  owner?: number;
  kind: DefenseKind;
  i: number;
  hp: number;
  base: number;
}
export interface DefenseSpec {
  cost: number;
  hp?: number;
  rangeMetres?: number;
  damage?: number;
  cooldownMs?: number;
}
export interface Scenario {
  population: number;
  seed: number;
  difficulty: number;
  budget: number;
  maxTicks: number;
  tickMs: number;
}
export interface Counts {
  civil: number;
  protected: number;
  zombie: number;
  saved: number;
  dead: number;
}
export type VisualEvent = {
  kind: 'shot' | 'infection' | 'evacuation' | 'protection' | 'destruction';
  from?: Point;
  to: Point;
};
export interface State {
  onVisual?: (event: VisualEvent) => void;
  ground?: Ground;
  g: World;
  random: Random;
  scenario: Scenario;
  budget: number;
  phase: Phase;
  tick: number;
  units: Unit[];
  readonly terminalPeople?: readonly TerminalPerson[];
  objects: Defense[];
  nextDefenseId: number;
  nextZoneId: number;
  zones?: SafeZone[];
  saved: number;
  dead: number;
  outcome?: Outcome;
  terrainRevision: number;
  terrainEdits?: Map<number, number>;
}
