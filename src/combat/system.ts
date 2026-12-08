import { emitVisual } from '../simulation/visual-events.ts';
import { TYPES } from '../scenario/config.ts';
import { defensePosition } from '../world/surface.ts';
import { metresPerCell, unitPoint, squaredDistance, visible } from '../simulation/geometry.ts';
import { due } from '../simulation/time.ts';
import { damageZombie } from '../simulation/unit-rules.ts';
import type { SpatialIndex } from '../entities/spatial-index.ts';
import type { State, Unit } from '../simulation/types.ts';
// One combat resolver for both map types. Geometry is an adapter only.
export function combat(s: State, buckets: SpatialIndex) {
  const metres = metresPerCell(s);
  for (const o of s.objects) {
    const spec = TYPES[o.kind];
    if (!spec.damage || !spec.cooldownMs || !spec.rangeMetres) continue;
    const from = defensePosition(s.g, o),
      range = spec.rangeMetres / metres;
    const shots = due(s, spec.cooldownMs);
    for (let shot = 0; shot < shots; shot++) {
      let target: Unit | undefined,
        best = range * range;
      for (const u of buckets.kindInBox(
        'zombie',
        from[0] - range,
        from[1] - range,
        from[0] + range,
        from[1] + range,
      )) {
        if (u.hp <= 0) continue;
        const to = unitPoint(s, u),
          d = squaredDistance(from, to);
        if (d > best || (d === best && target && u.id >= target.id) || !visible(s, from, to))
          continue;
        target = u;
        best = d;
      }
      if (!target) break;
      emitVisual(s, { kind: 'shot', from: [...from], to: [...unitPoint(s, target)] });
      damageZombie(s, target, buckets, spec.damage);
    }
  }
}
