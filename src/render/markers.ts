import type { DefenseKind } from '../simulation/types.ts';

export const markerColors: Record<DefenseKind, string> = {
  guard: '#91d7ff',
  heavy: '#b8c5ff',
  safe: '#66ebc6',
  wall: '#ffd08a',
  gate: '#f5ae6a',
};
const glyphs: Record<DefenseKind, string> = {
  guard: 'M 0 -3 V 3 M -3 0 H 3',
  heavy: 'M -3 2 L 0 -2 L 3 2 M -3 -1 L 0 -5 L 3 -1',
  safe: 'M -3 0 L 0 -3 L 3 0 M -2 0 V 3 H 2 V 0',
  wall: 'M -3 -2 H 3 M -3 1 H 3 M 0 -2 V 1',
  gate: 'M -3 3 V -3 H 3 V 3',
};

export function defenseIcon(kind: DefenseKind) {
  const icon = document.createElement('canvas');
  icon.width = icon.height = 36;
  const draw = icon.getContext('2d');
  if (!draw) throw Error('Canvas 2D niedostępny');
  draw.translate(18, 18);
  draw.scale(2, 2);
  draw.fillStyle = '#12232b';
  draw.strokeStyle = markerColors[kind];
  draw.lineWidth = 1.1;
  draw.beginPath();
  draw.roundRect(-7, -7, 14, 14, 3);
  draw.fill();
  draw.stroke();
  draw.lineWidth = 1.2;
  draw.lineCap = 'round';
  draw.lineJoin = 'round';
  draw.stroke(new Path2D(glyphs[kind]));
  return icon;
}

export function unitIcon(kind: 'civil' | 'zombie') {
  const icon = document.createElement('canvas');
  icon.width = icon.height = 24;
  const draw = icon.getContext('2d');
  if (!draw) throw Error('Canvas 2D niedostępny');
  draw.fillStyle = '#162129';
  draw.beginPath();
  draw.arc(12, 12, 11, 0, Math.PI * 2);
  draw.fill();
  draw.fillStyle = kind === 'zombie' ? '#b7f35c' : '#fff4df';
  draw.beginPath();
  draw.arc(12, 12, 8, 0, Math.PI * 2);
  draw.fill();
  return icon;
}
