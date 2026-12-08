import type { Point } from '../world/types.ts';
import { Terrain } from '../world/types.ts';
import type { Ground } from '../world/surface.ts';

// Sparse, exact waypoints for narrow mapped passages. The coarse graph
// remains the backbone; these chains add connectivity, never replace
// the geometric collision test. Explicit limits protect imported maps.
export const PORTAL_LIMIT = 12000;
export function staticPortalChains(ground: Ground, spacing: number): Point[][] {
  if (spacing * ground.metres <= 6) return [];
  const result: Point[][] = [];
  let remaining = PORTAL_LIMIT - 3072;
  const features = ground.world.features.filter(
    (f) => f.type === Terrain.Road && !f.closed && !f.tunnel,
  );
  // Bridges are essential connectors, ordinary road centrelines are secondary.
  for (const f of [...features.filter((f) => f.bridge), ...features.filter((f) => !f.bridge)]) {
    if (remaining < 2) break;
    const chain: Point[] = [];
    for (let i = 1; i < f.pts.length && chain.length < remaining; i++) {
      const a = f.pts[i - 1],
        b = f.pts[i];
      const count = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / spacing));
      if (!chain.length) chain.push(a);
      for (let j = 1; j <= count && chain.length < remaining; j++)
        chain.push([a[0] + ((b[0] - a[0]) * j) / count, a[1] + ((b[1] - a[1]) * j) / count]);
    }
    if (chain.length > 1) {
      result.push(chain);
      remaining -= chain.length;
    }
  }
  // The secondary, bounded refinement covers untagged narrow alleys.
  // Samples run parallel to obstacle boundaries, on both sides; Ground
  // rejects the interior side. Connections remain exact and bidirectional.
  let edgeBudget = 2048;
  const offset = 0.6 / ground.metres;
  for (const f of ground.world.features) {
    if (edgeBudget < 2) break;
    if (f.tunnel || !(f.type === Terrain.Building || f.type === Terrain.Barrier)) continue;
    for (const ring of [f.pts, ...(f.holes ?? [])]) {
      const count = f.closed ? ring.length : ring.length - 1;
      for (let i = 0; i < count && edgeBudget >= 2; i++) {
        const a = ring[i],
          b = ring[(i + 1) % ring.length],
          dx = b[0] - a[0],
          dy = b[1] - a[1],
          length = Math.hypot(dx, dy);
        if (length <= 1e-10) continue;
        // For linear barriers the offset must exceed their physical radius.
        const margin = offset + (f.closed ? 0 : (f.width ?? 1) / (2 * ground.metres));
        const nx = (-dy / length) * margin,
          ny = (dx / length) * margin;
        const steps = Math.max(1, Math.ceil(length / spacing));
        for (const side of [-1, 1]) {
          const chain: Point[] = [];
          for (let j = 0; j <= steps && chain.length < edgeBudget; j++) {
            const t = j / steps;
            chain.push([a[0] + dx * t + nx * side, a[1] + dy * t + ny * side]);
          }
          if (chain.length > 1) {
            result.push(chain);
            edgeBudget -= chain.length;
          }
          if (edgeBudget < 2) break;
        }
      }
    }
  }
  return result;
}
