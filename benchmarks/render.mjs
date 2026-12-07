import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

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
    String((await once(server.stdout, 'data'))[0]).match(/http:\/\/127\.0\.0\.1:\d+/)[0] + '/';
  browser = await chromium.launch();
  for (const population of [650, 5000]) {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    // Isolate map geometry rendering from public tiles and networking.
    await page.route('https://tile.openstreetmap.org/**', (route) => route.abort());
    await page.goto(url + '?debug=1');
    if (await page.locator('#menu-resume').count()) await page.locator('#menu-resume').click();
    const operations = page.locator('#operations-toggle');
    if (await operations.count()) await operations.click();
    await page.locator('#population').selectOption(String(population));
    if (await operations.count()) await page.locator('#operations-close').click();
    await page.locator('#start').click();
    await page.waitForTimeout(600);
    const samples = [];
    for (let i = 0; i < 5; i++) {
      await page.waitForTimeout(500);
      const text = await page.locator('pre').last().textContent();
      const match = text.match(/FPS (\d+) · TPS (\d+)/),
        canvas = text.match(/Canvas ([\d.]+) ms/);
      if (match && canvas)
        samples.push({ fps: Number(match[1]), tps: Number(match[2]), canvasMs: Number(canvas[1]) });
    }
    const avg = (key) => samples.reduce((a, s) => a + s[key], 0) / samples.length;
    console.log(
      JSON.stringify({
        population,
        viewport: '1366x768',
        samples: samples.length,
        avgFps: avg('fps'),
        avgTps: avg('tps'),
        avgCanvasMs: avg('canvasMs'),
      }),
    );
    await page.close();
  }
} finally {
  await browser?.close();
  server?.kill();
}
