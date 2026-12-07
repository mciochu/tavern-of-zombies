import { Game } from '../simulation/game.ts';
import type { DefenseKind } from '../simulation/types.ts';
import { TYPES } from '../scenario/config.ts';
import { demo } from '../world/grid.ts';
import { OverpassProvider } from '../maps/overpass.ts';
import { FixedClock } from '../core/clock.ts';
import { CanvasRenderer } from '../render/canvas.ts';
import { byId, element } from '../ui/dom.ts';
import { bindCanvas } from '../ui/input.ts';
import { bindMapPanel } from '../ui/map-panel.ts';
import { updateHud } from '../ui/hud.ts';
import { pl } from '../i18n/pl.ts';
let source = demo(),
  game: Game,
  selected: DefenseKind | 'erase' = 'guard',
  paused = false;
const renderer = new CanvasRenderer(element('map', 'canvas')),
  clock = new FixedClock();
function reset() {
  game = new Game(source, {
    population: Number(element('population', 'select').value),
    difficulty: Number(element('difficulty', 'select').value),
  });
  paused = false;
  clock.reset();
  element('pause', 'button').textContent = pl.pause;
  byId('result').textContent = '';
  byId('maptitle').textContent = game.g.label;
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
  (i) => {
    const ok = selected === 'erase' ? game.remove(i) : game.place(selected, i);
    byId('status').textContent = ok ? pl.placed : pl.invalidPlacement;
    updateHud(game);
  },
);
let cache: Storage | undefined;
try {
  cache = localStorage;
} catch {}
bindMapPanel(
  new OverpassProvider(fetch, cache),
  (next) => {
    source = next;
    renderer.camera.fit();
    reset();
  },
  () => {
    source = demo();
    renderer.camera.fit();
    reset();
    byId('status').textContent = pl.demo;
  },
);
function frame(now: number) {
  clock.advance(
    now,
    Number(element('speed', 'select').value),
    !paused && game.phase === 'run',
    () => game.step(),
  );
  updateHud(game);
  renderer.draw(game);
  requestAnimationFrame(frame);
}
reset();
requestAnimationFrame(frame);
