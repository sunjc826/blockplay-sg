import { useEffect, useState } from 'react';
import { getRegion } from '../game/regions';
import { loadDistrictFiles } from './use-district-files';
import type { RegionId } from '../game/region-ids';
import { builtMapFeatures, type BuiltMapFeature } from '../game/built-map';

const cache = new Map<RegionId, BuiltMapFeature[]>();
/** Today's footprints for a district. The district is built once, without a renderer, to read what it collides
 * with; that takes about a second, so it waits for the map's roads to paint first and the result is kept. */
export function useBuiltMap(district: RegionId, enabled: boolean) {
  const [state, setState] = useState<{ district: RegionId; features: BuiltMapFeature[] | null; failed: boolean }>(() => ({ district, features: cache.get(district) ?? null, failed: false }));
  useEffect(() => {
    if (!enabled) return;
    const known = cache.get(district); if (known) { setState({ district, features: known, failed: false }); return; }
    setState({ district, features: null, failed: false });
    let gone = false;
    const timer = window.setTimeout(async () => {
      try {
        await loadDistrictFiles(district); if (gone) return;
        const world = getRegion(district).build(), features = builtMapFeatures(world.obstacles); world.dispose();
        cache.set(district, features); if (!gone) setState({ district, features, failed: false });
      } catch { if (!gone) setState({ district, features: null, failed: true }); }
    }, 80);
    return () => { gone = true; window.clearTimeout(timer); };
  }, [district, enabled]);
  return state.district === district ? state : { district, features: cache.get(district) ?? null, failed: false };
}
