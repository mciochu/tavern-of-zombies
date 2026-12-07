import { build } from 'esbuild';
import { mkdir, copyFile, rm } from 'node:fs/promises';
await rm('dist', { recursive: true, force: true });
await mkdir('dist/src', { recursive: true });
await Promise.all([
  copyFile('index.html', 'dist/index.html'),
  copyFile('style.css', 'dist/style.css'),
]);
const worker = await build({
  entryPoints: ['src/world/map-worker.ts'],
  bundle: true,
  format: 'iife',
  target: 'es2022',
  minify: true,
  write: false,
});
await build({
  entryPoints: ['src/app/main.ts'],
  define: { __MAP_WORKER_SOURCE__: JSON.stringify(worker.outputFiles[0].text) },
  bundle: true,
  format: 'esm',
  target: 'es2022',
  outfile: 'dist/src/main.js',
  minify: true,
  legalComments: 'none',
});
console.log('Build: dist/ (kompatybilny z /tavern-of-zombies/)');
