import { normalizeSettings } from '../render/styles/settings.ts';
import type { VisualSettings } from '../render/styles/settings.ts';
import { byId, element } from './dom.ts';
export function bindOperations() {
  const panel = byId('operations-panel'),
    toggle = element('operations-toggle', 'button');
  function show(open: boolean) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.onclick = () => show(panel.hidden);
  element('operations-close', 'button').onclick = () => show(false);
  return { show };
}
export function visualSettings(): VisualSettings {
  try {
    return normalizeSettings(JSON.parse(localStorage.getItem('toz:visual:v1') ?? '{}'));
  } catch {
    return normalizeSettings(undefined);
  }
}
export function bindVisualSettings(settings: VisualSettings, onChange: () => void) {
  function commit() {
    try {
      localStorage.setItem('toz:visual:v1', JSON.stringify(settings));
    } catch {}
    onChange();
  }
  for (const key of [
    'ranges',
    'effects',
    'quality',
    'textures',
    'shadows',
    'minimap',
    'heatmap',
    'contrast',
  ] as const) {
    const el = element('setting-' + key, 'input');
    el.checked = settings[key];
    el.onchange = () => {
      settings[key] = el.checked;
      commit();
    };
  }
  for (const key of ['fps', 'scale'] as const) {
    const el = element('setting-' + key, 'select');
    el.value = String(settings[key]);
    el.onchange = () => {
      settings[key] = Number(el.value);
      commit();
    };
  }
  onChange();
}
