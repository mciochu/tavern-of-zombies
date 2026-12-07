import { Terrain } from '../../world/types.ts';
import type { TerrainType } from '../../world/types.ts';
// Only decorative patterns. Never add collision geometry or inferred real trees.
export function terrainPatterns(ctx: CanvasRenderingContext2D, metres: number) {
  const result = new Map<TerrainType, CanvasPattern>();
  for (const type of [Terrain.Forest, Terrain.Field, Terrain.Grass, Terrain.Water]) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 96;
    const c = tile.getContext('2d')!;
    if (type === Terrain.Forest) {
      for (let i = 0; i < 30; i++) {
        const x = (i * 37 + 13) % 96,
          y = (i * 53 + 7) % 96,
          r = 3 + (i % 5);
        c.fillStyle = '#192e2355';
        c.beginPath();
        c.arc(x + 1, y + 2, r + 1, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = i % 2 ? '#78906b55' : '#233e3055';
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
      }
    } else if (type === Terrain.Field) {
      c.strokeStyle = '#e2d5a022';
      c.lineWidth = 2;
      for (let i = -96; i < 192; i += 12) {
        c.beginPath();
        c.moveTo(i, 0);
        c.lineTo(i + 96, 96);
        c.stroke();
      }
    } else if (type === Terrain.Grass) {
      c.fillStyle = '#cad6a51a';
      for (let i = 0; i < 24; i++) c.fillRect((i * 37) % 96, (i * 59) % 96, 2, 2);
    } else {
      c.strokeStyle = '#abc8d51c';
      for (let i = 0; i < 8; i++) {
        const x = (i * 31) % 96,
          y = (i * 17) % 96;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 10, y);
        c.stroke();
      }
    }
    const pattern = ctx.createPattern(tile, 'repeat');
    if (pattern) {
      const size = (type === Terrain.Forest ? 48 : 32) / metres;
      pattern.setTransform(new DOMMatrix().scale(size / 96));
      result.set(type, pattern);
    }
  }
  return result;
}
