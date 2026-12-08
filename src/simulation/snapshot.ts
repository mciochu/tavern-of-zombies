import { DEMO_CELL_METRES } from './geometry.ts';
import type { PlanHistoryData } from './plan-history.ts';
import { simplePolygon } from '../defense/zones.ts';
import { polygon } from '../world/polygon.ts';
import { isRoadInfo } from '../world/roads.ts';
import { isBuildingIdentity } from '../world/buildings.ts';
import { isCommand } from './commands.ts';
import { scenario, TYPES } from '../scenario/config.ts';
import { Terrain } from '../world/types.ts';
import type { World } from '../world/types.ts';
import type { CommandEntry } from './commands.ts';
import type { State, Defense, TerminalPerson } from './types.ts';

export interface Snapshot
  extends Pick<
    State,
    | 'scenario'
    | 'budget'
    | 'phase'
    | 'tick'
    | 'units'
    | 'zones'
    | 'saved'
    | 'dead'
    | 'outcome'
    | 'terrainRevision'
  > {
  version: 1;
  rulesetVersion?: 2 | 3 | 4 | 5;
  terminalPeople?: TerminalPerson[];
  legacyTerminal?: { saved: number; dead: number };
  objects: (Omit<Defense, 'id'> & { id?: number })[];
  nextDefenseId?: number;
  nextZoneId?: number;
  planHistory?: PlanHistoryData;
  world: Omit<World, 'cells'> & { cells: number[] };
  rng: number;
  nextId: number;
  history: CommandEntry[];
  navigation?: { civilians: number[]; shelters: number[]; revision: number };
}

function integer(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max;
}
function assert(ok: unknown): asserts ok {
  if (!ok) throw new Error('Nieprawidłowy zapis rozgrywki');
}
export function decodeSnapshot(
  input: unknown,
): Snapshot & { objects: Defense[]; nextDefenseId: number; nextZoneId: number } {
  assert(input && typeof input === 'object');
  const s = input as Snapshot;
  assert(s.version === 1 && s.world && s.scenario && typeof s.scenario === 'object');
  assert(
    s.rulesetVersion === undefined ||
      s.rulesetVersion === 2 ||
      s.rulesetVersion === 3 ||
      s.rulesetVersion === 4 ||
      s.rulesetVersion === 5,
  );
  const config = scenario(s.scenario);
  const w = s.world;
  assert(integer(w.n, 1, 1000) && typeof w.label === 'string' && typeof w.real === 'boolean');
  const maxCell = w.n * w.n - 1;
  const cell = (i: unknown) => integer(i, 0, maxCell);
  const terrain = (i: unknown) => integer(i, 0, Terrain.Barrier);
  const xy = (point: unknown) =>
    Array.isArray(point) && point.length === 2 && point.every(Number.isFinite);
  const onMap = (point: unknown) =>
    xy(point) && (point as number[]).every((v) => v >= 0 && v < w.n);
  assert(Array.isArray(w.cells) && w.cells.length === maxCell + 1 && w.cells.every(terrain));
  assert(
    Array.isArray(w.features) &&
      w.features.every(
        (feature) =>
          feature &&
          terrain(feature.type) &&
          typeof feature.closed === 'boolean' &&
          Array.isArray(feature.pts) &&
          feature.pts.every(xy) &&
          (feature.holes === undefined ||
            (Array.isArray(feature.holes) &&
              feature.holes.every((hole) => Array.isArray(hole) && hole.every(xy)))) &&
          (feature.width === undefined ||
            (Number.isFinite(feature.width) && feature.width > 0 && feature.width <= 120)) &&
          (feature.bridge === undefined || typeof feature.bridge === 'boolean') &&
          (feature.tunnel === undefined || typeof feature.tunnel === 'boolean') &&
          (feature.road === undefined ||
            (feature.type === Terrain.Road && isRoadInfo(feature.road))) &&
          (feature.building === undefined ||
            (feature.type === Terrain.Building && isBuildingIdentity(feature.building))),
      ),
  );
  if (w.geography) {
    const b = w.geography.bounds;
    assert(
      Array.isArray(b) && b.length === 4 && b.every(Number.isFinite) && b[0] < b[2] && b[1] < b[3],
    );
  }
  assert(s.phase === 'plan' || s.phase === 'run' || s.phase === 'end');
  assert(
    s.phase === 'end'
      ? ['contained', 'lost', 'timeout'].includes(s.outcome ?? '')
      : s.outcome === undefined,
  );
  assert(integer(s.tick, 0, config.maxTicks) && integer(s.rng, 0, 0xffffffff));
  assert(integer(s.budget) && integer(s.saved) && integer(s.dead) && integer(s.terrainRevision));
  assert((s.phase !== 'plan' || s.tick === 0) && integer(s.nextId, 1));
  assert(Array.isArray(s.units) && s.units.length + s.saved + s.dead === config.population);
  const peopleIds = new Set<number>();
  let previousId = 0;
  for (const u of s.units) {
    assert(u && integer(u.id, previousId + 1, s.nextId - 1) && cell(u.i) && cell(u.previous));
    if (u.motion !== undefined) {
      assert(
        w.geography &&
          u.motion &&
          onMap(u.motion.point) &&
          onMap(u.motion.previous) &&
          Number.isFinite(u.motion.heading),
      );
      assert(Math.floor(u.motion.point[1]) * w.n + Math.floor(u.motion.point[0]) === u.i);
    } else {
      assert(
        w.cells[u.i] !== Terrain.Wall &&
          w.cells[u.i] !== Terrain.Water &&
          w.cells[u.i] !== Terrain.Building,
      );
    }
    assert((u.kind === 'civil' || u.kind === 'zombie') && integer(u.hp, 1) && integer(u.panic));
    assert(
      u.travelMetres === undefined ||
        (!u.motion &&
          !(w.real && w.geography) &&
          Number.isFinite(u.travelMetres) &&
          u.travelMetres >= 0 &&
          u.travelMetres < DEMO_CELL_METRES),
    );
    if (u.protection !== undefined)
      assert(
        u.kind === 'civil' &&
          s.phase !== 'plan' &&
          u.protection &&
          ['zone', 'shelter'].includes(u.protection.kind) &&
          integer(u.protection.id, 1),
      );
    peopleIds.add(u.id);
    previousId = u.id;
  }
  if (s.rulesetVersion === 5)
    assert(s.terminalPeople !== undefined && s.legacyTerminal !== undefined);
  if (s.terminalPeople !== undefined || s.legacyTerminal !== undefined) {
    assert(
      Array.isArray(s.terminalPeople) &&
        s.legacyTerminal &&
        integer(s.legacyTerminal.saved) &&
        integer(s.legacyTerminal.dead),
    );
    let saved = s.legacyTerminal.saved,
      dead = s.legacyTerminal.dead,
      lastTick = 0;
    for (const person of s.terminalPeople) {
      assert(
        person &&
          integer(person.id, 1, s.nextId - 1) &&
          !peopleIds.has(person.id) &&
          integer(person.tick, lastTick, s.tick) &&
          cell(person.i) &&
          (person.kind === 'saved' || person.kind === 'dead'),
      );
      assert(
        person.point === undefined ||
          (w.geography &&
            onMap(person.point) &&
            Math.floor(person.point[1]) * w.n + Math.floor(person.point[0]) === person.i),
      );
      peopleIds.add(person.id);
      lastTick = person.tick;
      if (person.kind === 'saved') saved++;
      else dead++;
    }
    assert(saved === s.saved && dead === s.dead);
  }
  if (s.zones !== undefined) {
    assert(w.geography && Array.isArray(s.zones) && s.zones.length <= 8);
    const ids = new Set<number>();
    for (const z of s.zones) {
      assert(
        z &&
          integer(z.id, 1) &&
          !ids.has(z.id) &&
          Array.isArray(z.points) &&
          z.points.length >= 3 &&
          z.points.length <= 12 &&
          z.points.every(onMap) &&
          simplePolygon(z.points) &&
          onMap(z.target) &&
          polygon(z.points, ...z.target) &&
          integer(z.segments, 3, 160),
      );
      ids.add(z.id);
    }
  }
  assert(Array.isArray(s.objects));
  const occupied = new Set<number>();
  const positions = new Set<string>(),
    defenseIds = new Set<number>(),
    zoneMembers = new Map<number, number>(),
    zoneGates = new Map<number, number>();
  const modern = s.nextDefenseId !== undefined || s.nextZoneId !== undefined;
  if (modern) assert(integer(s.nextDefenseId, 1) && integer(s.nextZoneId, 1));
  if (!modern) assert(s.objects.every((o) => o && o.id === undefined));
  for (const z of s.zones ?? []) if (modern) assert(z.id < s.nextZoneId!);
  for (const o of s.objects) {
    assert(o && Object.hasOwn(TYPES, o.kind) && cell(o.i) && integer(o.hp) && terrain(o.base));
    assert(o.owner === undefined || integer(o.owner, 1));
    if (modern) {
      assert(integer(o.id, 1, s.nextDefenseId! - 1) && !defenseIds.has(o.id));
      defenseIds.add(o.id);
    }
    if (o.zoneId !== undefined) {
      zoneMembers.set(o.zoneId, (zoneMembers.get(o.zoneId) ?? 0) + 1);
      if (o.kind === 'gate') zoneGates.set(o.zoneId, (zoneGates.get(o.zoneId) ?? 0) + 1);
    }
    assert(o.open === undefined || (o.kind === 'gate' && typeof o.open === 'boolean'));
    assert(
      o.zoneId === undefined ||
        ((o.kind === 'wall' || o.kind === 'gate') && s.zones?.some((z) => z.id === o.zoneId)),
    );
    if (o.kind === 'gate' && o.open === false) {
      assert(o.hp > 0);
      if (!o.point) assert(w.cells[o.i] === Terrain.Wall);
    }

    if (o.point !== undefined) {
      assert(
        w.geography &&
          onMap(o.point) &&
          Math.floor(o.point[1]) * w.n + Math.floor(o.point[0]) === o.i,
      );
      assert(o.kind !== 'wall' || o.hp > 0);
    } else {
      assert(!occupied.has(o.i));
      assert(o.kind !== 'wall' || (w.cells[o.i] === Terrain.Wall && o.hp > 0));
      occupied.add(o.i);
    }
    // Exact duplicate positions are never legal. Adjacent overlapping wall discs
    // are intentionally permitted by fortification construction.
    const point = o.point ?? [(o.i % w.n) + 0.5, Math.floor(o.i / w.n) + 0.5];
    const key = point.join(',');
    assert(!positions.has(key));
    positions.add(key);
  }
  for (const u of s.units)
    if (u.protection) {
      const p = u.protection;
      assert(
        p.kind === 'zone'
          ? s.zones?.some((z) => z.id === p.id)
          : s.objects.some((o) => o.id === p.id && o.kind === 'safe'),
      );
    }
  for (const z of s.zones ?? []) {
    const count = zoneMembers.get(z.id) ?? 0;
    assert(count <= z.segments && (zoneGates.get(z.id) ?? 0) <= 1);
    if (modern && s.phase === 'plan') assert(count > 0);
  }
  assert(
    Array.isArray(s.history) &&
      s.history.every(
        (e, i) =>
          e &&
          e.sequence === i &&
          integer(e.tick, i === 0 ? 0 : s.history[i - 1].tick, s.tick) &&
          isCommand(e.command),
      ),
  );
  if (s.navigation) {
    const n = s.navigation;
    assert(integer(n.revision, 0, s.terrainRevision));
    for (const field of [n.civilians, n.shelters])
      assert(
        Array.isArray(field) &&
          field.length === maxCell + 1 &&
          field.every((x) => integer(x, -1, maxCell)),
      );
  }
  if (s.planHistory !== undefined) {
    const h = s.planHistory;
    assert(
      modern &&
        s.phase === 'plan' &&
        h &&
        Array.isArray(h.past) &&
        Array.isArray(h.future) &&
        h.past.length + h.future.length <= 32,
    );
    const base = w.cells.slice();
    if (!w.geography)
      for (const o of s.objects)
        if (o.kind === 'wall' || (o.kind === 'gate' && o.open === false)) base[o.i] = o.base;
    for (const f of [...h.past, ...h.future]) {
      assert(f && Array.isArray(f.objects) && integer(f.budget, 0, config.budget));
      const cells = base.slice();
      for (const o of f.objects) {
        assert(o && cell(o.i));
        if (!w.geography && (o.kind === 'wall' || (o.kind === 'gate' && o.open === false))) {
          assert(o.base === base[o.i]);
          cells[o.i] = Terrain.Wall;
        }
      }
      let units = s.units;
      if (w.geography) assert(f.positions === undefined);
      else {
        assert(Array.isArray(f.positions) && f.positions.length === s.units.length);
        units = s.units.map((u, i) => {
          const p = f.positions![i];
          assert(Array.isArray(p) && p.length === 3 && p[0] === u.id && cell(p[1]) && cell(p[2]));
          return { ...u, i: p[1], previous: p[2] };
        });
      }
      assert(
        f.budget + f.objects.reduce((sum, o) => sum + (TYPES[o.kind]?.cost ?? NaN), 0) ===
          config.budget,
      );
      decodeSnapshot({
        ...s,
        world: { ...w, cells },
        objects: f.objects,
        zones: f.zones,
        units,
        budget: f.budget,
        planHistory: undefined,
        history: [],
        navigation: undefined,
      });
    }
  }
  const result = structuredClone(s);
  if (!modern) {
    result.objects = result.objects.map((o, i) => ({ ...o, id: i + 1 }));
    result.nextDefenseId = result.objects.length + 1;
    result.nextZoneId = Math.max(0, ...(result.zones ?? []).map((z) => z.id)) + 1;
    // Historic ghost zones are only discarded in planning, never during an epidemic.
    if (result.phase === 'plan' && result.zones)
      result.zones = result.zones.filter((z) => (zoneMembers.get(z.id) ?? 0) > 0);
  }
  return result as Snapshot & { objects: Defense[]; nextDefenseId: number; nextZoneId: number };
}
export function checksum(state: Snapshot): string {
  const serialized = JSON.stringify(state, (_, value: unknown) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : value,
  );
  let hash = 2166136261;
  for (let i = 0; i < serialized.length; i++)
    hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16).padStart(8, '0');
}
