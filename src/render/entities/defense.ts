import type { DefenseKind } from '../../simulation/types.ts';
import { markerColors } from '../markers.ts';
export function paintDefense(
  ctx: CanvasRenderingContext2D,
  kind: DefenseKind,
  x: number,
  y: number,
  r: number,
  scale: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#17231f';
  ctx.strokeStyle = markerColors[kind];
  ctx.lineWidth = 1 / scale;
  const q = r / 2;
  if (kind === 'wall') {
    ctx.beginPath();
    ctx.arc(0, 0, q, 0, Math.PI * 2);
    ctx.fillStyle = '#bd9c70';
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'gate') {
    ctx.fillRect(-q, -q * 0.4, r, q * 0.8);
    ctx.strokeRect(-q, -q * 0.4, r, q * 0.8);
    ctx.fillStyle = markerColors.gate;
    ctx.fillRect(-q, -q, q * 0.3, r);
    ctx.fillRect(q * 0.7, -q, q * 0.3, r);
  } else if (kind === 'safe') {
    ctx.beginPath();
    ctx.moveTo(-q, 0);
    ctx.lineTo(0, -q);
    ctx.lineTo(q, 0);
    ctx.lineTo(q, q);
    ctx.lineTo(-q, q);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-q * 0.35, q * 0.35);
    ctx.lineTo(q * 0.35, q * 0.35);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, q * 0.7);
    ctx.stroke();
  } else {
    ctx.fillRect(-q, -q, r, r);
    ctx.strokeRect(-q, -q, r, r);
    ctx.fillStyle = markerColors[kind];
    ctx.beginPath();
    ctx.arc(0, 0, q * 0.55, 0, Math.PI * 2);
    ctx.fill();
    if (kind === 'heavy') ctx.fillRect(-q * 0.16, -q * 1.15, q * 0.32, q * 1.15);
  }
  ctx.restore();
}
