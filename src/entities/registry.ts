import { BEHAVIOR } from '../scenario/config.ts';
import type { Motion, Unit } from '../simulation/types.ts';

export class UnitRegistry {
  private nextId = 1;
  private active: Unit[] = [];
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
  sweep() {
    let count = 0;
    for (const unit of this.active) {
      if (unit.kind === 'civil' || unit.kind === 'zombie') this.active[count++] = unit;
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
