import { LIVE_PROP_SITES } from './live-prop-sites';
import { createLivePropVisuals } from './live-prop-visuals';
import type { LivePropSite } from './live-props';
import type { RegionId } from './region-ids';
import type { RegionWorld } from './regions';

/** Stands a district's live props in its scene. What they do is the host's business (live-props). */
export function withLiveProps<T extends RegionWorld>(id: RegionId, world: T): T {
  const sites = LIVE_PROP_SITES[id] ?? []; if (!sites.length) return world;
  world.liveProps = createLivePropVisuals(world.scene, sites);
  const dispose = world.dispose; world.dispose = () => { world.liveProps?.dispose(); dispose(); };
  return world;
}
/** The ones a match can reach, in the order its snapshots count them. */
export const livePropsWithin = (world: Pick<RegionWorld, 'liveProps'>, b: { minX: number; maxX: number; minZ: number; maxZ: number }): LivePropSite[] =>
  (world.liveProps?.sites ?? []).filter(s => s.x > b.minX && s.x < b.maxX && s.z > b.minZ && s.z < b.maxZ);
