export const ROAD_STYLES = {
  major: { label: 'Droga główna', width: 7.2, fill: '#f5cb83' },
  local: { label: 'Ulica lokalna', width: 5.2, fill: '#f8ead2' },
  service: { label: 'Droga dojazdowa', width: 3.25, fill: '#e7dcbe' },
  track: { label: 'Droga polna', width: 2.8, fill: '#c4a37a' },
  path: { label: 'Ścieżka', width: 1.65, fill: '#e3d3ac' },
  pedestrian: { label: 'Ciąg pieszy', width: 3, fill: '#eedcc4' },
} as const;
export type RoadKind = keyof typeof ROAD_STYLES;
export type RoadSurface = 'paved' | 'gravel' | 'earth' | 'rough';
export interface RoadInfo {
  kind: RoadKind;
  surface: RoadSurface;
}

type Tags = Readonly<Record<string, string | undefined>>;
const excluded = new Set([
  'proposed',
  'construction',
  'abandoned',
  'disused',
  'razed',
  'no',
  'platform',
  'elevator',
  'traffic_island',
]);

export function highway(tags: Tags) {
  const name = tags['area:highway'] ?? tags.highway;
  return name && !excluded.has(name) ? name : undefined;
}

export function roadInfo(tags: Tags): RoadInfo {
  const value = highway(tags) ?? 'residential';
  const base = value.replace(/_link$/, '');
  let kind: RoadKind = 'local';
  if (['motorway', 'trunk', 'primary', 'secondary', 'tertiary'].includes(base)) kind = 'major';
  else if (['service', 'busway', 'escape'].includes(base)) kind = 'service';
  else if (base === 'track') kind = 'track';
  else if (['footway', 'path', 'cycleway', 'steps', 'bridleway', 'corridor'].includes(base))
    kind = 'path';
  else if (['pedestrian', 'living_street'].includes(base)) kind = 'pedestrian';
  const surface = tags.surface;
  if (
    surface &&
    [
      'paved',
      'asphalt',
      'concrete',
      'concrete:plates',
      'paving_stones',
      'sett',
      'cobblestone',
      'metal',
      'wood',
    ].includes(surface)
  )
    return { kind, surface: 'paved' };
  if (
    surface &&
    ['gravel', 'fine_gravel', 'compacted', 'pebblestone', 'chipseal'].includes(surface)
  )
    return { kind, surface: 'gravel' };
  if (
    value === 'steps' ||
    (surface && ['sand', 'mud', 'woodchips', 'rock', 'grass_paver'].includes(surface))
  )
    return { kind, surface: 'rough' };
  if (surface && ['unpaved', 'dirt', 'earth', 'ground', 'grass', 'clay'].includes(surface))
    return { kind, surface: 'earth' };
  if (kind === 'track' && tags.tracktype === 'grade1') return { kind, surface: 'paved' };
  return { kind, surface: kind === 'track' || kind === 'path' ? 'earth' : 'paved' };
}

export function metresTag(value?: string) {
  const match = value?.trim().match(/^(\d+(?:[.,]\d+)?)\s*(m|ft)?$/i);
  if (!match) return;
  const metres =
    Number(match[1].replace(',', '.')) * (match[2]?.toLowerCase() === 'ft' ? 0.3048 : 1);
  return metres > 0 && metres <= 120 ? metres : undefined;
}

export function roadWidth(tags: Tags) {
  const explicit =
    metresTag(tags.width) ?? metresTag(tags['width:carriageway']) ?? metresTag(tags.est_width);
  if (explicit !== undefined) return explicit;
  const { kind } = roadInfo(tags);
  const lanes = Number(tags.lanes);
  if (
    ['major', 'local', 'service'].includes(kind) &&
    Number.isInteger(lanes) &&
    lanes >= 1 &&
    lanes <= 12
  )
    return lanes * (kind === 'major' ? 3.5 : 3.05);
  if (tags.service === 'parking_aisle') return 2.8;
  return ROAD_STYLES[kind].width;
}

const speeds: Record<RoadSurface, number> = { paved: 1.28, gravel: 1.13, earth: 1.05, rough: 0.87 };
export function roadSpeed(road?: RoadInfo) {
  return road ? speeds[road.surface] : 1.17;
}

export function isRoadInfo(value: unknown): value is RoadInfo {
  if (!value || typeof value !== 'object') return false;
  const road = value as RoadInfo;
  return (
    typeof road.kind === 'string' &&
    Object.hasOwn(ROAD_STYLES, road.kind) &&
    typeof road.surface === 'string' &&
    Object.hasOwn(speeds, road.surface)
  );
}
