import { createRegionMovement } from './region-collision';
import { rafflesGroundHeight } from './raffles-layout';
export type { Obstacle, Position2D } from './region-collision';

/** The streets' carriageways lie a kerb below the pavements (raffles-layout). */
export const RAFFLES_BOUNDS = { minX: -290, maxX: 290, minZ: -134, maxZ: 265, groundHeight: rafflesGroundHeight };
const movement = createRegionMovement(RAFFLES_BOUNDS);
export const canOccupy = movement.canOccupy;
export const moveInRaffles = movement.move;
