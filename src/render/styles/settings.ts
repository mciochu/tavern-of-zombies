export interface VisualSettings {
  ranges: boolean;
  effects: boolean;
  quality: boolean;
  textures: boolean;
  shadows: boolean;
  minimap: boolean;
  heatmap: boolean;
  contrast: boolean;
  fps: number;
  scale: number;
}
export const defaults: VisualSettings = {
  ranges: false,
  effects: true,
  quality: true,
  textures: true,
  shadows: true,
  minimap: true,
  heatmap: false,
  contrast: false,
  fps: 60,
  scale: 1,
};
export function normalizeSettings(value: unknown): VisualSettings {
  const result = { ...defaults };
  if (!value || typeof value !== 'object') return result;
  const saved = value as Partial<VisualSettings>;
  for (const k of [
    'ranges',
    'effects',
    'quality',
    'textures',
    'shadows',
    'minimap',
    'heatmap',
    'contrast',
  ] as const)
    if (typeof saved[k] === 'boolean') result[k] = saved[k];
  if ([30, 60, 120].includes(saved.fps ?? 0)) result.fps = saved.fps!;
  if ([0.9, 1, 1.15].includes(saved.scale ?? 0)) result.scale = saved.scale!;
  return result;
}
