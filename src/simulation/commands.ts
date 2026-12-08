import type { Point } from '../world/types.ts';
import type { DefenseKind } from './types.ts';
import { TYPES } from '../scenario/config.ts';

type CommandPayload =
  | { type: 'place'; kind: DefenseKind; i: number; point?: Point }
  | { type: 'remove'; i: number; point?: Point }
  | { type: 'toggleGate'; i: number; point?: Point }
  | { type: 'fortify'; points: Point[]; zone: boolean }
  | { type: 'removeDefense' | 'toggleGateId' | 'removeZone'; id: number }
  | { type: 'moveDefense'; id: number; destination: Point }
  | { type: 'editZone'; id: number; points: Point[] }
  | { type: 'undoPlan' | 'redoPlan' | 'refundPlan' }
  | { type: 'start' };

export const LOCAL_PLAYER = 1;
export type Command = CommandPayload & { player: number };
export type CommandError =
  | 'invalidCommand'
  | 'forbidden'
  | 'busy'
  | 'wrongPhase'
  | 'outsideMap'
  | 'insufficientFunds'
  | 'blockedTerrain'
  | 'occupied'
  | 'unitInWay'
  | 'missingObject'
  | 'wrongKind'
  | 'rejected';
export type CommandResult =
  | { ok: true; actualCost: number; affectedIds: number[] }
  | { ok: false; reason: CommandError; actualCost: 0; detail?: string };
export type CommandEntry = { tick: number; sequence: number; command: Command };
export type GameEvent =
  | { type: 'command'; entry: CommandEntry }
  | { type: 'finished'; tick: number; outcome: 'contained' | 'lost' | 'timeout' };

export function isCommand(input: unknown): input is Command {
  if (typeof input !== 'object' || input === null) return false;
  const properties = input as Record<string, unknown>;
  if (!Number.isSafeInteger(properties.player) || Number(properties.player) < 1) return false;
  if (['start', 'undoPlan', 'redoPlan', 'refundPlan'].includes(String(properties.type)))
    return true;
  if (properties.type === 'moveDefense')
    return (
      Number.isSafeInteger(properties.id) &&
      Number(properties.id) > 0 &&
      Array.isArray(properties.destination) &&
      properties.destination.length === 2 &&
      properties.destination.every(Number.isFinite)
    );
  if (properties.type === 'editZone')
    return (
      Number.isSafeInteger(properties.id) &&
      Number(properties.id) > 0 &&
      Array.isArray(properties.points) &&
      properties.points.length >= 3 &&
      properties.points.length <= 12 &&
      properties.points.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))
    );
  if (
    properties.type === 'removeDefense' ||
    properties.type === 'toggleGateId' ||
    properties.type === 'removeZone'
  )
    return Number.isSafeInteger(properties.id) && Number(properties.id) > 0;
  if (properties.type === 'fortify')
    return (
      typeof properties.zone === 'boolean' &&
      Array.isArray(properties.points) &&
      properties.points.length >= 2 &&
      properties.points.length <= 12 &&
      properties.points.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))
    );
  if (
    properties.point !== undefined &&
    (!Array.isArray(properties.point) ||
      properties.point.length !== 2 ||
      !properties.point.every(Number.isFinite))
  )
    return false;
  if (!Number.isSafeInteger(properties.i) || Number(properties.i) < 0) return false;
  return (
    properties.type === 'remove' ||
    properties.type === 'toggleGate' ||
    (properties.type === 'place' &&
      typeof properties.kind === 'string' &&
      Object.hasOwn(TYPES, properties.kind))
  );
}

export class Events {
  private readonly listeners = new Set<(event: GameEvent) => void>();
  onError?: (error: unknown) => void;

  subscribe(listener: (event: GameEvent) => void) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  publish(event: GameEvent) {
    for (const listener of [...this.listeners]) {
      try {
        listener(structuredClone(event));
      } catch (error) {
        this.onError?.(error);
      }
    }
  }

  clear() {
    this.listeners.clear();
  }
}
