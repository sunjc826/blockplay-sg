import { marinaBounds } from './marina-layout';
import { createRegionMovement, type RegionBounds } from './region-collision';
import { MARINA_KERBED } from './marina-streets';
export type { Obstacle, Position2D } from './region-collision';

/** The district's edge. Its ground is flat but for the roads, which lie a kerb below the pavements (marina-streets). */
export const MARINA_BOUNDS: RegionBounds = { ...marinaBounds({ minX: -338, maxX: 388, minZ: -328, maxZ: 288 }), groundHeight: MARINA_KERBED.height };
const movement = createRegionMovement(MARINA_BOUNDS);
export const canOccupy = movement.canOccupy;
export const moveInMarina = movement.move;
