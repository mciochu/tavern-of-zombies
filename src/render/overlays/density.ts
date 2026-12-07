import type { State } from '../../simulation/types.ts';
import { unitPosition } from '../../world/surface.ts';
export function density(game: State, size = 64) {
  const counts = new Uint32Array(size * size);
  for (const unit of game.units) {
    if (unit.kind !== 'zombie') continue;
    const [x, y] = unit.motion?.point ?? unitPosition(game.g, unit.i);
    if (x < 0 || y < 0 || x >= game.g.n || y >= game.g.n) continue;
    const i = Math.floor((y / game.g.n) * size) * size + Math.floor((x / game.g.n) * size);
    counts[i]++;
  }
  return counts;
}
export class DensityOverlay {
  private last?: State;
  private tick = -1;
  private canvas = document.createElement('canvas');
  draw(ctx: CanvasRenderingContext2D, game: State) {
    const size = 64;
    if (this.last !== game || this.tick !== game.tick) {
      this.last = game;
      this.tick = game.tick;
      this.canvas.width = this.canvas.height = size;
      const c = this.canvas.getContext('2d')!;
      const pixels = c.createImageData(size, size);
      const counts = density(game, size);
      for (let i = 0; i < counts.length; i++) {
        if (!counts[i]) continue;
        const v = Math.min(1, Math.log2(counts[i] + 1) / 6);
        pixels.data.set(
          [Math.round(235 * v + 40), Math.round(220 * (1 - v) + 45), 45, Math.round(85 + 135 * v)],
          i * 4,
        );
      }
      c.putImageData(pixels, 0, 0);
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.canvas, 0, 0, game.g.n, game.g.n);
    ctx.restore();
  }
}
