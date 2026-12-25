/**
 * Changi Airport station, under the ground between Terminals 2 and 3 and south of the control tower, as data: its
 * levels, floors, stairs, openings and train. `changi-station.ts` builds it, the map draws it and the movement reads
 * where there is a floor below the street. Plain numbers only (no three.js). Authored and compressed: the long bridge
 * across an open platform hall between two ticket halls is the trait taken from the real station; the rest is drawn
 * from general knowledge, not surveyed.
 *
 * East is +x and south is +z, as everywhere in Changi. The two halves mirror each other about `x = -70`, so each side
 * of a match has the same ways down.
 *
 *   street    0     the glass hall, open in the middle down to the bridge and the platform
 *   halls    -6     a ticket hall at each end, joined by the bridge and by the north gallery
 *   platform -13    one island platform, a track on each side, and the staff corridor behind the north track
 *   track    -14.2  walkable: the north line is shut, a train stands on the south one
 */
import type { Cellar } from './region-collision';

export interface StationRect { minX: number; maxX: number; minZ: number; maxZ: number }
/** A stair or an escalator: straight along x, from its upper end to its lower. */
export interface StationStair { id: string; kind: 'escalator' | 'stair' | 'steps'; from: { x: number; y: number }; to: { x: number; y: number }; z: number; width: number }

const rect = (minX: number, maxX: number, minZ: number, maxZ: number): StationRect => ({ minX, maxX, minZ, maxZ });
const MIDDLE = -70;
/** The same thing at the other end of the station. */
const over = (r: StationRect): StationRect => rect(2 * MIDDLE - r.maxX, 2 * MIDDLE - r.minX, r.minZ, r.maxZ);
const overStair = (s: StationStair): StationStair => ({ ...s, id: s.id.replace('west', 'east'), from: { ...s.from, x: 2 * MIDDLE - s.from.x }, to: { ...s.to, x: 2 * MIDDLE - s.to.x } });

export const STATION_LEVELS = { street: 0, hall: -6, platform: -13, track: -14.2 } as const;
/** How thick the street and the halls' floors are, from the top of each down to the ceiling under it. */
export const STATION_SLAB = { street: .6, hall: .5 } as const;
/** The whole hole in the ground, inside its walls. */
export const STATION_BOX = rect(-134, -6, 170, 211);
/** The glass hall on the street, and the opening in the middle of its floor. */
export const STATION_GLASS_HALL = rect(-114, -26, 178, 202);
export const STATION_ATRIUM = rect(-90, -50, 181.5, 198.5);

export const STATION_WEST_HALL = rect(-134, -92, 170, 211);
export const STATION_EAST_HALL = over(STATION_WEST_HALL);
/** The two ways from one ticket hall to the other: the bridge down the middle of the open hall, and the gallery of
 * shops along its north side, over the staff corridor. */
export const STATION_BRIDGE = rect(-92, -48, 186, 194);
/** The bridge widens in the middle to a deck over the platform: the one broad floor in the open hall. */
export const STATION_DECK = rect(-77, -63, 183.2, 196.8);
export const STATION_GALLERY = rect(-92, -48, 170, 176.4);
export const STATION_PLATFORM = rect(-126, -14, 182, 198);
export const STATION_NORTH_TRACK = rect(-134, -6, 177.2, 182);
export const STATION_SOUTH_TRACK = rect(-134, -6, 198, 202.8);
/** Track level at each end of the platform, where the two tracks can be crossed between. */
export const STATION_CROSSOVERS = [rect(-134, -128.4, 182, 198), over(rect(-134, -128.4, 182, 198))] as const;
/** The staff corridor behind the north track, and the two doors in the wall between them. */
export const STATION_CORRIDOR = rect(-130, -10, 170, 176.4);
export const STATION_CORRIDOR_DOORS = [-104, -36] as const;
/** The platform screens: glass down both edges, a door every so often. `open` are the doors a body can pass. */
export const STATION_SCREENS = { north: 182.35, south: 197.65, doorWidth: 2.2 } as const;

/** The train on the south track: four cars with their floors level with the platform and their doors open. */
export const STATION_TRAIN = { cars: 4, length: 23, gap: .6, middle: MIDDLE, minZ: 198.15, maxZ: 201.35, height: 3.6, doors: [-7.4, 0, 7.4] } as const;
export const stationCars = () => Array.from({ length: STATION_TRAIN.cars }, (_, i) => {
  const step = STATION_TRAIN.length + STATION_TRAIN.gap, x = STATION_TRAIN.middle + (i - (STATION_TRAIN.cars - 1) / 2) * step;
  return { x, minX: x - STATION_TRAIN.length / 2, maxX: x + STATION_TRAIN.length / 2, doors: STATION_TRAIN.doors.map(d => x + d) };
});
/** Screen doors: at the train's on the south side, where all stand open; at the same places on the north, where the line
 * is shut and only some have been forced. */
export const stationScreenDoors = () => {
  const all = stationCars().flatMap(car => car.doors);
  return { south: all.map(x => ({ x, open: true })), north: all.map((x, i) => ({ x, open: i === 1 || i === 5 || i === 6 || i === 10 })) };
};

const WEST_STAIRS: readonly StationStair[] = [
  // From the street to the ticket hall, inside the glass hall.
  { id: 'west-street', kind: 'escalator', from: { x: -96, y: 0 }, to: { x: -108, y: -6 }, z: 190, width: 6 },
  // Up from the ticket hall to the lawn south of the glass hall: the fire stair.
  { id: 'west-fire', kind: 'stair', from: { x: -130, y: 0 }, to: { x: -118, y: -6 }, z: 207.4, width: 3 },
  // From the ticket hall's inner edge down to the platform, one each side of the bridge.
  { id: 'west-platform-north', kind: 'escalator', from: { x: -92, y: -6 }, to: { x: -78, y: -13 }, z: 184.3, width: 3 },
  { id: 'west-platform-south', kind: 'stair', from: { x: -92, y: -6 }, to: { x: -78, y: -13 }, z: 195.7, width: 3 },
  // At the station's end, down to the platform's low end under the hall.
  { id: 'west-end', kind: 'stair', from: { x: -130, y: -6 }, to: { x: -116, y: -13 }, z: 190, width: 3.6 },
  // The staff stair, to the corridor.
  { id: 'west-staff', kind: 'stair', from: { x: -128, y: -6 }, to: { x: -114, y: -13 }, z: 172, width: 2.8 },
  // From the platform's end down to the track, each side of its nose.
  { id: 'west-track-north', kind: 'steps', from: { x: -126, y: -13 }, to: { x: -128.4, y: -14.2 }, z: 184, width: 3 },
  { id: 'west-track-south', kind: 'steps', from: { x: -126, y: -13 }, to: { x: -128.4, y: -14.2 }, z: 196, width: 3 },
];
export const STATION_STAIRS: readonly StationStair[] = [...WEST_STAIRS, ...WEST_STAIRS.map(overStair)];
export const stairRect = (s: StationStair, margin = 0): StationRect => rect(Math.min(s.from.x, s.to.x), Math.max(s.from.x, s.to.x), s.z - s.width / 2 - margin, s.z + s.width / 2 + margin);
/** The holes a floor has at a level: where a stair goes down through it, and the atrium in the street. */
export const stationOpenings = (level: 'street' | 'hall'): StationRect[] => {
  const y = STATION_LEVELS[level];
  // The stairs down to the platform beside the bridge start at the halls' edge, so they need no hole.
  const holes = STATION_STAIRS.filter(s => s.from.y === y && !s.id.includes('platform')).map(s => stairRect(s));
  return level === 'street' ? [STATION_ATRIUM, ...holes] : holes;
};
/** The rows of ticket gates across each hall, either side of the escalator from the street. */
export const STATION_GATES = [-108, -32].map(x => ({ x, runs: [[177.4, 186.4], [193.6, 203.8]] as const }));

/** One floor for each place in the station, for a match that is played in it: the ticket halls, the bridge and the gallery
 * where they are, and under the open hall the platform and the tracks. Past its walls, and over the solid ground beside
 * the south track, the street. The platform's low ends and the staff corridor lie under those, and count as what is over them. */
export function stationStorey(x: number, z: number) {
  if (!inStationRect(STATION_BOX, x, z)) return STATION_LEVELS.street;
  if ([STATION_WEST_HALL, STATION_EAST_HALL, STATION_BRIDGE, STATION_DECK, STATION_GALLERY].some(r => inStationRect(r, x, z, 1e-6))) return STATION_LEVELS.hall;
  if (inStationRect(STATION_PLATFORM, x, z, 1e-6)) return STATION_LEVELS.platform;
  if (z > STATION_TRAIN.minZ && z < STATION_TRAIN.maxZ && stationCars().some(car => x > car.minX && x < car.maxX)) return STATION_LEVELS.platform;
  return z < STATION_SOUTH_TRACK.maxZ ? STATION_LEVELS.track : STATION_LEVELS.street;
}

export const inStationRect = (r: StationRect, x: number, z: number, margin = 0) => x > r.minX - margin && x < r.maxX + margin && z > r.minZ - margin && z < r.maxZ + margin;
/** What the movement needs to know of it (region-collision's `Cellar`): one floor, the track beds', under everything else,
 * which is walk surfaces. */
export const STATION_CELLAR: Cellar = { ...STATION_BOX, floor: STATION_LEVELS.track, ceiling: -.3, openings: stationOpenings('street') };
/** An area with rectangles cut out of it, as rectangles. */
export function withoutRects(area: StationRect, holes: readonly StationRect[], longest = Infinity): StationRect[] {
  const cut = holes.filter(h => h.maxX > area.minX && h.minX < area.maxX && h.maxZ > area.minZ && h.minZ < area.maxZ);
  const xs = [...new Set([area.minX, area.maxX, ...cut.flatMap(h => [h.minX, h.maxX])].filter(x => x >= area.minX && x <= area.maxX))].sort((a, b) => a - b);
  const parts: StationRect[] = [];
  for (let i = 0; i + 1 < xs.length; i++) {
    const middle = (xs[i] + xs[i + 1]) / 2, rows = cut.filter(h => middle > h.minX && middle < h.maxX).sort((a, b) => a.minZ - b.minZ);
    let from = area.minZ;
    const n = Math.max(1, Math.ceil((xs[i + 1] - xs[i]) / longest));
    const add = (to: number) => { if (to - from > 1e-6) for (let k = 0; k < n; k++) parts.push(rect(xs[i] + (xs[i + 1] - xs[i]) * k / n, xs[i] + (xs[i + 1] - xs[i]) * (k + 1) / n, from, to)); };
    for (const h of rows) { add(Math.max(area.minZ, h.minZ)); from = Math.max(from, h.maxZ); }
    add(area.maxZ);
  }
  return parts;
}
/** Whether the street is open here, so that a body falls into the station instead of standing on the ground. */
export const stationOpenToStreet = (x: number, z: number) => stationOpenings('street').some(r => inStationRect(r, x, z));
