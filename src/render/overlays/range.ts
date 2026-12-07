export function rangeCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  scale: number,
) {
  ctx.fillStyle = color + '12';
  ctx.strokeStyle = color + 'bb';
  ctx.lineWidth = 1 / scale;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
