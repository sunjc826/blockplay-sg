/**
 * Where a street grid's verge trees and crossing bollards (scene-kit's `kerbedGrid`) may not stand, for the districts
 * laid out on a grid: what `streetKeepClear` keeps clear, and also the district's sector anchors (loot, cars and bots
 * are put down there), its team arenas' spawns, patrol points, control sites and cover, and its practice range's
 * spawn, targets and vehicles, the helicopter with room for its rotor.
 */
import { streetKeepClear } from './street-furniture';
import { zoneSectors } from './zone-sectors';
import { getFpsDistrict } from './fps-districts';
import { DISTRICT_TEAM_ARENAS } from './district-team-arenas';
import type { RegionId } from './region-ids.ts';

export function gridKeepClear(region: RegionId, own: readonly { x: number; z: number }[]) {
  const practice = getFpsDistrict(region), { car, helicopter } = practice.vehicles;
  const arenas = DISTRICT_TEAM_ARENAS.filter(arena => arena.region === region).flatMap(arena => [
    ...arena.spawns.alpha, ...arena.spawns.bravo, ...(arena.patrols ?? []), ...('sites' in arena ? arena.sites ?? [] : []),
    ...(arena.cover ?? []).flatMap(c => [c, { x: c.x - c.width / 2, z: c.z - c.depth / 2 }, { x: c.x + c.width / 2, z: c.z + c.depth / 2 }]),
  ]);
  const kept = streetKeepClear(region, [...own, ...zoneSectors(region).flatMap(sector => sector.anchors), ...arenas, practice.spawn, ...practice.targets]);
  return (x: number, z: number, room: number) => kept(x, z, room) && Math.hypot(x - car.x, z - car.z) > room + 3 && Math.hypot(x - helicopter.x, z - helicopter.z) > room + 10;
}
