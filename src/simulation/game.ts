import { rng, pick } from '../core/random.ts';
import { scenario } from '../scenario/config.ts';
import { pass, neighbors, cloneWorld } from '../world/grid.ts';
import { Terrain } from '../world/types.ts';
import type { World } from '../world/types.ts';
import { flow } from '../navigation/flow.ts';
import { SpatialIndex } from '../entities/spatial-index.ts';
import { place, remove } from '../defense/construction.ts';
import { combat } from '../combat/system.ts';
import { infect, updateZombie } from '../infection/system.ts';
import { updateCivilian } from '../civilians/system.ts';
import type {
  State,
  Scenario,
  DefenseKind,
  Counts,
  Phase,
  Unit,
  Defense,
  Outcome,
} from './types.ts';
export class Game implements State {
  readonly g: World;
  readonly random;
  readonly scenario: Scenario;
  budget: number;
  phase: Phase = 'plan';
  tick = 0;
  units: Unit[] = [];
  objects: Defense[] = [];
  saved = 0;
  dead = 0;
  outcome?: Outcome;
  terrainRevision = 0;
  private cf?: Int32Array;
  private sf?: Int32Array;
  private lastRevision = -1;
  constructor(g: World, options: Partial<Scenario> = {}) {
    this.g = cloneWorld(g);
    this.scenario = scenario(options);
    this.random = rng(this.scenario.seed);
    this.budget = this.scenario.budget;
    const open: number[] = [],
      homes: number[] = [];
    for (let i = 0; i < g.cells.length; i++)
      if (pass(g, i)) {
        open.push(i);
        if (neighbors(g, i).some((j) => g.cells[j] === Terrain.Building)) homes.push(i);
      }
    if (!open.length) throw Error('Brak dostępnego terenu');
    for (let i = 0; i < this.scenario.population; i++) {
      const pool = homes.length && this.random() < 0.85 ? homes : open;
      this.units.push({ i: pick(pool, this.random), kind: 'civil', hp: 1, panic: 0 });
    }
  }
  get initial() {
    return this.scenario.population;
  }
  place(kind: DefenseKind, i: number) {
    return place(this, kind, i);
  }
  remove(i: number) {
    return remove(this, i);
  }
  start() {
    if (this.phase !== 'plan') return false;
    const candidates = this.units.filter((u) => pass(this.g, u.i));
    const count = Math.min(candidates.length, Math.ceil(3 * this.scenario.difficulty));
    if (!count) return false;
    for (let j = 0; j < count; j++) {
      const k = Math.floor(this.random() * candidates.length);
      infect(candidates.splice(k, 1)[0]);
    }
    this.phase = 'run';
    return true;
  }
  counts(): Counts {
    let civil = 0,
      zombie = 0;
    for (const u of this.units) {
      if (u.kind === 'civil') civil++;
      else if (u.kind === 'zombie') zombie++;
    }
    return { civil, zombie, saved: this.saved, dead: this.dead };
  }
  step() {
    if (this.phase !== 'run') return;
    this.tick++;
    const buckets = new SpatialIndex(this.g, this.units);
    const shelters = new Set(this.objects.filter((o) => o.kind === 'safe').map((o) => o.i));
    if (!this.cf || !this.sf || this.tick % 5 === 1 || this.lastRevision !== this.terrainRevision) {
      this.cf = flow(
        this.g,
        this.units.filter((u) => u.kind === 'civil').map((u) => u.i),
      );
      this.sf = flow(this.g, [...shelters]);
      this.lastRevision = this.terrainRevision;
    }
    combat(this, buckets);
    // Stable iteration order; the spatial index moves with each agent.
    for (const u of this.units) {
      if (u.kind === 'zombie') updateZombie(this, u, buckets, this.cf);
      else if (u.kind === 'civil') updateCivilian(this, u, buckets, this.sf, shelters);
    }
    this.units = this.units.filter((u) => u.kind === 'civil' || u.kind === 'zombie');
    const c = this.counts();
    if (
      c.zombie === 0 ||
      (c.civil === 0 && this.saved === 0) ||
      this.tick >= this.scenario.maxTicks
    ) {
      this.phase = 'end';
      this.outcome =
        c.zombie === 0 ? 'contained' : c.civil === 0 && this.saved === 0 ? 'lost' : 'timeout';
    }
  }
}
