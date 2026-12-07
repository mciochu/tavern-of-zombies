import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = process.env.TAVERN_STATIC_ROOT ?? fileURLToPath(new URL('./dist/', import.meta.url));
const files = new Map([
  ['/index.html', 'text/html; charset=utf-8'],
  ['/style.css', 'text/css; charset=utf-8'],
  ['/src/main.js', 'text/javascript; charset=utf-8'],
]);
const port = Number(process.env.PORT ?? 4173),
  host = process.env.HOST ?? '0.0.0.0';
await readFile(path.join(root, 'index.html')).catch(() => {
  throw Error('Brak dist: najpierw npm run build');
});
const server = http
  .createServer(async (req, res) => {
    try {
      if (!['GET', 'HEAD'].includes(req.method)) {
        res.writeHead(405, { Allow: 'GET, HEAD' });
        return res.end();
      }
      let p = new URL(req.url, 'http://localhost').pathname;
      if (p === '/') p = '/index.html';
      const type = files.get(p);
      if (!type) {
        res.writeHead(404);
        return res.end('Not found');
      }
      const data = await readFile(path.join(root, p));
      res.writeHead(200, {
        'Content-Type': type,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Length': data.length,
      });
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch {
      res.writeHead(500);
      res.end('Error');
    }
  })
  .listen(port, host, () => {
    const address = server.address();
    if (address && typeof address !== 'string')
      console.log('Tavern of Zombies: http://' + host + ':' + address.port);
  });
