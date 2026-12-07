import { GameSession } from '../simulation/game.ts';
import type { DefenseKind } from '../simulation/types.ts';
import { TYPES } from '../scenario/config.ts';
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
let source = startingMap(),
  game: GameSession,
  selected: DefenseKind | 'erase' = 'guard',
  paused = false;
const renderer = new CanvasRenderer(element('map', 'canvas'));
const terrainLabel = byId('map-terrain');
const terrainNames = {
  [Terrain.Ground]: 'Otwarty teren',
  [Terrain.Road]: 'Droga · szybszy ruch',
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
const tactical = element('tactical', 'button');
tactical.onclick = () => {
  renderer.tactical = !renderer.tactical;
  tactical.setAttribute('aria-pressed', String(renderer.tactical));
};
let clock: FixedClock;
const debug = debugOverlay(renderer);
let hudTick = -1;
function reset() {
  loadWorld(source);
}
function loadWorld(world: typeof source) {
  const next = new GameSession(world, {
    population: Number(element('population', 'select').value),
    difficulty: Number(element('difficulty', 'select').value),
  });
  source = world;
  setSession(next);
}
function setSession(next: GameSession) {
  game?.close();
  game = next;
  hudTick = -1;
  paused = false;
  clock = new FixedClock(game.scenario.tickMs);
  element('pause', 'button').textContent = pl.pause;
  byId('result').textContent = '';
  byId('maptitle').textContent = game.g.label;
  terrainLabel.hidden = true;
  tactical.hidden = !game.g.geography;
  byId('map-attribution').hidden = !game.g.geography;
  updateHud(game);
}
function choose(k: DefenseKind | 'erase') {
  selected = k;
  for (const b of byId('tools').querySelectorAll('button'))
    b.classList.toggle('active', b.dataset.kind === k);
  byId('erase').classList.toggle('active', k === 'erase');
}
for (const kind of Object.keys(TYPES) as DefenseKind[]) {
  const b = document.createElement('button');
  b.textContent = pl.defense[kind] + ' · ' + TYPES[kind].cost;
  b.dataset.kind = kind;
  b.onclick = () => choose(kind);
  byId('tools').append(b);
}
choose(selected);
element('erase', 'button').onclick = () => choose('erase');
element('start', 'button').onclick = () => {
  if (game.start()) {
    paused = false;
    updateHud(game);
  }
};
element('pause', 'button').onclick = () => {
  paused = !paused;
  element('pause', 'button').textContent = paused ? pl.resume : pl.pause;
};
element('reset', 'button').onclick = reset;
element('population', 'select').onchange = reset;
element('difficulty', 'select').onchange = reset;
element('plus', 'button').onclick = () => renderer.camera.scale(1.25);
element('minus', 'button').onclick = () => renderer.camera.scale(0.8);
element('fit', 'button').onclick = () => renderer.camera.fit();
bindCanvas(
  renderer,
  () => game.g,
  (point) => {
    const ok = selected === 'erase' ? game.removeAt(point) : game.placeAt(selected, point);
    byId('status').textContent = ok ? pl.placed : pl.invalidPlacement;
    updateHud(game);
  },
  (point) => {
    const text = point && game.ground ? terrainNames[game.ground.terrain(point)] : '';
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
  },
  () => {
    loadWorld(demo());
    renderer.camera.fit();
    byId('status').textContent = pl.demo;
  },
);
const saveKey = 'tavern-of-zombies:save';
element('save', 'button').onclick = () => {
  try {
    localStorage.setItem(saveKey, JSON.stringify(game.snapshot()));
    byId('status').textContent = 'Zapisano rozgrywkę w tej przeglądarce.';
  } catch {
    byId('status').textContent = 'Zapis rozgrywki się nie powiódł.';
  }
};
element('resume-save', 'button').onclick = () => {
  try {
    const data = localStorage.getItem(saveKey);
    if (!data) {
      byId('status').textContent = 'Brak zapisanej rozgrywki.';
      return;
    }
    const next = GameSession.load(JSON.parse(data));
    source = cloneWorld(next.g);
    for (const object of next.objects) {
      if (object.kind === 'wall' && !object.point) source.cells[object.i] = object.base;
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
  }
};
function frame(now: number) {
  clock.advance(
    now,
    Number(element('speed', 'select').value),
    !paused && game.phase === 'run',
    () => game.step(),
  );
  if (hudTick !== game.tick) {
    updateHud(game);
    hudTick = game.tick;
  }
  const renderStarted = debug ? performance.now() : 0;
  renderer.draw(game, paused || game.phase !== 'run' ? 1 : clock.alpha);
  debug?.(now, game, clock, performance.now() - renderStarted);
  requestAnimationFrame(frame);
}
reset();
requestAnimationFrame(frame);
