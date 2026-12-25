import { takeAnswers } from '../../src/game/baked-answers';
import { packMap } from '../../src/game/map-pack';
import { shadeToStore } from '../../src/game/night-exposure';
import { getRegion, type RegionWorld } from '../../src/game/regions';
import type { RegionId } from '../../src/game/region-ids';
import { takeCutGround } from '../../src/game/street-ground';

/** Forgets what earlier districts left, so that the next one built leaves only its own. */
export function beforePacking(id: RegionId) { takeCutGround(); takeAnswers(id); }
/** What building `world`, a district as a player finds it and with nothing added yet, worked out: the file the deployed game
 * fetches in place of working it out again (src/game/baked-map.ts). */
export function packDistrict(id: RegionId, world: Pick<RegionWorld, 'scene' | 'stamps'>) {
  // The engine puts the stamps away before it lights the scene.
  const shown = world.stamps.map(stamp => stamp.visible); world.stamps.forEach(stamp => { stamp.visible = false; });
  const shade = shadeToStore(world.scene, getRegion(id).bounds.groundHeight);
  world.stamps.forEach((stamp, i) => { stamp.visible = shown[i]; });
  return packMap({ ...takeCutGround(), ...takeAnswers(id), shade });
}
