import type { WeatherId } from './world-events';

export interface MapBounds { minX: number; maxX: number; minZ: number; maxZ: number }

export const MINIMAP_CONTACT_RANGE = 60;
/** Visibility tuning: clear daylight is the baseline; darkness and weather compound. */
const CONTACT_WEATHER_SCALE: Record<WeatherId, number> = {
  sunny: 1, cloudy: .9, showers: .75, thunderstorm: .55, monsoon: .6, squall: .5, haze: .45,
};

/** `darkness` is the scene lighting's shift: 0 by day, 1 at night, blended at twilight. */
export function minimapContactRange(darkness: number, weather: WeatherId): number {
  return Math.round(MINIMAP_CONTACT_RANGE * visibilityScale(darkness, weather));
}
/** Share of a clear day's range left. The bots' eyes go by it too (bot-night). */
export function visibilityScale(darkness: number, weather: WeatherId): number {
  return (1 - .5 * Math.max(0, Math.min(1, darkness))) * CONTACT_WEATHER_SCALE[weather];
}

/** A local window follows the player, stopping at the district boundary. */
export function localMinimapBounds(bounds: MapBounds, player: { x: number; z: number }, span = 180): MapBounds {
  const width = Math.min(span, bounds.maxX - bounds.minX), depth = Math.min(span * 144 / 184, bounds.maxZ - bounds.minZ);
  const minX = Math.max(bounds.minX, Math.min(bounds.maxX - width, player.x - width / 2));
  const minZ = Math.max(bounds.minZ, Math.min(bounds.maxZ - depth, player.z - depth / 2));
  return { minX, maxX: minX + width, minZ, maxZ: minZ + depth };
}

/** Three.js yaw increases toward west; SVG rotation increases toward east. */
export function minimapHeading(yaw: number) { return -yaw * 180 / Math.PI; }

export interface MinimapMarker {
  id: string; x: number; z: number; label: string;
  /** `scent`: an opponent revealed by their inserts even without visual contact. */
  side?: 'ally' | 'enemy' | 'neutral'; inactive?: boolean;
  number?:number;
  kind: 'control' | 'landmark' | 'parachute' | 'boat' | 'facility' | 'target' | 'car' | 'helicopter' | 'hunter' | 'loot' | 'npc' | 'checkpoint' | 'exit' | 'scent' | 'ally' | 'enemy';
  lootType?: 'weapon' | 'ammo' | 'medical' | 'armor' | 'food' | 'resupply';
  facilityType?: 'command' | 'garage' | 'helipad' | 'supply';
  active?: boolean;
}

/** Uniform scale keeps roads/landmarks aligned when a region expands. */
export function minimapProjection(bounds: MapBounds, width = 200, height = 160, padding = 8) {
  const worldWidth = bounds.maxX - bounds.minX, worldDepth = bounds.maxZ - bounds.minZ;
  if (worldWidth <= 0 || worldDepth <= 0 || width <= padding * 2 || height <= padding * 2) throw new Error('Invalid minimap bounds.');
  const scale = Math.min((width - padding * 2) / worldWidth, (height - padding * 2) / worldDepth);
  const offsetX = (width - worldWidth * scale) / 2 - bounds.minX * scale;
  const offsetY = (height - worldDepth * scale) / 2 - bounds.minZ * scale;
  return { scale, offsetX, offsetY, x: (x: number) => offsetX + x * scale, y: (z: number) => offsetY + z * scale, transform: `translate(${offsetX} ${offsetY}) scale(${scale})` };
}

const EDGE_KINDS = new Set<MinimapMarker['kind']>(['control','checkpoint', 'exit', 'parachute', 'boat', 'facility']);

export function markerAtMapEdge(marker:MinimapMarker) {
  return EDGE_KINDS.has(marker.kind) || marker.kind === 'hunter' && marker.side === 'ally';
}
/** A way into another district, on the map wherever the player is: out of view it stays on the rim, on the side it lies. */
export const exitMarker = (gateway: { id: string; position: { x: number; z: number } }, district: string, active = false): MinimapMarker => ({ id: gateway.id, ...gateway.position, kind: 'exit', label: district, active });

/** Which way an exit's arrow points, in degrees clockwise from north: at the exit when it is out of view, and out over
 * the district's edge when it is on the map. */
export function exitHeading(exit: { x: number; z: number }, player: { x: number; z: number }, bounds: MapBounds, outside: boolean) {
  if (outside) return Math.atan2(exit.x - player.x, player.z - exit.z) * 180 / Math.PI;
  const sides = [exit.z - bounds.minZ, bounds.maxX - exit.x, bounds.maxZ - exit.z, exit.x - bounds.minX];
  return sides.indexOf(Math.min(...sides)) * 90;
}

/** Where the small map writes each exit's district: inwards of its arrow, and clear of one another. */
export function exitLabels(exits: readonly { id: string; label: string; x: number; y: number }[], width: number, height: number) {
  const placed: { id: string; x: number; y: number; anchor: 'start' | 'end'; from: number; to: number }[] = [];
  for (const { id, label, x, y } of [...exits].sort((a, b) => a.y - b.y)) {
    const w = label.length * 4.9, right = x < width / 2, at = right ? Math.min(x + 10, width - 4 - w) : Math.max(x - 10, 4 + w), from = right ? at : at - w, to = right ? at + w : at;
    const beside = Math.max(14, Math.min(height - 8, y + 3)), clear = (line: number) => line >= 14 && line <= height - 8 && placed.every(other => from >= other.to || to <= other.from || Math.abs(line - other.y) >= 10);
    const line = [0, 10, -10, 20, -20, 30, -30].map(by => beside + by).find(clear) ?? beside;
    placed.push({ id, x: at, y: line, anchor: right ? 'start' : 'end', from, to });
  }
  return new Map(placed.map(label => [label.id, label]));
}
export function outsideMapBounds(p:{x:number;z:number}, bounds:MapBounds) {
  return p.x < bounds.minX || p.x > bounds.maxX || p.z < bounds.minZ || p.z > bounds.maxZ;
}
