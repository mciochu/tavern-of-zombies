import type { State } from './types.ts';
// A tick covers ((tick-1)*tickMs, tick*tickMs]. Count all deadlines
// in that interval, including when a coarse tick crosses several periods.
export function periodsDue(tick: number, tickMs: number, periodMs: number, offsetMs = 0) {
  if (tick <= 0) return 0;
  return (
    Math.floor((tick * tickMs + offsetMs) / periodMs) -
    Math.floor(((tick - 1) * tickMs + offsetMs) / periodMs)
  );
}
export function due(s: Pick<State, 'tick' | 'scenario'>, periodMs: number, offsetMs = 0) {
  return periodsDue(s.tick, s.scenario.tickMs, periodMs, offsetMs);
}
export function durationTicks(ms: number, tickMs: number) {
  return Math.ceil(ms / tickMs);
}
export function intervalProbability(
  referenceProbability: number,
  elapsedMs: number,
  referenceMs: number,
) {
  const p = Math.min(1, Math.max(0, referenceProbability));
  return elapsedMs <= 0
    ? 0
    : elapsedMs === referenceMs
      ? p
      : 1 - (1 - p) ** (elapsedMs / referenceMs);
}
