import { TYPES } from '../scenario/config.ts';
import { Chunks } from '../world/chunks.ts';
import type { Chunk } from '../world/chunks.ts';
import type { State, Unit } from '../simulation/types.ts';
import { Camera } from './camera.ts';

const palette = ['#25352b', '#788074', '#68736f', '#355c70', '#344d33', '#bd9464'];
const EMPTY: readonly Unit[] = [];
export interface Renderer {
  draw(game: State, alpha?: number): void;
}
function context(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const v = c.getContext('2d');
  if (!v) throw Error('Canvas 2D niedostępny');
  return v;
}
function cachedChunk(bounds: Chunk, game: State) {
  const canvas = document.createElement('canvas');
  canvas.width = bounds.width;
  canvas.height = bounds.height;
  const ctx = context(canvas);
  for (let y = 0; y < bounds.height; y++)
    for (let x = 0; x < bounds.width; x++) {
      ctx.fillStyle = palette[game.g.cells[(y + bounds.y) * game.g.n + x + bounds.x]] ?? palette[0];
      ctx.fillRect(x, y, 1, 1);
    }
  return canvas;
}

export class CanvasRenderer implements Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly terrain = new Map<number, HTMLCanvasElement>();
  private readonly unitsByChunk = new Map<number, Unit[]>();
  private chunks = new Chunks(1);
  private previous?: State;
  private revision = -1;
  private lastTick = -1;
  visibleChunks = 0;
  debug = false;
  readonly camera = new Camera();
  readonly canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = context(canvas);
  }

  private prepare(game: State) {
    if (this.previous !== game) {
      this.previous = game;
      this.chunks = new Chunks(game.g.n);
      this.terrain.clear();
      this.revision = -1;
      this.lastTick = -1;
    }
    if (this.revision !== game.terrainRevision) {
      if (game.terrainEdits) {
        for (const [cell, revision] of game.terrainEdits)
          if (revision > this.revision) this.terrain.delete(this.chunks.cellKey(cell));
      } else {
        this.terrain.clear();
      }
      this.revision = game.terrainRevision;
      this.lastTick = -1;
    }
    if (this.lastTick !== game.tick) {
      this.lastTick = game.tick;
      this.unitsByChunk.clear();
      for (const unit of game.units) {
        const key = this.chunks.cellKey(unit.i);
        const bucket = this.unitsByChunk.get(key);
        if (bucket) bucket.push(unit);
        else this.unitsByChunk.set(key, [unit]);
      }
    }
  }

  draw(game: State, alpha = 1) {
    this.prepare(game);
    const r = this.canvas.getBoundingClientRect();
    const t = this.camera.transform(r.width, r.height, game.g.n);
    if (t.s <= 0) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const ctx = this.ctx;
    const n = game.g.n;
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
    const left = -t.x / t.s,
      top = -t.y / t.s;
    const right = left + t.w / t.s,
      bottom = top + t.h / t.s;
    const visible = [...this.chunks.within(left - 1, top - 1, right + 1, bottom + 1)];
    this.visibleChunks = visible.length;
    for (const key of visible) {
      const bounds = this.chunks.bounds(key);
      let tile = this.terrain.get(key);
      if (!tile) {
        tile = cachedChunk(bounds, game);
        this.terrain.set(key, tile);
      }
      ctx.drawImage(tile, bounds.x, bounds.y);
    }
    if (this.terrain.size > 512) {
      const active = new Set(visible);
      for (const key of this.terrain.keys()) if (!active.has(key)) this.terrain.delete(key);
    }
    for (const o of game.objects) {
      const x = (o.i % n) + 0.5;
      const y = Math.floor(o.i / n) + 0.5;
      const range = TYPES[o.kind].range;
      const margin = range ?? 1;
      if (x + margin < left || x - margin > right || y + margin < top || y - margin > bottom)
        continue;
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
    for (const kind of ['civil', 'zombie'] as const) {
      ctx.fillStyle = kind === 'zombie' ? '#b4e56a' : '#eee9d9';
      for (const key of visible)
        for (const u of this.unitsByChunk.get(key) ?? EMPTY) {
          if (u.kind !== kind) continue;
          const oldX = u.previous % n,
            oldY = Math.floor(u.previous / n);
          const x = oldX + ((u.i % n) - oldX) * alpha;
          const y = oldY + (Math.floor(u.i / n) - oldY) * alpha;
          if (x + 1 < left || x > right || y + 1 < top || y > bottom) continue;
          const jitter = (((u.id * 13) % 9) - 4) * 0.035;
          ctx.fillRect(x + 0.3 + jitter, y + 0.3 - jitter, 0.4, 0.4);
        }
    }
    if (this.debug) {
      ctx.strokeStyle = '#bceacc99';
      ctx.lineWidth = 1 / t.s;
      for (const key of visible) {
        const { x, y, width, height } = this.chunks.bounds(key);
        ctx.strokeRect(x, y, width, height);
      }
    }
  }
}
