import { BUILDING_COLORS } from '../render/building-colors.ts';
import { BUILDINGS } from '../world/buildings.ts';
import type { BuildingKind } from '../world/buildings.ts';
import { Terrain } from '../world/types.ts';
import type { Feature, World } from '../world/types.ts';
import { byId } from './dom.ts';

export function buildingLabel(feature: Feature) {
  const name =
    feature.building?.uses.find((use) => use.kind === feature.building?.kind && use.name)?.name ??
    feature.name;
  const type = BUILDINGS[feature.building?.kind ?? 'unknown'].label;
  return { type, name: name && name !== type ? name : undefined };
}

export function showBuilding(feature?: Feature) {
  const panel = byId('building-info');
  panel.hidden = !feature;
  if (!feature) return;
  const { type, name } = buildingLabel(feature);
  panel.style.setProperty('--building-color', BUILDING_COLORS[feature.building?.kind ?? 'unknown']);
  byId('building-name').textContent = name ?? type;
  const roles = new Set([
    type,
    ...(feature.building?.uses ?? []).map((use) => BUILDINGS[use.kind].label),
  ]);
  if (!name) roles.delete(type);
  byId('building-use').textContent = [...roles].join(' · ');
}

export function listBuildings(world: World) {
  const panel = byId('building-list');
  const summary = byId('building-total');
  const list = byId('building-kinds');
  const counts = new Map<BuildingKind, number>();
  let total = 0;
  for (const feature of world.features) {
    if (feature.type !== Terrain.Building || !feature.closed) continue;
    const kind = feature.building?.kind ?? 'unknown';
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
    total++;
  }
  panel.hidden = !total;
  summary.textContent = 'Budynki na mapie · ' + total.toLocaleString('pl-PL');
  list.replaceChildren(
    ...[...counts]
      .sort((a, b) => b[1] - a[1])
      .map(([kind, count]) => {
        const row = document.createElement('li');
        const swatch = document.createElement('span');
        swatch.className = 'building-swatch';
        swatch.style.backgroundColor = BUILDING_COLORS[kind];
        swatch.setAttribute('aria-hidden', 'true');
        row.append(
          swatch,
          (kind === 'unknown' ? 'Bez oznaczonego typu' : BUILDINGS[kind].label) +
            ' · ' +
            count.toLocaleString('pl-PL'),
        );
        return row;
      }),
  );
}
