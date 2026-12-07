import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSettings } from '../src/render/styles/settings.ts';
import { density } from '../src/render/overlays/density.ts';
import { Camera } from '../src/render/camera.ts';
import { grid } from '../src/world/grid.ts';
test('ustawienia grafiki migrują i odrzucają nieprawidłowe wartości', () => {
  const s = normalizeSettings({ ranges: true, quality: false, fps: 13, scale: 7, textures: 'yes' });
  assert.equal(s.ranges, true);
  assert.equal(s.quality, false);
  assert.equal(s.fps, 60);
  assert.equal(s.scale, 1);
  assert.equal(s.textures, true);
});
test('mapa zagęszczenia liczy wyłącznie zombie w granicach mapy', () => {
  const g = grid(10);
  const units = [
    { kind: 'zombie', i: 11 },
    { kind: 'civil', i: 11 },
    { kind: 'zombie', i: 99 },
    { kind: 'zombie', motion: { point: [-1, 3] } },
  ];
  const values = density({ g, units }, 10);
  assert.equal(values[11], 1);
  assert.equal(values[99], 1);
  assert.equal(
    values.reduce((a, b) => a + b),
    2,
  );
});
test('minimapa centruje kamerę na współrzędnych świata', () => {
  const c = new Camera();
  c.zoom = 2;
  c.centerAt([30, 80], 800, 600, 100);
  const t = c.transform(800, 600, 100);
  assert.equal(t.x + 30 * t.s, 400);
  assert.equal(t.y + 80 * t.s, 300);
});
