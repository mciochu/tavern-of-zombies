import { cellMetres } from '../world/coordinates.ts';
import { Terrain } from '../world/types.ts';
import type { Feature, Point, TerrainType, World } from '../world/types.ts';

type MapStyle = 'paper' | 'survey' | 'tactical';
const paper: Record<TerrainType, string> = {
  [Terrain.Ground]: '#e1e4d7',
  [Terrain.Grass]: '#b7cca3',
  [Terrain.Field]: '#cdbf8e',
  [Terrain.Developed]: '#d6cebe',
  [Terrain.Forest]: '#82a879',
  [Terrain.Road]: '#fcf5e5',
  [Terrain.Rail]: '#7a7474',
  [Terrain.Barrier]: '#797265',
  [Terrain.Water]: '#7eb6d0',
  [Terrain.Building]: '#a98b78',
  [Terrain.Wall]: '#a17b51',
};
const tactical: Record<TerrainType, string> = {
  [Terrain.Ground]: '#26362e',
  [Terrain.Grass]: '#3a5140',
  [Terrain.Field]: '#535039',
  [Terrain.Developed]: '#414946',
  [Terrain.Forest]: '#365b48',
  [Terrain.Road]: '#78897f',
  [Terrain.Rail]: '#aaa293',
  [Terrain.Barrier]: '#ab926b',
  [Terrain.Water]: '#315f79',
  [Terrain.Building]: '#9a8072',
  [Terrain.Wall]: '#e4ae75',
};
export function trace(ctx: CanvasRenderingContext2D, ring: Point[], closed: boolean) {
  if (!ring.length) return;
  ctx.moveTo(...ring[0]);
  for (let i = 1; i < ring.length; i++) ctx.lineTo(...ring[i]);
  if (closed) ctx.closePath();
}

export function renderVectorMap(world: World, mode: MapStyle = 'paper') {
  const canvas = document.createElement('canvas');
  const resolution = Math.min(2048, Math.max(1000, world.n * 12));
  canvas.width = canvas.height = resolution;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Canvas 2D niedostępny');
  ctx.scale(resolution / world.n, resolution / world.n);
  paintVector(ctx, world, mode);
  return canvas;
}

export function paintVector(
  ctx: CanvasRenderingContext2D,
  world: World,
  mode: MapStyle,
  features: readonly Feature[] = world.features,
) {
  ctx.save();
  const [a, b] = cellMetres(world);
  const metres = (a + b) / 2;
  const palette = mode === 'tactical' ? tactical : paper;
  if (mode !== 'survey') {
    ctx.fillStyle = palette[Terrain.Ground];
    ctx.fillRect(0, 0, world.n, world.n);
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const feature of features) {
    if (feature.tunnel || feature.pts.length < 2) continue;
    const type = feature.type;
    const color = palette[type];
    const thickness = (feature.width ?? (type === Terrain.Road ? 5 : 1)) / metres;
    ctx.beginPath();
    trace(ctx, feature.pts, feature.closed);
    for (const hole of feature.holes ?? []) trace(ctx, hole, true);
    ctx.globalAlpha =
      mode !== 'survey'
        ? 1
        : type === Terrain.Building
          ? 0.88
          : type === Terrain.Road || type === Terrain.Water
            ? 0.73
            : 0.36;
    ctx.fillStyle = ctx.strokeStyle = color;
    if (feature.closed) {
      ctx.fill('evenodd');
      if (type === Terrain.Building) {
        ctx.strokeStyle = mode === 'tactical' ? '#e5c4aa' : '#654d41';
        ctx.lineWidth = Math.max(0.06, 0.65 / metres);
        ctx.stroke();
      }
      continue;
    }
    if (type === Terrain.Road) {
      ctx.strokeStyle = feature.bridge ? '#e6ae64' : mode === 'tactical' ? '#233831' : '#9d8b72';
      ctx.lineWidth = thickness + 0.9 / metres;
      ctx.stroke();
      ctx.strokeStyle = color;
    }
    ctx.lineWidth = Math.max(0.065, thickness);
    ctx.stroke();
  }
  ctx.restore();
}
