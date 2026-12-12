/** Every level plan, by district (docs/LEVEL-PLANS.md). Add a plan by importing it here. */
import type { LevelPlan } from '../game/level-plan';
import type { RegionId } from '../game/region-ids';
import { MARINA_BASIN_PLAN } from './marina-bay-basin';
import { MARINA_ESPLANADE_PLAN, MARINA_GLASSHOUSE_PLAN } from './marina-esplanade';
import { MARINA_MALL_PLAN } from './marina-mall';

/** The basin plan stays first: it is the one a link without `&plan=` opens. */
export const LEVEL_PLANS: readonly LevelPlan[] = [MARINA_BASIN_PLAN, MARINA_ESPLANADE_PLAN, MARINA_GLASSHOUSE_PLAN, MARINA_MALL_PLAN];
export const plansFor = (district: RegionId) => LEVEL_PLANS.filter(plan => plan.district === district);
