import type { State, VisualEvent } from './types.ts';
// Presentation observers must never break deterministic simulation.
export function emitVisual(state: State, event: VisualEvent) {
  try {
    state.onVisual?.(event);
  } catch {}
}
