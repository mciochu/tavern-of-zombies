import type { Point } from '../../world/types.ts';
import type { VisualEvent } from '../../simulation/types.ts';
export class Effects {
  private active: { event: VisualEvent; until: number }[] = [];
  clear() {
    this.active = [];
  }
  add(event: VisualEvent, now: number) {
    if (this.active.length >= 400) this.active.shift();
    this.active.push({ event, until: now + 250 });
  }
  draw(ctx: CanvasRenderingContext2D, now: number, scale: number) {
    this.active = this.active.filter((e) => e.until > now);
    for (const { event, until } of this.active) {
      ctx.globalAlpha = (until - now) / 250;
      ctx.strokeStyle = event.kind === 'shot' ? '#ffe9a4' : '#b5eb6d';
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 1 / scale;
      const p: Point = event.to;
      if (event.kind === 'shot' && event.from) {
        ctx.beginPath();
        ctx.moveTo(...event.from);
        ctx.lineTo(...p);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(...p, 2 / scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
