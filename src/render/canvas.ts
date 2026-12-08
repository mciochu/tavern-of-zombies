import { defaults } from './styles/settings.ts';
import { DensityOverlay } from './overlays/density.ts';
import { metresPerCell } from '../simulation/geometry.ts';
import { TYPES, BEHAVIOR } from '../scenario/config.ts';
import { Chunks } from '../world/chunks.ts';
import type { Chunk } from '../world/chunks.ts';
import type { State, Unit } from '../simulation/types.ts';
import { Camera } from './camera.ts';
import { TileLayer } from './map-tiles.ts';
import { paintVector, renderVectorMap, trace } from './terrain.ts';
import { markerColors } from './markers.ts';
import { interpolated, paintUnit } from './entities/units.ts';
import { paintDefense } from './entities/defense.ts';
import { paintZones, paintDraft } from './overlays/zones.ts';
import { rangeCircle } from './overlays/range.ts';
import { Effects } from './effects/particles.ts';
import { defensePosition } from '../world/surface.ts';
import { cellMetres } from '../world/coordinates.ts';
import type { Feature, World, Point } from '../world/types.ts';
import type { DefenseKind } from '../simulation/types.ts';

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
  private readonly tiles = new TileLayer();
  readonly effects = new Effects();
  settings = { ...defaults };
  private density = new DensityOverlay();
  private styleKey = '';
  mapMode: 'operational' | 'cartographic' | 'tactical' = 'operational';
  preview?: { point: Point; kind: DefenseKind; valid: boolean };
  hover?: Point;
  draft?: { points: Point[]; zone: boolean; valid: boolean };
  private vector?: HTMLCanvasElement;
  private survey?: HTMLCanvasElement;
  private tacticalMap?: HTMLCanvasElement;
  private operationalMap?: HTMLCanvasElement;
  selectedBuilding?: Feature;
  selectedDefense?: number;
  selectedUnit?: number;
  selectedZone?: number;
  private detailed?: { state: State; view: string; features: Feature[] };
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
      this.vector = undefined;
      this.survey = undefined;
      this.operationalMap = undefined;
      this.tacticalMap = undefined;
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
    const styleKey = String(this.settings.textures) + String(this.settings.shadows);
    if (styleKey !== this.styleKey) {
      this.styleKey = styleKey;
      this.operationalMap = undefined;
    }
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
    const geo = game.g.geography;
    const showMap =
      this.mapMode === 'cartographic' && geo && (this.vector ??= renderVectorMap(game.g));
    const fine = game.ground && this.camera.zoom * Math.min(t.w, t.h) > 2500;
    let details: Feature[] | undefined;
    if (fine && game.ground) {
      const field = [left, top, right, bottom].join('/');
      if (this.detailed?.state !== game || this.detailed.view !== field)
        this.detailed = {
          state: game,
          view: field,
          features: game.ground.featuresIn([left, top, right, bottom]),
        };
      details = this.detailed.features;
    }
    let tilesDrawn = 0;
    if (showMap) {
      ctx.imageSmoothingEnabled = true;
      if (details) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, n, n);
        ctx.clip();
        paintVector(ctx, game.g, 'paper', details);
        ctx.restore();
      } else ctx.drawImage(showMap, 0, 0, n, n);
      tilesDrawn = this.tiles.draw(ctx, geo.bounds, n, { left, top, right, bottom }, t.s * dpr);
      ctx.fillStyle = '#1728319c';
      ctx.beginPath();
      ctx.rect(left, top, right - left, bottom - top);
      ctx.rect(0, 0, n, n);
      ctx.fill('evenodd');
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, n, n);
    ctx.clip();
    if (showMap) {
      ctx.fillStyle = '#17283130';
      ctx.fillRect(0, 0, n, n);
      if (tilesDrawn) {
        if (details) paintVector(ctx, game.g, 'survey', details);
        else {
          this.survey ??= renderVectorMap(game.g, 'survey');
          ctx.drawImage(this.survey, 0, 0, n, n);
        }
      }
    } else if (geo && this.mapMode === 'operational') {
      if (details)
        paintVector(
          ctx,
          game.g,
          'operational',
          details,
          this.settings.textures,
          this.settings.shadows,
        );
      else {
        this.operationalMap ??= renderVectorMap(
          game.g,
          'operational',
          this.settings.textures,
          this.settings.shadows,
        );
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this.operationalMap, 0, 0, n, n);
      }
    } else if (geo && this.mapMode === 'tactical') {
      if (details) paintVector(ctx, game.g, 'tactical', details);
      else {
        this.tacticalMap ??= renderVectorMap(game.g, 'tactical');
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this.tacticalMap, 0, 0, n, n);
      }
    } else {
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
    }
    const base = !geo
      ? 'demo'
      : this.mapMode === 'operational'
        ? 'operational'
        : this.mapMode === 'tactical'
          ? 'tactical'
          : tilesDrawn
            ? 'osm'
            : 'vector';
    if (this.canvas.dataset.basemap !== base) this.canvas.dataset.basemap = base;
    if (this.settings.heatmap) this.density.draw(ctx, game);
    paintZones(ctx, game, t.s);
    const selected = this.selectedBuilding;
    if (selected) {
      ctx.beginPath();
      trace(ctx, selected.pts, true);
      for (const hole of selected.holes ?? []) trace(ctx, hole, true);
      ctx.strokeStyle = '#ffec8c';
      ctx.fillStyle = '#ffec8c55';
      ctx.lineWidth = 2 / t.s;
      ctx.fill('evenodd');
      ctx.stroke();
    }
    const metres = metresPerCell(game);
    const iconSize = Math.max(6, Math.min(24, (t.s * 5) / metres)) / t.s;
    for (const o of game.objects) {
      const [x, y] = defensePosition(game.g, o);
      const nominal = TYPES[o.kind].rangeMetres;
      const range = nominal && nominal / metres;
      if (
        range &&
        (this.settings.ranges ||
          this.selectedDefense === o.id ||
          (this.hover && Math.hypot(x - this.hover[0], y - this.hover[1]) < iconSize))
      ) {
        if (x + range >= left && x - range <= right && y + range >= top && y - range <= bottom)
          rangeCircle(ctx, x, y, range, markerColors[o.kind], t.s);
      }
    }
    for (const kind of ['civil', 'zombie'] as const) {
      for (const key of visible)
        for (const u of this.unitsByChunk.get(key) ?? EMPTY) {
          if (u.kind !== kind) continue;
          const [x, y] = interpolated(game, u, alpha);
          if (x + 1 < left || x - 1 > right || y + 1 < top || y - 1 > bottom) continue;
          paintUnit(
            ctx,
            u,
            x,
            y,
            t.s,
            metres,
            this.settings.quality,
            this.settings.contrast,
            this.settings.shadows,
          );
        }
    }
    for (const o of game.objects) {
      const [x, y] = defensePosition(game.g, o);
      const size = (o.kind === 'wall' || o.kind === 'gate') && o.point ? 4.8 / metres : iconSize;
      if (x + size < left || x - size > right || y + size < top || y - size > bottom) continue;
      const zone =
        o.zoneId && o.kind === 'gate' ? game.zones?.find((z) => z.id === o.zoneId) : undefined;
      const angle = zone
        ? Math.atan2(zone.points[1][1] - zone.points[0][1], zone.points[1][0] - zone.points[0][0])
        : 0;
      paintDefense(ctx, o.kind, x, y, size, t.s, o.open !== false, angle);
      if (
        (o.kind === 'wall' || o.kind === 'gate') &&
        o.hp < (TYPES.wall.hp ?? 35) &&
        size * t.s >= 5
      ) {
        ctx.fillStyle = '#1b211e';
        ctx.fillRect(x - size / 2, y - size / 2 - 3 / t.s, size, 2 / t.s);
        ctx.fillStyle = '#e9b86c';
        ctx.fillRect(
          x - size / 2,
          y - size / 2 - 3 / t.s,
          size * Math.max(0, o.hp / (TYPES.wall.hp ?? 35)),
          2 / t.s,
        );
      }
      if (o.kind === 'safe' && game.ground) {
        ctx.strokeStyle = '#66ebc6aa';
        ctx.lineWidth = 1 / t.s;
        ctx.beginPath();
        ctx.arc(x, y, 2.4 / metres, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    const chosenDefense = game.objects.find((o) => o.id === this.selectedDefense);
    const chosenUnit =
      this.selectedUnit === undefined
        ? undefined
        : game.units.find((u) => u.id === this.selectedUnit);
    const chosenZone = game.zones?.find((z) => z.id === this.selectedZone);
    const selectedPoint = chosenDefense
      ? defensePosition(game.g, chosenDefense)
      : chosenUnit
        ? interpolated(game, chosenUnit, alpha)
        : undefined;
    ctx.strokeStyle = '#ffec8c';
    ctx.lineWidth = 2 / t.s;
    if (selectedPoint) {
      ctx.beginPath();
      ctx.arc(...selectedPoint, Math.max(iconSize * 0.65, 7 / t.s), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (chosenZone) {
      ctx.beginPath();
      trace(ctx, chosenZone.points, true);
      ctx.stroke();
    }
    if (this.preview && game.phase === 'plan') {
      const {
        point: [x, y],
        kind,
        valid,
      } = this.preview;
      const nominal =
        kind === 'safe'
          ? game.ground
            ? BEHAVIOR.shelterMetres
            : metres / 2
          : TYPES[kind].rangeMetres;
      const color = valid ? '#71e7d8' : '#fa7878';
      if (nominal) rangeCircle(ctx, x, y, nominal / metres, color, t.s);
      ctx.globalAlpha = 0.6;
      paintDefense(ctx, kind, x, y, kind === 'wall' && game.ground ? 4.8 / metres : iconSize, t.s);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2 / t.s;
      ctx.beginPath();
      ctx.arc(x, y, Math.max(iconSize / 2, 5 / t.s), 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.draft) paintDraft(ctx, this.draft.points, this.draft.zone, this.draft.valid, t.s);
    if (this.settings.effects) this.effects.draw(ctx, performance.now(), t.s);
    if (this.debug) {
      ctx.strokeStyle = '#bceacc99';
      ctx.lineWidth = 1 / t.s;
      for (const key of visible) {
        const { x, y, width, height } = this.chunks.bounds(key);
        ctx.strokeRect(x, y, width, height);
      }
    }
    ctx.restore();
    ctx.strokeStyle = '#7d9996';
    ctx.lineWidth = 1 / t.s;
    ctx.strokeRect(0, 0, n, n);
    if (geo) this.drawScale(game.g, t.s, t.h, dpr);
  }

  private drawScale(world: World, pixelsPerCell: number, height: number, dpr: number) {
    const metresPerPixel = cellMetres(world)[0] / pixelsPerCell;
    if (!Number.isFinite(metresPerPixel) || metresPerPixel <= 0) return;
    const value = [1000, 500, 250, 100, 50, 25, 10, 5].find(
      (metres) => metres / metresPerPixel <= 86,
    );
    if (!value) return;
    const ctx = this.ctx;
    const width = value / metresPerPixel,
      x = 14,
      y = height - 19;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#12232bea';
    ctx.fillRect(x - 5, y - 20, Math.max(width, 35) + 10, 27);
    ctx.strokeStyle = ctx.fillStyle = '#f2f6ec';
    ctx.font = '11px system-ui, sans-serif';
    ctx.lineWidth = 1;
    ctx.fillText(value >= 1000 ? '1 km' : value + ' m', x, y - 7);
    ctx.beginPath();
    ctx.moveTo(x, y - 3);
    ctx.lineTo(x, y + 1);
    ctx.lineTo(x + width, y + 1);
    ctx.lineTo(x + width, y - 3);
    ctx.stroke();
  }
}
