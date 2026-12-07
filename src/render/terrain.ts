import { Terrain } from '../world/types.ts';
import type { World } from '../world/types.ts';

export function renderVectorMap(world: World) {
  const canvas = document.createElement('canvas');
  const resolution = Math.min(2048, Math.max(800, world.n * 8));
  canvas.width = canvas.height = resolution;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Canvas 2D niedostępny');
  ctx.scale(resolution / world.n, resolution / world.n);
  ctx.fillStyle = '#d7dfcd';
  ctx.fillRect(0, 0, world.n, world.n);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const feature of world.features) {
    const [first, ...rest] = feature.pts;
    if (!first) continue;
    ctx.beginPath();
    ctx.moveTo(...first);
    for (const p of rest) ctx.lineTo(...p);
    if (feature.closed) ctx.closePath();
    switch (feature.type) {
      case Terrain.Forest:
        ctx.fillStyle = '#a0ba99';
        ctx.strokeStyle = '#94b08c';
        ctx.lineWidth = 0.3;
        break;
      case Terrain.Water:
        ctx.fillStyle = ctx.strokeStyle = '#83b7d0';
        ctx.lineWidth = 0.7;
        break;
      case Terrain.Building:
        ctx.fillStyle = '#b7a99d';
        ctx.strokeStyle = '#8f8178';
        ctx.lineWidth = 0.18;
        break;
      case Terrain.Road:
        ctx.strokeStyle = '#a49f91';
        ctx.lineWidth = 0.94;
        ctx.stroke();
        ctx.strokeStyle = '#f9f4e3';
        ctx.lineWidth = 0.64;
        break;
      default:
        continue;
    }
    if (feature.closed) ctx.fill();
    ctx.stroke();
  }
  return canvas;
}
