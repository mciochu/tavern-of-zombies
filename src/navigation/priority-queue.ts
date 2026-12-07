export class PriorityQueue {
  private readonly heap: { cell: number; score: number }[] = [];
  push(cell: number, score: number) {
    const item = { cell, score };
    const h = this.heap;
    let i = h.length;
    h.push(item);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (h[parent].score <= score) break;
      h[i] = h[parent];
      i = parent;
    }
    h[i] = item;
  }
  pop() {
    const h = this.heap;
    const top = h[0];
    const last = h.pop();
    if (!last || !h.length) return top;
    let i = 0;
    while (i * 2 + 1 < h.length) {
      let child = i * 2 + 1;
      if (child + 1 < h.length && h[child + 1].score < h[child].score) child++;
      if (h[child].score >= last.score) break;
      h[i] = h[child];
      i = child;
    }
    h[i] = last;
    return top;
  }
}
