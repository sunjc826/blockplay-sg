import { useEffect, useState } from 'react';
import { farShoreSettled, loadFarShore } from '../game/far-shore';
import type { RegionId } from '../game/region-ids';

/** Fetches what `region` looks across the water at, and says once the district can be built: at once for most. */
export function useFarShore(region: RegionId) {
  const [, settle] = useState(0), ready = farShoreSettled(region);
  useEffect(() => {
    let gone = false; void loadFarShore(region).then(() => { if (!gone) settle(n => n + 1); });
    return () => { gone = true; };
  }, [region]);
  return ready;
}
