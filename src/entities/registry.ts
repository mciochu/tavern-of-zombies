import { BEHAVIOR } from '../scenario/config.ts';
import type { Motion, Unit, TerminalPerson } from '../simulation/types.ts';

export class UnitRegistry {
  private nextId = 1;
  private active: Unit[] = [];
  readonly terminal: TerminalPerson[] = [];
  get all() {
    return this.active;
  }
  spawn(i: number, motion?: Motion) {
    this.active.push({
      ...(motion && { motion }),
      id: this.nextId++,
      i,
      previous: i,
      kind: 'civil',
      hp: BEHAVIOR.civilian.health,
      panic: 0,
    });
  }
  sweep(tick: number) {
    let count = 0;
    for (const unit of this.active) {
      if (unit.kind === 'civil' || unit.kind === 'zombie') this.active[count++] = unit;
      else
        this.terminal.push({
          id: unit.id,
          kind: unit.kind,
          tick,
          i: unit.i,
          ...(unit.motion ? { point: [...unit.motion.point] } : {}),
        });
    }
    this.active.length = count;
  }
  restore(units: Unit[], nextId: number) {
    this.active = units;
    this.nextId = nextId;
  }
  get next() {
    return this.nextId;
  }
}
