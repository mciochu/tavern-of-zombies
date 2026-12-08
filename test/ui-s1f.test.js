import test from 'node:test';
import assert from 'node:assert/strict';
import { tools, phaseCategories, phaseTool, disabledReason } from '../src/ui/tool-registry.ts';
import { pickSelection, describe } from '../src/ui/inspector.ts';
import { GameSession } from '../src/simulation/game.ts';
import { grid } from '../src/world/grid.ts';
import { Terrain } from '../src/world/types.ts';
test('each registered tool has explicit legal phases, category, hint and unique shortcut', () => {
  const shortcuts = new Set();
  for (const [key, spec] of Object.entries(tools)) {
    assert.ok(spec.label && spec.hint && spec.phases.length);
    for (const phase of spec.phases) assert.ok(phaseCategories(phase).includes(spec.category), key);
    if (spec.shortcut) {
      assert.ok(!shortcuts.has(spec.shortcut));
      shortcuts.add(spec.shortcut);
    }
  }
  assert.deepEqual(phaseCategories('run'), ['command', 'inspect']);
  assert.deepEqual(phaseCategories('end'), ['report', 'inspect']);
  assert.equal(phaseTool('guard', 'run', true), 'inspect');
  assert.equal(phaseTool('gateControl', 'end', true), 'inspect');
  assert.equal(phaseTool('zone', 'plan', false), 'inspect');
  assert.match(disabledReason('zone', 'plan', false, 1000), /mapy rzeczywistej/);
  assert.match(disabledReason('guard', 'plan', true, 84), /85/);
  assert.equal(disabledReason('guard', 'plan', true, 85), undefined);
  assert.ok(disabledReason('wall', 'run', true, 1000));
});
test('inspection of defense is read-only and describes actual range and health model', () => {
  const g = new GameSession(grid(100), { population: 1 });
  assert.ok(g.place('guard', 5050));
  const before = g.checksum(),
    selected = pickSelection(g, [50.5, 50.5], 1);
  assert.deepEqual(selected, { kind: 'defense', id: g.objects[0].id });
  const info = describe(g, selected);
  assert.equal(info.title, 'Posterunek');
  assert.ok(info.rows.some(([k, v]) => k === 'Zasięg' && v === '30 m'));
  assert.ok(info.rows.some(([k, v]) => k === 'Stan' && v === 'Aktywna konstrukcja'));
  assert.equal(g.checksum(), before);
  assert.ok(g.remove(5050));
  assert.equal(describe(g, selected).missing, true);
});
test('gate inspector tracks state and only exposes authorized action in active phases', () => {
  const g = new GameSession(grid(100), { population: 1 });
  assert.ok(g.place('gate', 5050));
  const o = g.objects[0],
    selection = { kind: 'defense', id: o.id };
  assert.equal(describe(g, selection).gate, o.id);
  assert.ok(g.dispatch({ type: 'toggleGateId', id: o.id, player: 1 }));
  assert.ok(describe(g, selection).rows.some(([k, v]) => k === 'Przejście' && v === 'Zamknięte'));
  o.owner = 2;
  assert.equal(describe(g, selection).gate, undefined);
  o.owner = 1;
  g.phase = 'end';
  assert.equal(describe(g, selection).gate, undefined);
  assert.ok(describe(g, selection).rows.some(([k, v]) => k === 'Zasięg ostrzału' && v === 'Brak'));
});
test('unit selection retains identity across infection and explains removal', () => {
  const g = new GameSession(grid(100), { population: 1 }),
    u = g.units[0];
  u.i = 5050;
  const selection = pickSelection(g, [50.5, 50.5], 1);
  assert.deepEqual(selection, { kind: 'unit', id: u.id });
  assert.match(describe(g, selection).title, /Cywil/);
  u.kind = 'zombie';
  assert.match(describe(g, selection).title, /Zombie/);
  g.units.splice(0, 1);
  assert.equal(describe(g, selection).missing, true);
});
test('real building inspector reports mapped role without inventing functional interiors', () => {
  const w = {
    ...grid(100),
    real: true,
    geography: { bounds: [50.9716, 21.3161, 50.977, 21.3247] },
  };
  w.features.push({
    type: Terrain.Building,
    pts: [
      [10, 10],
      [14, 10],
      [14, 14],
      [10, 14],
    ],
    closed: true,
    name: 'Budynek testowy',
  });
  const g = new GameSession(w, { population: 1 });
  const selected = pickSelection(g, [12, 12], 0.1);
  assert.equal(selected.kind, 'building');
  const d = describe(g, selected);
  assert.equal(d.title, 'Budynek testowy');
  assert.ok(d.rows.some(([k, v]) => k === 'Funkcje' && v.includes('brak symulacji wnętrza')));
});
