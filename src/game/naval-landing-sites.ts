import type { RegionBounds, Position2D } from './region-collision';
import type { SquadFaction } from './arena-factions';

/** Gameplay routes, independent of the ambient sea direction or water materials. */
export interface NavalLandingSite {
  id: string; name: string; factions: readonly SquadFaction[];
  water: RegionBounds; waterY: number;
  entry: Position2D; berth: Position2D;
  ramp: { from: Position2D & { y: number }; to: Position2D & { y: number }; width: number };
  rally: Position2D;
}
/** Sentosa's two lanes: how far along the beach, and where the sand meets the water there. Plain numbers, since the
 * server loads this file by itself; sentosa-beach.test.ts holds them to the shore that sentosa-layout.ts draws. */
const SENTOSA_LANES = [{ x: -178, shore: 158 }, { x: 126, shore: 165.4 }] as const;
/** A lane straight in from the south to where the water meets the sand at `shore`: the craft beaches with its bow at
 * the edge, drops its ramp on the dry sand and the party forms up further in. */
const beachLane = ({ x, shore }: { x: number; shore: number }, side: string): NavalLandingSite => ({
  id: `sentosa-${side}`, name: `Southern beach ${side}`, factions: ['mercenaries', 'armed-forces'],
  water: { minX: x - 13, maxX: x + 13, minZ: shore, maxZ: 350 }, waterY: .14,
  entry: { x, z: 330 }, berth: { x, z: shore + 5 },
  ramp: { from: { x, z: shore + 1, y: .74 }, to: { x, z: shore - 4, y: .33 }, width: 2.4 },
  rally: { x, z: shore - 14 },
});
export const SENTOSA_LANDING_SITES: readonly NavalLandingSite[] = [beachLane(SENTOSA_LANES[0], 'west'), beachLane(SENTOSA_LANES[1], 'east')];
export const districtNavalSites = (region: string): readonly NavalLandingSite[] => region === 'sentosa' ? SENTOSA_LANDING_SITES : [];

/** Entire straight hull lane must stay within authored open water. */
export function navalWaterRouteClear(site: NavalLandingSite, blocked: (x: number, z: number, radius: number) => boolean) {
  const { entry, berth, water } = site;
  for (let i = 0; i <= 80; i++) {
    const x = entry.x + (berth.x - entry.x) * i / 80, z = entry.z + (berth.z - entry.z) * i / 80;
    if (x - 1.8 < water.minX || x + 1.8 > water.maxX || z - 4.2 < water.minZ || z + 4.2 > water.maxZ || blocked(x, z, 1.8)) return false;
  }
  return true;
}
