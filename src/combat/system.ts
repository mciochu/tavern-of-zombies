import { emitVisual } from '../simulation/visual-events.ts';
import { TYPES } from '../scenario/config.ts';
import { index } from '../world/grid.ts';
import type { SpatialIndex } from '../entities/spatial-index.ts';
import type { State, Unit } from '../simulation/types.ts';
export function combat(s: State, buckets: SpatialIndex) {
  const g = s.g;
  for (const o of s.objects) {
    const t = TYPES[o.kind];
    if (!t.damage || !t.rate || !t.range || s.tick % t.rate) continue;
    let target: Unit | undefined,
      best = t.range * t.range + 1;
    const ox = o.i % g.n,
      oy = Math.floor(o.i / g.n);
    for (let y = Math.max(0, oy - t.range); y <= Math.min(g.n - 1, oy + t.range); y++)
      for (let x = Math.max(0, ox - t.range); x <= Math.min(g.n - 1, ox + t.range); x++) {
        const d = (x - ox) ** 2 + (y - oy) ** 2;
        if (d >= best || d > t.range * t.range) continue;
        for (const u of buckets.at(index(g, x, y)))
          if (u.kind === 'zombie' && u.hp > 0) {
            target = u;
            best = d;
            break;
          }
      }
    if (target) {
      emitVisual(s, {
        kind: 'shot',
        from: [ox + 0.5, oy + 0.5],
        to: [(target.i % g.n) + 0.5, Math.floor(target.i / g.n) + 0.5],
      });
      target.hp -= t.damage;
      if (target.hp <= 0) {
        target.kind = 'dead';
        buckets.changedKind(target, 'zombie');
        s.dead++;
      }
    }
  }
}
