import { rng, pick } from '../core/random.ts';
import { BEHAVIOR, scenario } from '../scenario/config.ts';
import { pass, neighbors, cloneWorld } from '../world/grid.ts';
import { Terrain } from '../world/types.ts';
import type { World } from '../world/types.ts';
import { place, remove } from '../defense/construction.ts';
import { infect } from '../infection/system.ts';
import { RouteCache } from '../navigation/routes.ts';
import { UnitRegistry } from '../entities/registry.ts';
import { Events, isCommand, LOCAL_PLAYER } from './commands.ts';
import type { Command, CommandEntry } from './commands.ts';
import { systems } from './systems.ts';
import type { Metric, NavigationState } from './systems.ts';
import { checksum, decodeSnapshot } from './snapshot.ts';
import type { Snapshot } from './snapshot.ts';
import type { State, Scenario, DefenseKind, Counts, Phase, Defense, Outcome } from './types.ts';

export class GameSession implements State {
  readonly g: World;
  private readonly routes: RouteCache;
  readonly random;
  readonly scenario: Scenario;
  readonly events = new Events();
  private readonly registry = new UnitRegistry();
  private readonly history: CommandEntry[] = [];
  private navigation?: NavigationState;
  private running = false;
  private closed = false;
  onMetric?: Metric;
  spatialQueries = 0;
  budget: number;
  phase: Phase = 'plan';
  tick = 0;
  objects: Defense[] = [];
  saved = 0;
  dead = 0;
  outcome?: Outcome;
  terrainRevision = 0;
  readonly terrainEdits = new Map<number, number>();

  constructor(g: World, options: Partial<Scenario> = {}, restored?: Snapshot) {
    this.g = cloneWorld(g);
    this.routes = new RouteCache(this.g);
    this.scenario = Object.freeze(scenario(options));
    this.random = rng(this.scenario.seed);
    this.budget = this.scenario.budget;
    if (restored) {
      this.registry.restore(restored.units, restored.nextId);
      this.random.restore(restored.rng);
      for (const entry of restored.history) this.history.push(entry);
      this.objects = restored.objects;
      this.budget = restored.budget;
      this.phase = restored.phase;
      this.tick = restored.tick;
      this.saved = restored.saved;
      this.dead = restored.dead;
      this.outcome = restored.outcome;
      this.terrainRevision = restored.terrainRevision;
      if (restored.navigation)
        this.navigation = {
          civilians: Int32Array.from(restored.navigation.civilians),
          shelters: Int32Array.from(restored.navigation.shelters),
          revision: restored.navigation.revision,
        };
      return;
    }
    const open: number[] = [];
    const homes: number[] = [];
    for (let i = 0; i < g.cells.length; i++)
      if (pass(g, i)) {
        open.push(i);
        if (neighbors(g, i).some((j) => g.cells[j] === Terrain.Building)) homes.push(i);
      }
    if (!open.length) throw Error('Brak dostępnego terenu');
    for (let i = 0; i < this.scenario.population; i++) {
      const pool = homes.length && this.random() < 0.85 ? homes : open;
      this.registry.spawn(pick(pool, this.random));
    }
  }

  get units() {
    return this.registry.all;
  }
  get initial() {
    return this.scenario.population;
  }
  place(kind: DefenseKind, i: number) {
    return this.dispatch({ type: 'place', kind, i, player: LOCAL_PLAYER });
  }
  remove(i: number) {
    return this.dispatch({ type: 'remove', i, player: LOCAL_PLAYER });
  }
  start() {
    return this.dispatch({ type: 'start', player: LOCAL_PLAYER });
  }
  dispatch(input: unknown): boolean {
    if (this.closed || this.running || !isCommand(input) || input.player !== LOCAL_PLAYER)
      return false;
    this.running = true;
    try {
      const { player } = input;
      let command: Command;
      switch (input.type) {
        case 'start':
          if (!this.begin()) return false;
          command = { type: 'start', player };
          break;
        case 'place':
          if (!place(this, input.kind, input.i)) return false;
          this.objects.at(-1)!.owner = player;
          command = { type: 'place', kind: input.kind, i: input.i, player };
          break;
        case 'remove': {
          const object = this.objects.find((o) => o.i === input.i);
          if (!object || (object.owner ?? LOCAL_PLAYER) !== player || !remove(this, input.i))
            return false;
          command = { type: 'remove', i: input.i, player };
          break;
        }
      }
      const entry = { tick: this.tick, sequence: this.history.length, command };
      this.history.push(entry);
      this.events.publish({ type: 'command', entry });
      return true;
    } finally {
      this.running = false;
    }
  }
  private begin() {
    if (this.phase !== 'plan') return false;
    const candidates = this.units.filter((u) => pass(this.g, u.i));
    const count = Math.min(
      candidates.length,
      Math.ceil(BEHAVIOR.zombie.initialPerDifficulty * this.scenario.difficulty),
    );
    if (!count) return false;
    for (let j = 0; j < count; j++) {
      const k = Math.floor(this.random() * candidates.length);
      infect(candidates.splice(k, 1)[0]);
    }
    this.phase = 'run';
    return true;
  }
  route(start: number, goal: number) {
    return this.routes.route(start, goal, this.terrainRevision);
  }
  counts(): Counts {
    let civil = 0;
    let zombie = 0;
    for (const u of this.units) {
      if (u.kind === 'civil') civil++;
      else if (u.kind === 'zombie') zombie++;
    }
    return { civil, zombie, saved: this.saved, dead: this.dead };
  }
  step() {
    if (this.closed || this.running || this.phase !== 'run') return;
    this.running = true;
    try {
      this.tick++;
      const { navigation, queries } = systems(this, this.navigation, this.onMetric);
      this.navigation = navigation;
      this.spatialQueries = queries;
      this.registry.sweep();
      const c = this.counts();
      if (
        c.zombie === 0 ||
        (c.civil === 0 && this.saved === 0) ||
        this.tick >= this.scenario.maxTicks
      ) {
        this.phase = 'end';
        this.outcome =
          c.zombie === 0 ? 'contained' : c.civil === 0 && this.saved === 0 ? 'lost' : 'timeout';
        this.events.publish({ type: 'finished', tick: this.tick, outcome: this.outcome });
      }
    } finally {
      this.running = false;
    }
  }
  close() {
    this.closed = true;
    this.events.clear();
    this.onMetric = undefined;
    this.navigation = undefined;
  }
  snapshot(): Snapshot {
    if (this.closed) throw new Error('Sesja została zamknięta');
    const { cells, ...world } = this.g;
    const navigation = this.navigation;
    return {
      version: 1,
      world: { ...structuredClone(world), cells: Array.from(cells) },
      scenario: { ...this.scenario },
      budget: this.budget,
      phase: this.phase,
      tick: this.tick,
      units: this.units.map((unit) => ({ ...unit })),
      objects: this.objects.map((object) => ({ ...object })),
      saved: this.saved,
      dead: this.dead,
      outcome: this.outcome,
      rng: this.random.state(),
      nextId: this.registry.next,
      terrainRevision: this.terrainRevision,
      history: this.commandLog(),
      navigation: navigation && {
        civilians: Array.from(navigation.civilians),
        shelters: Array.from(navigation.shelters),
        revision: navigation.revision,
      },
    };
  }
  commandLog() {
    return structuredClone(this.history);
  }
  checksum() {
    return checksum(this.snapshot());
  }
  static load(input: unknown) {
    const snapshot = decodeSnapshot(input);
    return new GameSession(
      { ...snapshot.world, cells: Uint8Array.from(snapshot.world.cells) },
      snapshot.scenario,
      snapshot,
    );
  }
  static replay(
    world: World,
    config: Partial<Scenario>,
    history: readonly CommandEntry[],
    untilTick: number,
  ) {
    const session = new GameSession(world, config);
    if (!Number.isSafeInteger(untilTick) || untilTick < 0 || untilTick > session.scenario.maxTicks)
      throw new Error('Nieprawidłowy krok powtórki');
    function advanceTo(tick: number) {
      while (session.tick < tick && session.phase === 'run') session.step();
      if (session.tick !== tick) throw new Error('Nieosiągalny krok powtórki');
    }
    for (const [sequence, entry] of history.entries()) {
      if (
        entry.sequence !== sequence ||
        !Number.isSafeInteger(entry.tick) ||
        entry.tick < session.tick ||
        entry.tick > untilTick
      )
        throw new Error('Nieprawidłowa kolejność poleceń powtórki');
      advanceTo(entry.tick);
      if (!session.dispatch(entry.command)) throw new Error('Odrzucone polecenie powtórki');
    }
    advanceTo(untilTick);
    return session;
  }
}
export { GameSession as Game };
