import { marinaPoint } from './marina-layout.ts';
import type { VehicleKind } from './vehicle-rules';
import type { WayOut } from './region-collision';
import { isRegionId, type RegionId } from './region-ids.ts';

/** Connected authored districts. Coordinates are local game metres, not GPS. */
export type WorldZoneId = RegionId;
export interface ZonePosition { readonly x: number; readonly z: number }
/** Ground position and first-person orientation; eye height belongs to the engine. */
/** `y` is where the feet are, for a start that is not on the ground: a station's platform. */
export interface ZoneSpawn extends ZonePosition { readonly yaw: number; readonly pitch: number; readonly y?: number }
export interface WorldZone {
  readonly id: WorldZoneId;
  readonly name: string;
  readonly description: string;
  readonly spawn: ZoneSpawn;
  readonly risk: 'low' | 'medium' | 'high';
  readonly lootTier: 1 | 2 | 3;
  readonly botCount: number;
  readonly composition: 'assault' | 'mixed';
  readonly encounterSpawns: readonly ZonePosition[];
}
export interface WorldGateway {
  readonly id: string;
  readonly from: WorldZoneId;
  readonly to: WorldZoneId;
  readonly name: string;
  readonly position: ZonePosition;
  readonly radius: number;
  readonly arrival: ZoneSpawn;
  /** A ferry uses the same protected on-foot transition, with a boarding action. */
  readonly kind?: 'ferry';
  /** Orient marker posts across the landing rather than along its approach. */
  readonly markerYaw?: number;
  /** Opt-in only: unsupported links remain pedestrian crossings. */
  readonly vehicles?: readonly VehicleKind[];
  /** A physical boundary, crossed by outward movement through its width. */
  readonly border?: { readonly axis: 'x' | 'z'; readonly direction: 1 | -1; readonly halfWidth: number; /** How high the ground stands there, where that is not zero. */ readonly level?: number };
}
export interface WorldTransition {
  readonly gatewayId: string;
  readonly from: WorldZoneId;
  readonly to: WorldZoneId;
  readonly spawn: ZoneSpawn;
}

// Keep these defaults aligned with the authored scene spawns. Collision tests
// build the actual scenes so later geometry changes cannot silently block travel.
export const WORLD_ZONES: readonly WorldZone[] = [
  { id: 'marina-bay', name: 'Marina Bay', description: 'Waterfront approaches and garden roads.', spawn: marinaPoint({ x: -44, z: 67, yaw: -0.82, pitch: 0 }),
    risk: 'medium', lootTier: 2, botCount: 4, composition: 'mixed', encounterSpawns: [{ x: -70, z: 65 }, { x: -20, z: 65 }, { x: 25, z: 65 }, { x: -103, z: 10 }, { x: 103, z: 92 }, { x: 0, z: 94 }].map(marinaPoint) },
  { id: 'raffles-place', name: 'Raffles Place', description: 'Contested CBD: heavy patrols guard the highest-tier supplies.', spawn: { x: 0, z: 52, yaw: 0, pitch: 0 },
    risk: 'high', lootTier: 3, botCount: 6, composition: 'mixed', encounterSpawns: [{ x: -75, z: 45 }, { x: 80, z: 45 }, { x: -164, z: 27 }, { x: 161, z: 30 }, { x: 0, z: -100 }, { x: 0, z: 135 }] },
  { id: 'queenstown', name: 'Queenstown', description: 'Residential courtyards, lighter patrols and starter supplies.', spawn: { x: -18, z: 83, yaw: -0.35, pitch: 0 },
    risk: 'low', lootTier: 1, botCount: 3, composition: 'assault', encounterSpawns: [{ x: -15, z: 116 }, { x: 140, z: 116 }, { x: -140, z: 116 }, { x: 140, z: 22 }, { x: -140, z: 22 }, { x: -15, z: 165 }] },
  { id: 'chinatown', name: 'Chinatown', description: 'Tight market lanes and temple forecourts; mid-tier supplies, close quarters.', spawn: { x: -55, z: 80, yaw: -Math.PI / 2, pitch: 0 },
    risk: 'medium', lootTier: 2, botCount: 4, composition: 'mixed', encounterSpawns: [{ x: 0, z: 80 }, { x: -15, z: -15 }, { x: -120, z: 14 }, { x: 58, z: 146 }, { x: -124, z: 78 }, { x: 188, z: 66 }] },
  { id: 'kampong-glam', name: 'Kampong Glam', description: 'A palm mall up to the mosque, with shophouse streets and narrow painted lanes either side of it.', spawn: { x: 10, z: -85, yaw: Math.PI, pitch: 0 },
    risk: 'low', lootTier: 1, botCount: 3, composition: 'assault', encounterSpawns: [{ x: 10, z: -14 }, { x: 10, z: -75 }, { x: 120.6, z: -62 }, { x: 78, z: -66 }, { x: -126, z: -33 }, { x: 120, z: 150 }, { x: -56.4, z: -52 }, { x: 154, z: -89 }] },
  { id: 'jurong-lake', name: 'Jurong Lake', description: 'Two garden islands in a lake with four bridges to them and a promenade all the way round; the malls round the station are dense, the shore and the grassland are open.', spawn: { x: 16, z: -30, yaw: Math.PI / 2, pitch: 0 },
    risk: 'medium', lootTier: 2, botCount: 4, composition: 'mixed', encounterSpawns: [{ x: -100, z: -42 }, { x: -96, z: 51 }, { x: -13, z: 64 }, { x: 134, z: -70 }, { x: 14, z: 47.5 }, { x: -194, z: 64 }, { x: 98, z: 20.5 }, { x: -129, z: 183 }] },
  { id: 'changi', name: 'Changi', description: 'Long sightlines on the apron and the beach; tight terraces and galleries under Jewel\'s dome, the terminal halls and the village on the point are dense.', spawn: { x: -36, z: 74, yaw: Math.PI / 2, pitch: 0 },
    risk: 'high', lootTier: 3, botCount: 5, composition: 'mixed', encounterSpawns: [{ x: -36, z: 74 }, { x: -76, z: -15 }, { x: -88, z: -158 }, { x: -6, z: -192 }, { x: 76, z: -170 }, { x: 116, z: 80 }, { x: 50, z: 148 }, { x: -222, z: -36 }, { x: -56, z: 176 }] },
  { id: 'upper-thomson', name: 'Upper Thomson', description: 'An eating strip of shophouses, a mall and a market along the road, landed houses behind them and the reservoir forest to the west; the shops and the mall are dense, the trails and the boardwalk are long and thin.', spawn: { x: 4.4, z: -47, yaw: 0, pitch: 0 },
    risk: 'low', lootTier: 1, botCount: 3, composition: 'assault', encounterSpawns: [{ x: -6, z: -47 }, { x: 5.6, z: -12 }, { x: 46, z: -40 }, { x: 100, z: -14 }, { x: 100, z: 46 }, { x: -136, z: 36.4 }, { x: -174, z: -112 }, { x: -113, z: -193 }, { x: 120, z: 140 }] },
  { id: 'punggol', name: 'Punggol', description: 'A waterway through the middle with seven ways over it; the town centre on its south bank is dense, the shore along the strait is open.', spawn: { x: 10, z: -33, yaw: 0, pitch: 0 },
    risk: 'medium', lootTier: 2, botCount: 4, composition: 'mixed', encounterSpawns: [{ x: 10, z: 1 }, { x: 66, z: 26 }, { x: -70, z: 93 }, { x: -191.5, z: -80 }, { x: 64, z: -186 }, { x: 206, z: -158.5 }, { x: -186, z: 8 }, { x: 170, z: 150 }] },
  { id: 'harbourfront', name: 'HarbourFront', description: 'One curved harbour shore from Keppel Bay to the wharf; the mall, the cruise centre and the container yard are dense, the promenades, the boardwalk and the gateway lawn are open.', spawn: { x: 86, z: 121, yaw: Math.PI, pitch: 0 },
    risk: 'high', lootTier: 3, botCount: 5, composition: 'mixed', encounterSpawns: [{ x: 86, z: 121 }, { x: 56, z: 56 }, { x: -45, z: 74 }, { x: -185, z: -24 }, { x: 176, z: 30 }, { x: 109, z: 165 }, { x: 18, z: -70 }, { x: 180, z: 140 }] },
  { id: 'sentosa', name: 'Sentosa', description: 'A resort shore, a wooded hill, a fort and three beaches; the plaza, the stations and the fort are close, the beaches and the golf lawn are open, and the hill looks over all of it.', spawn: { x: 104, z: -179, yaw: Math.PI, pitch: 0 },
    risk: 'high', lootTier: 3, botCount: 5, composition: 'mixed', encounterSpawns: [{ x: 24, z: -160 }, { x: 36, z: -30 }, { x: -48, z: -20 }, { x: -204, z: -110 }, { x: -146, z: 134 }, { x: 6, z: 131 }, { x: 118, z: 143 }, { x: 222, z: 81 }] },
  { id: 'geylang', name: 'Geylang', description: 'Close-set lorongs and five-foot ways off one bowed main road; short sightlines everywhere except along the river and the big roads.', spawn: { x: -52, z: 16.5, yaw: -Math.PI / 2, pitch: 0 },
    risk: 'medium', lootTier: 2, botCount: 4, composition: 'mixed', encounterSpawns: [{ x: -52, z: 16.5 }, { x: -107, z: -50 }, { x: 200, z: -43 }, { x: 56, z: 28 }, { x: -197, z: 96.5 }, { x: 97, z: -150 }] },
  { id: 'tuas', name: 'Tuas', description: 'Yards between long sheds: cover comes in stacks, racks and hulls, with open lanes the lorries use between them.', spawn: { x: -53, z: -80, yaw: Math.PI, pitch: 0 },
    risk: 'high', lootTier: 3, botCount: 5, composition: 'mixed', encounterSpawns: [{ x: -107, z: -110 }, { x: -130, z: -31.6 }, { x: 60, z: -144 }, { x: 23, z: -60 }, { x: -58, z: 150 }, { x: 165, z: 76 }] },
  { id: 'woodlands', name: 'Woodlands', description: 'The checkpoint\'s lanes and the town centre round the station are dense; the Causeway, the jetty and the waterfront\'s lawns are long and open, and the precincts behind them have void decks to move through.', spawn: { x: 16, z: -148, yaw: 0, pitch: 0 },
    risk: 'medium', lootTier: 2, botCount: 4, composition: 'mixed', encounterSpawns: [{ x: -161, z: -108 }, { x: 16, z: -186 }, { x: -60, z: -155 }, { x: 14, z: 40 }, { x: 60, z: 60 }, { x: -125, z: -2 }, { x: 176, z: -129 }, { x: 190, z: 66 }] },
  { id: 'tampines', name: 'Tampines', description: 'A town of flats round courts, with the round market, the community hub and three malls as hard cover; the quarry lake and the Eco Green have little.', spawn: { x: -30, z: 2, yaw: Math.PI / 2, pitch: 0 },
    risk: 'medium', lootTier: 2, botCount: 4, composition: 'mixed', encounterSpawns: [{ x: -80, z: -10 }, { x: 55, z: 8 }, { x: 100, z: 74 }, { x: -190, z: -27 }, { x: 196, z: -27 }, { x: 40, z: -145 }] },
  { id: 'toa-payoh', name: 'Toa Payoh', description: 'Void decks, covered walks and shop rows give cover through the flats and Toa Payoh Central; the town park, the stadium and the school field are the open crossings.', spawn: { x: 50, z: -2, yaw: Math.PI / 2, pitch: 0 },
    risk: 'low', lootTier: 1, botCount: 3, composition: 'assault', encounterSpawns: [{ x: 50, z: -36 }, { x: -180, z: -9 }, { x: -116, z: -153.5 }, { x: 178, z: -151 }, { x: 82, z: 84 }, { x: 176, z: 139 }] },
  { id: 'bukit-timah', name: 'Bukit Timah', description: 'The hill overlooks everything; Beauty World\'s shops and food centre are dense; the Rail Corridor runs to the truss and the old station.', spawn: { x: -31, z: 72, yaw: -.48, pitch: 0 },
    risk: 'medium', lootTier: 2, botCount: 4, composition: 'mixed', encounterSpawns: [{ x: -101, z: 34 }, { x: 5, z: 18 }, { x: 116, z: 160 }, { x: -36, z: -90 }, { x: 57, z: -116 }, { x: 190, z: -71 }] },
  { id: 'bishan', name: 'Bishan', description: 'The park is a long open crossing with a river you can wade; the flats north of it and the town centre south of it are dense.', spawn: { x: -60, z: -74, yaw: -Math.PI / 2, pitch: 0 },
    risk: 'low', lootTier: 1, botCount: 3, composition: 'assault', encounterSpawns: [{ x: 24, z: -97 }, { x: -45, z: -60 }, { x: -150, z: -84 }, { x: 75, z: 92 }, { x: -60, z: 46 }, { x: 172, z: 62 }, { x: -200, z: 40 }, { x: 204, z: -152 }] },
  { id: 'orchard', name: 'Orchard Road', description: 'A boulevard that turns twice between the malls, with a quieter street behind each side.', spawn: { x: 30, z: 5, yaw: Math.PI / 2, pitch: 0 },
    risk: 'medium', lootTier: 2, botCount: 4, composition: 'mixed', encounterSpawns: [{ x: -8, z: -5 }, { x: -115, z: 18 }, { x: -24, z: -22 }, { x: 117, z: 20 }, { x: 206, z: -60 }, { x: -168, z: -4 }, { x: 20, z: 164 }, { x: 20, z: -144 }] },
  { id: 'yishun', name: 'Yishun', description: 'Final boss of the heartlands. Fictional high-threat combat: hot patrols, elite supplies, and kopi that refuses to go cold.', spawn: { x: 0, z: 70, yaw: 0, pitch: 0 },
    risk: 'high', lootTier: 3, botCount: 8, composition: 'mixed', encounterSpawns: [{ x: -194, z: -145 }, { x: -70, z: -70 }, { x: 30, z: -88 }, { x: -194, z: -30 }, { x: 82, z: 65 }, { x: -70, z: 60 }, { x: 206, z: 52 }, { x: 82, z: 151 }] },
  { id: 'little-india', name: 'Little India', description: 'Market mornings and painted lanes. Shophouse rows down a bent Serangoon Road, with back lanes behind them.', spawn: { x: -101, z: 70, yaw: 0, pitch: 0 },
    risk: 'medium', lootTier: 2, botCount: 4, composition: 'mixed', encounterSpawns: [{ x: -170, z: 96 }, { x: -170, z: 148 }, { x: -141, z: -7 }, { x: -44, z: 55 }, { x: -22, z: -124 }, { x: -36, z: -124 }, { x: -177, z: -66 }, { x: 82, z: 10 }, { x: -53, z: 94 }, { x: 150, z: 112 }, { x: 110, z: -131 }, { x: -214, z: -112 }] },
  { id: 'katong-joo-chiat', name: 'Katong / Joo Chiat', description: 'Terrace streets and five-foot ways with a back lane behind every row; short sightlines everywhere except down Joo Chiat Road and East Coast Road.', spawn: { x: -38, z: -53, yaw: -Math.PI / 2, pitch: 0 },
    risk: 'low', lootTier: 1, botCount: 3, composition: 'assault', encounterSpawns: [{ x: -38, z: -53 }, { x: 41, z: -84 }, { x: -189, z: 2 }, { x: -23, z: 109 }, { x: 222, z: -70 }, { x: -129, z: 130 }, { x: 0, z: -17 }, { x: 119, z: -84 }, { x: -7, z: 155 }, { x: -54, z: -188 }] },
  { id: 'pulau-ubin', name: 'Pulau Ubin', description: 'A village street, kampong lanes, two quarries under Puaka Hill and boardwalks over the mangroves. Reach the island on foot via the Changi Point bumboat crossing; the return boat leaves from the village jetty.', spawn: { x: 0, z: 146, yaw: 0, pitch: 0 },
    risk: 'medium', lootTier: 2, botCount: 4, composition: 'mixed', encounterSpawns: [{x:0,z:140},{x:-18,z:20},{x:-90,z:-121},{x:52,z:-150},{x:190,z:-88},{x:205,z:22},{x:158,z:72},{x:72,z:149}] },
  { id: 'botanic-gardens', name: 'Botanic Gardens', description: 'Two hills, Palm Valley and the Rain Forest between the Tanglin Gate and Symphony Lake. Three ways north: over the Orchid hill, down the open valley, or under the trees.', spawn: { x: 56, z: 244, yaw: 0, pitch: 0 },
    risk: 'low', lootTier: 1, botCount: 4, composition: 'mixed', encounterSpawns: [{x:0,z:180},{x:6,z:98},{x:-152,z:78},{x:12,z:16},{x:-134,z:-34},{x:10,z:-80},{x:140,z:0},{x:-12,z:-178},{x:150,z:-196},{x:-100,z:238}] },
];

// These connections compress travel between districts. They do not claim that
// their scene coordinate systems line up or represent a continuous street map.
// Explicit checkpoint arrivals face inwards, twelve metres past the return point.
// The physical boardwalk instead maps movement across paired boundary planes.
export const WORLD_GATEWAYS: readonly WorldGateway[] = [
  { id: 'orchard-to-botanic-gardens', from: 'orchard', to: 'botanic-gardens', name: 'Road to the Botanic Gardens', position: { x: -257, z: -56 }, radius: 4, arrival: { x: 211.85, z: 168, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'botanic-gardens-to-orchard', from: 'botanic-gardens', to: 'orchard', name: 'Road to Orchard Road', position: { x: 212, z: 168 }, radius: 4, arrival: { x: -256.85, z: -56, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'bukit-timah-to-botanic-gardens', from: 'bukit-timah', to: 'botanic-gardens', name: 'Road to the Botanic Gardens', position: { x: 68, z: 207 }, radius: 4, arrival: { x: 80, z: -261.85, yaw: Math.PI, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: 1, halfWidth: 6.5 } },
  { id: 'botanic-gardens-to-bukit-timah', from: 'botanic-gardens', to: 'bukit-timah', name: 'Road to Bukit Timah', position: { x: 80, z: -262 }, radius: 4, arrival: { x: 68, z: 206.85, yaw: 0, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: -1, halfWidth: 6.5 } },
  { id: 'changi-to-pulau-ubin', from: 'changi', to: 'pulau-ubin', name: 'Changi Point bumboat to Pulau Ubin', kind: 'ferry', markerYaw: 0, position: { x: -14, z: -216 }, radius: 4, arrival: { x: 0, z: 193, yaw: 0, pitch: 0 } },
  { id: 'pulau-ubin-to-changi', from: 'pulau-ubin', to: 'changi', name: 'Ubin village bumboat to Changi', kind: 'ferry', position: { x: 0, z: 205 }, radius: 4, arrival: { x: -14, z: -206, yaw: Math.PI, pitch: 0 } },
  { id: 'little-india-to-kampong-glam', from: 'little-india', to: 'kampong-glam', name: 'Road to Kampong Glam', position: { x: 242, z: 174 }, radius: 4, arrival: { x: -226.85, z: 118, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'kampong-glam-to-little-india', from: 'kampong-glam', to: 'little-india', name: 'Road to Little India', position: { x: -227, z: 118 }, radius: 4, arrival: { x: 241.85, z: 174, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'little-india-to-orchard', from: 'little-india', to: 'orchard', name: 'Road to Orchard Road', position: { x: -242, z: 178 }, radius: 4, arrival: { x: 256.85, z: 124, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'orchard-to-little-india', from: 'orchard', to: 'little-india', name: 'Road to Little India', position: { x: 257, z: 124 }, radius: 4, arrival: { x: -241.85, z: 178, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'katong-joo-chiat-to-geylang', from: 'katong-joo-chiat', to: 'geylang', name: 'Road to Geylang', position: { x: -51.2, z: -207 }, radius: 4, arrival: { x: 204, z: 206.85, yaw: 0, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: -1, halfWidth: 6 } },
  { id: 'geylang-to-katong-joo-chiat', from: 'geylang', to: 'katong-joo-chiat', name: 'Road to Katong', position: { x: 204, z: 207 }, radius: 4, arrival: { x: -51.2, z: -206.85, yaw: Math.PI, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: 1, halfWidth: 6 } },
  { id: 'katong-joo-chiat-to-changi', from: 'katong-joo-chiat', to: 'changi', name: 'Road to Changi', position: { x: 262, z: 103 }, radius: 4, arrival: { x: -256.85, z: 190, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'changi-to-katong-joo-chiat', from: 'changi', to: 'katong-joo-chiat', name: 'Road to Katong', position: { x: -257, z: 190 }, radius: 4, arrival: { x: 261.85, z: 103, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'upper-thomson-to-yishun', from: 'upper-thomson', to: 'yishun', name: 'Road to Yishun', position: { x: 50, z: -217 }, radius: 4, arrival: { x: 0, z: 216.85, yaw: 0, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: -1, halfWidth: 7 } },
  { id: 'yishun-to-upper-thomson', from: 'yishun', to: 'upper-thomson', name: 'Road to Upper Thomson', position: { x: 0, z: 217 }, radius: 4, arrival: { x: 50, z: -216.85, yaw: Math.PI, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: 1, halfWidth: 7 } },
  { id: 'woodlands-to-yishun', from: 'woodlands', to: 'yishun', name: 'Road to Yishun', position: { x: 257, z: -21 }, radius: 4, arrival: { x: -256.85, z: 30, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'yishun-to-woodlands', from: 'yishun', to: 'woodlands', name: 'Road to Woodlands', position: { x: -257, z: 30 }, radius: 4, arrival: { x: 256.85, z: -21, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'marina-to-raffles', from: 'marina-bay', to: 'raffles-place', name: 'Road to Raffles Place', position: { x: -199.8, z: 131.4 }, radius: 4, arrival: { x: 286.85, z: 200, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'raffles-to-marina', from: 'raffles-place', to: 'marina-bay', name: 'Road to Marina Bay', position: { x: 287, z: 200 }, radius: 4, arrival: { x: -199.65, z: 131.4, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'raffles-to-queenstown', from: 'raffles-place', to: 'queenstown', name: 'Road to Queenstown', position: { x: -287, z: 45 }, radius: 4, arrival: { x: 256.85, z: 90, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'queenstown-to-raffles', from: 'queenstown', to: 'raffles-place', name: 'Road to Raffles Place', position: { x: 257, z: 90 }, radius: 4, arrival: { x: -286.85, z: 45, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'raffles-to-chinatown', from: 'raffles-place', to: 'chinatown', name: 'Road to Chinatown', position: { x: 0, z: 262 }, radius: 4, arrival: { x: 140, z: -206.85, yaw: Math.PI, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: 1, halfWidth: 7 } },
  { id: 'chinatown-to-raffles', from: 'chinatown', to: 'raffles-place', name: 'Road to Raffles Place', position: { x: 140, z: -207 }, radius: 4, arrival: { x: 0, z: 261.85, yaw: 0, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: -1, halfWidth: 7 } },
  { id: 'chinatown-to-kampong-glam', from: 'chinatown', to: 'kampong-glam', name: 'Road to Kampong Glam', position: { x: 158, z: 207 }, radius: 4, arrival: { x: -30, z: -196.85, yaw: Math.PI, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: 1, halfWidth: 7 } },
  { id: 'kampong-glam-to-chinatown', from: 'kampong-glam', to: 'chinatown', name: 'Road to Chinatown', position: { x: -30, z: -197 }, radius: 4, arrival: { x: 158, z: 206.85, yaw: 0, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: -1, halfWidth: 7 } },
  { id: 'queenstown-to-jurong-lake', from: 'queenstown', to: 'jurong-lake', name: 'Road to Jurong Lake', position: { x: -257, z: -184 }, radius: 4, arrival: { x: 266.85, z: 16, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7, level: 9.6 } },
  { id: 'jurong-lake-to-queenstown', from: 'jurong-lake', to: 'queenstown', name: 'Road to Queenstown', position: { x: 267, z: 16 }, radius: 4, arrival: { x: -256.85, z: -184, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'chinatown-to-orchard', from: 'chinatown', to: 'orchard', name: 'Road to Orchard Road', position: { x: -152, z: -207 }, radius: 4, arrival: { x: 228, z: 201.85, yaw: 0, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: -1, halfWidth: 7 } },
  { id: 'orchard-to-chinatown', from: 'orchard', to: 'chinatown', name: 'Road to Chinatown', position: { x: 228, z: 202 }, radius: 4, arrival: { x: -152, z: -206.85, yaw: Math.PI, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: 1, halfWidth: 7 } },
  { id: 'upper-thomson-to-punggol', from: 'upper-thomson', to: 'punggol', name: 'Road to Punggol', position: { x: 257, z: -107 }, radius: 4, arrival: { x: -251.85, z: 137, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'punggol-to-upper-thomson', from: 'punggol', to: 'upper-thomson', name: 'Road to Upper Thomson', position: { x: -252, z: 137 }, radius: 4, arrival: { x: 256.85, z: -107, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'punggol-to-changi', from: 'punggol', to: 'changi', name: 'Road to Changi', position: { x: 252, z: 38 }, radius: 4, arrival: { x: -256.85, z: -152, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'changi-to-punggol', from: 'changi', to: 'punggol', name: 'Road to Punggol', position: { x: -257, z: -152 }, radius: 4, arrival: { x: 251.85, z: 38, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'queenstown-to-harbourfront', from: 'queenstown', to: 'harbourfront', name: 'Road to HarbourFront', position: { x: -48, z: 209 }, radius: 4, arrival: { x: -17, z: -211.85, yaw: Math.PI, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: 1, halfWidth: 7 } },
  { id: 'harbourfront-to-queenstown', from: 'harbourfront', to: 'queenstown', name: 'Road to Queenstown', position: { x: -17, z: -212 }, radius: 4, arrival: { x: -48, z: 208.85, yaw: 0, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: -1, halfWidth: 7 } },
  { id: 'harbourfront-to-sentosa', from: 'harbourfront', to: 'sentosa', name: 'Sentosa Boardwalk', position: { x: 109, z: 210 }, radius: 4, arrival: { x: 108, z: -204.85, yaw: Math.PI, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: 1, halfWidth: 4.5 } },
  { id: 'sentosa-to-harbourfront', from: 'sentosa', to: 'harbourfront', name: 'HarbourFront Boardwalk', position: { x: 108, z: -205 }, radius: 4, arrival: { x: 109, z: 209.85, yaw: 0, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: -1, halfWidth: 4.5 } },
  { id: 'kampong-glam-to-geylang', from: 'kampong-glam', to: 'geylang', name: 'Road to Geylang', position: { x: 227, z: 64 }, radius: 4, arrival: { x: -251.85, z: 32.5, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'geylang-to-kampong-glam', from: 'geylang', to: 'kampong-glam', name: 'Road to Kampong Glam', position: { x: -252, z: 32.5 }, radius: 4, arrival: { x: 226.85, z: 64, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'geylang-to-changi', from: 'geylang', to: 'changi', name: 'Road to Changi', position: { x: 252, z: 27 }, radius: 4, arrival: { x: -256.85, z: -14, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'changi-to-geylang', from: 'changi', to: 'geylang', name: 'Road to Geylang', position: { x: -257, z: -14 }, radius: 4, arrival: { x: 251.85, z: 27, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'jurong-lake-to-tuas', from: 'jurong-lake', to: 'tuas', name: 'Road to Tuas', position: { x: -267, z: -160 }, radius: 4, arrival: { x: 256.85, z: 18, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'tuas-to-jurong-lake', from: 'tuas', to: 'jurong-lake', name: 'Road to Jurong Lake', position: { x: 257, z: 18 }, radius: 4, arrival: { x: -266.85, z: -160, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'upper-thomson-to-woodlands', from: 'upper-thomson', to: 'woodlands', name: 'Road to Woodlands', position: { x: -91, z: -217 }, radius: 4, arrival: { x: -9, z: 166.85, yaw: 0, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: -1, halfWidth: 7 } },
  { id: 'woodlands-to-upper-thomson', from: 'woodlands', to: 'upper-thomson', name: 'Road to Upper Thomson', position: { x: -9, z: 167 }, radius: 4, arrival: { x: -91, z: -216.85, yaw: Math.PI, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: 1, halfWidth: 7 } },
  { id: 'punggol-to-woodlands', from: 'punggol', to: 'woodlands', name: 'Road to Woodlands', position: { x: -252, z: 38 }, radius: 4, arrival: { x: 256.85, z: 102, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'woodlands-to-punggol', from: 'woodlands', to: 'punggol', name: 'Road to Punggol', position: { x: 257, z: 102 }, radius: 4, arrival: { x: -251.85, z: 38, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'changi-to-tampines', from: 'changi', to: 'tampines', name: 'Road to Tampines', position: { x: -257, z: -112 }, radius: 4, arrival: { x: 256.85, z: -58, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'tampines-to-changi', from: 'tampines', to: 'changi', name: 'Road to Changi', position: { x: 257, z: -58 }, radius: 4, arrival: { x: -256.85, z: -112, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'geylang-to-tampines', from: 'geylang', to: 'tampines', name: 'Road to Tampines', position: { x: 252, z: -98 }, radius: 4, arrival: { x: -256.85, z: -92, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'tampines-to-geylang', from: 'tampines', to: 'geylang', name: 'Road to Geylang', position: { x: -257, z: -92 }, radius: 4, arrival: { x: 251.85, z: -98, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
  { id: 'orchard-to-toa-payoh', from: 'orchard', to: 'toa-payoh', name: 'Road to Toa Payoh', position: { x: -152, z: -202 }, radius: 4, arrival: { x: -52, z: 206.85, yaw: 0, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: -1, halfWidth: 7 } },
  { id: 'toa-payoh-to-orchard', from: 'toa-payoh', to: 'orchard', name: 'Road to Orchard Road', position: { x: -52, z: 207 }, radius: 4, arrival: { x: -152, z: -201.85, yaw: Math.PI, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: 1, halfWidth: 7 } },
  { id: 'queenstown-to-bukit-timah', from: 'queenstown', to: 'bukit-timah', name: 'Road to Bukit Timah', position: { x: 14, z: -209 }, radius: 4, arrival: { x: -20, z: 206.85, yaw: 0, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: -1, halfWidth: 7, level: 6 } },
  { id: 'bukit-timah-to-queenstown', from: 'bukit-timah', to: 'queenstown', name: 'Road to Queenstown', position: { x: -20, z: 207 }, radius: 4, arrival: { x: 14, z: -208.85, yaw: Math.PI, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: 1, halfWidth: 7 } },
  { id: 'toa-payoh-to-bukit-timah', from: 'toa-payoh', to: 'bukit-timah', name: 'Road to Bukit Timah', position: { x: -252, z: -18 }, radius: 4, arrival: { x: 251.85, z: -44, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 8 } },
  { id: 'bukit-timah-to-toa-payoh', from: 'bukit-timah', to: 'toa-payoh', name: 'Road to Toa Payoh', position: { x: 252, z: -44 }, radius: 4, arrival: { x: -251.85, z: -18, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 8 } },
  { id: 'toa-payoh-to-bishan', from: 'toa-payoh', to: 'bishan', name: 'Road to Bishan', position: { x: -14, z: -207 }, radius: 4, arrival: { x: -95, z: 206.85, yaw: 0, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: -1, halfWidth: 7 } },
  { id: 'bishan-to-toa-payoh', from: 'bishan', to: 'toa-payoh', name: 'Road to Toa Payoh', position: { x: -95, z: 207 }, radius: 4, arrival: { x: -14, z: -206.85, yaw: Math.PI, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'z', direction: 1, halfWidth: 7 } },
  { id: 'upper-thomson-to-bishan', from: 'upper-thomson', to: 'bishan', name: 'Road to Bishan', position: { x: 257, z: 12 }, radius: 4, arrival: { x: -251.85, z: 98, yaw: -Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: 1, halfWidth: 7 } },
  { id: 'bishan-to-upper-thomson', from: 'bishan', to: 'upper-thomson', name: 'Road to Upper Thomson', position: { x: -252, z: 98 }, radius: 4, arrival: { x: 256.85, z: 12, yaw: Math.PI / 2, pitch: 0 }, vehicles: ['car', 'helicopter'], border: { axis: 'x', direction: -1, halfWidth: 7 } },
];

export function isWorldZoneId(value: unknown): value is WorldZoneId {
  return isRegionId(value) && WORLD_ZONES.some(zone => zone.id === value);
}

export function getWorldZone(id: WorldZoneId): WorldZone {
  const zone = WORLD_ZONES.find(candidate => candidate.id === id);
  if (!zone) throw new Error(`Unknown world zone: ${String(id)}`);
  return zone;
}

/** Player-facing travel action shared by the HUD and travel guide. */
export function worldGatewayAction(gateway: WorldGateway): string {
  if (gateway.border) return `Follow the ${gateway.name.startsWith('Road') ? 'road' : 'boardwalk'} to ${getWorldZone(gateway.to).name}`;
  return `${gateway.kind === 'ferry' ? 'Board bumboat' : 'Travel'} to ${getWorldZone(gateway.to).name}`;
}

/** How much higher the ground stands on the far side of a border than on the near one. */
export function borderRise(gatewayId: string) {
  const gateway = WORLD_GATEWAYS.find(g => g.id === gatewayId), back = gateway && WORLD_GATEWAYS.find(g => g.from === gateway.to && g.to === gateway.from);
  return gateway?.border ? (back?.border?.level ?? 0) - (gateway.border.level ?? 0) : 0;
}

/** The openings in a district's edge that a vehicle may drive or fly out through. */
export const waysOut = (zone: WorldZoneId): WayOut[] => WORLD_GATEWAYS.flatMap(({ from, position, border, vehicles }) =>
  from === zone && border && vehicles ? [{ axis: border.axis, direction: border.direction, at: border.axis === 'x' ? position.z : position.x, halfWidth: border.halfWidth }] : []);

/** Crossing a plane outwards, rather than proximity, commits a physical route.
 * Paired routes share an orientation; retain lateral position, overshoot and view.
 * Arriving just inside the opposite plane allows a deliberate immediate walk back
 * without a cooldown or an automatic bounce when continuing forwards.
 */
export function resolveWorldBorderCrossing(zone: WorldZoneId, previous: ZonePosition, next: ZonePosition, view: Pick<ZoneSpawn, 'yaw' | 'pitch'>): WorldTransition | null {
  if (![previous.x, previous.z, next.x, next.z, view.yaw, view.pitch].every(Number.isFinite)) return null;
  for (const gateway of WORLD_GATEWAYS) {
    if (gateway.from !== zone || !gateway.border) continue;
    const { axis, direction, halfWidth } = gateway.border, lateral = axis === 'z' ? 'x' : 'z';
    const before = (previous[axis] - gateway.position[axis]) * direction, after = (next[axis] - gateway.position[axis]) * direction;
    if (before >= 0 || after < 0) continue;
    const at = -before / (after - before), offset = previous[lateral] + (next[lateral] - previous[lateral]) * at - gateway.position[lateral];
    if (Math.abs(offset) > halfWidth || Math.abs(next[lateral] - gateway.position[lateral]) > halfWidth) continue;
    const spawn = { ...gateway.arrival, ...view };
    spawn[lateral] += next[lateral] - gateway.position[lateral];
    spawn[axis] += next[axis] - gateway.position[axis];
    return { gatewayId: gateway.id, from: zone, to: gateway.to, spawn };
  }
  return null;
}

/** Fewest checkpoint crossings, using gameplay links rather than GPS distance. */
export function findWorldRoute(from: WorldZoneId, to: WorldZoneId): readonly WorldGateway[] {
  const queue: { zone: WorldZoneId; route: WorldGateway[] }[] = [{ zone: from, route: [] }];
  const seen = new Set<WorldZoneId>([from]);
  for (const current of queue) {
    if (current.zone === to) return current.route;
    for (const gateway of WORLD_GATEWAYS.filter(item => item.from === current.zone)) {
      if (seen.has(gateway.to)) continue;
      seen.add(gateway.to);
      queue.push({ zone: gateway.to, route: [...current.route, gateway] });
    }
  }
  return [];
}

/** Proximity alone advertises a prompt; the caller must explicitly request travel. */
export function findWorldGateway(zone: WorldZoneId, position: ZonePosition): WorldGateway | null {
  if (!Number.isFinite(position.x) || !Number.isFinite(position.z)) return null;
  return WORLD_GATEWAYS.find(gateway => gateway.from === zone &&
    Math.hypot(position.x - gateway.position.x, position.z - gateway.position.z) <= gateway.radius) ?? null;
}

/** Pure validation, with no inventory, rewards, scene loading or network mutation. */
export function resolveWorldTransition(zone: WorldZoneId, gatewayId: string, position: ZonePosition): WorldTransition | null {
  const gateway = findWorldGateway(zone, position);
  if (!gateway || gateway.id !== gatewayId) return null;
  return { gatewayId: gateway.id, from: zone, to: gateway.to, spawn: { ...gateway.arrival } };
}
