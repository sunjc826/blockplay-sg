import type { RegionId } from './region-ids';
import { straitPiers, straitRail, HARBOURFRONT_RAIL_END, SENTOSA_RAIL_END, SENTOSA_STRAIT_CABLE, STRAIT_CABLE, STRAIT_OFFSET } from './strait-links';

export interface FarHole { minX: number; maxX: number; minZ: number; maxZ: number; minY?: number; maxY?: number }
/** How one district is baked to be seen from the next, in its own metres. */
export interface FarShore {
  /** Which way its open side faces along z. */
  readonly towards: 1 | -1;
  /** What is left out of it: everything past the border, and what the neighbour draws for itself. */
  readonly holes: readonly FarHole[];
  /** Where a player looks across from, and at what: an eye and a target. */
  readonly from: readonly (readonly [number, number, number, number, number, number])[];
}
const range = (a: number, b: number, step: number) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);
/** Along the boardwalk `x`, along the shore either side of it, and from the air. */
const lookouts = (towards: 1 | -1, edge: number, x: number) => {
  const views: [number, number, number, number, number, number][] = [];
  const look = (px: number, y: number, d: number, turn: number, drop: number) => { const r = turn * Math.PI / 180, z = edge + towards * d; views.push([px, y, z, px + Math.sin(r) * 100, y - drop, z - towards * Math.cos(r) * 100]); };
  for (const d of [1, 8, 18, 34, 52]) for (const turn of [-66, -33, 0, 33, 66]) look(x, 1.7, d, turn, -4);
  for (const px of range(-230, 230, 46)) for (const turn of [-33, 0, 33]) look(px, 1.7, 26, turn, -4);
  for (const px of [-170, -50, 60, x, 210]) for (const y of [28, 64]) look(px, y, 30, 0, y * .35);
  return views;
};
/** The air round the cable between two of its ends, which each side draws for itself all the way. */
const cable = (a: { x: number; z: number }, b: { x: number; z: number }, from: number, to: number): FarHole[] => range(Math.min(from, to), Math.max(from, to), 6).map(z => {
  const x = a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z); return { minX: x - 9, maxX: x + 9, minZ: z, maxZ: z + 6, minY: 22 };
});
const pylon = ({ x, z }: { x: number; z: number }): FarHole => ({ minX: x - 9, maxX: x + 9, minZ: z - 9, maxZ: z + 9 });
export type FarShoreId = Extract<RegionId, 'harbourfront' | 'sentosa'>;
export const FAR_SHORES: Record<FarShoreId, FarShore> = {
  harbourfront: { towards: 1, from: lookouts(1, 210, 109), holes: [
    { minX: -5000, maxX: 5000, minZ: 211, maxZ: 5000 }, { minX: 101, maxX: 117, minZ: 192.9, maxZ: 5000 },
    { minX: 40, maxX: 125, minZ: HARBOURFRONT_RAIL_END.z - .1, maxZ: 5000, minY: 5, maxY: 22 },
    ...straitPiers(straitRail('harbourfront')).map(p => ({ minX: p.x - 1, maxX: p.x + 1, minZ: p.z - 1, maxZ: p.z + 1 })), ...cable(STRAIT_CABLE.tower, STRAIT_CABLE.pylon, 72, 205), pylon(STRAIT_CABLE.pylon)] },
  sentosa: { towards: -1, from: lookouts(-1, -205, 108), holes: [
    { minX: -5000, maxX: 5000, minZ: -5000, maxZ: -206 }, { minX: 100, maxX: 116, minZ: -5000, maxZ: -189.8 },
    { minX: 50, maxX: 54, minZ: -5000, maxZ: SENTOSA_RAIL_END.z + .1, maxY: 9 }, ...cable({ x: STRAIT_CABLE.imbiah.x - STRAIT_OFFSET.x, z: STRAIT_CABLE.imbiah.z - STRAIT_OFFSET.z }, SENTOSA_STRAIT_CABLE.pylon, -206, -74)] },
};
