/**
 * The roads that lead from one district into the next, as data: which street runs out over each land border, and the
 * planted banks beside it that keep the next district out of sight until the road has turned (docs/PASSAGES.md).
 * Both districts draw the whole passage from this, so nothing jumps when one takes over from the other.
 *
 * Plain geometry only (no three.js): the scenes ask it what to keep clear. `district-passages.ts` builds it.
 */
import type { PlanPoint } from './level-plan';
import { halfWidth, onLine, type KerbedStreet, type KerbedStreets } from './kerbed-streets';
import { WORLD_GATEWAYS, type WorldGateway, type WorldZoneId } from './world-zones';
import { BUKIT_TIMAH_KERBED } from './bukit-timah-layout';
import { TOA_PAYOH_KERBED } from './toa-payoh-layout';
import { HARBOURFRONT_KERBED } from './harbourfront-layout';
import { QUEENSTOWN_KERBED } from './queenstown-roads';
import { KATONG_KERBED } from './katong-joo-chiat-layout';
import { GEYLANG_KERBED } from './geylang-layout';
import { TAMPINES_KERBED } from './tampines-layout';
import { CHANGI_KERBED } from './changi-layout';
import { TUAS_KERBED } from './tuas-layout';
import { JURONG_LAKE_KERBED } from './jurong-lake-layout';
import { PUNGGOL_KERBED } from './punggol-layout';
import { WOODLANDS_KERBED } from './woodlands-layout';
import { YISHUN_KERBED } from './yishun-layout';
import { UPPER_THOMSON_KERBED } from './upper-thomson-layout';
import { BISHAN_KERBED } from './bishan-layout';

/** A planted bank beside the road: the side it is on (towards the greater or the lesser x or z at the border), and
 * where along the road it starts and ends, in metres in from the border. */
export interface PassageBank { side: 1 | -1; from: number; to: number }
/** A wooded hill seen over the trees from beyond the border, in its district's own metres. Its buildings and the trees
 * by the road are read off the district as built (passage-views.ts). */
export interface PassageMass { x: number; z: number; w: number; d: number; h: number; color: string }
/** One district's end of a passage, by the id of the gateway that leaves over it. */
export interface PassageEnd { road: string; banks: readonly PassageBank[]; masses?: readonly PassageMass[] }

const wood = (x: number, z: number, w: number, d: number, h: number): PassageMass => ({ x, z, w, d, h, color: '#3e633b' });

const ENDS: Readonly<Record<string, PassageEnd>> = {
  'bukit-timah-to-toa-payoh': {
    road: 'rifle-range-road', banks: [{ side: -1, from: -3, to: 36 }, { side: 1, from: -3, to: 62 }],
    masses: [wood(86, -104, 60, 50, 32), wood(124, -128, 50, 50, 24)],
  },
  'toa-payoh-to-bukit-timah': {
    road: 'jalan-toa-payoh', banks: [{ side: -1, from: -3, to: 22 }, { side: 1, from: -3, to: 31 }, { side: 1, from: 44, to: 52 }],
  },
  'harbourfront-to-queenstown': { road: 'mount-faber-road', banks: [{ side: -1, from: -3, to: 33 }, { side: 1, from: -3, to: 10 }, { side: 1, from: 21, to: 40 }] },
  'queenstown-to-harbourfront': { road: 'strathmore-avenue', banks: [{ side: -1, from: -3, to: 34 }, { side: 1, from: -3, to: 44 }] },
  'toa-payoh-to-bishan': { road: 'lorong-4', banks: [{ side: -1, from: -3, to: 42 }, { side: 1, from: -3, to: 42 }] },
  'bishan-to-toa-payoh': { road: 'toa-payoh-rise', banks: [{ side: -1, from: -3, to: 7 }, { side: 1, from: -3, to: 7 }] },
  'upper-thomson-to-yishun': { road: 'upper-thomson-road', banks: [{ side: -1, from: -3, to: 42 }, { side: 1, from: -3, to: 42 }] },
  'yishun-to-upper-thomson': { road: 'khatib-road', banks: [{ side: -1, from: -3, to: 22 }, { side: 1, from: -3, to: 22 }] },
  'upper-thomson-to-woodlands': { road: 'old-upper-thomson-road', banks: [{ side: -1, from: -3, to: 36 }, { side: 1, from: -3, to: 36 }] },
  'woodlands-to-upper-thomson': { road: 'woodlands-square', banks: [{ side: -1, from: -3, to: 18 }, { side: 1, from: -3, to: 18 }] },
  'upper-thomson-to-bishan': { road: 'bright-hill-drive', banks: [{ side: -1, from: -3, to: 42 }, { side: 1, from: -3, to: 42 }] },
  'bishan-to-upper-thomson': { road: 'sin-ming-avenue', banks: [{ side: -1, from: -3, to: 19 }, { side: 1, from: -3, to: 29 }] },
  'upper-thomson-to-punggol': { road: 'sin-ming-avenue', banks: [{ side: -1, from: -3, to: 42 }, { side: 1, from: -3, to: 42 }] },
  'punggol-to-upper-thomson': { road: 'edgefield-plains', banks: [{ side: -1, from: -3, to: 29 }, { side: 1, from: -3, to: 34 }] },
  'woodlands-to-yishun': { road: 'woodlands-avenue-3', banks: [{ side: -1, from: -3, to: 40 }, { side: 1, from: -3, to: 40 }] },
  'yishun-to-woodlands': { road: 'gambas', banks: [{ side: -1, from: -3, to: 7 }, { side: 1, from: -3, to: 7 }] },
  'punggol-to-woodlands': { road: 'punggol-central', banks: [{ side: -1, from: -3, to: 36 }, { side: 1, from: -3, to: 36 }] },
  'woodlands-to-punggol': { road: 'woodlands-avenue-5', banks: [{ side: -1, from: -3, to: 34 }, { side: 1, from: -3, to: 26 }] },
  'jurong-lake-to-tuas': { road: 'boon-lay-way', banks: [{ side: -1, from: -3, to: 44 }, { side: 1, from: -3, to: 30 }] },
  'tuas-to-jurong-lake': { road: 'pioneer-road', banks: [{ side: -1, from: -3, to: 22 }, { side: 1, from: -3, to: 22 }] },
  'punggol-to-changi': { road: 'punggol-central', banks: [{ side: -1, from: -3, to: 36 }, { side: 1, from: -3, to: 36 }] },
  'changi-to-punggol': { road: 'loyang-way', banks: [{ side: -1, from: -3, to: 13 }, { side: 1, from: -3, to: 18 }] },
  'tampines-to-changi': { road: 'street-82', banks: [{ side: -1, from: -3, to: 40 }, { side: 1, from: -3, to: 26 }] },
  'changi-to-tampines': { road: 'loyang-avenue', banks: [{ side: -1, from: -3, to: 22 }, { side: 1, from: -3, to: 34 }] },
  'geylang-to-tampines': { road: 'sims', banks: [{ side: -1, from: -3, to: 34 }, { side: 1, from: -3, to: 11 }] },
  'tampines-to-geylang': { road: 'street-82', banks: [{ side: -1, from: -3, to: 38 }, { side: 1, from: -3, to: 38 }] },
  'geylang-to-changi': { road: 'geylang-road', banks: [{ side: -1, from: -3, to: 34 }, { side: 1, from: -3, to: 9 }] },
  'changi-to-geylang': { road: 'upper-changi', banks: [{ side: -1, from: -3, to: 20 }, { side: 1, from: -3, to: 38 }] },
  'geylang-to-katong-joo-chiat': { road: 'joo-chiat', banks: [{ side: -1, from: -3, to: 22 }, { side: 1, from: -3, to: 14 }] },
  'katong-joo-chiat-to-geylang': { road: 'joo-chiat', banks: [{ side: -1, from: -3, to: 14 }, { side: 1, from: -3, to: 3 }] },
  'katong-joo-chiat-to-changi': { road: 'east-coast', banks: [{ side: -1, from: -3, to: 36 }, { side: 1, from: -3, to: 34 }] },
  'changi-to-katong-joo-chiat': { road: 'xilin', banks: [{ side: -1, from: -3, to: 34 }, { side: 1, from: -3, to: 34 }] },
};
/** Each district's streets and the colours of its road and its grass, for the district next door to draw. */
const DISTRICTS: Partial<Record<WorldZoneId, { streets: KerbedStreets; tarmac: string; grass: string }>> = {
  'bukit-timah': { streets: BUKIT_TIMAH_KERBED, tarmac: '#575d5f', grass: '#87a06c' },
  'toa-payoh': { streets: TOA_PAYOH_KERBED, tarmac: '#565c5f', grass: '#7d9661' },
  harbourfront: { streets: HARBOURFRONT_KERBED, tarmac: '#565d61', grass: '#7b9560' },
  queenstown: { streets: QUEENSTOWN_KERBED, tarmac: '#555957', grass: '#8b9e70' },
  bishan: { streets: BISHAN_KERBED, tarmac: '#565c5f', grass: '#7d9661' },
  'upper-thomson': { streets: UPPER_THOMSON_KERBED, tarmac: '#575d5f', grass: '#87a06c' },
  yishun: { streets: YISHUN_KERBED, tarmac: '#555b5b', grass: '#91a66e' },
  woodlands: { streets: WOODLANDS_KERBED, tarmac: '#575d60', grass: '#7c9560' },
  punggol: { streets: PUNGGOL_KERBED, tarmac: '#575d61', grass: '#7d9761' },
  'jurong-lake': { streets: JURONG_LAKE_KERBED, tarmac: '#575d61', grass: '#7d9761' },
  tuas: { streets: TUAS_KERBED, tarmac: '#4f5558', grass: '#829767' },
  changi: { streets: CHANGI_KERBED, tarmac: '#575d60', grass: '#7c9560' },
  tampines: { streets: TAMPINES_KERBED, tarmac: '#565c5f', grass: '#7e9762' },
  geylang: { streets: GEYLANG_KERBED, tarmac: '#565c5f', grass: '#8aa06c' },
  'katong-joo-chiat': { streets: KATONG_KERBED, tarmac: '#565c5f', grass: '#8aa06c' },
};

/** How far past the border the next district's road is drawn, and half the width of ground drawn with it. */
export const PASSAGE = { reach: 72, half: 36, /** The bank's depth, from the back of the footway. */ bank: 5.2, gap: .4 } as const;

export interface Passage {
  gateway: WorldGateway;
  end: PassageEnd;
  street: KerbedStreet;
  streets: KerbedStreets;
  tarmac: string; grass: string;
  /** The road's middle line, from beyond the border inwards. */
  line: readonly PlanPoint[];
  /** How far along that line the border is. */
  border: number;
  /** From the kerb to the back of the footway. */
  walk: number;
}
const made = new Map<string, Passage | null>();
/** The passage a gateway leaves by, or null for a gateway that has none. */
export function passageOf(gateway: WorldGateway): Passage | null {
  let passage = made.get(gateway.id);
  if (passage !== undefined) return passage;
  const end = ENDS[gateway.id], district = DISTRICTS[gateway.from];
  passage = null;
  if (end && district && gateway.border) {
    const street = district.streets.streets.find(s => s.id === end.road);
    if (!street) throw new Error(`No street ${end.road} for ${gateway.id}`);
    const { axis, direction } = gateway.border, i = axis === 'x' ? 0 : 1, last = street.line[street.line.length - 1];
    const line = (last[i] - street.line[0][i]) * direction > 0 ? [...street.line].reverse() : street.line;
    passage = {
      gateway, end, street, ...district, line, border: onLine(line, gateway.position.x, gateway.position.z).at,
      walk: .3 + (street.verge === 'none' ? 0 : street.vergeWidth ?? 1.5) + (street.footwayWidth ?? 3),
    };
  }
  made.set(gateway.id, passage); return passage;
}
export const passagesOf = (zone: WorldZoneId) => WORLD_GATEWAYS.filter(g => g.from === zone).map(passageOf).filter(p => p !== null);
/** The gateway back, on the far side of a border. */
export const reverseGateway = (gateway: WorldGateway) => WORLD_GATEWAYS.find(g => g.from === gateway.to && g.to === gateway.from)!;

/** Points every `step` metres along a passage's road between two distances in from the border, with the way
 * across it towards `side`, and how far that way the back of its footway is. */
export function passageStations(passage: Passage, from: number, to: number, step: number, side: 1 | -1) {
  const { line, border, gateway } = passage, lateral = gateway.border!.axis === 'x' ? 1 : 0, out: { at: number; x: number; z: number; nx: number; nz: number; edge: number }[] = [];
  const count = Math.max(1, Math.round((to - from) / step));
  // Which way across the road leads towards the greater x or z, taken once at the border and kept round the bends.
  const heading = onLine(line, gateway.position.x, gateway.position.z), turn = (lateral ? heading.tx : -heading.tz) > 0 ? 1 : -1;
  for (let k = 0; k <= count; k++) {
    const at = from + (to - from) * k / count; let walked = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az);
      if (walked + l < border + at && i < line.length - 1) { walked += l; continue; }
      const t = (border + at - walked) / l, tx = (bx - ax) / l, tz = (bz - az) / l;
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      out.push({ at, x, z, nx: -tz * turn * side, nz: tx * turn * side, edge: halfWidth(passage.street, x, z) + passage.walk }); break;
    }
  }
  return out;
}

const banks = new Map<WorldZoneId, { x: number; z: number; r: number }[]>();
/** Whether a point is clear, by `room` metres, of the banks beside a district's own roads out. */
export function clearOfPassages(zone: WorldZoneId, x: number, z: number, room = 0) {
  let spots = banks.get(zone);
  if (!spots) banks.set(zone, spots = passagesOf(zone).flatMap(p => p.end.banks.flatMap(b => passageStations(p, b.from, b.to, 2, b.side)
    .map(s => { const o = s.edge + PASSAGE.gap + PASSAGE.bank / 2; return { x: s.x + s.nx * o, z: s.z + s.nz * o, r: PASSAGE.bank / 2 + .6 }; }))));
  return !spots.some(s => Math.hypot(s.x - x, s.z - z) < s.r + room);
}
