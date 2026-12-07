import { index } from '../world/grid.ts';
import type { World } from '../world/types.ts';
import type { CanvasRenderer } from '../render/canvas.ts';

interface Pointer {
  x: number;
  y: number;
  startX: number;
  startY: number;
}

export function bindCanvas(
  renderer: CanvasRenderer,
  world: () => World,
  click: (i: number) => void,
) {
  const { canvas, camera } = renderer;
  const pointers = new Map<number, Pointer>();
  let moved = false;
  function zoom(clientX: number, clientY: number, factor: number) {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left - rect.width / 2;
    const y = clientY - rect.top - rect.height / 2;
    camera.scaleAt(factor, x, y);
  }
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      zoom(event.clientX, event.clientY, event.deltaY < 0 ? 1.12 : 0.89);
    },
    { passive: false },
  );
  canvas.onpointerdown = (event) => {
    if (event.button !== 0 || pointers.size >= 2) return;
    canvas.setPointerCapture(event.pointerId);
    if (!pointers.size) moved = false;
    else moved = true;
    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
    });
  };
  canvas.onpointermove = (event) => {
    const pointer = pointers.get(event.pointerId);
    if (!pointer) return;
    const x = event.clientX,
      y = event.clientY;
    const dx = x - pointer.x,
      dy = y - pointer.y;
    if (pointers.size === 2) {
      const both = [...pointers.values()];
      const other = both[0] === pointer ? both[1] : both[0];
      const before = Math.hypot(pointer.x - other.x, pointer.y - other.y);
      const after = Math.hypot(x - other.x, y - other.y);
      camera.panX += dx / 2;
      camera.panY += dy / 2;
      if (before >= 1 && after >= 1) zoom((x + other.x) / 2, (y + other.y) / 2, after / before);
    } else if (moved) {
      camera.panX += dx;
      camera.panY += dy;
    } else if (Math.hypot(x - pointer.startX, y - pointer.startY) > 5) {
      moved = true;
      camera.panX += x - pointer.startX;
      camera.panY += y - pointer.startY;
    }
    pointer.x = x;
    pointer.y = y;
  };
  canvas.onpointercancel = (event) => {
    pointers.delete(event.pointerId);
    moved = true;
  };
  canvas.onlostpointercapture = (event) => {
    pointers.delete(event.pointerId);
  };
  canvas.onpointerup = (event) => {
    if (!pointers.delete(event.pointerId) || moved) return;
    const r = canvas.getBoundingClientRect(),
      g = world();
    const p = camera.cell(event.clientX - r.left, event.clientY - r.top, r.width, r.height, g.n);
    const i = index(g, p.x, p.y);
    if (i >= 0) click(i);
  };
}
