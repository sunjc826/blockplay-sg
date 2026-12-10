/** Every level plan, newest first within a district (docs/LEVEL-PLANS.md). Add a plan by importing it here. */
import type { LevelPlan } from '../game/level-plan';
import type { RegionId } from '../game/region-ids';
import { MARINA_BASIN_PLAN } from './marina-bay-basin';

export const LEVEL_PLANS: readonly LevelPlan[] = [MARINA_BASIN_PLAN];
export const plansFor = (district: RegionId) => LEVEL_PLANS.filter(plan => plan.district === district);
