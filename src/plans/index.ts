/** Every level plan, by district (docs/LEVEL-PLANS.md). Add a plan by importing it here. */
import type { LevelPlan } from '../game/level-plan';
import type { RegionId } from '../game/region-ids';
import { MARINA_BASIN_PLAN } from './marina-bay-basin';
import { MARINA_ESPLANADE_PLAN, MARINA_GLASSHOUSE_PLAN } from './marina-esplanade';
import { MARINA_MALL_PLAN } from './marina-mall';
import { MARINA_SHOPPES_PLAN } from './marina-shoppes';
import { MARINA_MUSEUM_PLAN } from './marina-museum';
import { MARINA_SHOPPES_LOOK_PLAN } from './marina-shoppes-look';
import { MARINA_GARDENS_PLAN } from './marina-gardens';
import { MARINA_WEST_GRASS_PLAN } from './marina-west-grass';
import { RAFFLES_STREETS_PLAN } from './raffles-place-streets';
import { ORCHARD_BENDS_PLAN } from './orchard-bends';
import { CHINATOWN_LANES_PLAN } from './chinatown-lanes';
import { QUEENSTOWN_COURTS_PLAN } from './queenstown-courts';
import { YISHUN_TOWN_PLAN } from './yishun-town';
import { LITTLE_INDIA_SERANGOON_PLAN } from './little-india-serangoon';
import { KAMPONG_GLAM_QUARTER_PLAN } from './kampong-glam-quarter';
import { GEYLANG_LORONGS_PLAN } from './geylang-lorongs';
import { KATONG_JOO_CHIAT_STREETS_PLAN } from './katong-joo-chiat-streets';
import { TAMPINES_TOWN_PLAN } from './tampines-town';
import { TOA_PAYOH_TOWN_PLAN } from './toa-payoh-town';
import { BISHAN_RIVER_TOWN_PLAN } from './bishan-river-town';
import { PUNGGOL_WATERWAY_TOWN_PLAN } from './punggol-waterway-town';
import { JURONG_LAKE_TOWN_PLAN } from './jurong-lake-town';
import { WOODLANDS_TOWN_PLAN } from './woodlands-town';
import { HARBOURFRONT_HARBOUR_PLAN } from './harbourfront-harbour';
import { CHANGI_AIRPORT_AND_POINT_PLAN } from './changi-airport-and-point';
import { UPPER_THOMSON_ROAD_AND_RESERVOIR_PLAN } from './upper-thomson-road-and-reservoir';
import { BUKIT_TIMAH_HILL_AND_CORRIDOR_PLAN } from './bukit-timah-hill-and-corridor';
import { SENTOSA_ISLAND_PLAN } from './sentosa-island';
import { TUAS_SHORE_PLAN } from './tuas-shore';
import { BOTANIC_GARDENS_ROOMS_PLAN } from './botanic-gardens-rooms';
import { PULAU_UBIN_KAMPONG_ISLAND_PLAN } from './pulau-ubin-kampong-island';

/** The basin plan stays first: it is the one a link without `&plan=` opens. */
export const LEVEL_PLANS: readonly LevelPlan[] = [MARINA_BASIN_PLAN, MARINA_ESPLANADE_PLAN, MARINA_GLASSHOUSE_PLAN, MARINA_MALL_PLAN, MARINA_SHOPPES_PLAN, MARINA_MUSEUM_PLAN, MARINA_SHOPPES_LOOK_PLAN, MARINA_GARDENS_PLAN, MARINA_WEST_GRASS_PLAN, RAFFLES_STREETS_PLAN, ORCHARD_BENDS_PLAN, CHINATOWN_LANES_PLAN, QUEENSTOWN_COURTS_PLAN, YISHUN_TOWN_PLAN, LITTLE_INDIA_SERANGOON_PLAN, KAMPONG_GLAM_QUARTER_PLAN, GEYLANG_LORONGS_PLAN, KATONG_JOO_CHIAT_STREETS_PLAN, TAMPINES_TOWN_PLAN, TOA_PAYOH_TOWN_PLAN, BISHAN_RIVER_TOWN_PLAN, PUNGGOL_WATERWAY_TOWN_PLAN, JURONG_LAKE_TOWN_PLAN, WOODLANDS_TOWN_PLAN, HARBOURFRONT_HARBOUR_PLAN, CHANGI_AIRPORT_AND_POINT_PLAN, UPPER_THOMSON_ROAD_AND_RESERVOIR_PLAN, BUKIT_TIMAH_HILL_AND_CORRIDOR_PLAN, SENTOSA_ISLAND_PLAN, TUAS_SHORE_PLAN, BOTANIC_GARDENS_ROOMS_PLAN, PULAU_UBIN_KAMPONG_ISLAND_PLAN];
export const plansFor = (district: RegionId) => LEVEL_PLANS.filter(plan => plan.district === district);
