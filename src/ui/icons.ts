import type { DefenseKind } from '../simulation/types.ts';
const paths: Record<DefenseKind, string> = {
  wall: 'M3 5h18v14H3z M3 12h18 M9 5v7 M15 12v7',
  gate: 'M4 20V4h16v16 M12 4v16 M7 12h2 M15 12h2',
  guard: 'M4 20h16V8H4z M12 8V3 M9 12h6 M12 9v6',
  heavy: 'M4 20h16V9H4z M12 9V2 M8 5h8 M8 15h8',
  safe: 'M3 10l9-7 9 7v11H3z M9 15h6 M12 12v6',
};
export function toolIcon(kind: DefenseKind) {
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
