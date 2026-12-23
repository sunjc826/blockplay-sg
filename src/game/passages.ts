/**
 * The roads that lead from one district into the next, as data: which street runs out over each land border, and the
 * planted banks beside it that keep the next district out of sight until the road has turned (docs/PASSAGES.md).
 * Both districts draw the whole passage from this, so nothing jumps when one takes over from the other.
 *
 * Plain geometry only (no three.js): the scenes ask it what to keep clear. `district-passages.ts` builds it.
 */
import type { PlanPoint } from './level-plan';
import { onLine, type KerbedStreet, type KerbedStreets } from './kerbed-streets';
import { WORLD_GATEWAYS, type WorldGateway, type WorldZoneId } from './world-zones';
import { BUKIT_TIMAH_KERBED } from './bukit-timah-layout';
import { TOA_PAYOH_KERBED } from './toa-payoh-layout';

/** A planted bank beside the road: the side it is on (towards the greater or the lesser x or z at the border), and
 * where along the road it starts and ends, in metres in from the border. */
export interface PassageBank { side: 1 | -1; from: number; to: number }
/** Something seen over the trees from beyond the border, in its district's own metres: a block with its floors, a
 * house with a tiled roof, or a wood. Plain shapes: from there it is a hundred metres off, behind leaves. */
export interface PassageMass { kind: 'block' | 'house' | 'wood'; x: number; z: number; w: number; d: number; h: number; /** Degrees off the x axis, clockwise on the map. */ turn?: number; color: string }
/** One district's end of a passage, by the id of the gateway that leaves over it. */
export interface PassageEnd { road: string; banks: readonly PassageBank[]; masses?: readonly PassageMass[]; /** Trees of the district seen past the banks: where, how tall, and whether yellow. */ trees?: readonly (readonly [x: number, z: number, height: number, yellow?: true])[] }

const block = (x: number, z: number, w: number, d: number, h: number, color: string, turn = 0): PassageMass => ({ kind: 'block', x, z, w, d, h, color, turn });
const house = (x: number, z: number, w: number, d: number): PassageMass => ({ kind: 'house', x, z, w, d, h: 7, color: '#a8563a' });
const wood = (x: number, z: number, w: number, d: number, h: number): PassageMass => ({ kind: 'wood', x, z, w, d, h, color: '#3e633b' });

const ENDS: Readonly<Record<string, PassageEnd>> = {
  'bukit-timah-to-toa-payoh': {
    road: 'rifle-range-road', banks: [{ side: -1, from: -3, to: 36 }, { side: 1, from: -3, to: 62 }],
    masses: [block(188, 12, 20, 20, 48, '#a9c2b4'), block(230, 20, 20, 20, 54, '#a9c2b4', 20), block(200, 70, 20, 20, 45, '#a9c2b4', -15), block(24, 0, 18, 40, 36, '#9fb4c6'),
      house(174, -92, 26, 20), house(206, -96, 26, 20), house(236, -92, 26, 20), wood(86, -104, 60, 50, 32), wood(124, -128, 50, 50, 24)],
    trees: [[192, -40, 9, true], [171, -43, 9, true], [192, -58, 9, true], [174, -52, 9, true], [200, -65, 12], [154, -49, 8], [160, -64, 16], [147, -74, 19], [153, -70, 16], [146, -82, 21], [157, -91, 15], [160, -108, 15], [134, -51, 22], [153, -115, 17]],
  },
  'toa-payoh-to-bukit-timah': {
    road: 'jalan-toa-payoh', banks: [{ side: -1, from: -3, to: 22 }, { side: 1, from: -3, to: 31 }, { side: 1, from: 44, to: 52 }],
    masses: [block(-180, -20, 9, 9, 24, '#d8d5c6'), block(-122, -50, 48, 13, 30, '#b7c6bc', 86), block(-80, -12, 58, 13, 33, '#e3d9c0', 4), block(-82, -90, 62, 13, 36, '#d9c3a6', -8),
      block(-62, 47, 28, 30, 46, '#d3cbb8'), block(-44, -146, 22, 22, 74, '#d9c3a6', 6), block(-40, -192, 22, 22, 74, '#a9bccb', -4), block(-80, 114, 50, 13, 30, '#b7c6bc', -4), block(-108, 154, 44, 13, 36, '#e3d9c0', 88)],
    trees: [[-182, -1, 10, true], [-183, 11, 9, true], [-191, 15, 9], [-158, 2, 9, true], [-156, -9, 10, true], [-145, -17, 10], [-144, 27, 9, true], [-135, 1, 9, true], [-123, 18, 8, true], [-197, -21, 12], [-210, -20, 10], [-122, 51, 9]],
  },
};
/** Each district's streets and the colours of its road and its grass, for the district next door to draw. */
const DISTRICTS: Partial<Record<WorldZoneId, { streets: KerbedStreets; tarmac: string; grass: string }>> = {
  'bukit-timah': { streets: BUKIT_TIMAH_KERBED, tarmac: '#575d5f', grass: '#87a06c' },
  'toa-payoh': { streets: TOA_PAYOH_KERBED, tarmac: '#565c5f', grass: '#7d9661' },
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
  /** From the road's middle to the back of its footway. */
  edge: number;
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
      edge: street.width / 2 + .3 + (street.verge === 'none' ? 0 : street.vergeWidth ?? 1.5) + (street.footwayWidth ?? 3),
    };
  }
  made.set(gateway.id, passage); return passage;
}
export const passagesOf = (zone: WorldZoneId) => WORLD_GATEWAYS.filter(g => g.from === zone).map(passageOf).filter(p => p !== null);
/** The gateway back, on the far side of a border. */
export const reverseGateway = (gateway: WorldGateway) => WORLD_GATEWAYS.find(g => g.from === gateway.to && g.to === gateway.from)!;

/** Points every `step` metres along a passage's road between two distances in from the border, with the direction of
 * travel inwards and the way across it towards `side`. */
export function passageStations(passage: Passage, from: number, to: number, step: number, side: 1 | -1) {
  const { line, border, gateway } = passage, lateral = gateway.border!.axis === 'x' ? 1 : 0, out: { at: number; x: number; z: number; nx: number; nz: number }[] = [];
  const count = Math.max(1, Math.round((to - from) / step));
  // Which way across the road leads towards the greater x or z, taken once at the border and kept round the bends.
  const heading = onLine(line, gateway.position.x, gateway.position.z), turn = (lateral ? heading.tx : -heading.tz) > 0 ? 1 : -1;
  for (let k = 0; k <= count; k++) {
    const at = from + (to - from) * k / count; let walked = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az);
      if (walked + l < border + at && i < line.length - 1) { walked += l; continue; }
      const t = (border + at - walked) / l, tx = (bx - ax) / l, tz = (bz - az) / l;
      out.push({ at, x: ax + (bx - ax) * t, z: az + (bz - az) * t, nx: -tz * turn * side, nz: tx * turn * side }); break;
    }
  }
  return out;
}

const banks = new Map<WorldZoneId, { x: number; z: number; r: number }[]>();
/** Whether a point is clear, by `room` metres, of the banks beside a district's own roads out. */
export function clearOfPassages(zone: WorldZoneId, x: number, z: number, room = 0) {
  let spots = banks.get(zone);
  if (!spots) banks.set(zone, spots = passagesOf(zone).flatMap(p => p.end.banks.flatMap(b => passageStations(p, b.from, b.to, 2, b.side)
    .map(s => { const o = p.edge + PASSAGE.gap + PASSAGE.bank / 2; return { x: s.x + s.nx * o, z: s.z + s.nz * o, r: PASSAGE.bank / 2 + .6 }; }))));
  return !spots.some(s => Math.hypot(s.x - x, s.z - z) < s.r + room);
}
