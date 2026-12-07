import test from 'node:test';
import assert from 'node:assert/strict';
import { visibleTiles } from '../src/render/map-tiles.ts';
import { Camera } from '../src/render/camera.ts';
const janik = [50.969, 21.312, 50.98, 21.329];
test('kafle wypełniają wyłącznie widoczną część planszy, ze zgodną projekcją', () => {
  const region = { left: -20, top: 16, right: 57, bottom: 116 };
  const tiles = visibleTiles(janik, 100, region, 12);
  assert.ok(tiles.length > 1);
  let area = 0;
  let edges = [Infinity, Infinity, -Infinity, -Infinity];
  for (const tile of tiles) {
    const [x, y, w, h] = tile.target;
    const [sx, sy, sw, sh] = tile.source;
    assert.ok(x >= -1e-6 && x + w <= 57 + 1e-6);
    assert.ok(y >= 16 - 1e-6 && y + h <= 100 + 1e-6);
    assert.ok(sx >= 0 && sy >= 0 && sx + sw <= 256 && sy + sh <= 256);
    assert.ok(w > 0 && h > 0);
    area += w * h;
    edges = [
      Math.min(edges[0], x),
      Math.min(edges[1], y),
      Math.max(edges[2], x + w),
      Math.max(edges[3], y + h),
    ];
  }
  assert.ok(Math.abs(area - 57 * 84) < 1e-4);
  assert.deepEqual(edges.map(Math.round), [0, 16, 57, 100]);
});
test('poza planszą i przy złych granicach widok nie pobiera kafli', () => {
  assert.deepEqual(visibleTiles(janik, 100, { left: 101, top: 0, right: 110, bottom: 10 }, 4), []);
  assert.deepEqual(
    visibleTiles([0, 5, 3, 2], 100, { left: 0, top: 0, right: 10, bottom: 10 }, 4),
    [],
  );
});
test('przybliżanie pod palcem zachowuje punkt mapy pod kursorem', () => {
  const camera = new Camera();
  camera.panX = 12;
  camera.panY = -8;
  const before = camera.cell(107, 120, 400, 310, 100);
  camera.scaleAt(2, 107 - 200, 120 - 155);
  assert.deepEqual(camera.cell(107, 120, 400, 310, 100), before);
});
