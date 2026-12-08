import type { State, UnitKind } from '../simulation/types.ts';
import type { Point, Feature } from '../world/types.ts';
import { Terrain } from '../world/types.ts';
import { defensePosition } from '../world/surface.ts';
import { unitPoint, metresPerCell, squaredDistance } from '../simulation/geometry.ts';
import { polygon, polygonArea } from '../world/polygon.ts';
import { zoneCapacity } from '../simulation/protection.ts';
import { zoneStatus } from '../defense/zones.ts';
import { TYPES, BEHAVIOR } from '../scenario/config.ts';
import { pl } from '../i18n/pl.ts';
import { buildingLabel, showBuilding } from './building-panel.ts';
import { byId, element } from './dom.ts';
export type Selection =
  | { kind: 'defense' | 'unit' | 'zone'; id: number }
  | { kind: 'building'; feature: Feature }
  | { kind: 'terrain'; point: Point };
type Details = {
  title: string;
  point: Point;
  rows: [string, string][];
  gate?: number;
  building?: Feature;
  missing?: boolean;
};
const stateLabels = {
  open: 'Otwarta',
  secured: 'Zabezpieczona',
  infected: 'Zakażona',
  breached: 'Naruszona',
};
const unitLabels: Record<UnitKind, string> = {
  civil: 'Cywil',
  zombie: 'Zombie',
  saved: 'Ewakuowany',
  dead: 'Wyeliminowany',
};
const terrainLabels = [
  'Otwarty teren',
  'Droga',
  'Budynek',
  'Woda',
  'Las',
  'Barykada',
  'Zieleń',
  'Pole',
  'Teren zabudowany',
  'Tor kolejowy',
  'Bariera',
];
export function pickSelection(s: State, point: Point, tolerance: number): Selection {
  const nearest = <T extends { id: number }>(items: readonly T[], position: (item: T) => Point) => {
    let chosen: T | undefined,
      best = tolerance * tolerance;
    for (const item of items) {
      const d = squaredDistance(point, position(item));
      if (d > best || (d === best && chosen && item.id >= chosen.id)) continue;
      chosen = item;
      best = d;
    }
    return chosen;
  };
  const defense = nearest(s.objects, (o) => defensePosition(s.g, o));
  if (defense) return { kind: 'defense', id: defense.id };
  const building = s.ground?.buildingAt(point);
  if (building) return { kind: 'building', feature: building };
  const unit = nearest(
    s.units.filter((u) => u.kind === 'civil' || u.kind === 'zombie'),
    (u) => unitPoint(s, u),
  );
  if (unit) return { kind: 'unit', id: unit.id };
  const zone = s.zones?.find((z) => polygon(z.points, ...point));
  if (zone) return { kind: 'zone', id: zone.id };
  return { kind: 'terrain', point };
}
export function describe(s: State, selection: Selection): Details {
  const missing: Details = {
    title: 'Obiekt niedostępny',
    point: [0, 0],
    rows: [['Stan', 'Obiekt nie znajduje się już w aktywnej symulacji.']],
    missing: true,
  };
  const metres = metresPerCell(s);
  if (selection.kind === 'defense') {
    const o = s.objects.find((o) => o.id === selection.id);
    if (!o) return missing;
    const spec = TYPES[o.kind],
      rows: [string, string][] = [
        ['ID', String(o.id)],
        ['Właściciel', String(o.owner ?? 1)],
        ['Stan', spec.hp === undefined ? 'Aktywna konstrukcja' : o.hp + ' / ' + spec.hp + ' HP'],
        ['Koszt', String(spec.cost)],
      ];
    if (o.kind === 'guard' || o.kind === 'heavy')
      rows.push(
        ['Zasięg', spec.rangeMetres + ' m'],
        ['Ostrzał', 'Sprawdzana widoczność celu'],
        ['Cykl', spec.cooldownMs + ' ms'],
      );
    else if (o.kind === 'safe')
      rows.push(
        [
          'Ochrona',
          s.ground ? BEHAVIOR.shelterMetres + ' m · wymaga dostępności' : 'Komórka schronu',
        ],
        ['Zasięg ostrzału', 'Brak'],
        [
          'Chronieni',
          s.units.filter((u) => u.protection?.kind === 'shelter' && u.protection.id === o.id)
            .length +
            ' / ' +
            BEHAVIOR.shelterCapacity,
        ],
      );
    else rows.push(['Zasięg ostrzału', 'Brak']);
    if (o.kind === 'gate') rows.push(['Przejście', o.open === false ? 'Zamknięte' : 'Otwarte']);
    if (o.zoneId !== undefined) rows.push(['Strefa', '#' + o.zoneId]);
    return {
      title: pl.defense[o.kind],
      point: defensePosition(s.g, o),
      rows,
      gate: o.kind === 'gate' && s.phase !== 'end' && (o.owner ?? 1) === 1 ? o.id : undefined,
    };
  }
  if (selection.kind === 'unit') {
    const u = s.units.find((u) => u.id === selection.id);
    if (!u) {
      const person = s.terminalPeople?.find((p) => p.id === selection.id);
      if (!person) return missing;
      return {
        title: unitLabels[person.kind] + ' #' + person.id,
        point: person.point ?? [(person.i % s.g.n) + 0.5, Math.floor(person.i / s.g.n) + 0.5],
        rows: [
          ['Stan', unitLabels[person.kind]],
          ['Krok końcowy', String(person.tick)],
          ['Pozycja', 'Ostatnia znana pozycja'],
        ],
        missing: true,
      };
    }
    return {
      title: unitLabels[u.kind] + ' #' + u.id,
      point: unitPoint(s, u),
      rows: [
        ['HP', String(u.hp)],
        [
          'Stan',
          u.protection
            ? 'Chroniony · ' +
              (u.protection.kind === 'zone' ? 'strefa' : 'schron') +
              ' #' +
              u.protection.id
            : unitLabels[u.kind],
        ],
        ['Panika', u.panic > 0 ? Math.ceil(u.panic * s.scenario.tickMs) + ' ms' : 'Nie'],
        ['Sterowanie', 'Brak bezpośredniego sterowania'],
      ],
    };
  }
  if (selection.kind === 'zone') {
    const z = s.zones?.find((z) => z.id === selection.id);
    if (!z) return missing;
    const members = s.objects.filter((o) => o.zoneId === z.id),
      gate = members.find((o) => o.kind === 'gate');
    return {
      title: 'Strefa #' + z.id,
      point: z.target,
      rows: [
        ['Stan', stateLabels[zoneStatus(s, z)]],
        ['Segmenty', members.length + ' / ' + z.segments],
        [
          'Chronieni',
          s.units.filter((u) => u.protection?.kind === 'zone' && u.protection.id === z.id).length +
            ' / ' +
            zoneCapacity(s, z),
        ],
        [
          'Powierzchnia',
          Math.round(polygonArea(z.points) * metres * metres).toLocaleString('pl-PL') + ' m²',
        ],
        ['Brama', !gate ? 'Zniszczona' : gate.open === false ? 'Zamknięta' : 'Otwarta'],
      ],
      gate: gate && s.phase !== 'end' && (gate.owner ?? 1) === 1 ? gate.id : undefined,
    };
  }
  if (selection.kind === 'building') {
    const f = selection.feature;
    if (!s.g.features.includes(f)) return missing;
    const { type, name } = buildingLabel(f);
    const point: Point = [
      f.pts.reduce((a, p) => a + p[0], 0) / f.pts.length,
      f.pts.reduce((a, p) => a + p[1], 0) / f.pts.length,
    ];
    const area =
      Math.max(0, polygonArea(f.pts) - (f.holes ?? []).reduce((a, p) => a + polygonArea(p), 0)) *
      metres *
      metres;
    return {
      title: name ?? type,
      building: f,
      point,
      rows: [
        ['Typ', type],
        ['Powierzchnia', Math.round(area).toLocaleString('pl-PL') + ' m²'],
        ['Dostępność', 'Obrys blokuje ruch'],
        ['Funkcje', 'Klasyfikacja mapy; brak symulacji wnętrza'],
      ],
    };
  }
  if (selection.kind === 'terrain') {
    const point = selection.point,
      i = Math.floor(point[1]) * s.g.n + Math.floor(point[0]);
    const t = s.ground?.terrain(point) ?? s.g.cells[i];
    return {
      title: terrainLabels[t] ?? 'Teren',
      point,
      rows: [
        ['Pozycja', point.map((v) => v.toFixed(2)).join(' / ')],
        [
          'Dostępność',
          ([Terrain.Water, Terrain.Building, Terrain.Wall, Terrain.Barrier] as number[]).includes(t)
            ? 'Przeszkoda'
            : 'Teren dostępny',
        ],
      ],
    };
  }
  return missing;
}
export class Inspector {
  selection?: Selection;
  private last = '';
  private details?: Details;
  constructor(center: (p: Point) => void, gate: (id: number) => void, onClose: () => void) {
    element('inspector-close', 'button').onclick = onClose;
    element('inspector-center', 'button').onclick = () => {
      if (this.details && !this.details.missing) center(this.details.point);
    };
    element('inspector-gate', 'button').onclick = () => {
      if (this.details?.gate !== undefined) gate(this.details.gate);
    };
  }
  set(selection?: Selection) {
    this.selection = selection;
    this.last = '';
    if (!selection) {
      byId('inspector').hidden = true;
      showBuilding();
      this.details = undefined;
    }
  }
  update(s: State) {
    if (!this.selection) return;
    const d = describe(s, this.selection);
    this.details = d;
    byId('inspector').hidden = false;
    const key = JSON.stringify([d.title, d.rows, d.gate, d.missing]);
    if (key === this.last) return;
    this.last = key;
    byId('inspector-name').textContent = d.title;
    showBuilding(d.building);
    const list = byId('inspector-details');
    list.replaceChildren(
      ...d.rows.flatMap(([label, value]) => {
        const term = document.createElement('dt'),
          data = document.createElement('dd');
        term.textContent = label;
        data.textContent = value;
        return [term, data];
      }),
    );
    element('inspector-center', 'button').disabled = !!d.missing;
    element('inspector-center', 'button').title = d.missing
      ? 'Obiekt nie jest już dostępny.'
      : 'Wycentruj kamerę na obiekcie.';
    const gate = element('inspector-gate', 'button');
    gate.hidden = d.gate === undefined;
    const object = s.objects.find((o) => o.id === d.gate);
    gate.textContent = object?.open === false ? 'Otwórz bramę' : 'Zamknij bramę';
  }
}
