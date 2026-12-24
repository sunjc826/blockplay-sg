/**
 * The far side of the water as it is stored in `far-shores/`: `scripts/bake-far-shores.mjs` writes it, `far-shore.ts`
 * reads it. A header, then columns of whole numbers one after another, zipped.
 */
import type { PalmSpecies } from './palm-species';
import type { PlantSpecies } from './plant-species';
import type { Lettering } from './scene-kit';

export interface FarSurface {
  color: string; roughness: number; metalness: number; emissive?: string; glow?: number; opacity?: number;
  double?: boolean;
  /** Its faces, or its boxes, each have a colour of their own. */
  tinted?: boolean; dyed?: boolean; data?: Record<string, unknown>;
}
export type FarTree = { palm: PalmSpecies } | { plant: PlantSpecies };
/** A sign: its lettering, width and height, and where it hangs as the sixteen numbers of a matrix. */
export interface FarSign { lettering: Lettering; w: number; h: number; matrix: number[] }
export interface FarHeader {
  /** Fingerprint of the district it was baked from (scripts/lib/far-shore-world.ts). */
  print: string;
  signs: FarSign[]; surfaces: FarSurface[]; boxes: number[]; faces: number[]; corners: number[]; trees: FarTree[]; planted: number[];
}
/** Centimetres and millimetres each whole number stands for: across the ground, up, a box's sides, a turn. */
export const FAR_UNIT = { across: .02, up: .002, floor: -8, side: .01, turn: 1 / 32767 } as const;
/**
 * The columns, in order: a box's middle, sides and turn; a corner's place, as its step from the one before; which corners
 * a face has, as how far each is behind the newest one so far; a tree's place and height; and last the colours
 * of the boxes and faces that have their own, surface by surface.
 */
export const FAR_COLUMNS = { box: 10, corner: 3, tree: 4 } as const;
