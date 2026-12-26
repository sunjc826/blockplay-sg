import type * as THREE from 'three';
import type { Glow } from './christmas-lights';
import { buildGoat } from './lunar-goat';

/**
 * The year's animal, as one great lantern in the middle of each district's Lunar New Year. The other decorations are the same
 * every year; this is the one part that changes. To add a year: model its animal in a file of its own, as lunar-goat.ts does, and name it here.
 * It faces +x, stands on y = 0 and keeps to 8 m by 3.4 on the ground and about 8 m tall, with its body over head height on thin legs.
 * A year whose animal has not been made yet gets a tower of lanterns, never another year's animal.
 */
export interface LunarAnimal { parts: { geometry: THREE.BufferGeometry; map: THREE.Texture | null }[]; glows: Glow[]; triangles: number }
export const ZODIAC = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'] as const;
export type Zodiac = (typeof ZODIAC)[number];
export const zodiacOf = (year: number): Zodiac => ZODIAC[((year - 4) % 12 + 12) % 12];
export const LUNAR_ANIMALS: Partial<Record<Zodiac, () => LunarAnimal>> = { goat: buildGoat };
