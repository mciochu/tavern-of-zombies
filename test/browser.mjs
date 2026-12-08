import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { startingMap } from '../src/maps/starting-map.ts';
import { GameSession } from '../src/simulation/game.ts';
import { grid } from '../src/world/grid.ts';
import { resolveProtection } from '../src/simulation/protection.ts';
import { planFortification } from '../src/defense/zones.ts';
import { pathToFileURL } from 'node:url';
if (process.env.GITHUB_ACTIONS === 'true') {
  execFileSync(
    process.execPath,
    ['node_modules/playwright/cli.js', 'install', '--with-deps', 'chromium'],
    {
      stdio: 'inherit',
    },
  );
}
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright'
);
const server = process.env.SMOKE_URL
  ? undefined
  : spawn(process.execPath, ['server.mjs'], {
      env: { ...process.env, HOST: '127.0.0.1', PORT: '0' },
      stdio: ['ignore', 'pipe', 'inherit'],
    });
let browser;
try {
  const url =
    process.env.SMOKE_URL ??
    (await Promise.race([
      once(server.stdout, 'data').then(
        ([data]) => String(data).match(/http:\/\/127\.0\.0\.1:\d+/)[0] + '/',
      ),
      once(server, 'exit').then(() => {
        throw new Error('Serwer testowy zakończył pracę');
      }),
    ]));
  browser = await chromium.launch();
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]) {
    const page = await browser.newPage({ viewport, hasTouch: viewport.width < 900 });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    let mapTiles = 0;
    let allowTiles;
    const tileGate = new Promise((resolve) => {
      allowTiles = resolve;
    });
    if (!process.env.SMOKE_URL) {
      await page.route('https://tile.openstreetmap.org/**', async (route) => {
        mapTiles++;
        await tileGate;
        return route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg width="256" height="256" xmlns="http://www.w3.org/2000/svg"><rect width="256" height="256" fill="#cedcc2"/></svg>',
        });
      });
    }
    await page.goto(url + '?debug=1', { waitUntil: 'domcontentloaded' });
    await page.locator('#menu-resume').click();
    const category = async (id) => page.locator('[data-category=' + id + ']').click();
    assert.equal(await page.locator('#tool-active').textContent(), 'Inspekcja');
    assert.match(await page.locator('#maptitle').textContent(), /Janik/);
    assert.ok(await page.locator('#map-attribution').isVisible());
    await page.waitForFunction(
      () => document.querySelector('#map').dataset.basemap === 'operational',
    );
    assert.equal(mapTiles, 0);
    await page.locator('#heat-toggle').click();
    assert.equal(await page.locator('#density-legend').isVisible(), true);
    await page.locator('#heat-toggle').click();
    await page.locator('#mini-toggle').click();
    assert.equal(await page.locator('#minimap').isVisible(), false);
    await page.locator('#mini-toggle').click();
    assert.equal(await page.locator('#minimap').isVisible(), true);
    await page.locator('#minimap').click({ position: { x: 10, y: 10 } });
    await page.locator('#fit').click();
    await page.locator('#tactical').click();
    if (!process.env.SMOKE_URL) {
      try {
        await page.waitForFunction(
          () => document.querySelector('#map').dataset.basemap === 'vector',
        );
      } finally {
        allowTiles();
      }
      await page.waitForFunction(() => document.querySelector('#map').dataset.basemap === 'osm');
      assert.ok(mapTiles > 0);
    }
    await page.locator('#tactical').click();
    await page.waitForFunction(() => document.querySelector('#map').dataset.basemap === 'tactical');
    await page.locator('#tactical').click();
    await page.waitForFunction(
      () => document.querySelector('#map').dataset.basemap === 'operational',
    );
    assert.equal(await page.locator('html').evaluate((el) => el.scrollHeight), viewport.height);
    await category('defense');
    await page.locator('[data-kind=guard]').click();
    const cameraBefore = await page.locator('#map').boundingBox();
    if (viewport.width !== 1440) {
      const cdp = await page.context().newCDPSession(page);
      const x = Math.round(cameraBefore.x + cameraBefore.width * 0.5),
        y = Math.round(cameraBefore.y + cameraBefore.height * 0.5);
      const fingers = [
        { x: x - 22, y, id: 1 },
        { x: x + 22, y, id: 2 },
      ];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: fingers });
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [
          { x: x - 38, y: y - 5, id: 1 },
          { x: x + 38, y: y + 5, id: 2 },
        ],
      });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      assert.equal(await page.locator('#budget').textContent(), '1000');
      await page.locator('#fit').click();
      await cdp.detach();
    }
    const bounds = await page.locator('#map').boundingBox();
    const side = Math.min(bounds.width, bounds.height);
    await page
      .locator('#map')
      .click({ position: { x: bounds.width / 2, y: (bounds.height - side) / 2 + side * 0.09 } });
    assert.equal(await page.locator('#budget').textContent(), '915');
    await category('inspect');
    await page
      .locator('#map')
      .click({ position: { x: bounds.width / 2, y: (bounds.height - side) / 2 + side * 0.09 } });
    assert.equal(await page.locator('#inspector-name').textContent(), 'Posterunek');
    assert.match(await page.locator('#inspector-details').textContent(), /30 m/);
    assert.equal(await page.locator('#budget').textContent(), '915');
    await page.locator('#inspector-close').click();
    await page.locator('[data-jump=civil]').click();
    assert.match(await page.locator('#inspector-name').textContent(), /Cywil #/);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#inspector').isVisible(), false);
    await page.locator('#fit').click();

    await category('edit');
    await page.locator('#plan-tools').click();
    await page.locator('#undo-plan').click();
    assert.equal(await page.locator('#budget').textContent(), '1000');
    await page.locator('#redo-plan').click();
    assert.equal(await page.locator('#budget').textContent(), '915');
    await page.locator('#plan-close').click();
    if (viewport.width === 1440) {
      await category('edit');
      await page.locator('#plan-tools').click();
      await page.locator('#move-defense').click();
      const p = { x: bounds.width / 2, y: (bounds.height - side) / 2 + side * 0.09 };
      await page.locator('#map').click({ position: p });
      await page.locator('#map').click({ position: { x: p.x + 10, y: p.y } });
      assert.match(await page.locator('#status').textContent(), /Przesunięto/);
      assert.equal(await page.locator('#budget').textContent(), '915');
      await page.keyboard.press('Control+z');
      assert.match(await page.locator('#status').textContent(), /Cofnięto/);
      await page.keyboard.press('Control+y');
      assert.match(await page.locator('#status').textContent(), /Ponowiono/);
    }
    await category('edit');
    await page.locator('#plan-tools').click();
    page.once('dialog', (d) => d.accept());
    await page.locator('#refund-plan').click();
    assert.equal(await page.locator('#budget').textContent(), '1000');
    await page.locator('#undo-plan').click();
    assert.equal(await page.locator('#budget').textContent(), '915');
    await page.locator('#plan-close').click();
    console.log('Edycja planu: undo, redo, zwrot OK');
    if (viewport.width !== 1440) {
      await category('zones');
      await page.locator('#fortify-zone').click();
      assert.equal(await page.locator('#fortify-finish').isVisible(), true);
      assert.ok(await page.locator('#fortify-finish').isDisabled());
      assert.ok(await page.locator('#fortify-finish').getAttribute('title'));
      await page.locator('#fortify-cancel').click();
      assert.equal(await page.locator('#fortify-panel').isVisible(), false);
      await category('zones');
      await page.locator('#fortify-zone').click();
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('#fortify-panel').isVisible(), false);
    }

    if (viewport.width === 1440) {
      const world = startingMap(),
        session = new GameSession(world);
      const screen = (p) => ({
        x: (bounds.width - side) / 2 + (p[0] / world.n) * side,
        y: (bounds.height - side) / 2 + (p[1] / world.n) * side,
      });
      let points, plan;
      for (let y = 0.12; y < 0.28 && !points; y += 0.02)
        for (let x = 0.25; x < 0.65 && !points; x += 0.02) {
          const candidate = [
            [x, y],
            [x + 0.045, y],
            [x + 0.045, y + 0.045],
            [x, y + 0.045],
          ].map(([x, y]) => [x * world.n, y * world.n]);
          const next = planFortification(session, candidate, true);
          if (!next.error) {
            points = candidate;
            plan = next;
          }
        }
      assert.ok(points, 'testowa strefa na otwartym terenie Janika');
      await category('zones');
      await page.locator('#fortify-zone').click();
      for (const point of points) await page.locator('#map').click({ position: screen(point) });
      assert.match(await page.locator('#fortify-status').textContent(), /Koszt/);
      await page.locator('#fortify-finish').click();
      assert.match(await page.locator('#status').textContent(), /Strefa utworzona/);
      const gate = plan.objects.find((o) => o.kind === 'gate');
      await category('command');
      await page.locator('#gate-control').click();
      await page.locator('#map').click({ position: screen(gate.point) });
      assert.match(await page.locator('#status').textContent(), /Brama zamknięta/);
      await page.locator('#map').click({ position: screen(gate.point) });
      assert.match(await page.locator('#status').textContent(), /Brama otwarta/);
      await category('edit');
      await page.locator('#plan-tools').click();
      await page.locator('#edit-zone').click();
      await page.locator('#map').click({ position: screen(plan.target) });
      await page.locator('#map').click({ position: screen(points[2]) });
      await page
        .locator('#map')
        .click({ position: screen([points[2][0] + 0.1, points[2][1] + 0.1]) });
      assert.match(await page.locator('#fortify-status').textContent(), /Zmiana kosztu/);
      await page.locator('#fortify-finish').click();
      assert.match(await page.locator('#status').textContent(), /Zmieniono obwód/);
      await page.keyboard.press('Control+z');
      await category('inspect');
      await page.locator('#inspect').click();
      console.log('Strefa wielokątowa, brama i edycja obwodu OK');
    }

    assert.equal(await page.locator('#civil').textContent(), '650');
    await page.locator('#operations-toggle').click();
    await page.locator('#save').click();
    await page.waitForFunction(() =>
      document.querySelector('#status').textContent.includes('Zapisano'),
    );
    await page.locator('#operations-close').click();
    await page.locator('#start').click();
    assert.equal(await page.locator('[data-category=defense]').isVisible(), false);
    assert.equal(
      await page.locator('[data-category=command]').getAttribute('aria-pressed'),
      'true',
    );
    assert.equal(await page.locator('#start').isVisible(), false);
    await page.keyboard.press('3');
    assert.equal(await page.locator('#tool-active').textContent(), 'Steruj bramą');

    await page.waitForFunction(() => Number(document.querySelector('#zombie').textContent) > 0);
    await page.locator('#pause').click();
    await page.locator('#operations-toggle').click();
    await page.locator('#resume-save').click();
    await page.waitForFunction(() =>
      document.querySelector('#status').textContent.includes('Wczytano'),
    );
    assert.equal(await page.locator('#zombie').textContent(), '0');
    assert.equal(await page.locator('[data-category=defense]').isVisible(), true);
    assert.equal(await page.locator('#tool-active').textContent(), 'Inspekcja');
    await page.locator('#operations-close').click();
    await page.locator('#plus').click();
    await page.locator('#fit').click();
    const canvas = await page.locator('#map').boundingBox();
    assert.ok(canvas && canvas.width > 0 && canvas.height > 0);
    assert.equal(await page.locator('html').evaluate((html) => html.scrollWidth), viewport.width);
    if (viewport.width === 1440 && !process.env.SMOKE_URL) {
      let requests = 0;
      const place = {
        type: 'node',
        lat: 50.9,
        lon: 21.2,
        tags: { name: 'Janik', place: 'village' },
      };
      const building = {
        type: 'way',
        id: 20,
        tags: { building: 'yes' },
        geometry: [
          { lat: 50.899, lon: 21.198 },
          { lat: 50.901, lon: 21.198 },
          { lat: 50.901, lon: 21.202 },
          { lat: 50.899, lon: 21.202 },
          { lat: 50.899, lon: 21.198 },
        ],
      };
      const bakery = {
        type: 'node',
        id: 21,
        lat: 50.9,
        lon: 21.2,
        tags: { shop: 'bakery', name: 'Piekarnia testowa' },
      };
      await page.route('**/api/interpreter?**', (route) =>
        route.fulfill({
          headers: { 'access-control-allow-origin': '*' },
          json: { elements: requests++ ? [building, bakery] : [place] },
        }),
      );
      await page.locator('#operations-toggle').click();
      await page.locator('#name').fill('Janik');
      await page.locator('#search button').click();
      try {
        await page.waitForFunction(() => !document.querySelector('#places').disabled, null, {
          timeout: 5000,
        });
      } catch (error) {
        throw new Error(`Overpass (${requests}): ${await page.locator('#status').textContent()}`, {
          cause: error,
        });
      }
      const spawned = page.waitForEvent('worker');
      await page.locator('#size').selectOption('10');
      await page.locator('#load').click();
      await spawned;
      await page.waitForFunction(() =>
        document.querySelector('#maptitle').textContent.includes('10 km'),
      );
      assert.equal(requests, 5);
      const mapBounds = await page.locator('#map').boundingBox();
      await page
        .locator('#map')
        .click({ position: { x: mapBounds.width / 2, y: mapBounds.height / 2 } });
      assert.equal(await page.locator('#building-name').textContent(), 'Piekarnia testowa');
      assert.equal(await page.locator('#building-use').textContent(), 'Piekarnia');
      await page.locator('#operations-toggle').click();
      await page.locator('#building-total').click();
      const swatch = page.locator('#building-kinds .building-swatch');
      assert.equal(await swatch.count(), 1);
      const color = await swatch.evaluate((element) => getComputedStyle(element).backgroundColor);
      assert.equal(color, 'rgb(227, 174, 72)');

      assert.match(await page.locator('#building-total').textContent(), /1$/);
      assert.equal(await page.locator('#budget').textContent(), '1000');
      await page.locator('#save').click();
      await page.waitForFunction(() =>
        document.querySelector('#status').textContent.includes('Zapisano'),
      );
      await page.locator('#resume-save').click();
      await page.waitForFunction(() =>
        document.querySelector('#status').textContent.includes('Wczytano'),
      );
      console.log('10 km, cztery części mapy, deduplikacja, Web Worker, budynki i zapis OK');
    }
    if (viewport.width === 1440) {
      const session = new GameSession(grid(100), { population: 5 });
      assert.ok(session.place('safe', 5050));
      session.start();
      for (const [index, u] of session.units.entries()) {
        u.kind = index === 0 ? 'civil' : index === 1 ? 'zombie' : 'civil';
        u.hp = index === 1 ? 2 : 1;
        u.i = u.previous = index === 0 ? 5050 : 8080;
      }
      resolveProtection(session);
      session.phase = 'end';
      session.outcome = 'timeout';
      await page.evaluate(
        (snapshot) =>
          new Promise((resolve, reject) => {
            const request = indexedDB.open('tavern-of-zombies', 1);
            request.onsuccess = () => {
              const db = request.result,
                tx = db.transaction('saves', 'readwrite');
              tx.objectStore('saves').put({ time: Date.now(), snapshot }, 'current');
              tx.oncomplete = () => {
                db.close();
                resolve();
              };
              tx.onerror = () => reject(tx.error);
            };
            request.onerror = () => reject(request.error);
          }),
        session.snapshot(),
      );
      if (!(await page.locator('#operations-panel').isVisible()))
        await page.locator('#operations-toggle').click();
      await page.locator('#resume-save').click();
      await page.waitForFunction(() => document.querySelector('#protected').textContent === '1');
      assert.equal(await page.locator('#civil').textContent(), '3');
      assert.equal(await page.locator('#saved').textContent(), '0');
      assert.match(
        await page.locator('#result').textContent(),
        /chronieni: 1 · ewakuowani: 0 · zakażeni: 1 · martwi: 0/,
      );
      await page.locator('#operations-close').click();
      await page.locator('[data-jump=protected]').click();
      assert.match(await page.locator('#inspector-details').textContent(), /Chroniony · schron/);
      await page.locator('#inspector-close').click();
      console.log('Trwała populacja, wynik, przydział i skok do chronionego OK');
    }
    if (!(await page.locator('#operations-panel').isVisible()))
      await page.locator('#operations-toggle').click();
    await page.locator('#demo').click();
    await page.waitForFunction(() => document.querySelector('#map').dataset.basemap === 'demo');
    assert.equal(await page.locator('#map-attribution').isVisible(), false);
    assert.deepEqual(errors, []);
    console.log(`Canvas, start, pauza, zapis i odczyt: ${viewport.width}×${viewport.height} OK`);
    await page.close();
  }
} finally {
  await browser?.close();
  server?.kill();
}
