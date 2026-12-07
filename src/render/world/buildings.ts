import type { Feature } from '../../world/types.ts';
import { BUILDING_COLORS } from '../building-colors.ts';
function path(ctx: CanvasRenderingContext2D, feature: Feature) {
  ctx.beginPath();
  for (const ring of [feature.pts, ...(feature.holes ?? [])]) {
    if (!ring.length) continue;
    ctx.moveTo(...ring[0]);
    for (let i = 1; i < ring.length; i++) ctx.lineTo(...ring[i]);
    ctx.closePath();
  }
}
function muted(hex: string) {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return (
    'rgb(' + rgb.map((v, i) => Math.round(v * 0.38 + [166, 165, 153][i] * 0.62)).join(',') + ')'
  );
}
export function paintBuilding(
  ctx: CanvasRenderingContext2D,
  feature: Feature,
  metres: number,
  detail: boolean,
) {
  const fill = muted(BUILDING_COLORS[feature.building?.kind ?? 'unknown']);
  ctx.save();
  if (detail) {
    ctx.translate(0.8 / metres, 1.3 / metres);
    path(ctx, feature);
    ctx.fillStyle = '#19241f80';
    ctx.fill('evenodd');
    ctx.translate(-0.8 / metres, -1.3 / metres);
  }
  path(ctx, feature);
  ctx.fillStyle = fill;
  ctx.fill('evenodd');
  ctx.strokeStyle = '#363e39';
  ctx.lineWidth = 0.55 / metres;
  ctx.stroke();
  if (detail) {
    ctx.strokeStyle = '#e2e0ce55';
    ctx.lineWidth = 0.2 / metres;
    ctx.stroke();
  }
  ctx.restore();
}
