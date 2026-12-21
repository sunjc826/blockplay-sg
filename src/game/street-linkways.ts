import type { RegionId } from './region-ids.ts';
import { planPath, type PlanStreet } from './level-plan';
import { BISHAN_STREETS } from './bishan-layout';
import { HARBOURFRONT_STREETS } from './harbourfront-layout';
import { JURONG_STREETS } from './jurong-lake-layout';
import { PUNGGOL_STREETS } from './punggol-layout';
import { TAMPINES_STREETS } from './tampines-layout';
import { TOA_PAYOH_STREETS } from './toa-payoh-layout';
import { WOODLANDS_STREETS } from './woodlands-layout';
import { YISHUN_STREETS } from './yishun-layout';

const TOWNS: Partial<Record<RegionId, readonly PlanStreet[]>> = {
  bishan: BISHAN_STREETS, harbourfront: HARBOURFRONT_STREETS, 'jurong-lake': JURONG_STREETS, punggol: PUNGGOL_STREETS, tampines: TAMPINES_STREETS,
  'toa-payoh': TOA_PAYOH_STREETS, woodlands: WOODLANDS_STREETS, yishun: YISHUN_STREETS,
};
/** The lines of a town's covered walkways, as its scene lays their roofs. */
export const linkwayLines = (region: RegionId) => (TOWNS[region] ?? []).filter(street => street.kind === 'walk' && /linkway/.test(street.id)).map(street => planPath(street, 2));
