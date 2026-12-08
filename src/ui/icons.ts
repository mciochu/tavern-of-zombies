import type { Tool } from './tool-registry.ts';
const paths: Record<Tool, string> = {
  inspect: 'M4 4h6 M4 4v6 M20 4h-6 M20 4v6 M4 20v-6 M4 20h6 M20 20v-6 M20 20h-6 M9 12h6 M12 9v6',
  erase: 'M3 15l10-11 8 7-9 10H8z M7 11l9 8',
  line: 'M3 17L21 5 M3 14v6h6 M15 5h6v6',
  zone: 'M3 9l9-6 9 6v11H3z M9 20v-5h6v5',
  gateControl: 'M4 21V3h16v18 M8 12h8 M12 8l4 4-4 4',
  move: 'M12 2v20 M2 12h20 M8 6l4-4 4 4 M8 18l4 4 4-4 M6 8l-4 4 4 4 M18 8l4 4-4 4',
  editZone: 'M3 3h18v18H3z M8 16l2-5 7-7 3 3-7 7z',
  deleteZone: 'M3 3h18v18H3z M8 8l8 8 M16 8l-8 8',
  wall: 'M3 5h18v14H3z M3 12h18 M9 5v7 M15 12v7',
  gate: 'M4 20V4h16v16 M12 4v16 M7 12h2 M15 12h2',
  guard: 'M4 20h16V8H4z M12 8V3 M9 12h6 M12 9v6',
  heavy: 'M4 20h16V9H4z M12 9V2 M8 5h8 M8 15h8',
  safe: 'M3 10l9-7 9 7v11H3z M9 15h6 M12 12v6',
};
export function toolIcon(kind: Tool) {
  const ns = 'http://www.w3.org/2000/svg',
    svg = document.createElementNS(ns, 'svg'),
    path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', paths[kind]);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.6');
  path.setAttribute('stroke-linejoin', 'round');
  svg.append(path);
  return svg;
}
