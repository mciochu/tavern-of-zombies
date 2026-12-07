import type { State } from '../../simulation/types.ts';
import type { Point } from '../../world/types.ts';
import { zoneStatus } from '../../defense/zones.ts';
const colors = { secured: '#63e6d5', open: '#e4c477', breached: '#f17768', infected: '#c2e66d' };
const names = {
  secured: 'ZABEZPIECZONA',
  open: 'BRAMA OTWARTA',
  breached: 'PRZERWANY OBWÓD',
  infected: 'ZOMBIE WEWNĄTRZ',
};
function path(ctx: CanvasRenderingContext2D, points: Point[], closed: boolean) {
  ctx.beginPath();
  if (!points.length) return;
  ctx.moveTo(...points[0]);
  for (const p of points.slice(1)) ctx.lineTo(...p);
  if (closed) ctx.closePath();
}
let previous: State | undefined,
  revision = -1,
  tick = -1;
let statuses = new Map<number, ReturnType<typeof zoneStatus>>();
export function paintZones(ctx: CanvasRenderingContext2D, s: State, scale: number) {
  if (previous !== s || revision !== s.terrainRevision || tick !== s.tick) {
    previous = s;
    revision = s.terrainRevision;
    tick = s.tick;
    statuses = new Map((s.zones ?? []).map((z) => [z.id, zoneStatus(s, z)]));
  }
  ctx.save();
  for (const z of s.zones ?? []) {
    const status = statuses.get(z.id) ?? zoneStatus(s, z),
      color = colors[status];
    path(ctx, z.points, true);
    ctx.fillStyle = color + '18';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5 / scale;
    ctx.setLineDash(status === 'secured' ? [] : [4 / scale, 3 / scale]);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = 10 / scale + 'px system-ui';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.fillText('STREFA ' + z.id + ' · ' + names[status], z.target[0], z.target[1]);
  }
  ctx.restore();
}
export function paintDraft(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  closed: boolean,
  valid: boolean,
  scale: number,
) {
  if (!points.length) return;
  ctx.save();
  const color = valid ? '#71e7d8' : '#f67b75';
  path(ctx, points, closed && points.length >= 3);
  ctx.strokeStyle = color;
  ctx.fillStyle = color + '20';
  ctx.lineWidth = 2 / scale;
  ctx.setLineDash([6 / scale, 4 / scale]);
  if (closed && points.length >= 3) ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  for (const p of points) {
    ctx.beginPath();
    ctx.arc(...p, 3 / scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
