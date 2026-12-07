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
  element('fortify-line', 'button').disabled = !game.ground || game.phase !== 'plan';
  element('fortify-zone', 'button').disabled = !game.ground || game.phase !== 'plan';
  element('gate-control', 'button').disabled = game.phase === 'end';
  element('start', 'button').disabled = game.phase !== 'plan';
  element('pause', 'button').disabled = game.phase !== 'run';
  element('population', 'select').disabled = game.phase !== 'plan';
  element('difficulty', 'select').disabled = game.phase !== 'plan';
  if (game.outcome)
    byId('result').textContent =
      pl.outcome[game.outcome] +
      ' · ocaleni: ' +
      Math.round(((c.saved + c.civil) / game.initial) * 100) +
      '%';
}
