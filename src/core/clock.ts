export const TICK_MS = 125;
export class FixedClock {
  private last: number | undefined;
  private pending = 0;
  reset() {
    this.last = undefined;
    this.pending = 0;
  }
  advance(now: number, speed: number, active: boolean, step: () => void) {
    const dt = this.last === undefined ? 0 : Math.max(0, Math.min(200, now - this.last));
    this.last = now;
    if (!active) {
      this.pending = 0;
      return;
    }
    this.pending += dt * speed;
    for (let n = 0; this.pending >= TICK_MS && n < 8; n++) {
      this.pending -= TICK_MS;
      step();
    }
    this.pending = Math.min(this.pending, TICK_MS * 8);
  }
}
