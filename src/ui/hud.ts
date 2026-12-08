import { byId, element } from './dom.ts';
import { pl } from '../i18n/pl.ts';
import type { Game } from '../simulation/game.ts';
export function updateHud(game: Game) {
  const c = game.counts();
  for (const k of ['civil', 'zombie', 'saved', 'dead'] as const)
    byId(k).textContent = c[k].toLocaleString('pl-PL');
  byId('budget').textContent = String(game.budget);
  byId('time').textContent = Math.floor((game.tick * game.scenario.tickMs) / 1000) + ' s';
  byId('phase').textContent = pl.phase[game.phase];
  document.body.dataset.phase = game.phase;
  for (const id of ['start', 'pause', 'speed', 'repeat-plan']) {
    const el = byId(id);
    el.hidden =
      id === 'start'
        ? game.phase !== 'plan'
        : id === 'repeat-plan'
          ? game.phase === 'plan'
          : game.phase !== 'run';
  }
  byId('result').hidden = game.phase !== 'end';
  for (const id of ['civil', 'zombie']) {
    const b = byId(id).closest('button')!;
    b.disabled = c[id as 'civil' | 'zombie'] === 0;
    b.title = b.disabled
      ? 'Brak aktywnych jednostek tego rodzaju.'
      : 'Wycentruj kamerę na jednostce.';
  }
  element('plan-tools', 'button').disabled = game.phase !== 'plan';
  element('undo-plan', 'button').disabled = !game.canUndo;
  element('redo-plan', 'button').disabled = !game.canRedo;
  element('refund-plan', 'button').disabled =
    game.phase !== 'plan' || (!game.objects.length && !game.zones?.length);
  if (game.phase !== 'plan') {
    byId('plan-panel').hidden = true;
    byId('plan-tools').setAttribute('aria-expanded', 'false');
  }
  element('repeat-plan', 'button').disabled = game.phase === 'plan';
  element('start', 'button').disabled = game.phase !== 'plan';
  element('pause', 'button').disabled = game.phase !== 'run';
  element('population', 'select').disabled = game.phase !== 'plan';
  element('difficulty', 'select').disabled = game.phase !== 'plan';
  for (const id of ['undo-plan', 'redo-plan', 'refund-plan', 'population', 'difficulty']) {
    const el = byId(id) as HTMLButtonElement;
    if (el.disabled)
      el.title =
        game.phase !== 'plan'
          ? 'Dostępne tylko podczas przygotowań.'
          : id === 'undo-plan' || id === 'redo-plan'
            ? 'Brak operacji w historii.'
            : id === 'refund-plan'
              ? 'Plan jest pusty.'
              : 'Wymaga mapy rzeczywistej.';
    else if (id === 'undo-plan' || id === 'redo-plan')
      el.title = id === 'undo-plan' ? 'Ctrl+Z' : 'Ctrl+Y';
    else el.title = '';
  }
  if (game.outcome)
    byId('result').textContent =
      pl.outcome[game.outcome] +
      ' · ocaleni: ' +
      Math.round(((c.saved + c.civil) / game.initial) * 100) +
      '%';
}
