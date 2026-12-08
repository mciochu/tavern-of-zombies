import { PlanHistory, capturePlan } from './plan-history.ts';
import { moveDefense, moveError, refundPlan } from '../defense/plan-edit.ts';
import { rng, pick } from '../core/random.ts';
import { BEHAVIOR, scenario } from '../scenario/config.ts';
import { pass, neighbors, cloneWorld } from '../world/grid.ts';
import { Terrain } from '../world/types.ts';
import { Ground, positionCell, unitPosition } from '../world/surface.ts';
import type { Point, World } from '../world/types.ts';
import { buildFortification, planFortification, editFortification } from '../defense/zones.ts';
import {
  place,
  remove,
  placeSurface,
  removeSurface,
  toggleGate,
  removeDefense,
  setGate,
  removeZone,
  placementError,
  findAt,
  gateAt,
} from '../defense/construction.ts';
import { infect } from '../infection/system.ts';
import { RouteCache } from '../navigation/routes.ts';
import { UnitRegistry } from '../entities/registry.ts';
import { Events, isCommand, LOCAL_PLAYER } from './commands.ts';
import type { Command, CommandEntry, CommandResult, CommandError } from './commands.ts';
import { SurfaceMovement } from './surface-movement.ts';
import { resolveProtection, protectionView } from './protection.ts';
import { systems } from './systems.ts';
import type { Metric, NavigationState } from './systems.ts';
import { checksum, decodeSnapshot } from './snapshot.ts';
import type { Snapshot } from './snapshot.ts';
import type { State, Scenario, DefenseKind, Counts, Phase, Defense, Outcome } from './types.ts';

export class GameSession implements State {
  readonly g: World;
  readonly ground?: Ground;
  private readonly movement?: SurfaceMovement;
  private readonly routes: RouteCache;
  readonly random;
  readonly scenario: Scenario;
  readonly events = new Events();
  private readonly registry = new UnitRegistry();
  private readonly history: CommandEntry[] = [];
  private readonly planHistory = new PlanHistory();
  get canUndo() {
    return this.phase === 'plan' && this.planHistory.canUndo;
  }
  get canRedo() {
    return this.phase === 'plan' && this.planHistory.canRedo;
  }
  private navigation?: NavigationState;
  private running = false;
  private closed = false;
  onMetric?: Metric;
  spatialQueries = 0;
  budget: number;
  phase: Phase = 'plan';
  tick = 0;
  objects: Defense[] = [];
  nextDefenseId = 1;
  nextZoneId = 1;
  zones?: State['zones'];
  saved = 0;
  private legacyTerminal = { saved: 0, dead: 0 };
  get historicalSaved() {
    return this.legacyTerminal.saved;
  }
  get terminalPeople() {
    return this.registry.terminal;
  }
  dead = 0;
  outcome?: Outcome;
  terrainRevision = 0;
  readonly terrainEdits = new Map<number, number>();

  constructor(
    g: World,
    options: Partial<Scenario> = {},
    restored?: ReturnType<typeof decodeSnapshot>,
  ) {
    this.g = cloneWorld(g);
    if (g.real && g.geography) {
      this.ground = new Ground(this.g);
      this.movement = new SurfaceMovement(this.ground);
    }
    this.routes = new RouteCache(this.g);
    this.scenario = Object.freeze(scenario(options));
    this.random = rng(this.scenario.seed);
    this.budget = this.scenario.budget;
    if (restored) {
      this.registry.restore(restored.units, restored.nextId);
      for (const person of restored.terminalPeople ?? []) this.registry.terminal.push(person);
      this.legacyTerminal = restored.legacyTerminal ?? {
        saved: restored.saved,
        dead: restored.dead,
      };
      this.random.restore(restored.rng);
      for (const entry of restored.history) this.history.push(entry);
      this.objects = restored.objects;
      this.nextDefenseId = restored.nextDefenseId;
      this.nextZoneId = restored.nextZoneId;
      this.planHistory.load(restored.planHistory);
      this.zones = restored.zones;
      this.ground?.updateWalls(this.objects);
      if (this.ground) {
        for (const unit of this.units) {
          if (unit.motion) {
            if (!this.ground.traversable(unit.motion.point))
              throw Error('Jednostka poza dostępnym terenem');
            continue;
          }
          const point = this.nearestOpen(unit.i);
          unit.motion = { point, previous: point, heading: unit.id * 2.399963 };
          unit.i = unit.previous = positionCell(this.g, point);
        }
      }
      this.budget = restored.budget;
      this.phase = restored.phase;
      this.tick = restored.tick;
      this.saved = restored.saved;
      this.dead = restored.dead;
      this.outcome = restored.outcome;
      this.terrainRevision = restored.terrainRevision;
      if (this.units.some((u) => u.protection)) {
        const view = protectionView(this);
        for (const u of this.units)
          if (u.protection) {
            const expected = view.allocations.get(u.id);
            if (!expected || expected.kind !== u.protection.kind || expected.id !== u.protection.id)
              throw Error('Nieprawidłowy zapis rozgrywki: przydział ochrony');
          }
      }

      if (restored.navigation && !this.ground)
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
    if (!open.length) {
      if (!this.ground) throw Error('Brak dostępnego terenu');
      open.push(positionCell(g, this.nearestOpen(Math.floor(g.cells.length / 2))));
    }
    for (let i = 0; i < this.scenario.population; i++) {
      const pool = homes.length && this.random() < 0.85 ? homes : open;
      const i = pick(pool, this.random);
      if (this.ground) {
        const base = unitPosition(g, i);
        const point: Point = [
          base[0] + (this.random() - 0.5) * 0.92,
          base[1] + (this.random() - 0.5) * 0.92,
        ];
        const safe = this.ground.traversable(point) ? point : this.nearestOpen(i);
        this.registry.spawn(positionCell(g, safe), {
          point: safe,
          previous: safe,
          heading: this.random() * 2 * Math.PI,
        });
      } else {
        this.registry.spawn(i);
      }
    }
  }

  private nearestOpen(i: number): Point {
    const from = unitPosition(this.g, i);
    if (!this.ground || this.ground.traversable(from)) return from;
    for (let radius = 0.25; radius <= this.g.n; radius += 0.25) {
      for (let dir = 0; dir < 12; dir++) {
        const angle = (dir * Math.PI) / 6;
        const candidate: Point = [
          from[0] + Math.cos(angle) * radius,
          from[1] + Math.sin(angle) * radius,
        ];
        if (this.ground.traversable(candidate)) return candidate;
      }
    }
    throw Error('Brak dostępnego terenu');
  }

  placeAt(kind: DefenseKind, point: Point) {
    if (!point.every((v) => Number.isFinite(v) && v >= 0 && v < this.g.n)) return false;
    const i = positionCell(this.g, point);
    return this.ground
      ? this.dispatch({ type: 'place', kind, i, point, player: LOCAL_PLAYER })
      : this.place(kind, i);
  }
  fortify(points: Point[], zone: boolean) {
    return this.dispatch({ type: 'fortify', points, zone, player: LOCAL_PLAYER });
  }
  toggleGateAt(point: Point) {
    if (!point.every((v) => Number.isFinite(v) && v >= 0 && v < this.g.n)) return false;
    return this.dispatch({
      type: 'toggleGate',
      i: positionCell(this.g, point),
      ...(this.ground ? { point } : {}),
      player: LOCAL_PLAYER,
    });
  }
  removeAt(point: Point) {
    if (!point.every((v) => Number.isFinite(v) && v >= 0 && v < this.g.n)) return false;
    const i = positionCell(this.g, point);
    return this.ground
      ? this.dispatch({ type: 'remove', i, point, player: LOCAL_PLAYER })
      : this.remove(i);
  }

  onVisual?: State['onVisual'];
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
  // Legacy boolean entry point remains available to tests and old UI.
  dispatch(input: unknown): boolean {
    return this.execute(input).ok;
  }
  execute(input: unknown): CommandResult {
    const reject = (reason: CommandError, detail?: string): CommandResult => ({
      ok: false,
      reason,
      actualCost: 0,
      ...(detail ? { detail } : {}),
    });
    if (this.closed || this.running) return reject('busy');
    if (!isCommand(input)) return reject('invalidCommand');
    if (input.player !== LOCAL_PLAYER) return reject('forbidden');
    if (
      this.phase === 'end' ||
      (this.phase !== 'plan' && !['toggleGate', 'toggleGateId'].includes(input.type))
    )
      return reject('wrongPhase');
    if (
      'i' in input &&
      (input.i >= this.g.cells.length ||
        (input.point &&
          (!this.ground?.inside(input.point) || positionCell(this.g, input.point) !== input.i)))
    )
      return reject('outsideMap');
    if (input.type === 'place') {
      const error = placementError(this, input.kind, input.i, input.point);
      if (error) return reject(error);
    }
    if (
      (input.type === 'undoPlan' && !this.canUndo) ||
      (input.type === 'redoPlan' && !this.canRedo)
    )
      return reject('rejected', 'Brak zmian do cofnięcia lub ponowienia.');
    if (input.type === 'moveDefense') {
      const object = this.objects.find((o) => o.id === input.id);
      if (!object) return reject('missingObject');
      const error = moveError(this, object, input.destination, input.player);
      if (error) return reject(error);
    }
    if (input.type === 'editZone') {
      if (!this.zones?.some((z) => z.id === input.id)) return reject('missingObject');
      if (
        this.objects.some(
          (o) => o.zoneId === input.id && (o.owner ?? LOCAL_PLAYER) !== input.player,
        )
      )
        return reject('forbidden');
      const plan = planFortification(this, input.points, true, input.id);
      if (plan.error)
        return reject(
          (plan.netCost ?? 0) > this.budget ? 'insufficientFunds' : 'rejected',
          plan.error,
        );
    }
    let affected: Defense | undefined;
    if (
      input.type === 'removeDefense' ||
      input.type === 'toggleGateId' ||
      input.type === 'moveDefense'
    )
      affected = this.objects.find((o) => o.id === input.id);
    else if (input.type === 'remove')
      affected = this.ground
        ? findAt(this, input.point ?? unitPosition(this.g, input.i))
        : this.objects.find((o) => o.i === input.i);
    else if (input.type === 'toggleGate')
      affected = gateAt(this, input.point ?? unitPosition(this.g, input.i));
    if (['removeDefense', 'toggleGateId', 'remove', 'toggleGate'].includes(input.type)) {
      if (!affected) return reject('missingObject');
      if ((affected.owner ?? LOCAL_PLAYER) !== input.player) return reject('forbidden');
      if (
        (input.type === 'toggleGate' || input.type === 'toggleGateId') &&
        affected.kind !== 'gate'
      )
        return reject('wrongKind');
    }
    if (input.type === 'removeZone' && !this.zones?.some((z) => z.id === input.id))
      return reject('missingObject');
    const before = this.budget,
      firstNewId = this.nextDefenseId;
    const zoneIds =
      input.type === 'removeZone'
        ? this.objects.filter((o) => o.zoneId === input.id).map((o) => o.id)
        : [];
    const oldIds = new Set(this.objects.map((o) => o.id));
    if (!this.applyCommand(input)) {
      if (input.type === 'fortify') {
        const plan = planFortification(this, input.points, input.zone);
        return reject(plan.cost > this.budget ? 'insufficientFunds' : 'rejected', plan.error);
      }
      if (input.type === 'toggleGate' || input.type === 'toggleGateId') return reject('unitInWay');
      return reject('rejected');
    }
    const affectedIds = [
      ...zoneIds,
      ...(affected ? [affected.id] : []),
      ...this.objects.filter((o) => o.id >= firstNewId).map((o) => o.id),
    ];
    if (['undoPlan', 'redoPlan', 'refundPlan', 'editZone'].includes(input.type)) {
      for (const id of oldIds) if (!this.objects.some((o) => o.id === id)) affectedIds.push(id);
      if (input.type === 'editZone')
        affectedIds.push(...this.objects.filter((o) => o.zoneId === input.id).map((o) => o.id));
      if (input.type === 'undoPlan' || input.type === 'redoPlan')
        affectedIds.push(...this.objects.map((o) => o.id));
    }
    return { ok: true, actualCost: before - this.budget, affectedIds: [...new Set(affectedIds)] };
  }
  private applyCommand(input: unknown): boolean {
    if (this.closed || this.running || !isCommand(input) || input.player !== LOCAL_PLAYER)
      return false;
    this.running = true;
    try {
      const { player } = input;
      if (
        'point' in input &&
        input.point &&
        (!this.ground?.inside(input.point) || positionCell(this.g, input.point) !== input.i)
      )
        return false;
      const before =
        this.phase === 'plan' && !['start', 'undoPlan', 'redoPlan'].includes(input.type)
          ? capturePlan(this)
          : undefined;
      let command: Command;
      switch (input.type) {
        case 'moveDefense': {
          const object = this.objects.find((o) => o.id === input.id);
          if (!object || !moveDefense(this, object, input.destination, player)) return false;
          command = {
            type: 'moveDefense',
            id: input.id,
            destination: [...input.destination],
            player,
          };
          break;
        }
        case 'editZone':
          if (!editFortification(this, input.id, input.points, player)) return false;
          command = {
            type: 'editZone',
            id: input.id,
            points: input.points.map((p) => [...p]),
            player,
          };
          break;
        case 'undoPlan':
        case 'redoPlan':
          if (
            !(input.type === 'undoPlan' ? this.planHistory.undo(this) : this.planHistory.redo(this))
          )
            return false;
          command = { type: input.type, player };
          break;
        case 'refundPlan':
          if (!refundPlan(this, player)) return false;
          command = { type: 'refundPlan', player };
          break;
        case 'fortify':
          if (!buildFortification(this, input.points, input.zone, player)) return false;
          command = {
            type: 'fortify',
            points: input.points.map((p) => [...p]),
            zone: input.zone,
            player,
          };
          break;
        case 'toggleGate':
          if (input.i >= this.g.cells.length || !toggleGate(this, input.i, input.point, player))
            return false;
          command = {
            type: 'toggleGate',
            i: input.i,
            ...(input.point ? { point: [...input.point] as Point } : {}),
            player,
          };
          break;
        case 'removeDefense':
        case 'toggleGateId': {
          const object = this.objects.find((o) => o.id === input.id);
          if (!object) return false;
          if (
            !(input.type === 'removeDefense'
              ? removeDefense(this, object, player)
              : setGate(this, object, player))
          )
            return false;
          command = { type: input.type, id: input.id, player };
          break;
        }
        case 'removeZone':
          if (!removeZone(this, input.id, player)) return false;
          command = { type: input.type, id: input.id, player };
          break;
        case 'start':
          if (!this.begin()) return false;
          this.planHistory.clear();
          command = { type: 'start', player };
          break;
        case 'place':
          if (input.i >= this.g.cells.length) return false;
          if (this.ground) {
            const point = input.point ?? unitPosition(this.g, input.i);
            if (!placeSurface(this, input.kind, input.i, point)) return false;
            command = { type: 'place', kind: input.kind, i: input.i, point: [...point], player };
          } else {
            if (!place(this, input.kind, input.i)) return false;
            command = { type: 'place', kind: input.kind, i: input.i, player };
          }
          this.objects.at(-1)!.owner = player;
          break;
        case 'remove': {
          if (input.i >= this.g.cells.length) return false;
          if (this.ground) {
            const point = input.point ?? unitPosition(this.g, input.i);
            if (!removeSurface(this, point, player)) return false;
            command = { type: 'remove', i: input.i, point: [...point], player };
            break;
          }
          const object = this.objects.find((o) => o.i === input.i);
          if (!object || (object.owner ?? LOCAL_PLAYER) !== player || !remove(this, input.i))
            return false;
          command = { type: 'remove', i: input.i, player };
          break;
        }
      }
      if (
        this.phase === 'run' &&
        (command.type === 'toggleGate' || command.type === 'toggleGateId')
      )
        resolveProtection(this);
      if (before) this.planHistory.record(before);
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
    const candidates = this.units.filter((u) =>
      u.motion ? this.ground!.traversable(u.motion.point) : pass(this.g, u.i),
    );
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
    let zombie = 0,
      protectedCount = 0;
    for (const u of this.units) {
      if (u.kind === 'civil') {
        if (u.protection) protectedCount++;
        else civil++;
      } else if (u.kind === 'zombie') zombie++;
    }
    return { civil, protected: protectedCount, zombie, saved: this.saved, dead: this.dead };
  }
  step() {
    if (this.closed || this.running || this.phase !== 'run') return;
    this.running = true;
    try {
      this.tick++;
      const { navigation, queries } = systems(this, this.navigation, this.onMetric, this.movement);
      this.navigation = navigation;
      this.spatialQueries = queries;
      this.registry.sweep(this.tick);
      const c = this.counts();
      if (
        c.zombie === 0 ||
        c.civil + c.protected + c.saved === 0 ||
        this.tick >= this.scenario.maxTicks
      ) {
        this.phase = 'end';
        this.outcome =
          c.zombie === 0 ? 'contained' : c.civil + c.protected + c.saved === 0 ? 'lost' : 'timeout';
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
  get navigationDiagnostics() {
    return this.movement?.diagnostics;
  }
  snapshot(): Snapshot {
    if (this.closed) throw new Error('Sesja została zamknięta');
    const { cells, ...world } = this.g;
    const navigation = this.navigation;
    const planHistory = this.phase === 'plan' ? this.planHistory.snapshot() : undefined;
    return {
      version: 1,
      rulesetVersion: 5,
      terminalPeople: structuredClone(this.registry.terminal),
      legacyTerminal: { ...this.legacyTerminal },
      world: { ...structuredClone(world), cells: Array.from(cells) },
      scenario: { ...this.scenario },
      budget: this.budget,
      phase: this.phase,
      tick: this.tick,
      units: structuredClone(this.units),
      objects: structuredClone(this.objects),
      nextDefenseId: this.nextDefenseId,
      nextZoneId: this.nextZoneId,
      ...(planHistory ? { planHistory } : {}),
      ...(this.zones ? { zones: structuredClone(this.zones) } : {}),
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
  repeatPlan(world: World) {
    const first = this.history.findIndex((e) => e.command.type === 'start');
    if (first < 0 || this.phase === 'plan') throw Error('Brak zatwierdzonego planu');
    return GameSession.replay(world, this.scenario, this.history.slice(0, first), 0);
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
