import { farShoreSteps, loadFarShore } from './far-shore';
import { markDistrict } from './baked-answers';
import { bakedMapSettled, loadBakedMap, noteMapSource } from './baked-map';
import { takeAllSteps, type Steps } from './district-standby';
import { withStreetProps, type StreetPropSystem } from './district-street-props';
import { withLiveProps } from './district-live-props';
import type { LivePropVisuals } from './live-prop-visuals';
import { withAnimals } from './district-animals';
import { MARINA_CAMP_DECKS } from './marina-water';
import { MARINA_LAYOUT_SCALE as MARINA_SCALE } from './marina-layout';
import { buildLittleIndiaScene, buildLittleIndiaSteps, LITTLE_INDIA_BOUNDS, LITTLE_INDIA_MAP_ROADS, LITTLE_INDIA_SPAWN } from './little-india-scene';
import { LITTLE_INDIA_STAMPS } from '../data/region-stamps';
import { buildKatongJooChiatScene, buildKatongJooChiatSteps, KATONG_JOO_CHIAT_BOUNDS, KATONG_JOO_CHIAT_MAP_ROADS, KATONG_JOO_CHIAT_SPAWN } from './katong-joo-chiat-scene';
import { KATONG_JOO_CHIAT_STAMPS } from '../data/region-stamps';
import { buildPulauUbinScene, PULAU_UBIN_BOUNDS, PULAU_UBIN_MAP_ROADS, PULAU_UBIN_SPAWN } from './pulau-ubin-scene';
import { PULAU_UBIN_STAMPS } from '../data/region-stamps';
import { buildBotanicGardensScene, buildBotanicGardensSteps, BOTANIC_GARDENS_BOUNDS, BOTANIC_GARDENS_BUILDINGS, BOTANIC_GARDENS_MAP_ROADS, BOTANIC_GARDENS_PATHS, BOTANIC_GARDENS_SPAWN } from './botanic-gardens-scene';
import { SWAN_LAKE, SYMPHONY_LAKE } from './botanic-gardens-ground';
import { PEKAN_QUARRY, PEKAN_QUARRY_WATER, UBIN_BUILDINGS, UBIN_DECKS, UBIN_HOUSES, UBIN_LANES, UBIN_PLATFORMS, UBIN_PONDS, UBIN_QUARRY, UBIN_QUARRY_WATER, UBIN_SHORE, outlineBands } from './pulau-ubin-layout';
import { BOTANIC_GROVES } from './botanic-gardens-layout';
import { BOTANIC_GARDENS_STAMPS } from '../data/region-stamps';
import { withSetPieces, type SetPieceCue } from './district-set-pieces';
import { withDistrictBoundaries } from './district-boundaries';
import { groundCoverSteps } from './ground-cover';
import { waterBedSteps } from './water-beds';
import { bedLightSteps } from './bed-light';
import { surfaceOwnershipSteps } from './surface-ownership';
import { withRoofDetail } from './roof-detail';
import { streetFixtureSteps } from './street-fixtures';
import { passageSteps } from './district-passages';
import { waysOut } from './world-zones';
import type * as THREE from 'three';
import { REGION_NAMES, REGION_IDS, isRegionId, type RegionId } from './region-ids';
import { createRegionMovement, type Obstacle, type Position2D, type RegionBounds } from './region-collision';
import { MARINA_BOUNDS, moveInMarina, canOccupy as canOccupyMarina } from './marina-collision';
import { RAFFLES_BOUNDS, moveInRaffles, canOccupy as canOccupyRaffles } from './raffles-collision';
import { QUEENSTOWN_BOUNDS, moveInQueenstown, canOccupy as canOccupyQueenstown } from './queenstown-collision';
import { buildMarinaScene, buildMarinaSteps, MARINA_MAP_ROADS, MARINA_SPAWN } from './marina-scene';
import { MARINA_RIVER } from './marina-river';
import { MARINA_BASIN } from './marina-basin';
import { buildRafflesScene, buildRafflesSteps, RAFFLES_MAP_ROADS, RAFFLES_SPAWN } from './raffles-scene';
import { rafflesWaterRows } from './raffles-layout';
import { buildQueenstownScene, buildQueenstownSteps, QUEENSTOWN_MAP_ROADS, QUEENSTOWN_SPAWN } from './queenstown-scene';
import { buildChinatownScene, buildChinatownSteps, CHINATOWN_BOUNDS, CHINATOWN_MAP_ROADS, CHINATOWN_SPAWN } from './chinatown-scene';
import { buildKampongGlamScene, buildKampongGlamSteps, KAMPONG_GLAM_BOUNDS, KAMPONG_GLAM_MAP_ROADS, KAMPONG_GLAM_SPAWN } from './kampong-glam-scene';
import { buildJurongLakeScene, buildJurongLakeSteps, JURONG_LAKE_BOUNDS, JURONG_LAKE_MAP_ROADS, JURONG_LAKE_SPAWN } from './jurong-lake-scene';
import { jurongLakeBands, JURONG_BRIDGES, JURONG_ISLANDS, JURONG_LAKE_OUTLINE } from './jurong-lake-layout';
import { buildChangiScene, buildChangiSteps, CHANGI_BOUNDS, CHANGI_MAP_ROADS, CHANGI_SPAWN } from './changi-scene';
import { changiWaterBands, CHANGI_DECKS, CHANGI_FIELD, CHANGI_JEWEL, CHANGI_SKYTRAIN, CHANGI_TERMINALS, CHANGI_VIADUCT } from './changi-layout';
import { buildUpperThomsonScene, buildUpperThomsonSteps, UPPER_THOMSON_BOUNDS, UPPER_THOMSON_MAP_ROADS, UPPER_THOMSON_SPAWN } from './upper-thomson-scene';
import { upperThomsonWaterBands, UPPER_THOMSON_DECKS, UPPER_THOMSON_FIELD, UPPER_THOMSON_FOREST, UPPER_THOMSON_HAWKER, UPPER_THOMSON_LAKE, UPPER_THOMSON_MARSH_OUTLINE, UPPER_THOMSON_PLAZA } from './upper-thomson-layout';
import { buildPunggolScene, buildPunggolSteps, PUNGGOL_BOUNDS, PUNGGOL_MAP_ROADS, PUNGGOL_SPAWN } from './punggol-scene';
import { buildHarbourfrontScene, buildHarbourfrontSteps, HARBOURFRONT_BOUNDS, HARBOURFRONT_MAP_ROADS, HARBOURFRONT_SPAWN } from './harbourfront-scene';
import { cableX, harbourfrontWaterBands, HARBOURFRONT_DECKS, HARBOURFRONT_FIELD, HARBOURFRONT_GREEN, HARBOURFRONT_VIADUCT } from './harbourfront-layout';
import { buildSentosaScene, buildSentosaSteps, SENTOSA_BOUNDS, SENTOSA_SPAWN } from './sentosa-scene';
import { RAIL_ROUTES } from './rail-routes';
import { sentosaBands, SENTOSA_BLOCKS, SENTOSA_FIELD, SENTOSA_FORT_FOOT, SENTOSA_IMBIAH_FOOT, SENTOSA_ISLETS, SENTOSA_MAP_ROADS, SENTOSA_PARK_LAGOON, SENTOSA_SEA, SENTOSA_SKYWALK, SENTOSA_SOUTH_SHORE, SENTOSA_STRAIT, SENTOSA_STREETS, SENTOSA_WEST_WOOD } from './sentosa-layout';
import { buildGeylangScene, buildGeylangSteps, GEYLANG_BOUNDS, GEYLANG_MAP_ROADS, GEYLANG_SPAWN } from './geylang-scene';
import { buildTuasScene, buildTuasSteps, TUAS_BOUNDS, TUAS_MAP_ROADS, TUAS_SPAWN } from './tuas-scene';
import { tuasWaterBands, TUAS_BLOCKS, TUAS_DECKS, TUAS_DOCK, TUAS_HULL, TUAS_LAYDOWN, TUAS_LORRY_PARK, TUAS_SHIP, TUAS_TANKS, TUAS_VIADUCT_LINE, TUAS_YARD } from './tuas-layout';
import { buildWoodlandsScene, buildWoodlandsSteps, WOODLANDS_BOUNDS, WOODLANDS_MAP_ROADS, WOODLANDS_SPAWN } from './woodlands-scene';
import { woodlandsWaterBands, WOODLANDS_CAUSEWAY, WOODLANDS_DECKS, WOODLANDS_POND, WOODLANDS_STRAITS, WOODLANDS_VIADUCT } from './woodlands-layout';
import { buildTampinesScene, buildTampinesSteps, TAMPINES_BOUNDS, TAMPINES_MAP_ROADS, TAMPINES_SPAWN } from './tampines-scene';
import { buildToaPayohScene, buildToaPayohSteps, TOA_PAYOH_BOUNDS, TOA_PAYOH_MAP_ROADS, TOA_PAYOH_SPAWN } from './toa-payoh-scene';
import { buildBukitTimahScene, buildBukitTimahSteps, BUKIT_TIMAH_BOUNDS, BUKIT_TIMAH_MAP_ROADS, BUKIT_TIMAH_SPAWN } from './bukit-timah-scene';
import { bukitTimahBands, deckRect as bukitTimahDeckRect, BUKIT_TIMAH_BEAUTY_WORLD, BUKIT_TIMAH_CANAL, BUKIT_TIMAH_DECKS, BUKIT_TIMAH_FIELD, BUKIT_TIMAH_FOOD_CENTRE, BUKIT_TIMAH_FOREST, BUKIT_TIMAH_PLAZA, BUKIT_TIMAH_QUARRY, BUKIT_TIMAH_RAILWAY_STATION, BUKIT_TIMAH_STREETS, BUKIT_TIMAH_TRUSS } from './bukit-timah-layout';
import { buildBishanScene, buildBishanSteps, BISHAN_BOUNDS, BISHAN_MAP_ROADS, BISHAN_SPAWN } from './bishan-scene';
import { BISHAN_RIVER } from './bishan-layout';
import { PUNGGOL_SHORE, PUNGGOL_WATERWAY } from './punggol-layout';
import { buildOrchardScene, buildOrchardSteps, ORCHARD_BOUNDS, ORCHARD_MAP_ROADS, ORCHARD_SPAWN } from './orchard-scene';
import { buildYishunScene, buildYishunSteps, YISHUN_BOUNDS, YISHUN_MAP_ROADS, YISHUN_SPAWN } from './yishun-scene';
import { YISHUN_STAMPS, BISHAN_STAMPS, BUKIT_TIMAH_STAMPS, CHANGI_STAMPS, CHINATOWN_STAMPS, GEYLANG_STAMPS, HARBOURFRONT_STAMPS, JURONG_LAKE_STAMPS, KAMPONG_GLAM_STAMPS, MARINA_STAMPS, ORCHARD_STAMPS, PUNGGOL_STAMPS, QUEENSTOWN_STAMPS, RAFFLES_STAMPS, SENTOSA_STAMPS, TAMPINES_STAMPS, TOA_PAYOH_STAMPS, TUAS_STAMPS, UPPER_THOMSON_STAMPS, WOODLANDS_STAMPS } from '../data/region-stamps.ts';

export { REGION_IDS, isRegionId };
export type { RegionId };

export interface RegionStamp { readonly name: string; readonly x: number; readonly z: number }
export interface RegionRoad { readonly points: readonly Position2D[] }
/** Ground spawn shared by the region game, the expedition zone and the tests. */
export interface RegionSpawn { readonly x: number; readonly z: number; readonly yaw: number }

/** Built scene handle. Every region builder returns this shape. */
export interface RegionWorld {
  scene: THREE.Scene;
  streetProps?: StreetPropSystem;
  /** Cylinders, drums, extinguishers and sacks (live-props). */
  liveProps?: LivePropVisuals;
  obstacles: Obstacle[];
  car: THREE.Object3D;
  stamps: THREE.Object3D[];
  animate(time: number): void;
  /** What the district's set pieces (district-set-pieces) want heard between two `animate` times. */
  cues?(from: number, to: number): SetPieceCue[];
  dispose(): void;
}

type MapLayer = 'under' | 'over';
/** Schematic map furniture in world coordinates, drawn under or over the roads. */
export type RegionMapShape =
  | { kind: 'rect'; x: number; z: number; width: number; depth: number; fill: string; radius?: number; layer?: MapLayer; fpsFill?: string; fpsLayer?: MapLayer }
  | { kind: 'line'; from: Position2D; to: Position2D; stroke: string; width: number; layer?: MapLayer; fpsStroke?: string; fpsLayer?: MapLayer };

/**
 * `farShore` draws the neighbour across the water (far-shore.ts); left alone, wherever there is a screen to draw it on
 * and its file has been loaded. 'wait' loads it and the district's baked ground (baked-map.ts) and waits for both, and
 * is only for a build taken a step at a time.
 */
export interface RegionBuildOptions { barricades?: boolean; farShore?: boolean | 'wait' }

export interface RegionDefinition {
  readonly id: RegionId;
  /** Full display name; `shortName` labels controls where the district is implied. */
  readonly name: string;
  readonly shortName: string;
  readonly modeName: string;
  readonly modeSubtitle: string;
  readonly className: string;
  readonly badge: string;
  readonly title: string;
  readonly subtitle: string;
  readonly mapTitle: string;
  /** "All <stampNoun>." and "Explore <exploreNoun> and collect N stamps." */
  readonly stampNoun: string;
  readonly exploreNoun: string;
  readonly cameraFar: number;
  readonly spawn: RegionSpawn;
  readonly stamps: readonly RegionStamp[];
  readonly bounds: RegionBounds;
  readonly mapRoads: readonly RegionRoad[];
  readonly mapPaper: string;
  readonly roadStroke: string;
  readonly roadWidth: number;
  readonly decor: readonly RegionMapShape[];
  /** Regions with a reviewed, source-linked learning catalog show the guide panel. */
  readonly hasGuide: boolean;
  readonly build: (options?: RegionBuildOptions) => RegionWorld;
  /** `build`, able to stop between its pieces: how a district is made while another is played (district-standby.ts). */
  readonly steps: (options?: RegionBuildOptions) => Steps<RegionWorld>;
  readonly move: (position: Position2D, dx: number, dz: number, radius: number, obstacles: readonly Obstacle[]) => Position2D;
  readonly canOccupy: (x: number, z: number, radius: number, obstacles: readonly Obstacle[]) => boolean;
}

/** The river on Marina Bay's schematic map: its centre line in short strokes, from the map's west edge to the bay. */
const MARINA_RIVER_MAP: RegionMapShape[] = (() => {
  const points = MARINA_RIVER.centre.filter(p => p[0] >= MARINA_BOUNDS.minX && p[0] <= MARINA_RIVER.mouthX + 2).filter((_, i, all) => i % 6 === 0 || i === all.length - 1);
  return points.slice(1).map((to, i): RegionMapShape => ({ kind: 'line', from: { x: points[i][0], z: points[i][1] }, to: { x: to[0], z: to[1] }, stroke: '#7db5b3', width: MARINA_RIVER.half * 2, layer: 'under', fpsStroke: '#315e65', fpsLayer: 'under' }));
})();
/** The bay's bowl on the schematic map: a rounded box the size of the water south of the Helix Bridge stairs. */
const MARINA_BOWL_MAP: RegionMapShape[] = [{ kind: 'rect', x: MARINA_BASIN.bounds.minX, z: MARINA_BASIN.chord - 4, width: MARINA_BASIN.bounds.maxX - MARINA_BASIN.bounds.minX, depth: MARINA_BASIN.bounds.maxZ - MARINA_BASIN.chord + 4, radius: 28, fill: '#7db5b3', layer: 'over', fpsFill: '#315e65', fpsLayer: 'under' }];
const chinatownMovement = createRegionMovement(CHINATOWN_BOUNDS);
const kampongGlamMovement = createRegionMovement(KAMPONG_GLAM_BOUNDS);
const jurongLakeMovement = createRegionMovement(JURONG_LAKE_BOUNDS);
const changiMovement = createRegionMovement(CHANGI_BOUNDS);
const upperThomsonMovement = createRegionMovement(UPPER_THOMSON_BOUNDS);
const punggolMovement = createRegionMovement(PUNGGOL_BOUNDS);
const harbourfrontMovement = createRegionMovement(HARBOURFRONT_BOUNDS);
const sentosaMovement = createRegionMovement(SENTOSA_BOUNDS);
const geylangMovement = createRegionMovement(GEYLANG_BOUNDS);
const tuasMovement = createRegionMovement(TUAS_BOUNDS);
const woodlandsMovement = createRegionMovement(WOODLANDS_BOUNDS);
const tampinesMovement = createRegionMovement(TAMPINES_BOUNDS);
const toaPayohMovement = createRegionMovement(TOA_PAYOH_BOUNDS);
const bukitTimahMovement = createRegionMovement(BUKIT_TIMAH_BOUNDS);
const bishanMovement = createRegionMovement(BISHAN_BOUNDS);
const orchardMovement = createRegionMovement(ORCHARD_BOUNDS);

const yishunMovement = createRegionMovement(YISHUN_BOUNDS);

const little_indiaMovement = createRegionMovement(LITTLE_INDIA_BOUNDS);
const katong_joo_chiatMovement = createRegionMovement(KATONG_JOO_CHIAT_BOUNDS);
const pulauUbinMovement = createRegionMovement(PULAU_UBIN_BOUNDS);
const botanicGardensMovement = createRegionMovement(BOTANIC_GARDENS_BOUNDS);
const definitions: Record<RegionId, Omit<RegionDefinition, 'steps'> & Partial<Pick<RegionDefinition, 'steps'>>> = {
  'botanic-gardens': {
    id: 'botanic-gardens', name: REGION_NAMES['botanic-gardens'], shortName: 'Gardens', modeName: 'Botanic Gardens 3D', modeSubtitle: 'Hills, a valley and two lakes',
    className: 'botanic-gardens-game', badge: 'BOTANIC GARDENS · GAME WORLD', title: 'Botanic Gardens · hills, valley & lakes',
    subtitle: 'Authored garden · graded ground from the Tanglin Gate to Symphony Lake', mapTitle: 'TANGLIN & CENTRAL CORES',
    stampNoun: 'garden stamps', exploreNoun: 'the Gardens', cameraFar: 1500,
    spawn: BOTANIC_GARDENS_SPAWN, stamps: BOTANIC_GARDENS_STAMPS, bounds: BOTANIC_GARDENS_BOUNDS, mapRoads: BOTANIC_GARDENS_MAP_ROADS,
    mapPaper: '#b9cba0', roadStroke: '#8f918a', roadWidth: 11,
    decor: [
      { kind: 'rect', x: 84, z: -110, width: 114, depth: 220, radius: 16, fill: '#8fae7c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      ...BOTANIC_GROVES.map((g): RegionMapShape => ({ kind: 'rect', x: g.x - g.rx, z: g.z - g.rz, width: g.rx * 2, depth: g.rz * 2, radius: Math.min(g.rx, g.rz), fill: '#9dba86', layer: 'under', fpsFill: '#46614a', fpsLayer: 'under' })),
      ...[SWAN_LAKE, SYMPHONY_LAKE].map((lake): RegionMapShape => ({ kind: 'rect', x: lake.cx - lake.rx, z: lake.cz - lake.rz, width: lake.rx * 2, depth: lake.rz * 2, radius: lake.rz, fill: '#5d8f86', layer: 'under' })),
      ...BOTANIC_GARDENS_PATHS.flatMap(path => path.points.slice(1).map((to, i): RegionMapShape => ({ kind: 'line', from: path.points[i], to, stroke: '#ded3b6', width: path.width, layer: 'under' }))),
      ...Object.values(BOTANIC_GARDENS_BUILDINGS).map((f): RegionMapShape => ({ kind: 'rect', x: f.x - f.w / 2, z: f.z - f.d / 2, width: f.w, depth: f.d, fill: '#d8cfb8', layer: 'over' })),
    ],
    hasGuide: false, build: buildBotanicGardensScene, steps: buildBotanicGardensSteps, move: botanicGardensMovement.move, canOccupy: botanicGardensMovement.canOccupy,
  },
  'pulau-ubin': {
    id: 'pulau-ubin', name: REGION_NAMES['pulau-ubin'], shortName: 'Ubin', modeName: 'Pulau Ubin 3D', modeSubtitle: 'A bumboat away',
    className: 'pulau-ubin-game', badge: 'PULAU UBIN · GAME WORLD', title: 'Pulau Ubin · village, quarries & mangroves',
    subtitle: 'Authored island · kampong lanes, Puaka Hill and a Changi bumboat crossing', mapTitle: 'VILLAGE, QUARRIES & CHEK JAWA',
    stampNoun: 'island stamps', exploreNoun: 'Pulau Ubin', cameraFar: 1500,
    spawn: PULAU_UBIN_SPAWN, stamps: PULAU_UBIN_STAMPS, bounds: PULAU_UBIN_BOUNDS, mapRoads: PULAU_UBIN_MAP_ROADS,
    mapPaper: '#4f8c93', roadStroke: '#b98a5c', roadWidth: 6,
    decor: [
      ...outlineBands(UBIN_SHORE, 4).map((b): RegionMapShape => ({ kind: 'rect', ...b, fill: '#93ab72', layer: 'under', fpsFill: '#46614a', fpsLayer: 'under' })),
      ...[UBIN_QUARRY, PEKAN_QUARRY].flatMap(ring => outlineBands(ring, 3)).map((b): RegionMapShape => ({ kind: 'rect', ...b, fill: '#b3ab98', layer: 'under' })),
      ...[UBIN_QUARRY_WATER, PEKAN_QUARRY_WATER, ...UBIN_PONDS].flatMap(ring => outlineBands(ring, 3)).map((b): RegionMapShape => ({ kind: 'rect', ...b, fill: '#4f8f88', layer: 'under' })),
      ...UBIN_LANES.filter(l => l.kind !== 'laterite').flatMap(l => l.points.slice(1).map((to, i): RegionMapShape => ({ kind: 'line', from: { x: l.points[i][0], z: l.points[i][1] }, to: { x: to[0], z: to[1] }, stroke: '#d3bd93', width: l.width, layer: 'under' }))),
      ...UBIN_DECKS.flatMap(d => d.line.slice(1).map((to, i): RegionMapShape => ({ kind: 'line', from: { x: d.line[i][0], z: d.line[i][1] }, to: { x: to[0], z: to[1] }, stroke: '#8d7253', width: d.width, layer: 'over' }))),
      ...Object.values(UBIN_PLATFORMS).map((f): RegionMapShape => ({ kind: 'rect', x: f.x - f.w / 2, z: f.z - f.d / 2, width: f.w, depth: f.d, fill: '#8d7253', layer: 'over' })),
      ...[...Object.values(UBIN_BUILDINGS), ...UBIN_HOUSES].map((f): RegionMapShape => ({ kind: 'rect', x: f.x - f.w / 2, z: f.z - f.d / 2, width: f.w, depth: f.d, fill: '#d8c7a0', layer: 'over' })),
    ],
    hasGuide: false, build: buildPulauUbinScene, move: pulauUbinMovement.move, canOccupy: pulauUbinMovement.canOccupy,
  },
  'katong-joo-chiat': {
    id: 'katong-joo-chiat', name: REGION_NAMES['katong-joo-chiat'], shortName: 'Katong', modeName: 'Katong 3D', modeSubtitle: 'Joo Chiat Road, Koon Seng Road and East Coast Road',
    className: 'katong-joo-chiat-game', badge: 'KATONG · GAME WORLD', title: 'Katong / Joo Chiat · heritage streets',
    subtitle: 'Low-poly game map · authored streets, pastel terraces, back lanes and East Coast Road', mapTitle: 'JOO CHIAT & KATONG',
    stampNoun: 'heritage stamps', exploreNoun: 'Katong / Joo Chiat', cameraFar: 1400,
    spawn: KATONG_JOO_CHIAT_SPAWN, stamps: KATONG_JOO_CHIAT_STAMPS, bounds: KATONG_JOO_CHIAT_BOUNDS, mapRoads: KATONG_JOO_CHIAT_MAP_ROADS,
    mapPaper: '#e0d9c6', roadStroke: '#999183', roadWidth: 8,
    decor: [
      { kind: 'rect', x: 200, z: -120, width: 58, depth: 66, radius: 4, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: 201, z: -28, width: 57, depth: 124, radius: 4, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: -258, z: -204, width: 90, depth: 98, radius: 4, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: 200, z: 126, width: 60, depth: 36, radius: 4, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: -194, z: 127, width: 26, depth: 77, radius: 4, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: -22, z: -82, width: 14, depth: 19, radius: 2, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: -250, z: 92, width: 42, depth: 18, fill: '#b76c5c', layer: 'over' },
      { kind: 'rect', x: -214, z: -22, width: 50, depth: 48, fill: '#bfb9a9', layer: 'over' },
      { kind: 'rect', x: -184, z: 63, width: 34, depth: 22, fill: '#d8cdb3', layer: 'over' },
      { kind: 'rect', x: -152, z: 138, width: 46, depth: 16, fill: '#e4decf', layer: 'over' },
      { kind: 'rect', x: -166, z: 180, width: 36, depth: 22, fill: '#8fa3a8', layer: 'over' },
      { kind: 'rect', x: -256, z: 150, width: 52, depth: 50, fill: '#bfb9a9', layer: 'over' },
      { kind: 'rect', x: -36, z: 128, width: 58, depth: 54, fill: '#d8cfbd', layer: 'over' },
      { kind: 'rect', x: 36, z: 164, width: 60, depth: 38, fill: '#bfb9a9', layer: 'over' },
      { kind: 'rect', x: 136, z: 160, width: 42, depth: 38, fill: '#c08a78', layer: 'over' },
      { kind: 'rect', x: 214, z: 168, width: 36, depth: 22, fill: '#d8cdb3', layer: 'over' },
      { kind: 'rect', x: 24, z: -203, width: 40, depth: 14, fill: '#c08a78', layer: 'over' },
      { kind: 'rect', x: -92, z: -198, width: 22, depth: 28, fill: '#cfd6cc', layer: 'over' },
    ],
    hasGuide: false, build: buildKatongJooChiatScene, steps: buildKatongJooChiatSteps, move: katong_joo_chiatMovement.move, canOccupy: katong_joo_chiatMovement.canOccupy,
  },
  'little-india': {
    id: 'little-india', name: REGION_NAMES['little-india'], shortName: 'Little India', modeName: 'Little India 3D', modeSubtitle: 'Market mornings and painted lanes',
    className: 'little-india-game', badge: 'LITTLE INDIA · GAME WORLD', title: 'Little India · heritage streets',
    subtitle: 'Authored, compressed neighbourhood · schematic landmarks', mapTitle: 'MARKET & LANES',
    stampNoun: 'heritage stamps', exploreNoun: 'Little India', cameraFar: 1400,
    spawn: LITTLE_INDIA_SPAWN, stamps: LITTLE_INDIA_STAMPS, bounds: LITTLE_INDIA_BOUNDS, mapRoads: LITTLE_INDIA_MAP_ROADS,
    mapPaper: '#e0d9c6', roadStroke: '#999183', roadWidth: 10,
    decor: [
      { kind: 'rect', x: -208, z: 58, width: 76, depth: 76, fill: '#d7b15b', layer: 'over' },
      { kind: 'rect', x: -168, z: -42, width: 36, depth: 24, fill: '#c4809f', layer: 'over' },
      { kind: 'rect', x: 18, z: 36, width: 42, depth: 38, fill: '#669b9c', layer: 'over' },
      { kind: 'rect', x: -96, z: -152, width: 60, depth: 56, fill: '#cbb8a0', layer: 'over' },
      { kind: 'rect', x: -86, z: 66, width: 66, depth: 56, fill: '#c3b294', layer: 'over' },
      { kind: 'rect', x: 54, z: -28, width: 56, depth: 32, fill: '#d8c98a', layer: 'over' },
      { kind: 'rect', x: 46, z: -200, width: 60, depth: 64, fill: '#b9b4a8', layer: 'over' },
      { kind: 'rect', x: 114, z: -200, width: 62, depth: 64, fill: '#b9b4a8', layer: 'over' },
      { kind: 'rect', x: -245, z: -205, width: 70, depth: 150, radius: 20, fill: '#a9bb8c', layer: 'under' },
      { kind: 'rect', x: 76, z: 48, width: 100, depth: 72, radius: 18, fill: '#a9bb8c', layer: 'under' },
    ],
    hasGuide: false, build: buildLittleIndiaScene, steps: buildLittleIndiaSteps, move: little_indiaMovement.move, canOccupy: little_indiaMovement.canOccupy,
  },
  yishun: {
    id: 'yishun', name: REGION_NAMES['yishun'], shortName: 'Yishun', modeName: 'Yishun 3D', modeSubtitle: 'Final boss of the heartlands',
    className: 'yishun-game', badge: 'YISHUN · GOOD LUCK', title: 'Yishun · final boss of the heartlands',
    subtitle: 'Authored heartland · fictional high-threat combat preset', mapTitle: 'MARKET, MRT & POND',
    stampNoun: 'heartland stamps', exploreNoun: 'Yishun', cameraFar: 1400,
    spawn: YISHUN_SPAWN, stamps: YISHUN_STAMPS, bounds: YISHUN_BOUNDS, mapRoads: YISHUN_MAP_ROADS,
    mapPaper: '#ded9c7', roadStroke: '#938e82', roadWidth: 16,
    decor: [
      { kind: 'rect', x: -119, z: -177, width: 98, depth: 64, fill: '#c0957e', layer: 'over' },
      { kind: 'rect', x: -227, z: -175, width: 66, depth: 60, fill: '#b5765e', layer: 'over' },
      { kind: 'rect', x: 31, z: 48, width: 102, depth: 116, fill: '#a2b57b', layer: 'over' },
      { kind: 'rect', x: 49, z: 77, width: 66, depth: 64, fill: '#4c8d89', layer: 'over' },
      { kind: 'line', from: { x: 23, z: -195 }, to: { x: 23, z: 195 }, stroke: '#b6b6ac', width: 5, layer: 'over' },
    ],
    hasGuide: false, build: buildYishunScene, steps: buildYishunSteps, move: yishunMovement.move, canOccupy: yishunMovement.canOccupy,
  },
  'marina-bay': {
    id: 'marina-bay', name: REGION_NAMES['marina-bay'], shortName: 'Marina', modeName: 'Marina 3D', modeSubtitle: 'Explore the waterfront circuit',
    className: 'marina-game', badge: 'MARINA BAY · GAME WORLD', title: 'Marina Bay · waterfront & gardens',
    subtitle: 'Compact landmark district · waterfront and garden routes', mapTitle: 'THE BAY & GARDENS',
    stampNoun: 'stamps collected', exploreNoun: 'the bay', cameraFar: 1400,
    spawn: MARINA_SPAWN, stamps: MARINA_STAMPS, bounds: MARINA_BOUNDS, mapRoads: MARINA_MAP_ROADS,
    mapPaper: '#d7dfc8', roadStroke: '#929f8d', roadWidth: 15*MARINA_SCALE,
    decor: ([
      // The bay's square north end. Its rounded bowl is MARINA_BOWL_MAP, in world metres.
      { kind: 'rect', x: -80, z: -90, width: 160, depth: 74, fill: '#7db5b3', layer: 'over', fpsFill: '#315e65', fpsLayer: 'under' },
      ...[-65, -15, 35].map((z): RegionMapShape => ({ kind: 'rect', x: 139, z: z - 15, width: 24, depth: 30, fill: '#eee7ce', layer: 'over' })),
      { kind: 'rect', x: 141, z: -107, width: 20, depth: 184, radius: 4, fill: '#819872', layer: 'over' },
    ] as RegionMapShape[]).map(s => s.kind === 'rect' ? {...s,x:s.x*MARINA_SCALE,z:s.z*MARINA_SCALE,width:s.width*MARINA_SCALE,depth:s.depth*MARINA_SCALE} : s).concat(MARINA_BOWL_MAP).concat(MARINA_RIVER_MAP).concat(MARINA_CAMP_DECKS.map(d=>({kind:'rect' as const,x:d.minX,z:d.minZ,width:d.maxX-d.minX,depth:d.maxZ-d.minZ,fill:'#bba17b',layer:'over' as const,fpsFill:'#c4ad83',fpsLayer:'over' as const}))),
    hasGuide: false, build: () => buildMarinaScene(), steps: () => buildMarinaSteps(), move: moveInMarina, canOccupy: canOccupyMarina,
  },
  'raffles-place': {
    id: 'raffles-place', name: REGION_NAMES['raffles-place'], shortName: 'Raffles', modeName: 'Raffles 3D', modeSubtitle: 'Explore the city core',
    className: 'raffles-game', badge: 'RAFFLES · PLACE · GAME WORLD', title: 'Raffles · the financial district',
    subtitle: 'Low-poly game map · authored skyline, square and riverfront', mapTitle: 'THE CITY & QUAYS',
    stampNoun: 'district stamps', exploreNoun: 'the square and quays', cameraFar: 800,
    spawn: RAFFLES_SPAWN, stamps: RAFFLES_STAMPS, bounds: RAFFLES_BOUNDS, mapRoads: RAFFLES_MAP_ROADS,
    mapPaper: '#dedbcf', roadStroke: '#8b938e', roadWidth: 16,
    decor: [
      // The river as the map can draw it: bands that follow the shore the ground is cut to.
      ...rafflesWaterRows({ minX: -290, maxX: 290, minZ: -168, maxZ: -80 }, 4).map((row): RegionMapShape => ({ kind: 'rect', x: row.minX, z: row.minZ, width: row.maxX - row.minX, depth: 4.2, fill: '#76a8b1', layer: 'under' })),
      { kind: 'rect', x: -42, z: -65, width: 92, depth: 78, fill: '#98ab78', layer: 'over', fpsFill: '#3d5840', fpsLayer: 'over' },
    ],
    hasGuide: true, build: buildRafflesScene, steps: buildRafflesSteps, move: moveInRaffles, canOccupy: canOccupyRaffles,
  },
  queenstown: {
    id: 'queenstown', name: REGION_NAMES['queenstown'], shortName: 'Queenstown', modeName: 'Queenstown 3D', modeSubtitle: 'Walk and drive the estate',
    className: 'queenstown-game', badge: 'QUEENSTOWN · GAME WORLD', title: 'Queenstown · the neighborhood loop',
    subtitle: 'Low-poly game map · authored heritage-inspired neighborhood', mapTitle: 'ESTATE & DISTRICTS',
    stampNoun: 'estate stamps', exploreNoun: 'the estate', cameraFar: 1400,
    spawn: QUEENSTOWN_SPAWN, stamps: QUEENSTOWN_STAMPS, bounds: QUEENSTOWN_BOUNDS, mapRoads: QUEENSTOWN_MAP_ROADS,
    mapPaper: '#d7dfc8', roadStroke: '#929f8d', roadWidth: 10,
    decor: [
      { kind: 'line', from: { x: -180, z: 22 }, to: { x: 180, z: 22 }, stroke: '#ddd5c5', width: 5, layer: 'over' },
      { kind: 'rect', x: -44, z: 12, width: 88, depth: 20, fill: '#498877', layer: 'over' },
      ...([[-73, -44], [73, -44], [-73, 64], [73, 64]] as const).map(([x, z]): RegionMapShape =>
        ({ kind: 'rect', x: x - 23, z: z - 9, width: 46, depth: 18, fill: '#eee7ce', layer: 'over' })),
      // The rail corridor (queenstown-corridor.ts).
      { kind: 'line', from: { x: -260, z: 84 }, to: { x: -214, z: 90 }, stroke: '#5d9b57', width: 5, layer: 'over' },
      { kind: 'line', from: { x: -214, z: 90 }, to: { x: -172, z: 100 }, stroke: '#5d9b57', width: 5, layer: 'over' },
      { kind: 'line', from: { x: -172, z: 100 }, to: { x: -142, z: 118 }, stroke: '#5d9b57', width: 5, layer: 'over' },
      { kind: 'line', from: { x: -142, z: 118 }, to: { x: -136, z: 146 }, stroke: '#5d9b57', width: 5, layer: 'over' },
      { kind: 'line', from: { x: -136, z: 146 }, to: { x: -130, z: 172 }, stroke: '#5d9b57', width: 5, layer: 'over' },
      { kind: 'line', from: { x: -130, z: 172 }, to: { x: -108, z: 194 }, stroke: '#5d9b57', width: 5, layer: 'over' },
      { kind: 'line', from: { x: -108, z: 194 }, to: { x: -78, z: 212 }, stroke: '#5d9b57', width: 5, layer: 'over' },
    ],
    hasGuide: true, build: buildQueenstownScene, steps: buildQueenstownSteps, move: moveInQueenstown, canOccupy: canOccupyQueenstown,
  },
  chinatown: {
    id: 'chinatown', name: REGION_NAMES['chinatown'], shortName: 'Chinatown', modeName: 'Chinatown 3D', modeSubtitle: 'Shophouse streets and temples',
    className: 'chinatown-game', badge: 'CHINATOWN · GAME WORLD', title: 'Chinatown · shophouses & temples',
    subtitle: 'Low-poly game map · authored market lanes, two bowed main roads, a hill of terraces and temple gates', mapTitle: 'LANES & TEMPLES',
    stampNoun: 'lane stamps', exploreNoun: 'the market lanes', cameraFar: 1100,
    spawn: CHINATOWN_SPAWN, stamps: CHINATOWN_STAMPS, bounds: CHINATOWN_BOUNDS, mapRoads: CHINATOWN_MAP_ROADS,
    mapPaper: '#e2d9c8', roadStroke: '#9a9188', roadWidth: 14,
    decor: [
      { kind: 'rect', x: -158, z: 49, width: 76, depth: 58, fill: '#c4b79e', layer: 'over' },
      { kind: 'rect', x: -162, z: -49, width: 84, depth: 62, fill: '#cbbfa6', layer: 'over' },
      { kind: 'rect', x: 184, z: -106, width: 62, depth: 126, radius: 22, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: 26, z: -204, width: 102, depth: 48, radius: 6, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: 175, z: 44, width: 28, depth: 42, radius: 12, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'line', from: { x: -46, z: -15 }, to: { x: 22, z: -15 }, stroke: '#b8342c', width: 7, layer: 'over' },
      { kind: 'line', from: { x: -46, z: 80 }, to: { x: 22, z: 80 }, stroke: '#b8342c', width: 7, layer: 'over' },
    ],
    hasGuide: false, build: buildChinatownScene, steps: buildChinatownSteps, move: chinatownMovement.move, canOccupy: chinatownMovement.canOccupy,
  },
  'kampong-glam': {
    id: 'kampong-glam', name: REGION_NAMES['kampong-glam'], shortName: 'Kampong Glam', modeName: 'Kampong Glam 3D', modeSubtitle: 'Mosque, shophouse streets and painted lanes',
    className: 'kampong-glam-game', badge: 'KAMPONG GLAM · GAME WORLD', title: 'Kampong Glam · mosque & lanes',
    subtitle: 'Low-poly game map · authored dome, palm mall, shophouse streets and painted lanes', mapTitle: 'MOSQUE & LANES',
    stampNoun: 'quarter stamps', exploreNoun: 'the quarter', cameraFar: 1100,
    spawn: KAMPONG_GLAM_SPAWN, stamps: KAMPONG_GLAM_STAMPS, bounds: KAMPONG_GLAM_BOUNDS, mapRoads: KAMPONG_GLAM_MAP_ROADS,
    mapPaper: '#ded7c6', roadStroke: '#98918a', roadWidth: 10,
    decor: [
      { kind: 'rect', x: -27, z: -114, width: 14, depth: 72, fill: '#efe7d6', layer: 'over' },
      { kind: 'rect', x: 33, z: -114, width: 14, depth: 72, fill: '#efe7d6', layer: 'over' },
      { kind: 'rect', x: -25, z: -7, width: 70, depth: 54, fill: '#cfa73f', layer: 'over' },
      { kind: 'rect', x: -168, z: -46, width: 84, depth: 92, radius: 6, fill: '#a7c186', layer: 'under' },
      { kind: 'rect', x: -152, z: -19, width: 52, depth: 34, fill: '#e6dcc2', layer: 'over' },
      { kind: 'rect', x: -112, z: -70, width: 20, depth: 16, fill: '#e2bd3f', layer: 'over' },
      { kind: 'rect', x: 138, z: -154, width: 36, depth: 118, radius: 8, fill: '#a7c186', layer: 'under' },
      { kind: 'rect', x: -72, z: 98, width: 54, depth: 62, radius: 16, fill: '#a7c186', layer: 'under' },
      { kind: 'rect', x: 89, z: 86, width: 62, depth: 44, fill: '#8fa3a8', layer: 'over' },
      { kind: 'rect', x: 183, z: 84, width: 44, depth: 28, fill: '#d8cfbd', layer: 'over' },
      { kind: 'rect', x: 183, z: 122, width: 44, depth: 28, fill: '#d8cfbd', layer: 'over' },
      { kind: 'rect', x: 198, z: -100, width: 28, depth: 48, fill: '#8a7460', layer: 'over' },
      { kind: 'rect', x: -225, z: -132, width: 18, depth: 32, fill: '#d9cfa8', layer: 'over' },
      { kind: 'rect', x: -225, z: 132, width: 22, depth: 30, fill: '#6f97c6', layer: 'over' },
      { kind: 'line', from: { x: 121, z: -168 }, to: { x: 118, z: -110 }, stroke: '#c9bfa6', width: 4, layer: 'over' },
      { kind: 'line', from: { x: 118, z: -110 }, to: { x: 121, z: -60 }, stroke: '#c9bfa6', width: 4, layer: 'over' },
      { kind: 'line', from: { x: 121, z: -60 }, to: { x: 116, z: -10 }, stroke: '#c9bfa6', width: 4, layer: 'over' },
      { kind: 'line', from: { x: 116, z: -10 }, to: { x: 118, z: 36 }, stroke: '#c9bfa6', width: 4, layer: 'over' },
      { kind: 'line', from: { x: 118, z: 36 }, to: { x: 114, z: 70 }, stroke: '#c9bfa6', width: 4, layer: 'over' },
      { kind: 'line', from: { x: 152, z: -10 }, to: { x: 149, z: 30 }, stroke: '#c9bfa6', width: 4, layer: 'over' },
      { kind: 'line', from: { x: 149, z: 30 }, to: { x: 151, z: 70 }, stroke: '#c9bfa6', width: 4, layer: 'over' },
    ],    hasGuide: false, build: buildKampongGlamScene, steps: buildKampongGlamSteps, move: kampongGlamMovement.move, canOccupy: kampongGlamMovement.canOccupy,
  },
  'jurong-lake': {
    id: 'jurong-lake', name: REGION_NAMES['jurong-lake'], shortName: 'Jurong', modeName: 'Jurong 3D', modeSubtitle: 'The lake, the gardens and the town',
    className: 'jurong-lake-game', badge: 'JURONG LAKE · GAME WORLD', title: 'Jurong · lake, gardens & malls',
    subtitle: 'Low-poly game map · a lake with the Chinese and Japanese Gardens on two islands, four bridges and a promenade round it, the MRT on its viaduct, Westgate and Jem by Jurong East station', mapTitle: 'LAKE & GARDENS',
    stampNoun: 'lakeside stamps', exploreNoun: 'the lake and its shore', cameraFar: 1600,
    spawn: JURONG_LAKE_SPAWN, stamps: JURONG_LAKE_STAMPS, bounds: JURONG_LAKE_BOUNDS, mapRoads: JURONG_LAKE_MAP_ROADS,
    mapPaper: '#d3ddcb', roadStroke: '#8f968c', roadWidth: 10,
    decor: [
      // The lake as a band down each row of its outline, the two garden islands, the town centre's paving, the range's
      // lawn, the viaduct and the four bridges.
      ...jurongLakeBands(JURONG_LAKE_OUTLINE, 12).map(([x, z, width, depth]) => ({ kind: 'rect' as const, x, z, width, depth, fill: '#7fb0bd', layer: 'under' as const, fpsFill: '#2f5a63', fpsLayer: 'under' as const })),
      ...JURONG_ISLANDS.flatMap(island => jurongLakeBands(island, 8).map(([x, z, width, depth]) => ({ kind: 'rect' as const, x, z, width, depth, fill: '#93ac74', layer: 'under' as const }))),
      { kind: 'rect', x: 68, z: -116, width: 132, depth: 75, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: 62, z: -20, width: 72, depth: 42, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: -12, z: 18, width: 50, depth: 88, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: -22, z: 126, width: 62, depth: 82, fill: '#9cba7f', layer: 'under' },
      { kind: 'line', from: { x: -262, z: -128 }, to: { x: 262, z: -128 }, stroke: '#b9b2a2', width: 6, layer: 'over' },
      ...JURONG_BRIDGES.filter(b => b.kind !== 'jetty').map(b => ({ kind: 'line' as const, from: b.axis === 'z' ? { x: b.at, z: b.from } : { x: b.from, z: b.at }, to: b.axis === 'z' ? { x: b.at, z: b.to } : { x: b.to, z: b.at }, stroke: '#cdc6b4', width: b.width, layer: 'over' as const })),
    ],
    hasGuide: false, build: buildJurongLakeScene, steps: buildJurongLakeSteps, move: jurongLakeMovement.move, canOccupy: jurongLakeMovement.canOccupy,
  },
  changi: {
    id: 'changi', name: REGION_NAMES['changi'], shortName: 'Changi', modeName: 'Changi 3D', modeSubtitle: 'The airport and the point',
    className: 'changi-game', badge: 'CHANGI · GAME WORLD', title: 'Changi · airport, village & coast',
    subtitle: 'Low-poly game map · Jewel\'s dome with the three terminal halls round it, the apron behind its fence, and Changi Village on its point with the ferry jetty, the creek, the boardwalk and the beach', mapTitle: 'AIRPORT & POINT',
    stampNoun: 'Changi stamps', exploreNoun: 'the airport and the point', cameraFar: 1700,
    spawn: CHANGI_SPAWN, stamps: CHANGI_STAMPS, bounds: CHANGI_BOUNDS, mapRoads: CHANGI_MAP_ROADS,
    mapPaper: '#d8ddd8', roadStroke: '#8f9691', roadWidth: 10,
    decor: [
      // The sea as a band down each row, the apron, the beach park's lawn, Jewel's dome, the three terminal halls,
      // the departure viaduct's three legs, the Skytrain and the three decks.
      ...changiWaterBands(6).map(([x, z, width, depth]) => ({ kind: 'rect' as const, x, z, width, depth, fill: '#7fb0bd', layer: 'under' as const, fpsFill: '#2f5a63', fpsLayer: 'under' as const })),
      { kind: 'rect', x: -176, z: -106, width: 376, depth: 84, fill: '#a9aba6', layer: 'under' },
      { kind: 'rect', x: 36, z: -22, width: 164, depth: 200, fill: '#a9aba6', layer: 'under' },
      { kind: 'rect', x: CHANGI_FIELD.minX, z: CHANGI_FIELD.minZ, width: CHANGI_FIELD.maxX - CHANGI_FIELD.minX, depth: CHANGI_FIELD.maxZ - CHANGI_FIELD.minZ, fill: '#9cba7f', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: CHANGI_JEWEL.x - CHANGI_JEWEL.radius, z: CHANGI_JEWEL.z - CHANGI_JEWEL.radius, width: CHANGI_JEWEL.radius * 2, depth: CHANGI_JEWEL.radius * 2, radius: CHANGI_JEWEL.radius, fill: '#9fc3ce', layer: 'over' },
      ...CHANGI_TERMINALS.map(t => ({ kind: 'rect' as const, x: t.lot.minX, z: t.lot.minZ, width: t.lot.maxX - t.lot.minX, depth: t.lot.maxZ - t.lot.minZ, fill: '#ddd8ca', layer: 'over' as const })),
      ...CHANGI_VIADUCT.legs.map(leg => leg.maxZ - leg.minZ > leg.maxX - leg.minX
        ? { kind: 'line' as const, from: { x: (leg.minX + leg.maxX) / 2, z: leg.minZ }, to: { x: (leg.minX + leg.maxX) / 2, z: leg.maxZ }, stroke: '#b9b2a2', width: 8, layer: 'over' as const }
        : { kind: 'line' as const, from: { x: leg.minX, z: (leg.minZ + leg.maxZ) / 2 }, to: { x: leg.maxX, z: (leg.minZ + leg.maxZ) / 2 }, stroke: '#b9b2a2', width: 8, layer: 'over' as const }),
      { kind: 'line', from: { x: CHANGI_SKYTRAIN.from, z: CHANGI_SKYTRAIN.z }, to: { x: CHANGI_SKYTRAIN.to, z: CHANGI_SKYTRAIN.z }, stroke: '#c0ccd2', width: 2, layer: 'over' },
      ...CHANGI_DECKS.map(b => ({ kind: 'line' as const, from: b.axis === 'z' ? { x: b.at, z: b.from } : { x: b.from, z: b.at }, to: b.axis === 'z' ? { x: b.at, z: b.to } : { x: b.to, z: b.at }, stroke: b.kind === 'jetty' ? '#cdc6b4' : '#b08a5c', width: b.width, layer: 'over' as const })),
    ],
    hasGuide: false, build: buildChangiScene, steps: buildChangiSteps, move: changiMovement.move, canOccupy: changiMovement.canOccupy,
  },
  'upper-thomson': {
    id: 'upper-thomson', name: REGION_NAMES['upper-thomson'], shortName: 'Thomson', modeName: 'Thomson 3D', modeSubtitle: 'The road and the reservoir',
    className: 'upper-thomson-game', badge: 'UPPER THOMSON · GAME WORLD', title: 'Upper Thomson · strip, estates & reservoir',
    subtitle: 'Low-poly game map · the eating strip\'s shophouses, Thomson Plaza and Shunfu Mart along Upper Thomson Road, landed houses and flats either side, and the forest\'s trails to Lower Peirce Reservoir and its boardwalk', mapTitle: 'ROAD & RESERVOIR',
    stampNoun: 'Thomson stamps', exploreNoun: 'the road and the reservoir', cameraFar: 1500,
    spawn: UPPER_THOMSON_SPAWN, stamps: UPPER_THOMSON_STAMPS, bounds: UPPER_THOMSON_BOUNDS, mapRoads: UPPER_THOMSON_MAP_ROADS,
    mapPaper: '#d5ddcd', roadStroke: '#8f968c', roadWidth: 10,
    decor: [
      // The forest as a band down each row, the reservoir and the marsh's pool over it, the neighbourhood green, the
      // plaza, the market and the two decks.
      ...upperThomsonWaterBands(UPPER_THOMSON_FOREST, 8).map(([x, z, width, depth]) => ({ kind: 'rect' as const, x, z, width, depth, fill: '#8fae7a', layer: 'under' as const, fpsFill: '#33512f', fpsLayer: 'under' as const })),
      ...[UPPER_THOMSON_LAKE, UPPER_THOMSON_MARSH_OUTLINE].flatMap(water => upperThomsonWaterBands(water, 4)).map(([x, z, width, depth]) => ({ kind: 'rect' as const, x, z, width, depth, fill: '#6f9fae', layer: 'under' as const, fpsFill: '#2f5a63', fpsLayer: 'under' as const })),
      { kind: 'rect', x: UPPER_THOMSON_FIELD.minX, z: UPPER_THOMSON_FIELD.minZ, width: UPPER_THOMSON_FIELD.maxX - UPPER_THOMSON_FIELD.minX, depth: UPPER_THOMSON_FIELD.maxZ - UPPER_THOMSON_FIELD.minZ, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      ...[UPPER_THOMSON_PLAZA, UPPER_THOMSON_HAWKER].map(lot => ({ kind: 'rect' as const, x: lot.minX, z: lot.minZ, width: lot.maxX - lot.minX, depth: lot.maxZ - lot.minZ, fill: '#c3bcab', layer: 'over' as const })),
      ...UPPER_THOMSON_DECKS.map(b => ({ kind: 'line' as const, from: b.axis === 'z' ? { x: b.at, z: b.from } : { x: b.from, z: b.at }, to: b.axis === 'z' ? { x: b.at, z: b.to } : { x: b.to, z: b.at }, stroke: '#b08a5c', width: b.width, layer: 'over' as const })),
    ],
    hasGuide: false, build: buildUpperThomsonScene, steps: buildUpperThomsonSteps, move: upperThomsonMovement.move, canOccupy: upperThomsonMovement.canOccupy,
  },
  punggol: {
    id: 'punggol', name: REGION_NAMES['punggol'], shortName: 'Punggol', modeName: 'Punggol 3D', modeSubtitle: 'The waterway, the town and the Point',
    className: 'punggol-game', badge: 'PUNGGOL · GAME WORLD', title: 'Punggol · the waterway town',
    subtitle: 'Low-poly game map · a bending waterway with seven crossings, Waterway Point, the LRT on its viaduct, precincts with roof gardens and the jetty at Punggol Point', mapTitle: 'WATERWAY & POINT',
    stampNoun: 'waterway stamps', exploreNoun: 'the waterway and the Point', cameraFar: 1600,
    spawn: PUNGGOL_SPAWN, stamps: PUNGGOL_STAMPS, bounds: PUNGGOL_BOUNDS, mapRoads: PUNGGOL_MAP_ROADS,
    mapPaper: '#d4ddd4', roadStroke: '#909790', roadWidth: 10,
    decor: [
      // The strait along the north edge, the waterway through the middle, the town centre's paving, the field, the
      // LRT's viaduct and the jetty.
      { kind: 'rect', x: -255, z: -230, width: 510, depth: 34, fill: '#6f9fae', layer: 'under', fpsFill: '#2f5a63', fpsLayer: 'under' },
      ...PUNGGOL_SHORE.slice(1).map((to, i) => ({ kind: 'line' as const, from: { x: Math.max(-255, PUNGGOL_SHORE[i][0]), z: PUNGGOL_SHORE[i][1] - 33 }, to: { x: Math.min(255, to[0]), z: to[1] - 33 }, stroke: '#6f9fae', width: 66, layer: 'under' as const })),
      ...PUNGGOL_WATERWAY.slice(1).map((to, i) => ({ kind: 'line' as const, from: { x: Math.max(-255, PUNGGOL_WATERWAY[i][0]), z: PUNGGOL_WATERWAY[i][1] }, to: { x: Math.min(255, to[0]), z: to[1] }, stroke: '#6f9fae', width: 24, layer: 'under' as const })),
      { kind: 'rect', x: -34, z: -37, width: 88, depth: 71, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: 54, z: 8, width: 54, depth: 44, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: -92, z: 70, width: 168, depth: 46, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: -84, z: 144, width: 70, depth: 42, fill: '#9fb37c', layer: 'over', fpsFill: '#3d5840', fpsLayer: 'over' },
      { kind: 'line', from: { x: 86, z: -128 }, to: { x: 86, z: 60 }, stroke: '#c9c2b0', width: 5, layer: 'over' },
      { kind: 'line', from: { x: 64, z: -226 }, to: { x: 64, z: -196 }, stroke: '#b08a5c', width: 5, layer: 'over' },
    ],
    hasGuide: false, build: buildPunggolScene, steps: buildPunggolSteps, move: punggolMovement.move, canOccupy: punggolMovement.canOccupy,
  },
  harbourfront: {
    id: 'harbourfront', name: REGION_NAMES['harbourfront'], shortName: 'HarbourFront', modeName: 'HarbourFront 3D', modeSubtitle: 'The harbour under Mount Faber',
    className: 'harbourfront-game', badge: 'HARBOURFRONT · GAME WORLD', title: 'HarbourFront · harbour, mall & wharf',
    subtitle: 'Low-poly game map · one harbour shore from Keppel Bay\'s marina past the cruise centre and VivoCity to Keppel wharf, the Sentosa Boardwalk, the cable car and Mount Faber\'s shoulder', mapTitle: 'HARBOUR & HILL',
    stampNoun: 'harbour stamps', exploreNoun: 'the harbour and the hill', cameraFar: 1700,
    spawn: HARBOURFRONT_SPAWN, stamps: HARBOURFRONT_STAMPS, bounds: HARBOURFRONT_BOUNDS, mapRoads: HARBOURFRONT_MAP_ROADS,
    mapPaper: '#d3dbd8', roadStroke: '#8e958f', roadWidth: 10,
    decor: [
      // The harbour as a band down each row, Mount Faber's shoulder, the waterfront's paving, the gateway lawn and
      // Telok Blangah green, the wharf's apron, the highway's viaduct, the cable car's line and the three decks.
      ...harbourfrontWaterBands(6).map(([x, z, width, depth]) => ({ kind: 'rect' as const, x, z, width, depth, fill: '#5f97ab', layer: 'under' as const, fpsFill: '#2f5a63', fpsLayer: 'under' as const })),
      { kind: 'rect', x: -222, z: -142, width: 70, depth: 110, fill: '#87a86a', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: -146, z: -2, width: 268, depth: 122, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: 158, z: 124, width: 97, depth: 91, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: HARBOURFRONT_FIELD.minX, z: HARBOURFRONT_FIELD.minZ, width: HARBOURFRONT_FIELD.maxX - HARBOURFRONT_FIELD.minX, depth: HARBOURFRONT_FIELD.maxZ - HARBOURFRONT_FIELD.minZ, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: HARBOURFRONT_GREEN.minX, z: HARBOURFRONT_GREEN.minZ, width: HARBOURFRONT_GREEN.maxX - HARBOURFRONT_GREEN.minX, depth: HARBOURFRONT_GREEN.maxZ - HARBOURFRONT_GREEN.minZ, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'line', from: { x: -252, z: HARBOURFRONT_VIADUCT.z }, to: { x: 252, z: HARBOURFRONT_VIADUCT.z }, stroke: '#b9b2a2', width: 8, layer: 'over' },
      { kind: 'line', from: { x: cableX(-212), z: -212 }, to: { x: cableX(212), z: 212 }, stroke: '#c0ccd2', width: 2, layer: 'over' },
      ...HARBOURFRONT_DECKS.map(b => ({ kind: 'line' as const, from: { x: b.at, z: b.from }, to: { x: b.at, z: Math.min(b.to, 214) }, stroke: b.kind === 'jetty' ? '#cdc6b4' : '#b08a5c', width: b.width, layer: 'over' as const })),
    ],
    hasGuide: false, build: buildHarbourfrontScene, steps: buildHarbourfrontSteps, move: harbourfrontMovement.move, canOccupy: harbourfrontMovement.canOccupy,
  },
  sentosa: {
    id: 'sentosa', name: REGION_NAMES['sentosa'], shortName: 'Sentosa', modeName: 'Sentosa 3D', modeSubtitle: 'Across the strait to the beaches',
    className: 'sentosa-game', badge: 'SENTOSA · GAME WORLD', title: 'Sentosa · the resort island',
    subtitle: 'Low-poly game map · the resort shore, Imbiah\'s wooded hill and cable car, Fort Siloso with its tunnel and Skywalk, three beaches and the cove', mapTitle: 'ISLAND & BEACHES',
    stampNoun: 'island stamps', exploreNoun: 'the island and its beaches', cameraFar: 1600,
    spawn: SENTOSA_SPAWN, stamps: SENTOSA_STAMPS, bounds: SENTOSA_BOUNDS, mapRoads: SENTOSA_MAP_ROADS,
    mapPaper: '#d3dcc0', roadStroke: '#93968b', roadWidth: 9,
    decor: [
      // The strait, the sand, the sea over it with the islets and the lagoon as bands down each row, the two hills and
      // the wood under everything, then the golf lawn, the buildings, the Express's line, the boardwalk and the bridge.
      ...[SENTOSA_IMBIAH_FOOT, SENTOSA_FORT_FOOT, SENTOSA_WEST_WOOD].flatMap(wood => sentosaBands(wood, 8)).map(([x, z, width, depth]) => ({ kind: 'rect' as const, x, z, width, depth, fill: '#7fa06c', layer: 'under' as const, fpsFill: '#33512f', fpsLayer: 'under' as const })),
      ...sentosaBands([...SENTOSA_SOUTH_SHORE, ...SENTOSA_SOUTH_SHORE.map(([x, z]) => [x, z - 20] as const).reverse()], 4).map(([x, z, width, depth]) => ({ kind: 'rect' as const, x, z, width, depth, fill: '#e3d6ad', layer: 'under' as const, fpsFill: '#7d7358', fpsLayer: 'under' as const })),
      ...[SENTOSA_STRAIT, SENTOSA_SEA, SENTOSA_PARK_LAGOON].flatMap(water => sentosaBands(water, 4)).map(([x, z, width, depth]) => ({ kind: 'rect' as const, x, z, width, depth, fill: '#5f9fb5', layer: 'under' as const, fpsFill: '#2f5a63', fpsLayer: 'under' as const })),
      ...SENTOSA_ISLETS.filter(i => i.z < 210).map(i => ({ kind: 'rect' as const, x: i.x - i.rx * .8, z: i.z - i.rz * .75, width: i.rx * 1.6, depth: Math.min(210 - i.z, i.rz * .75) + i.rz * .75, fill: '#e3d6ad', layer: 'under' as const, fpsFill: '#7d7358', fpsLayer: 'under' as const })),
      { kind: 'rect', x: SENTOSA_FIELD.minX, z: SENTOSA_FIELD.minZ, width: SENTOSA_FIELD.maxX - SENTOSA_FIELD.minX, depth: SENTOSA_FIELD.maxZ - SENTOSA_FIELD.minZ, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      ...SENTOSA_BLOCKS.map(b => ({ kind: 'rect' as const, x: b.lot.minX, z: b.lot.minZ, width: b.lot.maxX - b.lot.minX, depth: b.lot.maxZ - b.lot.minZ, fill: '#c3bcab', layer: 'over' as const })),
      ...SENTOSA_STREETS.filter(street => ['imbiah-road', 'fort-drive', 'garden-walk', 'siloso-promenade', 'palawan-promenade', 'waterfront-walk'].includes(street.id)).flatMap(street => street.path.slice(1).map((to, i) => ({ kind: 'line' as const, from: { x: street.path[i][0], z: street.path[i][1] }, to: { x: to[0], z: to[1] }, stroke: '#cbb48a', width: 4, layer: 'over' as const }))),
      { kind: 'line', from: { x: SENTOSA_SKYWALK.x, z: SENTOSA_SKYWALK.fromZ }, to: { x: SENTOSA_SKYWALK.x, z: SENTOSA_SKYWALK.toZ }, stroke: '#a07f58', width: 4, layer: 'over' },
      { kind: 'line', from: { x: RAIL_ROUTES.sentosa.cross, z: -208 }, to: { x: RAIL_ROUTES.sentosa.cross, z: RAIL_ROUTES.sentosa.max }, stroke: '#8d9399', width: 3, layer: 'over' },
      { kind: 'line', from: { x: 0, z: 140 }, to: { x: 0, z: 184 }, stroke: '#a07f58', width: 3, layer: 'over', fpsStroke: '#a07f58', fpsLayer: 'over' },
      { kind: 'rect', x: 101, z: -209, width: 14, depth: 22, fill: '#b08a5c', layer: 'over', fpsFill: '#9c7c57', fpsLayer: 'over' },
    ],
    hasGuide: false, build: buildSentosaScene, steps: buildSentosaSteps, move: sentosaMovement.move, canOccupy: sentosaMovement.canOccupy,
  },
  geylang: {
    id: 'geylang', name: REGION_NAMES['geylang'], shortName: 'Geylang', modeName: 'Geylang 3D', modeSubtitle: 'Geylang Road, its lorongs and Geylang Serai',
    className: 'geylang-game', badge: 'GEYLANG · GAME WORLD', title: 'Geylang · the lorongs',
    subtitle: 'Low-poly game map · authored main road, lorongs, market and riverside', mapTitle: 'LORONGS & SERAI',
    stampNoun: 'lorong stamps', exploreNoun: 'the lorongs', cameraFar: 1400,
    spawn: GEYLANG_SPAWN, stamps: GEYLANG_STAMPS, bounds: GEYLANG_BOUNDS, mapRoads: GEYLANG_MAP_ROADS,
    mapPaper: '#ded6c4', roadStroke: '#97918a', roadWidth: 9,
    decor: [
      { kind: 'rect', x: -255, z: -210, width: 34, depth: 231, fill: '#5f97a0', layer: 'under', fpsFill: '#2f5a63', fpsLayer: 'under' },
      { kind: 'rect', x: -255, z: 43, width: 44, depth: 60, fill: '#5f97a0', layer: 'under', fpsFill: '#2f5a63', fpsLayer: 'under' },
      { kind: 'rect', x: -255, z: 103, width: 62, depth: 50, fill: '#5f97a0', layer: 'under', fpsFill: '#2f5a63', fpsLayer: 'under' },
      { kind: 'rect', x: -255, z: 153, width: 84, depth: 57, fill: '#5f97a0', layer: 'under', fpsFill: '#2f5a63', fpsLayer: 'under' },
      { kind: 'rect', x: -73, z: 32, width: 34, depth: 56, fill: '#cfd6cc', layer: 'over' },
      { kind: 'rect', x: 39, z: 36, width: 34, depth: 48, fill: '#c08a78', layer: 'over' },
      { kind: 'rect', x: 162, z: -27, width: 76, depth: 44, fill: '#d3c9ae', layer: 'over' },
      { kind: 'rect', x: 164, z: -94, width: 70, depth: 30, fill: '#c9a183', layer: 'over' },
      { kind: 'rect', x: 154, z: 50, width: 42, depth: 52, fill: '#d8cfbd', layer: 'over' },
      { kind: 'rect', x: 192, z: -172, width: 48, depth: 46, fill: '#8fa3a8', layer: 'over' },
      { kind: 'rect', x: 150, z: 112, width: 53, depth: 92, radius: 6, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: 72, z: -182, width: 50, depth: 60, radius: 4, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: -46, z: 165, width: 82, depth: 39, radius: 4, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'line', from: { x: -204, z: -192 }, to: { x: 255, z: -192 }, stroke: '#b9b5aa', width: 6, layer: 'over' },
    ],
    hasGuide: false, build: buildGeylangScene, steps: buildGeylangSteps, move: geylangMovement.move, canOccupy: geylangMovement.canOccupy,
  },
  tuas: {
    id: 'tuas', name: REGION_NAMES['tuas'], shortName: 'Tuas', modeName: 'Tuas 3D', modeSubtitle: 'The port, the shipyard and the seawall',
    className: 'tuas-game', badge: 'TUAS · GAME WORLD', title: 'Tuas · the industrial west',
    subtitle: 'Low-poly game map · the checkpoint and the Second Link, a container port and a dry dock along the south shore, the tank farm and the process plant, the workshops, and Tuas Link at the end of the line', mapTitle: 'PORT & SHIPYARD',
    stampNoun: 'works stamps', exploreNoun: 'the port and the shipyard', cameraFar: 1700,
    spawn: TUAS_SPAWN, stamps: TUAS_STAMPS, bounds: TUAS_BOUNDS, mapRoads: TUAS_MAP_ROADS,
    mapPaper: '#d6d5cb', roadStroke: '#8d918d', roadWidth: 10,
    decor: [
      // The sea as a band down each row, the laydown yard, the dock's floor between its docksides, the buildings, the
      // tanks, the container blocks, the railway's viaduct, the ways out over the water and the two ships.
      ...tuasWaterBands(6).map(([x, z, width, depth]) => ({ kind: 'rect' as const, x, z, width, depth, fill: '#7fb0bd', layer: 'under' as const, fpsFill: '#2f5a63', fpsLayer: 'under' as const })),
      ...[TUAS_LAYDOWN, TUAS_LORRY_PARK].map(r => ({ kind: 'rect' as const, x: r.minX, z: r.minZ, width: r.maxX - r.minX, depth: r.maxZ - r.minZ, fill: '#c2bdb0', layer: 'under' as const })),
      ...[-1, 1].map(side => ({ kind: 'rect' as const, x: side < 0 ? TUAS_DOCK.x - TUAS_DOCK.half - TUAS_DOCK.side : TUAS_DOCK.x + TUAS_DOCK.half, z: TUAS_DOCK.minZ, width: TUAS_DOCK.side, depth: TUAS_DOCK.maxZ + TUAS_DOCK.gate - TUAS_DOCK.minZ, fill: '#a7a498', layer: 'over' as const })),
      ...TUAS_BLOCKS.map(({ lot }) => ({ kind: 'rect' as const, x: lot.minX, z: lot.minZ, width: lot.maxX - lot.minX, depth: lot.maxZ - lot.minZ, fill: '#d0cbbd', layer: 'over' as const })),
      ...TUAS_TANKS.map(([x, z, r]) => ({ kind: 'rect' as const, x: x - r, z: z - r, width: r * 2, depth: r * 2, radius: r, fill: '#dcdcd4', layer: 'over' as const })),
      ...TUAS_YARD.stacks.map(x => ({ kind: 'rect' as const, x: x - 11.2, z: TUAS_YARD.z - 6.2, width: 22.4, depth: 12.4, fill: '#b58a5a', layer: 'over' as const })),
      ...TUAS_VIADUCT_LINE.slice(1).map(([x, z], i) => ({ kind: 'line' as const, from: { x: Math.min(258, TUAS_VIADUCT_LINE[i][0]), z: TUAS_VIADUCT_LINE[i][1] }, to: { x: Math.min(258, x), z }, stroke: '#b9b2a2', width: 7, layer: 'over' as const })),
      ...TUAS_DECKS.map(b => ({ kind: 'line' as const, from: b.axis === 'z' ? { x: b.at, z: b.from } : { x: Math.max(-280, b.from), z: b.at }, to: b.axis === 'z' ? { x: b.at, z: b.to } : { x: b.to, z: b.at }, stroke: b.kind === 'bridge' ? '#a9aba6' : '#b08a5c', width: b.width, layer: 'over' as const })),
      { kind: 'rect', x: TUAS_SHIP.x - TUAS_SHIP.long / 2, z: TUAS_SHIP.z - TUAS_SHIP.wide / 2, width: TUAS_SHIP.long, depth: TUAS_SHIP.wide, radius: 6, fill: '#4d6470', layer: 'over' },
      { kind: 'rect', x: TUAS_HULL.x - TUAS_HULL.half, z: TUAS_HULL.minZ, width: TUAS_HULL.half * 2, depth: TUAS_HULL.maxZ - TUAS_HULL.minZ, radius: 5, fill: '#4d6470', layer: 'over' },
    ],
    hasGuide: false, build: buildTuasScene, steps: buildTuasSteps, move: tuasMovement.move, canOccupy: tuasMovement.canOccupy,
  },
  woodlands: {
    id: 'woodlands', name: REGION_NAMES['woodlands'], shortName: 'Woodlands', modeName: 'Woodlands 3D', modeSubtitle: 'The Causeway, the waterfront and the town',
    className: 'woodlands-game', badge: 'WOODLANDS · GAME WORLD', title: 'Woodlands · Causeway, waterfront & town',
    subtitle: 'Low-poly game map · the Johor Strait with the Causeway and Woodlands Checkpoint, Waterfront Park and its jetty, Admiralty Park, the MRT on its viaduct, Causeway Point and the Civic Centre by Woodlands station', mapTitle: 'CAUSEWAY & SHORE',
    stampNoun: 'northern stamps', exploreNoun: 'the Causeway and the shore', cameraFar: 1700,
    spawn: WOODLANDS_SPAWN, stamps: WOODLANDS_STAMPS, bounds: WOODLANDS_BOUNDS, mapRoads: WOODLANDS_MAP_ROADS,
    mapPaper: '#d6dcd2', roadStroke: '#8f958e', roadWidth: 10,
    decor: [
      // The strait as a band down each row of its two sheets, the far shore, the causeway's embankment, the pond, the
      // waterfront's and the town centre's paving, the stadium's field, the viaduct, the jetty and the boardwalk.
      ...WOODLANDS_STRAITS.flatMap(strait => woodlandsWaterBands(strait, 6).map(([x, z, width, depth]) => ({ kind: 'rect' as const, x, z, width, depth, fill: '#5c95ab', layer: 'under' as const, fpsFill: '#2f5a63', fpsLayer: 'under' as const }))),
      { kind: 'rect', x: -260, z: -225, width: 520, depth: 6, fill: '#b9b3a2', layer: 'under' },
      { kind: 'rect', x: WOODLANDS_CAUSEWAY.west, z: -220, width: WOODLANDS_CAUSEWAY.east - WOODLANDS_CAUSEWAY.west, depth: 72, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: WOODLANDS_POND.x - WOODLANDS_POND.rx + 2, z: WOODLANDS_POND.z - WOODLANDS_POND.rz + 2, width: WOODLANDS_POND.rx * 2 - 4, depth: WOODLANDS_POND.rz * 2 - 4, fill: '#5c95ab', layer: 'under', fpsFill: '#2f5a63', fpsLayer: 'under' },
      { kind: 'rect', x: -240, z: -140, width: 142, depth: 52, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: -50, z: 12, width: 152, depth: 82, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: 148, z: 38, width: 92, depth: 56, fill: '#9cba7f', layer: 'under' },
      { kind: 'rect', x: -164, z: 30, width: 92, depth: 64, fill: '#9cba7f', layer: 'under' },
      { kind: 'line', from: { x: -256, z: WOODLANDS_VIADUCT.z }, to: { x: 256, z: WOODLANDS_VIADUCT.z }, stroke: '#b9b2a2', width: 6, layer: 'over' },
      { kind: 'line', from: { x: WOODLANDS_CAUSEWAY.rail, z: -84 }, to: { x: WOODLANDS_CAUSEWAY.rail, z: -222 }, stroke: '#9aa2a4', width: 3, layer: 'over' },
      ...WOODLANDS_DECKS.map(b => ({ kind: 'line' as const, from: b.axis === 'z' ? { x: b.at, z: b.from } : { x: b.from, z: b.at }, to: b.axis === 'z' ? { x: b.at, z: b.to } : { x: b.to, z: b.at }, stroke: '#cdc6b4', width: b.width, layer: 'over' as const })),
    ],
    hasGuide: false, build: buildWoodlandsScene, steps: buildWoodlandsSteps, move: woodlandsMovement.move, canOccupy: woodlandsMovement.canOccupy,
  },
  tampines: {
    id: 'tampines', name: REGION_NAMES['tampines'], shortName: 'Tampines', modeName: 'Tampines 3D', modeSubtitle: 'Round market, community hub and malls',
    className: 'tampines-game', badge: 'TAMPINES · GAME WORLD', title: 'Tampines · the eastern town',
    subtitle: 'Low-poly game map · authored round market, integrated hub, three malls, flats round courts and the quarry lake', mapTitle: 'TOWN & QUARRY',
    stampNoun: 'town stamps', exploreNoun: 'the town centre, the park and the quarry', cameraFar: 1600,
    spawn: TAMPINES_SPAWN, stamps: TAMPINES_STAMPS, bounds: TAMPINES_BOUNDS, mapRoads: TAMPINES_MAP_ROADS,
    mapPaper: '#dbd9c9', roadStroke: '#93968d', roadWidth: 10,
    decor: [
      { kind: 'rect', x: 150, z: -202, width: 96, depth: 84, radius: 40, fill: '#5f9aac', layer: 'under', fpsFill: '#2f5a63', fpsLayer: 'under' },
      { kind: 'rect', x: -8, z: -211, width: 116, depth: 94, radius: 30, fill: '#9cba7f', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: -252, z: 111, width: 110, depth: 100, radius: 20, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: -10, z: 32, width: 198, depth: 132, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: -106, z: -66, width: 52, depth: 52, radius: 26, fill: '#c98a5c', layer: 'over' },
      { kind: 'rect', x: 26, z: -61.5, width: 58, depth: 43, radius: 20, fill: '#8fae7a', layer: 'over', fpsFill: '#3d5840', fpsLayer: 'over' },
      { kind: 'line', from: { x: -258, z: 100 }, to: { x: 258, z: 100 }, stroke: '#b6b6ac', width: 5, layer: 'over' },
    ],
    hasGuide: false, build: buildTampinesScene, steps: buildTampinesSteps, move: tampinesMovement.move, canOccupy: tampinesMovement.canOccupy,
  },
  'toa-payoh': {
    id: 'toa-payoh', name: REGION_NAMES['toa-payoh'], shortName: 'Toa Payoh', modeName: 'Toa Payoh 3D', modeSubtitle: 'The dragon, the town park and Toa Payoh Central',
    className: 'toa-payoh-game', badge: 'TOA PAYOH · GAME WORLD', title: 'Toa Payoh · the first new town',
    subtitle: 'Low-poly game map · authored balcony slabs, mosaic dragon, park lookout, the Hub over its interchange, a market, a monastery and flats round courts', mapTitle: 'TOWN & PARK',
    stampNoun: 'estate stamps', exploreNoun: 'the town centre, the estate and its park', cameraFar: 1500,
    spawn: TOA_PAYOH_SPAWN, stamps: TOA_PAYOH_STAMPS, bounds: TOA_PAYOH_BOUNDS, mapRoads: TOA_PAYOH_MAP_ROADS,
    mapPaper: '#ded8c6', roadStroke: '#95918a', roadWidth: 10,
    decor: [
      { kind: 'rect', x: -250, z: -97, width: 114, depth: 92, radius: 20, fill: '#9cba7f', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: -212, z: -206, width: 154, depth: 93, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: 138, z: -206, width: 84, depth: 76, fill: '#cfc0a2', layer: 'under' },
      { kind: 'rect', x: 134, z: 116, width: 112, depth: 86, fill: '#d8c9a0', layer: 'under' },
      { kind: 'rect', x: -206, z: -86, width: 52, depth: 40, radius: 18, fill: '#5f97ac', layer: 'over', fpsFill: '#2f5a63', fpsLayer: 'over' },
      { kind: 'rect', x: 22, z: -70, width: 56, depth: 40, fill: '#ddcda4', layer: 'over' },
      { kind: 'rect', x: 130, z: 30, width: 80, depth: 70, fill: '#9fb37c', layer: 'over', fpsFill: '#3d5840', fpsLayer: 'over' },
      { kind: 'rect', x: -240, z: 34, width: 88, depth: 54, radius: 26, fill: '#9fb37c', layer: 'over', fpsFill: '#3d5840', fpsLayer: 'over' },
      { kind: 'rect', x: -228, z: 130, width: 42, depth: 20, fill: '#5f97ac', layer: 'over', fpsFill: '#2f5a63', fpsLayer: 'over' },
      { kind: 'rect', x: -178, z: 132, width: 20, depth: 16, fill: '#5f97ac', layer: 'over', fpsFill: '#2f5a63', fpsLayer: 'over' },
      { kind: 'line', from: { x: 26, z: -50 }, to: { x: 84, z: -50 }, stroke: '#b8453a', width: 5, layer: 'over' },
    ],
    hasGuide: false, build: buildToaPayohScene, steps: buildToaPayohSteps, move: toaPayohMovement.move, canOccupy: toaPayohMovement.canOccupy,
  },
  'bukit-timah': {
    id: 'bukit-timah', name: REGION_NAMES['bukit-timah'], shortName: 'Bukit Timah', modeName: 'Bukit Timah 3D', modeSubtitle: 'The hill and the rail corridor',
    className: 'bukit-timah-game', badge: 'BUKIT TIMAH · GAME WORLD', title: 'Bukit Timah · hill, corridor & Beauty World',
    subtitle: 'Low-poly game map · Bukit Timah Hill with its summit road, forest paths and quarry lake, the Rail Corridor over its truss to the old station, and Beauty World\'s shophouses, mall and food centre at the junction', mapTitle: 'HILL & CORRIDOR',
    stampNoun: 'hill stamps', exploreNoun: 'the hill and the corridor', cameraFar: 1500,
    spawn: BUKIT_TIMAH_SPAWN, stamps: BUKIT_TIMAH_STAMPS, bounds: BUKIT_TIMAH_BOUNDS, mapRoads: BUKIT_TIMAH_MAP_ROADS,
    mapPaper: '#d8ddcc', roadStroke: '#8d938a', roadWidth: 10,
    decor: [
      // The forest as a band down each row, the quarry's lake and the canal over it, the green, the Rail Corridor's
      // line with its truss, the mall, the food centre, the plaza, the old station and the two decks.
      ...bukitTimahBands(BUKIT_TIMAH_FOREST, 8).map(([x, z, width, depth]) => ({ kind: 'rect' as const, x, z, width, depth, fill: '#7fa06c', layer: 'under' as const, fpsFill: '#33512f', fpsLayer: 'under' as const })),
      ...[BUKIT_TIMAH_QUARRY, BUKIT_TIMAH_CANAL].flatMap(water => bukitTimahBands(water, 2)).map(([x, z, width, depth]) => ({ kind: 'rect' as const, x, z, width, depth, fill: '#6f9fae', layer: 'under' as const, fpsFill: '#2f5a63', fpsLayer: 'under' as const })),
      { kind: 'rect', x: BUKIT_TIMAH_FIELD.minX, z: BUKIT_TIMAH_FIELD.minZ, width: BUKIT_TIMAH_FIELD.maxX - BUKIT_TIMAH_FIELD.minX, depth: BUKIT_TIMAH_FIELD.maxZ - BUKIT_TIMAH_FIELD.minZ, fill: '#9fb37c', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      ...BUKIT_TIMAH_STREETS.filter(street => street.id.startsWith('rail-corridor')).flatMap(street => street.path.slice(1).map((to, i) => ({ kind: 'line' as const, from: { x: Math.max(-250, Math.min(250, street.path[i][0])), z: Math.max(-206, Math.min(206, street.path[i][1])) }, to: { x: Math.max(-250, Math.min(250, to[0])), z: Math.max(-206, Math.min(206, to[1])) }, stroke: '#b3a987', width: 5, layer: 'over' as const }))),
      { kind: 'line', from: { x: BUKIT_TIMAH_TRUSS.x, z: BUKIT_TIMAH_TRUSS.northZ }, to: { x: BUKIT_TIMAH_TRUSS.x, z: BUKIT_TIMAH_TRUSS.southZ }, stroke: '#4a5754', width: BUKIT_TIMAH_TRUSS.width, layer: 'over' },
      ...[BUKIT_TIMAH_BEAUTY_WORLD, BUKIT_TIMAH_FOOD_CENTRE, BUKIT_TIMAH_PLAZA].map(lot => ({ kind: 'rect' as const, x: lot.minX, z: lot.minZ, width: lot.maxX - lot.minX, depth: lot.maxZ - lot.minZ, fill: '#c3bcab', layer: 'over' as const })),
      { kind: 'rect', x: BUKIT_TIMAH_RAILWAY_STATION.minX, z: BUKIT_TIMAH_RAILWAY_STATION.minZ, width: BUKIT_TIMAH_RAILWAY_STATION.maxX - BUKIT_TIMAH_RAILWAY_STATION.minX, depth: BUKIT_TIMAH_RAILWAY_STATION.maxZ - BUKIT_TIMAH_RAILWAY_STATION.minZ, fill: '#a56547', layer: 'over' },
      ...BUKIT_TIMAH_DECKS.map(b => { const r = bukitTimahDeckRect(b); return { kind: 'line' as const, from: { x: b.at, z: r.minZ }, to: { x: b.at, z: r.maxZ }, stroke: '#b08a5c', width: b.width, layer: 'over' as const }; }),
    ],
    hasGuide: false, build: buildBukitTimahScene, steps: buildBukitTimahSteps, move: bukitTimahMovement.move, canOccupy: bukitTimahMovement.canOccupy,
  },
  bishan: {
    id: 'bishan', name: REGION_NAMES['bishan'], shortName: 'Bishan', modeName: 'Bishan 3D', modeSubtitle: 'The river park and the town',
    className: 'bishan-game', badge: 'BISHAN · GAME WORLD', title: 'Bishan · the river park',
    subtitle: 'Low-poly game map · a river you can walk down to and wade, Junction 8, the ground-level station, a stadium and pitched-roof flats', mapTitle: 'RIVER & TOWN',
    stampNoun: 'park stamps', exploreNoun: 'the river park and the town', cameraFar: 1500,
    spawn: BISHAN_SPAWN, stamps: BISHAN_STAMPS, bounds: BISHAN_BOUNDS, mapRoads: BISHAN_MAP_ROADS,
    mapPaper: '#d7ddcd', roadStroke: '#8f958c', roadWidth: 10,
    decor: [
      { kind: 'rect', x: -255, z: -104, width: 510, depth: 114, fill: '#9cba7f', layer: 'under', fpsFill: '#3d5840', fpsLayer: 'under' },
      { kind: 'rect', x: 20, z: 30, width: 116, depth: 116, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: 34, z: 146, width: 92, depth: 36, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: 154, z: 30, width: 58, depth: 60, fill: '#c6bfae', layer: 'under' },
      { kind: 'rect', x: -246, z: 116, width: 96, depth: 60, fill: '#d8c9a0', layer: 'under' },
      { kind: 'rect', x: 34, z: -194, width: 68, depth: 48, fill: '#cfc0a2', layer: 'under' },
      { kind: 'rect', x: 158, z: 92, width: 54, depth: 70, radius: 26, fill: '#9fb37c', layer: 'over', fpsFill: '#3d5840', fpsLayer: 'over' },
      ...BISHAN_RIVER.slice(1).filter((_, i) => Math.abs(BISHAN_RIVER[i][0]) < 280 && Math.abs(BISHAN_RIVER[i + 1][0]) < 280).map((to, i) => ({ kind: 'line' as const, from: { x: Math.max(-255, BISHAN_RIVER[i + 1][0]), z: BISHAN_RIVER[i + 1][1] }, to: { x: Math.min(255, to[0]), z: to[1] }, stroke: '#5f97a0', width: 15, layer: 'over' as const })),
      { kind: 'rect', x: -210, z: -100, width: 24, depth: 24, radius: 12, fill: '#5f97a0', layer: 'over', fpsFill: '#2f5a63', fpsLayer: 'over' },
      { kind: 'rect', x: 44, z: 154, width: 44, depth: 16, fill: '#5f97ac', layer: 'over', fpsFill: '#2f5a63', fpsLayer: 'over' },
      { kind: 'rect', x: 96, z: 154, width: 20, depth: 14, fill: '#5f97ac', layer: 'over', fpsFill: '#2f5a63', fpsLayer: 'over' },
    ],
    hasGuide: false, build: buildBishanScene, steps: buildBishanSteps, move: bishanMovement.move, canOccupy: bishanMovement.canOccupy,
  },
  orchard: {
    id: 'orchard', name: REGION_NAMES['orchard'], shortName: 'Orchard', modeName: 'Orchard 3D', modeSubtitle: 'Walk the shopping belt',
    className: 'orchard-game', badge: 'ORCHARD ROAD · GAME WORLD', title: 'Orchard · the shopping belt',
    subtitle: 'Low-poly game map · a bent boulevard, malls and a peranakan lane', mapTitle: 'BOULEVARD & MALLS',
    stampNoun: 'boulevard stamps', exploreNoun: 'the shopping belt', cameraFar: 1400,
    spawn: ORCHARD_SPAWN, stamps: ORCHARD_STAMPS, bounds: ORCHARD_BOUNDS, mapRoads: ORCHARD_MAP_ROADS,
    mapPaper: '#ded9cc', roadStroke: '#95918a', roadWidth: 16,
    decor: [
      { kind: 'rect', x: 184, z: -126, width: 72, depth: 122, fill: '#9fb37c', layer: 'over', fpsFill: '#3d5840', fpsLayer: 'over' },
      { kind: 'rect', x: -148, z: 26, width: 66, depth: 78, fill: '#b9c8d2', layer: 'over' },
      { kind: 'rect', x: -34, z: 27, width: 68, depth: 76, fill: '#658ba4', layer: 'over' },
      { kind: 'rect', x: -150, z: -107, width: 70, depth: 74, fill: '#d8cdb2', layer: 'over' },
      { kind: 'rect', x: 77, z: 25, width: 80, depth: 80, fill: '#9d655a', layer: 'over' },
      { kind: 'rect', x: -37, z: -111, width: 74, depth: 82, fill: '#c6bfae', layer: 'over' },
    ],
    hasGuide: false, build: buildOrchardScene, steps: buildOrchardSteps, move: orchardMovement.move, canOccupy: orchardMovement.canOccupy,
  },
};

function* whole(build: () => RegionWorld): Steps<RegionWorld> { return build(); }
// Every district is built with its set pieces, whatever mode builds it.
for (const id of REGION_IDS) {
  const authored = definitions[id] as RegionDefinition, { bounds } = authored, sections = definitions[id].steps;
  bounds.ways = waysOut(id);
  const steps = function* (options?: RegionBuildOptions): Steps<RegionWorld> {
    if (options?.farShore === 'wait') { void loadFarShore(id); void loadBakedMap(id); while (!bakedMapSettled(id)) yield 'frame'; }
    noteMapSource(id);
    let world: RegionWorld = yield* sections ? sections() : whole(authored.build); markDistrict(world.scene, id); yield 'scenery';
    world = yield* groundCoverSteps(world, bounds); yield 'ground cover';
    world = yield* surfaceOwnershipSteps(world); yield 'surface ownership';
    world = yield* passageSteps(id, world, bounds); yield 'passages';
    world = withStreetProps(world, authored); yield 'street props';
    world = yield* streetFixtureSteps(world, authored); yield 'street fixtures';
    world = withSetPieces(id, world); yield 'set pieces';
    world = withDistrictBoundaries(id, world, bounds, options?.barricades); yield 'boundaries';
    world = yield* waterBedSteps(world); yield 'water beds'; world = yield* bedLightSteps(world); world = withAnimals(world, authored); yield 'animals';
    world = withRoofDetail(world); yield 'roof detail';
    if (options?.farShore ?? typeof document !== 'undefined') { world = yield* farShoreSteps(id, world, options?.farShore === 'wait'); yield 'far shore'; }
    return withLiveProps(id, world);
  };
  definitions[id] = { ...authored, steps, build: options => takeAllSteps(steps(options)) };
}

export const REGIONS: readonly RegionDefinition[] = REGION_IDS.map(id => definitions[id] as RegionDefinition);

export function getRegion(id: RegionId): RegionDefinition {
  const region = definitions[id] as RegionDefinition | undefined;
  if (!region) throw new Error(`Unknown region: ${String(id)}`);
  return region;
}

/** Progress copy shared by the region game and its accessible description. */
export function regionObjective(region: RegionDefinition, collected: number) {
  return collected === region.stamps.length
    ? `All ${region.stampNoun}. Shiok! Keep exploring or reset to play again.`
    : `Find the orange rings · Explore ${region.exploreNoun} and collect ${region.stamps.length} stamps.`;
}

export const regionResetLabel = (region: RegionDefinition) =>
  `Reset ${region.shortName} ${region.id === 'marina-bay' ? 'adventure' : 'progress'} (clears stamps and conversation)`;
