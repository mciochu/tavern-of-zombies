import type { DefenseKind } from '../../simulation/types.ts';
import { markerColors } from '../markers.ts';
export function paintDefense(
  ctx: CanvasRenderingContext2D,
  kind: DefenseKind,
  x: number,
  y: number,
  r: number,
  scale: number,
  open = true,
  angle = 0,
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
    if (r * scale > 5) {
      ctx.strokeStyle = '#65513b';
      ctx.beginPath();
      ctx.moveTo(-q * 0.65, 0);
      ctx.lineTo(q * 0.65, 0);
      ctx.moveTo(0, -q * 0.75);
      ctx.lineTo(0, q * 0.75);
      ctx.stroke();
    }
  } else if (kind === 'gate') {
    ctx.rotate(angle);
    if (!open) {
      ctx.fillStyle = '#be8554';
      ctx.beginPath();
      ctx.arc(0, 0, q, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#544d3b';
      ctx.fillRect(-q, -q * 0.35, r, q * 0.7);
    } else {
      ctx.strokeStyle = '#6ce0ca';
      ctx.setLineDash([2 / scale, 2 / scale]);
      ctx.beginPath();
      ctx.moveTo(-q, 0);
      ctx.lineTo(q, 0);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = open ? '#6ce0ca' : markerColors.gate;
    ctx.fillRect(-q, -q * 0.55, q * 0.35, q * 1.1);
    ctx.fillRect(q * 0.65, -q * 0.55, q * 0.35, q * 1.1);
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
