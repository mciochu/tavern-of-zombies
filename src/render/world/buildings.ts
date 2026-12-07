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
  shadows = true,
) {
  const fill = muted(BUILDING_COLORS[feature.building?.kind ?? 'unknown']);
  ctx.save();
  if (detail && shadows) {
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
    // Roof ridge is decorative, clipped to exact footprint including holes.
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity;
    for (const [x, y] of feature.pts) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
    if (Math.min(x1 - x0, y1 - y0) * metres > 4) {
      ctx.save();
      path(ctx, feature);
      ctx.clip('evenodd');
      ctx.fillStyle = '#ffffff0f';
      ctx.fillRect(x0, y0, (x1 - x0) / 2, y1 - y0);
      ctx.strokeStyle = '#30372e40';
      ctx.lineWidth = 0.25 / metres;
      ctx.beginPath();
      if (x1 - x0 > y1 - y0) {
        ctx.moveTo(x0, (y0 + y1) / 2);
        ctx.lineTo(x1, (y0 + y1) / 2);
      } else {
        ctx.moveTo((x0 + x1) / 2, y0);
        ctx.lineTo((x0 + x1) / 2, y1);
      }
      ctx.stroke();
      ctx.restore();
      path(ctx, feature);
    }
    ctx.strokeStyle = '#e2e0ce55';
    ctx.lineWidth = 0.2 / metres;
    ctx.stroke();
  }
  ctx.restore();
}
