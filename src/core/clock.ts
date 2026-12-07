export const TICK_MS = 125;

export class FixedClock {
  private last: number | undefined;
  private pending = 0;
  droppedMs = 0;
  readonly tickMs: number;
  constructor(tickMs = TICK_MS) {
    if (!Number.isFinite(tickMs) || tickMs <= 0) throw new Error('Invalid tick duration');
    this.tickMs = tickMs;
  }

  get alpha() {
    return Math.min(1, this.pending / this.tickMs);
  }

  reset() {
    this.last = undefined;
    this.pending = 0;
    this.droppedMs = 0;
  }

  advance(now: number, speed: number, active: boolean, step: () => void) {
    if (!Number.isFinite(now) || !Number.isFinite(speed) || speed < 0)
      throw new Error('Invalid clock input');
    const elapsed = this.last === undefined ? 0 : Math.max(0, now - this.last);
    this.last = now;
    if (!active) {
      this.pending = 0;
      return;
    }
    const dt = Math.min(200, elapsed);
    this.droppedMs += (elapsed - dt) * speed;
    this.pending += dt * speed;
    for (let n = 0; this.pending >= this.tickMs && n < 8; n++) {
      this.pending -= this.tickMs;
      step();
    }
    const backlog = this.tickMs * 8;
    this.droppedMs += Math.max(0, this.pending - backlog);
    this.pending = Math.min(this.pending, backlog);
  }
}
