/**
 * Where a district's street ground (street-ground.ts) may not put a verge tree or a crossing's bollards: the places
 * someone is put down. The spawn, the stamps, the zone's own spawns and encounters, and the gateways' checkpoints and
 * arrivals.
 */
import { getWorldZone, WORLD_GATEWAYS } from './world-zones';
import type { RegionId } from './region-ids.ts';

export function streetKeepClear(region: RegionId, own: readonly { x: number; z: number }[]) {
  const zone = getWorldZone(region);
  const kept = [...own, zone.spawn, ...zone.encounterSpawns, ...WORLD_GATEWAYS.flatMap(g => [...(g.from === region ? [g.position] : []), ...(g.to === region ? [g.arrival] : [])])];
  /** Whether a point is more than `room` from every one of them. */
  return (x: number, z: number, room: number) => kept.every(p => Math.hypot(p.x - x, p.z - z) > room);
}
