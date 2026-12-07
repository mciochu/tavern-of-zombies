export type Random = () => number;
export function rng(seed = 1): Random {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function pick<T>(items: readonly T[], random: Random): T {
  if (!items.length) throw new Error('Empty random pool');
  return items[Math.floor(random() * items.length)];
}
