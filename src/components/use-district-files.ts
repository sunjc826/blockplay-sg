import { useEffect, useState } from 'react';
import '../game/ground-assets';
import { bakedGroundSettled, loadBakedGround } from '../game/baked-ground';
import { farShoreSettled, loadFarShore } from '../game/far-shore';
import type { RegionId } from '../game/region-ids';

/** Fetches what `region` is built with: its baked ground, and what it looks across the water at. */
export const loadDistrictFiles = (region: RegionId) => Promise.all([loadFarShore(region), loadBakedGround(region)]);
/** The same, and says once the district can be built. */
export function useDistrictFiles(region: RegionId) {
  const [, settle] = useState(0), ready = farShoreSettled(region) && bakedGroundSettled(region);
  useEffect(() => {
    let gone = false; void loadDistrictFiles(region).then(() => { if (!gone) settle(n => n + 1); });
    return () => { gone = true; };
  }, [region]);
  return ready;
}
