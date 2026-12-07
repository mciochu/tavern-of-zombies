export interface Chunk {
  x: number;
  y: number;
  width: number;
  height: number;
}

export class Chunks {
  readonly size: number;
  readonly n: number;
  readonly columns: number;
  constructor(n: number, size = 16) {
    if (!Number.isInteger(n) || n < 1 || !Number.isInteger(size) || size < 1)
      throw new Error('Invalid chunk configuration');
    this.n = n;
    this.size = size;
    this.columns = Math.ceil(n / size);
  }
  key(x: number, y: number) {
    return Math.floor(y / this.size) * this.columns + Math.floor(x / this.size);
  }
  cellKey(i: number) {
    return this.key(i % this.n, Math.floor(i / this.n));
  }
  bounds(key: number): Chunk {
    const x = (key % this.columns) * this.size,
      y = Math.floor(key / this.columns) * this.size;
    return {
      x,
      y,
      width: Math.min(this.n - x, this.size),
      height: Math.min(this.n - y, this.size),
    };
  }
  *within(left: number, top: number, right: number, bottom: number) {
    const cell = (value: number) => Math.floor(value / this.size);
    for (let y = Math.max(0, cell(top)); y <= Math.min(this.columns - 1, cell(bottom)); y++)
      for (let x = Math.max(0, cell(left)); x <= Math.min(this.columns - 1, cell(right)); x++)
        yield y * this.columns + x;
  }
}
