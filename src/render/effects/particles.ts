import type { VisualEvent } from '../../simulation/types.ts';
const colors = {
  shot: '#ffe9a4',
  infection: '#b5eb6d',
  evacuation: '#72eee2',
  protection: '#72eee2',
  destruction: '#f0ab67',
} as const;
interface Particle {
  event?: VisualEvent;
  start: number;
  end: number;
}
export class Effects {
  private pool: Particle[] = Array.from({ length: 400 }, () => ({ start: 0, end: 0 }));
  private next = 0;
  clear() {
    for (const p of this.pool) p.event = undefined;
    this.next = 0;
  }
  add(event: VisualEvent, now: number) {
    const p = this.pool[this.next];
    this.next = (this.next + 1) % this.pool.length;
    p.event = event;
    p.start = now;
    p.end = now + (event.kind === 'shot' ? 180 : 450);
  }
  draw(ctx: CanvasRenderingContext2D, now: number, scale: number) {
    ctx.save();
    for (const p of this.pool) {
      const e = p.event;
      if (!e) continue;
      if (now >= p.end) {
        p.event = undefined;
        continue;
      }
      const age = (now - p.start) / (p.end - p.start);
      ctx.globalAlpha = 1 - age;
      ctx.strokeStyle = ctx.fillStyle = colors[e.kind];
      ctx.lineWidth = 1 / scale;
      const [x, y] = e.to;
      if (e.kind === 'shot' && e.from) {
        ctx.beginPath();
        ctx.moveTo(...e.from);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(...e.from, 2.5 / scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(x, y, (2 + age * (e.kind === 'destruction' ? 12 : 5)) / scale, 0, Math.PI * 2);
      ctx.stroke();
      if (e.kind === 'destruction')
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          ctx.fillRect(
            x + (Math.cos(a) * age * 12) / scale,
            y + (Math.sin(a) * age * 12) / scale,
            2 / scale,
            2 / scale,
          );
        }
    }
    ctx.restore();
  }
}
