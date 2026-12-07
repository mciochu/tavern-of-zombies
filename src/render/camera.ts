export class Camera {
  zoom = 1;
  maxZoom = 8;
  panX = 0;
  panY = 0;
  fit() {
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
  }
  scale(mult: number) {
    this.zoom = Math.max(0.6, Math.min(this.maxZoom, this.zoom * mult));
  }
  scaleAt(mult: number, xFromCenter: number, yFromCenter: number) {
    const old = this.zoom;
    this.scale(mult);
    const ratio = this.zoom / old;
    this.panX = xFromCenter + (this.panX - xFromCenter) * ratio;
    this.panY = yFromCenter + (this.panY - yFromCenter) * ratio;
  }
  transform(w: number, h: number, n: number) {
    const s = (Math.min(w, h) / n) * this.zoom;
    return { s, x: (w - n * s) / 2 + this.panX, y: (h - n * s) / 2 + this.panY, w, h };
  }
  centerAt(point: readonly [number, number], w: number, h: number, n: number) {
    const t = this.transform(w, h, n);
    this.panX = (n / 2 - point[0]) * t.s;
    this.panY = (n / 2 - point[1]) * t.s;
  }
  cell(x: number, y: number, w: number, h: number, n: number) {
    const t = this.transform(w, h, n);
    return { x: Math.floor((x - t.x) / t.s), y: Math.floor((y - t.y) / t.s) };
  }
}
