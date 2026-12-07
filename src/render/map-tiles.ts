import type { Bounds } from '../world/types.ts';

export interface ViewRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}
export interface MapTile {
  z: number;
  x: number;
  y: number;
  source: [number, number, number, number];
  target: [number, number, number, number];
}
const TILE = 256;
const DEG = Math.PI / 180;
const latitudeLimit = 85.05112878;
function mercatorY(latitude: number) {
  const rad = Math.max(-latitudeLimit, Math.min(latitudeLimit, latitude)) * DEG;
  return (1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2;
}
function latitude(y: number) {
  return Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / DEG;
}

export function visibleTiles(
  bounds: Bounds,
  size: number,
  view: ViewRect,
  pixelsPerCell: number,
  border = 0,
): MapTile[] {
  const left = Math.max(view.left, -border);
  const top = Math.max(view.top, -border);
  const right = Math.min(view.right, size + border);
  const bottom = Math.min(view.bottom, size + border);
  const [south, west, north, east] = bounds;
  if (
    right <= left ||
    bottom <= top ||
    north > latitudeLimit ||
    south < -latitudeLimit ||
    east > 180 ||
    west < -180 ||
    !(east > west) ||
    !(north > south) ||
    !(pixelsPerCell > 0)
  )
    return [];
  const z = Math.max(
    0,
    Math.min(19, Math.round(Math.log2(((size * pixelsPerCell) / TILE) * (360 / (east - west))))),
  );
  const count = 2 ** z;
  const tileX = (cellX: number) => ((west + (cellX / size) * (east - west) + 180) / 360) * count;
  const tileY = (cellY: number) => mercatorY(north - (cellY / size) * (north - south)) * count;
  const xMin = tileX(left),
    xMax = tileX(right),
    yMin = tileY(top),
    yMax = tileY(bottom);
  const tiles: MapTile[] = [];
  for (let y = Math.max(0, Math.floor(yMin)); y < Math.min(count, Math.ceil(yMax)); y++) {
    for (let x = Math.max(0, Math.floor(xMin)); x < Math.min(count, Math.ceil(xMax)); x++) {
      const sx = Math.max(x, xMin),
        ex = Math.min(x + 1, xMax);
      const sy = Math.max(y, yMin),
        ey = Math.min(y + 1, yMax);
      const tx = left + ((sx - xMin) / (xMax - xMin)) * (right - left);
      const tw = ((ex - sx) / (xMax - xMin)) * (right - left);
      const ty = ((north - latitude(sy / count)) / (north - south)) * size;
      const th = ((latitude(sy / count) - latitude(ey / count)) / (north - south)) * size;
      tiles.push({
        z,
        x,
        y,
        source: [(sx - x) * TILE, (sy - y) * TILE, (ex - sx) * TILE, (ey - sy) * TILE],
        target: [tx, ty, tw, th],
      });
    }
  }
  return tiles;
}

interface RasterTile {
  image: HTMLImageElement;
  state: 'loading' | 'ready' | 'failed';
}
export class TileLayer {
  private cache = new Map<string, RasterTile>();
  private loading = 0;
  private coverage: MapTile[] = [];
  private view?: { bounds: Bounds; size: number; rect: ViewRect; pixels: number };
  draw(
    ctx: CanvasRenderingContext2D,
    bounds: Bounds,
    size: number,
    rect: ViewRect,
    pixels: number,
  ) {
    const prev = this.view;
    if (
      !prev ||
      prev.bounds !== bounds ||
      prev.size !== size ||
      prev.pixels !== pixels ||
      prev.rect.left !== rect.left ||
      prev.rect.top !== rect.top ||
      prev.rect.right !== rect.right ||
      prev.rect.bottom !== rect.bottom
    ) {
      this.view = { bounds, size, rect, pixels };
      this.coverage = visibleTiles(bounds, size, rect, pixels, size);
    }
    const active = new Set<string>();
    const pending: [string, MapTile][] = [];
    let drawn = 0;
    for (const tile of this.coverage) {
      const key = `${tile.z}/${tile.x}/${tile.y}`;
      active.add(key);
      const cached = this.cache.get(key);
      if (!cached) {
        pending.push([key, tile]);
        continue;
      }
      if (cached.state !== 'ready') continue;
      ctx.drawImage(cached.image, ...tile.source, ...tile.target);
      drawn++;
    }
    while (this.cache.size > 96) {
      const stale = [...this.cache].find(
        ([key, tile]) => !active.has(key) && tile.state !== 'loading',
      );
      if (!stale) break;
      this.cache.delete(stale[0]);
    }
    if (pending.length && this.loading < 8) {
      const x = (rect.left + rect.right) / 2,
        y = (rect.top + rect.bottom) / 2;
      const distance = ({ target: [left, top, w, h] }: MapTile) =>
        (left + w / 2 - x) ** 2 + (top + h / 2 - y) ** 2;
      pending.sort(([, a], [, b]) => distance(a) - distance(b));
      for (const [key] of pending.slice(0, 8 - this.loading)) this.request(key);
    }
    return drawn;
  }

  private request(key: string) {
    const image = new Image();
    const tile: RasterTile = { image, state: 'loading' };
    this.cache.set(key, tile);
    this.loading++;
    const finish = (state: 'ready' | 'failed') => {
      tile.state = state;
      this.loading--;
      image.onload = null;
      image.onerror = null;
    };
    image.onload = () => finish('ready');
    image.onerror = () => finish('failed');
    image.src = `https://tile.openstreetmap.org/${key}.png`;
  }
}
