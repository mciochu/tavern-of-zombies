import { moveError } from '../defense/plan-edit.ts';
import { polygon } from '../world/polygon.ts';
import { planFortification } from '../defense/zones.ts';
import type { Point } from '../world/types.ts';
import { Minimap } from '../render/overlays/minimap.ts';
import { bindMainMenu } from '../ui/main-menu.ts';
import { bindOperations, bindVisualSettings, visualSettings } from '../ui/operations.ts';
import { ToolPanel } from '../ui/tool-panel.ts';
import { tools, phaseTool, disabledReason, phaseCategories } from '../ui/tool-registry.ts';
import type { Tool } from '../ui/tool-registry.ts';
import { Inspector, pickSelection } from '../ui/inspector.ts';
import type { Selection } from '../ui/inspector.ts';
import { unitPoint } from '../simulation/geometry.ts';
import { placementError, gateAt, findAt } from '../defense/construction.ts';
import { positionCell } from '../world/surface.ts';
import { GameSession } from '../simulation/game.ts';
import type { CommandResult, CommandError } from '../simulation/commands.ts';
import type { DefenseKind } from '../simulation/types.ts';
import { cellMetres } from '../world/coordinates.ts';
import { buildingLabel, listBuildings } from '../ui/building-panel.ts';
import { loadGame, saveGame } from '../ui/save-store.ts';
import { DEFAULT_SCENARIO, TYPES } from '../scenario/config.ts';
import { ROAD_STYLES } from '../world/roads.ts';
import { Terrain } from '../world/types.ts';
import { cloneWorld, demo } from '../world/grid.ts';
import { startingMap } from '../maps/starting-map.ts';
import { OverpassProvider } from '../maps/overpass.ts';
import { FixedClock } from '../core/clock.ts';
import { CanvasRenderer } from '../render/canvas.ts';
import { byId, element } from '../ui/dom.ts';
import { bindCanvas } from '../ui/input.ts';
import { bindMapPanel } from '../ui/map-panel.ts';
import { updateHud } from '../ui/hud.ts';
import { debugOverlay } from '../ui/debug.ts';
import { pl } from '../i18n/pl.ts';
let moveId: number | undefined, editId: number | undefined, vertex: number | undefined;
let draft: Point[] = [];
let draftPlan: ReturnType<typeof planFortification> | undefined;
let source = startingMap(),
  game: GameSession,
  selected: Tool = 'inspect',
  paused = false;
const renderer = new CanvasRenderer(element('map', 'canvas'));
const terrainLabel = byId('map-terrain');
const terrainNames = {
  [Terrain.Ground]: 'Otwarty teren',
  [Terrain.Road]: 'Droga',
  [Terrain.Building]: 'Budynek · przeszkoda',
  [Terrain.Water]: 'Woda · przeszkoda',
  [Terrain.Forest]: 'Las · wolniejszy ruch',
  [Terrain.Wall]: 'Barykada',
  [Terrain.Grass]: 'Trawa i zieleń',
  [Terrain.Field]: 'Pole · wolniejszy ruch',
  [Terrain.Developed]: 'Teren zabudowany',
  [Terrain.Rail]: 'Tor kolejowy',
  [Terrain.Barrier]: 'Ogrodzenie lub mur · przeszkoda',
};
const tactical = element('tactical', 'button'),
  operations = bindOperations();
renderer.settings = visualSettings();
const minimap = new Minimap(
  element('minimap', 'canvas'),
  renderer.camera,
  renderer.canvas,
  () => game,
);
function center(point: Point) {
  const r = renderer.canvas.getBoundingClientRect();
  renderer.camera.centerAt(point, r.width, r.height, game.g.n);
}
const inspector = new Inspector(
  center,
  (id) => {
    const result = game.execute({ type: 'toggleGateId', id, player: 1 });
    byId('status').textContent = commandMessage(result, 'Zmieniono stan bramy.');
    refreshHud();
  },
  () => selectObject(),
);
function selectObject(selection?: Selection) {
  inspector.set(selection);
  renderer.selectedBuilding = selection?.kind === 'building' ? selection.feature : undefined;
  renderer.selectedDefense = selection?.kind === 'defense' ? selection.id : undefined;
  renderer.selectedUnit = selection?.kind === 'unit' ? selection.id : undefined;
  renderer.selectedZone = selection?.kind === 'zone' ? selection.id : undefined;
  if (game) inspector.update(game);
}
const toolPanel = new ToolPanel(choose, (category) => {
  if (!phaseCategories(game.phase).includes(category)) return;
  showPlanPanel(false);
  choose('inspect');
  selectObject();
  toolPanel.show(category);
  toolPanel.update(game);
});
function refreshHud() {
  const allowed = phaseTool(selected, game.phase, !!game.ground);
  if (allowed !== selected) {
    choose(allowed);
    if (game.phase === 'end') toolPanel.show('report');
  }
  if (hudPhase !== game.phase) {
    hudPhase = game.phase;
    if (game.phase === 'end') toolPanel.show('report');
  }
  updateHud(game);
  toolPanel.update(game);
  inspector.update(game);
}
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-jump]'))
  button.onclick = () => {
    const kind = button.dataset.jump;
    const u = game.units.find((u) =>
      kind === 'protected'
        ? u.kind === 'civil' && !!u.protection
        : u.kind === kind && (kind !== 'civil' || !u.protection),
    );
    if (!u) {
      byId('status').textContent = 'Brak aktywnych jednostek tego rodzaju.';
      return;
    }
    choose('inspect');
    selectObject({ kind: 'unit', id: u.id });
    center(unitPoint(game, u));
  };
function applyGraphics() {
  const s = renderer.settings;
  byId('minimap-panel').hidden = !s.minimap;
  minimap.canvas.hidden = !s.minimap;
  byId('density-legend').hidden = !s.heatmap;
  byId('heat-toggle').setAttribute('aria-pressed', String(s.heatmap));
  byId('mini-toggle').setAttribute('aria-pressed', String(s.minimap));
  document.documentElement.style.setProperty('--hud-scale', String(s.scale));
  document.body.classList.toggle('alt-infection', s.contrast);
}
bindVisualSettings(renderer.settings, applyGraphics);
for (const [id, key] of [
  ['heat-toggle', 'heatmap'],
  ['mini-toggle', 'minimap'],
] as const) {
  element(id, 'button').onclick = () => element('setting-' + key, 'input').click();
}
const menu = bindMainMenu({
  newGame: () => {
    operations.show(true);
    element('name', 'input').focus();
  },
  resume: () => {},
  load: () => {
    operations.show(true);
    element('resume-save', 'button').click();
  },
  settings: () => {
    operations.show(true);
    byId('graphics-heading').scrollIntoView({ block: 'start' });
  },
});

const statusMirror = new MutationObserver(() => {
  byId('live-status').textContent = byId('status').textContent;
});
statusMirror.observe(byId('status'), { childList: true, characterData: true, subtree: true });
const modes = ['operational', 'cartographic', 'tactical'] as const;
const modeNames = {
  operational: 'Operacyjna',
  cartographic: 'Kartograficzna',
  tactical: 'Taktyczna',
};
tactical.onclick = () => {
  renderer.mapMode = modes[(modes.indexOf(renderer.mapMode) + 1) % modes.length];
  tactical.textContent = modeNames[renderer.mapMode];
  tactical.setAttribute('aria-pressed', String(renderer.mapMode !== 'operational'));
};
let clock: FixedClock;
const debug = debugOverlay(renderer);
let hudTick = -1;
let hudPhase: string | undefined;
function reset() {
  loadWorld(source);
}
function loadWorld(world: typeof source) {
  const width = world.geography ? cellMetres(world)[0] * world.n : 0;
  const next = new GameSession(world, {
    maxTicks: Math.max(
      DEFAULT_SCENARIO.maxTicks,
      Math.round((DEFAULT_SCENARIO.maxTicks * width) / 2400),
    ),
    population: Number(element('population', 'select').value),
    difficulty: Number(element('difficulty', 'select').value),
  });
  source = world;
  setSession(next);
}
function setSession(next: GameSession) {
  game?.close();
  game = next;
  byId('plan-panel').hidden = true;
  byId('plan-tools').setAttribute('aria-expanded', 'false');
  choose('inspect');
  if (game.phase === 'run') toolPanel.show('command');
  if (game.phase === 'end') toolPanel.show('report');
  selectObject();
  renderer.effects.clear();
  renderer.preview = undefined;
  renderer.hover = undefined;
  game.onVisual = (e) => {
    if (renderer.settings.effects) renderer.effects.add(e, performance.now());
  };
  hudTick = -1;
  paused = false;
  clock = new FixedClock(game.scenario.tickMs);
  element('pause', 'button').textContent = pl.pause;
  byId('result').textContent = '';
  byId('maptitle').textContent = game.g.label;
  terrainLabel.hidden = true;
  listBuildings(game.g);
  renderer.selectedBuilding = undefined;
  renderer.camera.maxZoom = Math.min(
    64,
    Math.max(8, game.g.geography ? (cellMetres(game.g)[0] * game.g.n) / 150 : 8),
  );
  tactical.hidden = !game.g.geography;
  byId('map-attribution').hidden = !game.g.geography;
  refreshHud();
}
function updateDraft(point?: Point) {
  const active =
    selected === 'line' || selected === 'zone' || (selected === 'editZone' && editId !== undefined);
  byId('fortify-panel').hidden = !active;
  if (!active) {
    renderer.draft = undefined;
    return;
  }
  const editing = selected === 'editZone';
  byId('vertex-actions').hidden = !editing;
  element('vertex-insert', 'button').disabled = vertex === undefined || draft.length >= 12;
  element('vertex-remove', 'button').disabled = vertex === undefined || draft.length <= 3;
  const zone = selected === 'zone' || editing,
    points =
      editing && point && vertex !== undefined
        ? draft.map((p, i) => (i === vertex ? point : p))
        : point && !editing && draft.length < (zone ? 12 : 2)
          ? [...draft, point]
          : draft;
  const complete = zone ? draft.length >= 3 : draft.length === 2;
  const plan = complete
    ? point
      ? editing && vertex !== undefined
        ? planFortification(game, points, zone, editId)
        : draftPlan
      : (draftPlan = planFortification(game, draft, zone, editing ? editId : undefined))
    : undefined;
  renderer.draft = {
    points: editing ? points : complete ? draft : points,
    zone,
    valid: !plan?.error,
  };
  byId('fortify-title').textContent = editing
    ? 'Edycja obwodu — wskaż wierzchołek i nową pozycję'
    : zone
      ? 'Strefa bezpieczeństwa'
      : 'Linia barykad';
  byId('fortify-status').textContent = plan
    ? (plan.error ??
      (editing ? 'Zmiana kosztu ' : 'Koszt ') +
        (editing ? plan.netCost : plan.cost) +
        ' · ' +
        plan.objects.length +
        ' segmentów' +
        (zone ? ' · 1 brama' : ''))
    : zone
      ? 'Wskaż 3–12 wierzchołków obwodu. Pierwszy bok zawiera bramę.'
      : 'Wskaż początek i koniec odcinka.';
  element('fortify-finish', 'button').disabled =
    !complete || !!plan?.error || (editing && vertex !== undefined);
  element('fortify-undo', 'button').disabled = editing || !draft.length;
  element('fortify-finish', 'button').title =
    plan?.error ??
    (!complete
      ? 'Najpierw wskaż wymagane punkty.'
      : editing && vertex !== undefined
        ? 'Zakończ edycję wierzchołka.'
        : 'Zatwierdź obrys.');
  element('fortify-undo', 'button').title = editing
    ? 'Edycja istniejącego obwodu używa narzędzi wierzchołków.'
    : !draft.length
      ? 'Brak punktów do cofnięcia.'
      : 'Usuń ostatni punkt.';
  element('vertex-insert', 'button').title =
    vertex === undefined
      ? 'Wskaż wierzchołek.'
      : draft.length >= 12
        ? 'Maksymalnie 12 wierzchołków.'
        : 'Dodaj punkt.';
  element('vertex-remove', 'button').title =
    vertex === undefined
      ? 'Wskaż wierzchołek.'
      : draft.length <= 3
        ? 'Minimum 3 wierzchołki.'
        : 'Usuń punkt.';
  element('fortify-finish', 'button').textContent = editing ? 'Zatwierdź' : 'Zbuduj';
}
function choose(k: Tool) {
  if (game) {
    const reason = disabledReason(k, game.phase, !!game.ground, game.budget);
    if (reason) {
      byId('status').textContent = reason;
      return;
    }
  }
  selected = k;
  moveId = editId = vertex = undefined;
  draft = [];
  draftPlan = undefined;
  updateDraft();
  renderer.preview = undefined;
  byId('placement-feedback').textContent = '';
  if (k !== 'inspect') selectObject();
  if (k !== 'inspect') showPlanPanel(false);
  toolPanel.select(k);
  if (game) toolPanel.update(game);
}
element('erase', 'button').onclick = () => choose('erase');
element('start', 'button').onclick = () => {
  if (game.start()) {
    choose('gateControl');
    showPlanPanel(false);
    paused = false;
    refreshHud();
  }
};
element('pause', 'button').onclick = () => {
  paused = !paused;
  element('pause', 'button').textContent = paused ? pl.resume : pl.pause;
};
element('reset', 'button').onclick = () => {
  if (
    (game.phase !== 'plan' || game.objects.length) &&
    !window.confirm('Rozpocząć nowy plan? Bieżące niezapisane zmiany zostaną utracone.')
  )
    return;
  reset();
};
element('repeat-plan', 'button').onclick = () => {
  if (!window.confirm('Powtórzyć operację z zatwierdzonym planem i tym samym seedem?')) return;
  try {
    const next = game.repeatPlan(source);
    setSession(next);
    choose('inspect');
    byId('status').textContent = 'Przywrócono zatwierdzony plan operacji.';
  } catch {
    byId('status').textContent = 'Nie można odtworzyć planu z historii tego zapisu.';
  }
};
element('population', 'select').onchange = reset;
element('difficulty', 'select').onchange = reset;
element('plus', 'button').onclick = () => renderer.camera.scale(1.25);
element('minus', 'button').onclick = () => renderer.camera.scale(0.8);
element('fit', 'button').onclick = () => renderer.camera.fit();
const commandErrors: Record<CommandError, string> = {
  invalidCommand: 'Nieprawidłowe polecenie.',
  forbidden: 'Brak uprawnień.',
  busy: 'Sesja nie przyjmuje teraz poleceń.',
  wrongPhase: 'Narzędzie niedostępne w tej fazie.',
  outsideMap: 'Poza obszarem operacji.',
  insufficientFunds: 'Brak środków.',
  blockedTerrain: 'Teren nie pozwala na budowę.',
  occupied: 'Miejsce zajęte przez konstrukcję.',
  unitInWay: 'Jednostka znajduje się w przejściu lub miejscu budowy.',
  missingObject: 'Nie znaleziono obiektu.',
  wrongKind: 'Niewłaściwy rodzaj obiektu.',
  rejected: 'Polecenie odrzucone.',
};
function commandMessage(result: CommandResult, success: string) {
  return result.ok ? success : (result.detail ?? commandErrors[result.reason]);
}
bindCanvas(
  renderer,
  () => game.g,
  (point) => {
    if (selected === 'inspect') {
      const r = renderer.canvas.getBoundingClientRect(),
        t = renderer.camera.transform(r.width, r.height, game.g.n);
      selectObject(pickSelection(game, point, 7 / t.s));
      return;
    }
    const reason = disabledReason(selected, game.phase, !!game.ground, game.budget);
    if (reason) {
      byId('status').textContent = reason;
      return;
    }
    if (selected === 'move') {
      if (!moveId) {
        const o = game.ground
          ? findAt(game, point)
          : game.objects.find((o) => o.i === positionCell(game.g, point));
        if (!o) {
          byId('status').textContent = 'Wskaż konstrukcję.';
          return;
        }
        if (o.zoneId !== undefined) {
          byId('status').textContent = 'Użyj edycji całej strefy.';
          return;
        }
        moveId = o.id;
        byId('status').textContent = 'Wskaż nowe miejsce konstrukcji.';
        return;
      }
      const result = game.execute({
        type: 'moveDefense',
        id: moveId,
        destination: point,
        player: 1,
      });
      byId('status').textContent = commandMessage(
        result,
        'Przesunięto konstrukcję bez dodatkowego kosztu.',
      );
      if (result.ok) {
        choose('inspect');
        refreshHud();
      }
      return;
    }
    if (selected === 'editZone' || selected === 'deleteZone') {
      if (editId === undefined) {
        const id = findAt(game, point)?.zoneId;
        const zone =
          game.zones?.find((z) => z.id === id) ??
          game.zones?.find((z) => polygon(z.points, ...point));
        if (!zone) {
          byId('status').textContent = 'Wskaż strefę.';
          return;
        }
        if (selected === 'deleteZone') {
          if (window.confirm('Usunąć cały obwód i zwrócić koszt?')) {
            const result = game.execute({ type: 'removeZone', id: zone.id, player: 1 });
            byId('status').textContent = commandMessage(result, 'Usunięto strefę.');
            choose('inspect');
            refreshHud();
          }
          return;
        }
        editId = zone.id;
        draft = zone.points.map((p) => [...p]);
        updateDraft();
        return;
      }
      if (vertex === undefined) {
        let best = Infinity;
        for (const [i, p] of draft.entries()) {
          const d = Math.hypot(p[0] - point[0], p[1] - point[1]);
          if (d < best) {
            best = d;
            vertex = i;
          }
        }
        byId('status').textContent = 'Wskaż nową pozycję wierzchołka lub wybierz jego edycję.';
        updateDraft();
        return;
      }
      draft[vertex] = point;
      vertex = undefined;
      updateDraft();
      return;
    }
    if (selected === 'gateControl') {
      const gate = gateAt(game, point);
      const result = gate
        ? game.execute({ type: 'toggleGateId', id: gate.id, player: 1 })
        : { ok: false as const, reason: 'missingObject' as const, actualCost: 0 as const };
      byId('status').textContent = commandMessage(
        result,
        gate?.open === false ? 'Brama zamknięta.' : 'Brama otwarta.',
      );
      refreshHud();
      return;
    }
    if (selected === 'line' || selected === 'zone') {
      if (draft.length < (selected === 'zone' ? 12 : 2)) {
        draft.push(point);
        updateDraft();
      }
      return;
    }
    const i = positionCell(game.g, point);
    const object =
      selected === 'erase'
        ? game.ground
          ? findAt(game, point)
          : game.objects.find((o) => o.i === i)
        : undefined;
    const result =
      selected === 'erase'
        ? object
          ? game.execute({ type: 'removeDefense', id: object.id, player: 1 })
          : { ok: false as const, reason: 'missingObject' as const, actualCost: 0 as const }
        : game.execute({
            type: 'place',
            kind: selected,
            i,
            ...(game.ground ? { point } : {}),
            player: 1,
          });
    byId('status').textContent = commandMessage(
      result,
      selected === 'erase' ? 'Usunięto konstrukcję.' : pl.placed,
    );
    refreshHud();
  },
  (point) => {
    renderer.hover = point;
    renderer.preview = undefined;
    const feedback = byId('placement-feedback');
    feedback.textContent = '';
    if (selected === 'line' || selected === 'zone' || selected === 'editZone') updateDraft(point);
    if (selected === 'move' && moveId && point) {
      const o = game.objects.find((o) => o.id === moveId);
      if (o) {
        const error = moveError(game, o, point, 1);
        renderer.preview = { point, kind: o.kind, valid: !error };
        feedback.textContent = error ? commandErrors[error] : 'Przesunięcie · koszt 0';
        feedback.dataset.valid = String(!error);
      }
    }
    if (
      point &&
      selected !== 'erase' &&
      selected !== 'inspect' &&
      selected !== 'line' &&
      selected !== 'zone' &&
      selected !== 'gateControl' &&
      selected !== 'move' &&
      selected !== 'editZone' &&
      selected !== 'deleteZone' &&
      game.phase === 'plan'
    ) {
      const error = placementError(
        game,
        selected,
        positionCell(game.g, point),
        game.ground ? point : undefined,
      );
      renderer.preview = { point, kind: selected, valid: !error };
      feedback.textContent = error
        ? commandErrors[error]
        : 'Koszt ' + TYPES[selected].cost + ' · po budowie ' + (game.budget - TYPES[selected].cost);
      feedback.dataset.valid = String(!error);
    }
    const building = point && game.ground?.buildingAt(point);
    const label = building && buildingLabel(building);
    const surface = point && game.ground?.surfaceAt(point);
    const road = surface && surface.road;
    const text = label
      ? [label.type, label.name].filter(Boolean).join(' · ')
      : road?.road
        ? [ROAD_STYLES[road.road.kind].label, road.name].filter(Boolean).join(' · ')
        : surface
          ? terrainNames[surface.type]
          : '';
    if (terrainLabel.textContent !== text) terrainLabel.textContent = text;
    terrainLabel.hidden = !text;
  },
);
let cache: Storage | undefined;
try {
  cache = localStorage;
} catch {}
bindMapPanel(
  new OverpassProvider(fetch, cache),
  (next) => {
    loadWorld(next);
    renderer.camera.fit();
    operations.show(false);
  },
  () => {
    loadWorld(demo());
    renderer.camera.fit();
    byId('status').textContent = pl.demo;
    operations.show(false);
  },
);
const save = element('save', 'button'),
  resumeSave = element('resume-save', 'button');
const saveBusy = (busy: boolean) => {
  save.disabled = resumeSave.disabled = busy;
};
save.onclick = async () => {
  saveBusy(true);
  try {
    await saveGame(game.snapshot());
    byId('status').textContent = 'Zapisano rozgrywkę w tej przeglądarce.';
  } catch {
    byId('status').textContent = 'Zapis rozgrywki się nie powiódł.';
  } finally {
    saveBusy(false);
  }
};
resumeSave.onclick = async () => {
  saveBusy(true);
  try {
    const data = await loadGame();
    if (!data) {
      byId('status').textContent = 'Brak zapisanej rozgrywki.';
      return;
    }
    const next = GameSession.load(data);
    source = cloneWorld(next.g);
    for (const object of next.objects) {
      if (
        (object.kind === 'wall' || (object.kind === 'gate' && object.open === false)) &&
        !object.point
      )
        source.cells[object.i] = object.base;
    }
    for (const [id, value] of [
      ['population', next.scenario.population],
      ['difficulty', next.scenario.difficulty],
    ] as const) {
      const select = element(id, 'select');
      const text = String(value);
      if (![...select.options].some((option) => Number(option.value) === value))
        select.add(new Option(text, text));
      select.value = [...select.options].find((option) => Number(option.value) === value)!.value;
    }
    renderer.camera.fit();
    setSession(next);
    byId('status').textContent = 'Wczytano rozgrywkę.';
  } catch {
    byId('status').textContent = 'Nie udało się wczytać rozgrywki.';
  } finally {
    saveBusy(false);
  }
};
let lastRender = -Infinity;
function frame(now: number) {
  clock.advance(
    now,
    Number(element('speed', 'select').value),
    !paused && !menu.isOpen() && game.phase === 'run',
    () => game.step(),
  );
  if (hudTick !== game.tick) {
    refreshHud();
    hudTick = game.tick;
  }
  if (now - lastRender + 1 >= 1000 / renderer.settings.fps) {
    lastRender = now;
    const renderStarted = debug ? performance.now() : 0;
    renderer.draw(game, paused || menu.isOpen() || game.phase !== 'run' ? 1 : clock.alpha);
    minimap.draw(game, renderer.camera, renderer.canvas, now);
    debug?.(now, game, clock, performance.now() - renderStarted);
  }
  requestAnimationFrame(frame);
}
element('inspect', 'button').onclick = () => choose('inspect');
element('fortify-line', 'button').onclick = () => choose('line');
element('fortify-zone', 'button').onclick = () => choose('zone');
element('gate-control', 'button').onclick = () => choose('gateControl');
element('fortify-undo', 'button').onclick = () => {
  draft.pop();
  updateDraft();
};
element('vertex-insert', 'button').onclick = () => {
  if (selected !== 'editZone' || vertex === undefined || draft.length >= 12) return;
  const a = draft[vertex],
    b = draft[(vertex + 1) % draft.length];
  draft.splice(vertex + 1, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
  vertex = undefined;
  updateDraft();
};
element('vertex-remove', 'button').onclick = () => {
  if (selected !== 'editZone' || vertex === undefined || draft.length <= 3) return;
  draft.splice(vertex, 1);
  vertex = undefined;
  updateDraft();
};
element('fortify-cancel', 'button').onclick = () => choose('inspect');
element('fortify-finish', 'button').onclick = () => {
  if (selected !== 'line' && selected !== 'zone' && selected !== 'editZone') return;
  if (selected === 'editZone') {
    const result = game.execute({ type: 'editZone', id: editId, points: draft, player: 1 });
    byId('status').textContent = commandMessage(result, 'Zmieniono obwód strefy.');
    if (result.ok) {
      choose('inspect');
      refreshHud();
    }
    return;
  }
  if (game.fortify(draft, selected === 'zone')) {
    byId('status').textContent =
      selected === 'zone'
        ? 'Strefa utworzona. Wpuść cywilów i zamknij bramę, aby uzyskać czasową ochronę.'
        : 'Zbudowano linię barykad.';
    choose('inspect');
    refreshHud();
  } else updateDraft();
};
function showPlanPanel(show: boolean) {
  byId('plan-panel').hidden = !show;
  byId('plan-tools').setAttribute('aria-expanded', String(show));
}
element('plan-tools', 'button').onclick = () => showPlanPanel(byId('plan-panel').hidden);
element('plan-close', 'button').onclick = () => showPlanPanel(false);
for (const [id, tool] of [
  ['move-defense', 'move'],
  ['edit-zone', 'editZone'],
  ['delete-zone', 'deleteZone'],
] as const) {
  element(id, 'button').onclick = () => {
    choose(tool);
    showPlanPanel(false);
    byId('status').textContent =
      tool === 'move' ? 'Wskaż konstrukcję do przesunięcia.' : 'Wskaż strefę na mapie.';
  };
}
function planAction(type: 'undoPlan' | 'redoPlan' | 'refundPlan') {
  const result = game.execute({ type, player: 1 });
  byId('status').textContent = commandMessage(
    result,
    type === 'undoPlan'
      ? 'Cofnięto zmianę.'
      : type === 'redoPlan'
        ? 'Ponowiono zmianę.'
        : 'Wyczyszczono plan obrony.',
  );
  if (result.ok) {
    choose('inspect');
    selectObject();
    toolPanel.show('edit');
  }
  refreshHud();
}
element('undo-plan', 'button').onclick = () => planAction('undoPlan');
element('redo-plan', 'button').onclick = () => planAction('redoPlan');
element('refund-plan', 'button').onclick = () => {
  if (window.confirm('Usunąć wszystkie konstrukcje i zwrócić koszt? Mapa i zapisy pozostaną.'))
    planAction('refundPlan');
};
renderer.canvas.oncontextmenu = (e) => {
  e.preventDefault();
  choose('inspect');
};
window.addEventListener('keydown', (e) => {
  if (
    e.key !== 'Escape' &&
    e.target instanceof HTMLElement &&
    ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)
  )
    return;
  if (menu.isOpen()) return;
  const key = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && (key === 'z' || key === 'y')) {
    e.preventDefault();
    planAction(key === 'y' || e.shiftKey ? 'redoPlan' : 'undoPlan');
    return;
  }
  if (key === 'escape') {
    if (!byId('operations-panel').hidden) operations.show(false);
    else if (!byId('plan-panel').hidden) showPlanPanel(false);
    else if (selected !== 'inspect') choose('inspect');
    else if (inspector.selection) selectObject();
    else menu.open();
    return;
  }
  const shortcut = (Object.keys(tools) as Tool[]).find((k) => tools[k].shortcut === key);
  if (shortcut && game.phase === 'plan') choose(shortcut);
  if (key === 'w') renderer.camera.panY += 45;
  if (key === 's') renderer.camera.panY -= 45;
  if (key === 'a') renderer.camera.panX += 45;
  if (key === 'd') renderer.camera.panX -= 45;
});
reset();
menu.open();
requestAnimationFrame(frame);
