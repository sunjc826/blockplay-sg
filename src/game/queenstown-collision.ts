import { queenstownTerrainHeight } from './queenstown-terrain';
import { QUEENSTOWN_KERBED } from './queenstown-roads';
import { createRegionMovement } from './region-collision';
export type { Obstacle, Position2D } from './region-collision';

/** The ground's height: the hillside's own, with the carriageways a kerb below their pavements on it. */
export const QUEENSTOWN_BOUNDS = { minX: -260, maxX: 260, minZ: -212, maxZ: 212, groundHeight: (x: number, z: number) => queenstownTerrainHeight(x, z) + QUEENSTOWN_KERBED.height(x, z) };
const movement = createRegionMovement(QUEENSTOWN_BOUNDS);
export const canOccupy = movement.canOccupy;
export const moveInQueenstown = movement.move;
