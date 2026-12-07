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
export interface VisualSettings {
  ranges: boolean;
  effects: boolean;
  quality: boolean;
}
export function visualSettings(): VisualSettings {
  let saved: Partial<VisualSettings> = {};
  try {
    saved = JSON.parse(localStorage.getItem('toz:visual:v1') ?? '{}') ?? {};
  } catch {}
  return {
    ranges: saved.ranges === true,
    effects: saved.effects !== false,
    quality: saved.quality !== false,
  };
}
export function bindVisualSettings(settings: VisualSettings) {
  for (const key of ['ranges', 'effects', 'quality'] as const) {
    const el = element('setting-' + key, 'input');
    el.checked = settings[key];
    el.onchange = () => {
      settings[key] = el.checked;
      try {
        localStorage.setItem('toz:visual:v1', JSON.stringify(settings));
      } catch {}
    };
  }
}
