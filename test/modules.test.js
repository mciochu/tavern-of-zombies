import test from 'node:test';
import assert from 'node:assert/strict';
import { grid } from '../src/world/grid.ts';
import { SpatialIndex } from '../src/entities/spatial-index.ts';
import { FixedClock } from '../src/core/clock.ts';
import { Camera } from '../src/render/camera.ts';
import { placeQuery, mapQuery } from '../src/maps/queries.ts';
import { OverpassProvider } from '../src/maps/overpass.ts';
test('indeks przestrzenny aktualizuje ruch', () => {
  const u = { i: 1, kind: 'civil', hp: 1, panic: 0 };
  const ix = new SpatialIndex(grid(5), [u]);
  ix.move(u, 7);
  assert.equal([...ix.at(1)].length, 0);
  assert.equal([...ix.at(7)][0], u);
});
test('zegar: pauza nie nadrabia czasu', () => {
  const c = new FixedClock();
  let n = 0;
  const step = () => n++;
  c.advance(0, 1, true, step);
  c.advance(125, 1, true, step);
  c.advance(1000, 1, false, step);
  c.advance(1125, 1, true, step);
  assert.equal(n, 2);
});
test('kamera mapuje środek', () => {
  const c = new Camera();
  assert.deepEqual(c.cell(400, 200, 800, 400, 100), { x: 50, y: 50 });
});
test('zapytanie polskiej wsi i bezpieczne cytowanie', () => {
  const q = placeQuery('Janik');
  assert.ok(q.includes('(48.95,13.95,55,24.3)'));
  assert.match(q, /hamlet/);
  assert.match(placeQuery('a"b'), /a\\"b/);
  assert.throws(() => placeQuery('x'));
  assert.throws(() => mapQuery({ lat: 0, lon: 0 }, 1.2));
});
test('provider map: odpowiedź z fixture bez sieci', async () => {
  let calls = 0;
  const provider = new OverpassProvider(async () => {
    calls++;
    return new Response(
      JSON.stringify({
        elements: [
          { type: 'node', lat: 50.9, lon: 21.2, tags: { name: 'Janik', place: 'village' } },
        ],
      }),
    );
  });
  const p = await provider.search('Janik');
  assert.equal(p[0].name, 'Janik');
  assert.equal(calls, 1);
});
test('provider odrzuca złą odpowiedź', async () => {
  const p = new OverpassProvider(async () => new Response('{}'));
  await assert.rejects(p.search('Janik'));
});

test('provider używa zapasowego endpointu po błędzie pierwszego', async () => {
  const calls = [];
  const provider = new OverpassProvider(
    async (input) => {
      calls.push(input.hostname);
      assert.ok(input.searchParams.has('data'));
      return input.hostname === 'first.example'
        ? new Response('', { status: 503 })
        : Response.json({ elements: [] });
    },
    undefined,
    ['https://first.example/api/interpreter', 'https://second.example/api/interpreter'],
  );
  assert.deepEqual(await provider.search('Janik'), []);
  assert.deepEqual(calls, ['first.example', 'second.example']);
});
