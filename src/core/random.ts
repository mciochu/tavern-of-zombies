export type Random = () => number;
export type SeededRandom = Random & { state(): number; restore(value: number): void };

export function rng(seed = 1): SeededRandom {
  return Object.assign(
    () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    },
    {
      state: () => seed >>> 0,
      restore(value: number) {
        if (!Number.isInteger(value) || value < 0 || value > 0xffffffff)
          throw new Error('Invalid RNG state');
        seed = value;
      },
    },
  );
}

export function pick<T>(items: readonly T[], random: Random): T {
  if (!items.length) throw new Error('Empty random pool');
  return items[Math.floor(random() * items.length)];
}
