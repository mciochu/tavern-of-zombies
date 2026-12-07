import { index } from '../world/grid.ts';
import type { World } from '../world/types.ts';
import type { CanvasRenderer } from '../render/canvas.ts';
export function bindCanvas(
  renderer: CanvasRenderer,
  world: () => World,
  click: (i: number) => void,
) {
  const canvas = renderer.canvas,
    cam = renderer.camera;
  let drag: { x: number; y: number; px: number; py: number; moved: boolean } | null = null;
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      cam.scale(e.deltaY < 0 ? 1.12 : 0.89);
    },
    { passive: false },
  );
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, px: cam.panX, py: cam.panY, moved: false };
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 5) drag.moved = true;
    if (drag.moved) {
      cam.panX = drag.px + dx;
      cam.panY = drag.py + dy;
    }
  };
  canvas.onpointercancel = () => {
    drag = null;
  };
  canvas.onpointerup = (e) => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    if (moved) return;
    const r = canvas.getBoundingClientRect(),
      g = world(),
      p = cam.cell(e.clientX - r.left, e.clientY - r.top, r.width, r.height, g.n),
      i = index(g, p.x, p.y);
    if (i >= 0) click(i);
  };
}
