import type { Unit, State } from '../../simulation/types.ts';
import { unitPosition } from '../../world/surface.ts';
export function interpolated(game: State, u: Unit, alpha: number) {
  const a = u.motion?.previous ?? unitPosition(game.g, u.previous),
    b = u.motion?.point ?? unitPosition(game.g, u.i);
  return [a[0] + (b[0] - a[0]) * alpha, a[1] + (b[1] - a[1]) * alpha] as const;
}
export function paintUnit(
  ctx: CanvasRenderingContext2D,
  u: Unit,
  x: number,
  y: number,
  scale: number,
  metres: number,
  quality: boolean,
  contrast = false,
  shadows = true,
) {
  const px = Math.max(1.45, Math.min(8, (scale * 0.65) / metres)),
    r = px / scale / 2;
  const zombieColor = contrast ? '#ff8b38' : u.id % 3 === 0 ? '#a1ce49' : '#b4e864';
  ctx.fillStyle =
    u.kind === 'zombie' ? zombieColor : u.protection ? '#72eee2' : u.panic ? '#ffdab0' : '#f1efe3';
  if (px < 4 || !quality) {
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(u.motion?.heading ?? 0);
  if (shadows) {
    ctx.fillStyle = '#17211e99';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.3, r * 1.35, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = u.kind === 'zombie' ? zombieColor : u.protection ? '#72eee2' : '#f1efe3';
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.1, r * 0.65, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e5ead2';
  ctx.beginPath();
  ctx.arc(r * 0.75, 0, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
