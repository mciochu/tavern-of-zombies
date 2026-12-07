import { terrainPatterns } from './world/textures.ts';
import { operational, roadColor } from './styles/operational.ts';
import { paintBuilding } from './world/buildings.ts';
import { BUILDING_COLORS } from './building-colors.ts';
import { ROAD_STYLES } from '../world/roads.ts';
import { cellMetres } from '../world/coordinates.ts';
import { Terrain } from '../world/types.ts';
import type { Feature, Point, TerrainType, World } from '../world/types.ts';

type MapStyle = 'paper' | 'survey' | 'tactical' | 'operational';
const paper: Record<TerrainType, string> = {
  [Terrain.Ground]: '#e1e4d7',
  [Terrain.Grass]: '#b7cca3',
  [Terrain.Field]: '#cdbf8e',
  [Terrain.Developed]: '#d6cebe',
  [Terrain.Forest]: '#82a879',
  [Terrain.Road]: '#fcf5e5',
  [Terrain.Rail]: '#7a7474',
  [Terrain.Barrier]: '#797265',
  [Terrain.Water]: '#7eb6d0',
  [Terrain.Building]: '#a98b78',
  [Terrain.Wall]: '#a17b51',
};
const tactical: Record<TerrainType, string> = {
  [Terrain.Ground]: '#26362e',
  [Terrain.Grass]: '#3a5140',
  [Terrain.Field]: '#535039',
  [Terrain.Developed]: '#414946',
  [Terrain.Forest]: '#365b48',
  [Terrain.Road]: '#78897f',
  [Terrain.Rail]: '#aaa293',
  [Terrain.Barrier]: '#ab926b',
  [Terrain.Water]: '#315f79',
  [Terrain.Building]: '#9a8072',
  [Terrain.Wall]: '#e4ae75',
};
export function trace(ctx: CanvasRenderingContext2D, ring: Point[], closed: boolean) {
  if (!ring.length) return;
  ctx.moveTo(...ring[0]);
  for (let i = 1; i < ring.length; i++) ctx.lineTo(...ring[i]);
  if (closed) ctx.closePath();
}

export function renderVectorMap(
  world: World,
  mode: MapStyle = 'paper',
  textures = true,
  shadows = true,
) {
  const canvas = document.createElement('canvas');
  const resolution = Math.min(2048, Math.max(1000, world.n * 12));
  canvas.width = canvas.height = resolution;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Canvas 2D niedostępny');
  ctx.scale(resolution / world.n, resolution / world.n);
  paintVector(ctx, world, mode, world.features, textures, shadows);
  return canvas;
}

export function paintVector(
  ctx: CanvasRenderingContext2D,
  world: World,
  mode: MapStyle,
  features: readonly Feature[] = world.features,
  textures = true,
  shadows = true,
) {
  ctx.save();
  const [a, b] = cellMetres(world);
  const metres = (a + b) / 2;
  const palette = mode === 'operational' ? operational : mode === 'tactical' ? tactical : paper;
  if (mode !== 'survey') {
    ctx.fillStyle = palette[Terrain.Ground];
    ctx.fillRect(0, 0, world.n, world.n);
  }
  const patterns = mode === 'operational' && textures ? terrainPatterns(ctx, metres) : undefined;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const roads: Feature[] = [],
    bridges: Feature[] = [],
    water: Feature[] = [],
    structures: Feature[] = [];
  function path(feature: Feature) {
    ctx.beginPath();
    trace(ctx, feature.pts, feature.closed);
    for (const hole of feature.holes ?? []) trace(ctx, hole, true);
  }
  function paint(feature: Feature) {
    const type = feature.type;
    if (mode === 'operational' && type === Terrain.Building && feature.closed) {
      paintBuilding(ctx, feature, metres, true, shadows);
      return;
    }
    const color =
      type === Terrain.Building
        ? BUILDING_COLORS[feature.building?.kind ?? 'unknown']
        : palette[type];
    path(feature);
    ctx.globalAlpha =
      mode !== 'survey'
        ? 1
        : type === Terrain.Building
          ? 0.93
          : type === Terrain.Water
            ? 0.78
            : 0.36;
    ctx.fillStyle = ctx.strokeStyle = color;
    if (feature.closed) {
      ctx.fill('evenodd');
      const pattern = patterns?.get(type);
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fill('evenodd');
      }
      if (type === Terrain.Building) {
        ctx.strokeStyle = mode === 'tactical' ? '#1a2129' : '#51443c';
        ctx.lineWidth = Math.max(0.06, 0.65 / metres);
        ctx.stroke();
      }
    } else {
      ctx.lineWidth = Math.max(0.065, (feature.width ?? 1) / metres);
      ctx.stroke();
    }
  }
  function roadPass(group: Feature[], casing: boolean) {
    ctx.globalAlpha = mode === 'survey' ? 0.9 : 1;
    for (const feature of group) {
      const road = feature.road,
        kind = road?.kind ?? 'local';
      const style = ROAD_STYLES[kind];
      const width = (feature.width ?? style.width) / metres;
      path(feature);
      const color = casing
        ? feature.bridge
          ? '#9a6636'
          : mode === 'operational'
            ? '#3d4540'
            : '#887760'
        : mode === 'operational'
          ? roadColor(kind, road?.surface)
          : road?.surface === 'gravel'
            ? '#dbc099'
            : road?.surface === 'rough'
              ? '#b29373'
              : style.fill;
      ctx.fillStyle = ctx.strokeStyle = color;
      if (feature.closed) {
        if (casing) {
          ctx.lineWidth = 1.25 / metres;
          ctx.stroke();
        } else ctx.fill('evenodd');
      } else {
        ctx.lineWidth = Math.max(
          0.045,
          width + (casing ? (feature.bridge ? 1.8 : 1.15) / metres : 0),
        );
        ctx.stroke();
      }
    }
  }
  for (const feature of features) {
    if (feature.tunnel || feature.pts.length < 2) continue;
    if (feature.type === Terrain.Road) (feature.bridge ? bridges : roads).push(feature);
    else if (feature.type === Terrain.Water) water.push(feature);
    else if (
      feature.type === Terrain.Building ||
      feature.type === Terrain.Barrier ||
      feature.type === Terrain.Rail
    )
      structures.push(feature);
    else paint(feature);
  }
  roadPass(roads, true);
  roadPass(roads, false);
  for (const feature of water) paint(feature);
  roadPass(bridges, true);
  roadPass(bridges, false);
  for (const feature of structures) paint(feature);
  ctx.restore();
}
