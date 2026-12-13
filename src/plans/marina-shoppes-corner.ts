/** The Shoppes on its own, to orbit. The finish this was drawn for is built, so this is the built piece
 * (src/game/marina-shoppes.ts). */
import type * as THREE from 'three';
import { buildMarinaShoppes } from '../game/marina-shoppes';

export const buildShoppesCorner = async (): Promise<THREE.Object3D> => buildMarinaShoppes().group;
