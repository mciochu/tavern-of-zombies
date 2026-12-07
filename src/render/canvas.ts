import { TYPES } from '../scenario/config.ts';
import type { Game } from '../simulation/game.ts';
import { Camera } from './camera.ts';
const palette = ['#25352b', '#788074', '#68736f', '#355c70', '#344d33', '#bd9464'];
function context(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const v = c.getContext('2d');
  if (!v) throw Error('Canvas 2D niedostępny');
  return v;
}
export class CanvasRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly bg = document.createElement('canvas');
  private readonly bc = context(this.bg);
  private previous?: Game;
  private revision = -1;
  readonly camera = new Camera();
  readonly canvas: HTMLCanvasElement;
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = context(canvas);
  }
  draw(game: Game) {
    if (this.previous !== game || this.revision !== game.terrainRevision) {
      this.previous = game;
      this.revision = game.terrainRevision;
      const n = game.g.n;
      this.bg.width = n;
      this.bg.height = n;
      for (let i = 0; i < n * n; i++) {
        this.bc.fillStyle = palette[game.g.cells[i]] ?? palette[0];
        this.bc.fillRect(i % n, Math.floor(i / n), 1, 1);
      }
    }
    const r = this.canvas.getBoundingClientRect(),
      t = this.camera.transform(r.width, r.height, game.g.n),
      dpr = Math.min(devicePixelRatio || 1, 2),
      ctx = this.ctx,
      n = game.g.n;
    if (
      this.canvas.width !== Math.round(t.w * dpr) ||
      this.canvas.height !== Math.round(t.h * dpr)
    ) {
      this.canvas.width = Math.round(t.w * dpr);
      this.canvas.height = Math.round(t.h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#111b18';
    ctx.fillRect(0, 0, t.w, t.h);
    ctx.translate(t.x, t.y);
    ctx.scale(t.s, t.s);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.bg, 0, 0);
    for (const o of game.objects) {
      const x = (o.i % n) + 0.5,
        y = Math.floor(o.i / n) + 0.5,
        range = TYPES[o.kind].range;
      if (range) {
        ctx.fillStyle = o.kind === 'safe' ? '#78ce8a20' : '#76b9ef19';
        ctx.strokeStyle = o.kind === 'safe' ? '#78ce8a90' : '#76b9ef70';
        ctx.lineWidth = 0.12;
        ctx.beginPath();
        ctx.arc(x, y, range, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle =
        o.kind === 'safe'
          ? '#79d88b'
          : o.kind === 'wall'
            ? '#bd9464'
            : o.kind === 'gate'
              ? '#edc881'
              : '#75c6ed';
      ctx.fillRect(x - 0.42, y - 0.42, 0.84, 0.84);
    }
    for (const u of game.units) {
      ctx.fillStyle = u.kind === 'zombie' ? '#b4e56a' : '#eee9d9';
      const jitter = (((u.i * 13) % 9) - 4) * 0.035;
      ctx.fillRect((u.i % n) + 0.3 + jitter, Math.floor(u.i / n) + 0.3 - jitter, 0.4, 0.4);
    }
  }
}
