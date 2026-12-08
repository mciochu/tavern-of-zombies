import type { DefenseKind, Phase } from '../simulation/types.ts';
import { TYPES } from '../scenario/config.ts';
import { pl } from '../i18n/pl.ts';
export type Tool =
  | DefenseKind
  | 'erase'
  | 'inspect'
  | 'line'
  | 'zone'
  | 'gateControl'
  | 'move'
  | 'editZone'
  | 'deleteZone';
export type Category = 'defense' | 'zones' | 'edit' | 'inspect' | 'command' | 'report';
export const categories: Record<Category, string> = {
  defense: 'Obrona',
  zones: 'Strefy i schrony',
  edit: 'Edycja',
  inspect: 'Inspekcja',
  command: 'Dowodzenie',
  report: 'Wynik',
};
const plan: Phase[] = ['plan'],
  live: Phase[] = ['plan', 'run'],
  all: Phase[] = ['plan', 'run', 'end'];
type Spec = {
  label: string;
  hint: string;
  category: Category;
  phases: Phase[];
  map?: boolean;
  button?: string;
  cost?: number;
  shortcut?: string;
};
export const tools: Record<Tool, Spec> = {
  wall: {
    label: pl.defense.wall,
    hint: 'Wskaż miejsce pojedynczej barykady.',
    category: 'defense',
    phases: plan,
    cost: TYPES.wall.cost,
    shortcut: '1',
  },
  gate: {
    label: pl.defense.gate,
    hint: 'Wskaż miejsce bramy.',
    category: 'defense',
    phases: plan,
    cost: TYPES.gate.cost,
    shortcut: '2',
  },
  guard: {
    label: pl.defense.guard,
    hint: 'Wskaż miejsce posterunku.',
    category: 'defense',
    phases: plan,
    cost: TYPES.guard.cost,
    shortcut: '3',
  },
  heavy: {
    label: pl.defense.heavy,
    hint: 'Wskaż miejsce ciężkiego posterunku.',
    category: 'defense',
    phases: plan,
    cost: TYPES.heavy.cost,
    shortcut: '4',
  },
  safe: {
    label: pl.defense.safe,
    hint: 'Wskaż miejsce schronu. Zapewnia czasową ochronę maksymalnie 20 osobom; nie wywozi ich z mapy.',
    category: 'zones',
    phases: plan,
    cost: TYPES.safe.cost,
    shortcut: '5',
  },
  line: {
    label: 'Linia barykad',
    hint: 'Wskaż początek i koniec odcinka, potem zatwierdź.',
    category: 'defense',
    phases: plan,
    map: true,
    button: 'fortify-line',
  },
  zone: {
    label: 'Strefa bezpieczeństwa',
    hint: 'Wskaż 3–12 wierzchołków. Pierwszy bok zawiera bramę.',
    category: 'zones',
    phases: plan,
    map: true,
    button: 'fortify-zone',
  },
  gateControl: {
    label: 'Steruj bramą',
    hint: 'Wskaż bramę, aby ją otworzyć lub zamknąć.',
    category: 'command',
    phases: live,
    button: 'gate-control',
  },
  inspect: {
    label: 'Inspekcja',
    hint: 'Wskaż jednostkę, budynek, konstrukcję lub strefę. Nic nie zbudujesz.',
    category: 'inspect',
    phases: all,
    button: 'inspect',
  },
  erase: {
    label: 'Usuń konstrukcję',
    hint: 'Wskaż konstrukcję do usunięcia.',
    category: 'edit',
    phases: plan,
    button: 'erase',
  },
  move: {
    label: 'Przesuń',
    hint: 'Wskaż konstrukcję i jej nowe położenie.',
    category: 'edit',
    phases: plan,
    button: 'move-defense',
  },
  editZone: {
    label: 'Edytuj strefę',
    hint: 'Wskaż strefę, aby zmienić jej obrys.',
    category: 'edit',
    phases: plan,
    map: true,
    button: 'edit-zone',
  },
  deleteZone: {
    label: 'Usuń strefę',
    hint: 'Wskaż obwód do usunięcia.',
    category: 'edit',
    phases: plan,
    map: true,
    button: 'delete-zone',
  },
};
export function phaseCategories(phase: Phase): Category[] {
  return phase === 'plan'
    ? ['defense', 'zones', 'edit', 'command', 'inspect']
    : phase === 'run'
      ? ['command', 'inspect']
      : ['report', 'inspect'];
}
export function disabledReason(
  tool: Tool,
  phase: Phase,
  real: boolean,
  budget: number,
): string | undefined {
  const spec = tools[tool];
  if (!spec.phases.includes(phase)) return 'Niedostępne w tej fazie operacji.';
  if (spec.map && !real) return 'Wymaga mapy rzeczywistej.';
  if (spec.cost !== undefined && budget < spec.cost)
    return 'Brak środków (koszt ' + spec.cost + ').';
}
export function phaseTool(tool: Tool, phase: Phase, real: boolean): Tool {
  return tools[tool].phases.includes(phase) && (!tools[tool].map || real) ? tool : 'inspect';
}
