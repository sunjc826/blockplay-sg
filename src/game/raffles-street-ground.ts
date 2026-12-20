/**
 * Raffles Place's streets at street level (street-ground.ts), as the CBD's are (Robinson Road and Raffles Place
 * photographs, 2024 and 2026): the whole district is paved, the concrete runs down the quay wall to the river, and
 * no turf is laid under it where the greens are. Which street does what is in raffles-layout (`RafflesStreetFinish`,
 * `RAFFLES_STREETS`).
 */
import * as THREE from 'three';
import { smoothPlanLine } from './level-plan';
import { buildStreetGround, type StreetGroundKit } from './street-ground';
import { RAFFLES_GREENS, RAFFLES_LAND, RAFFLES_ROAD_DROP, RAFFLES_STREETS, insideRafflesWater } from './raffles-layout';

/** The level the ground cover lays the district's broad ground at, and the carriageway a kerb below it. */
export const PAVE = -0.018, ROAD = PAVE - RAFFLES_ROAD_DROP;

export type RafflesStreetKit = StreetGroundKit;

export function buildRafflesStreetGround(kit: RafflesStreetKit, materials: { tarmac: THREE.Material }) {
  return buildStreetGround(kit, RAFFLES_STREETS, {
    key: 'raffles-place', land: RAFFLES_LAND, tarmac: materials.tarmac, pave: PAVE,
    pavement: { greens: RAFFLES_GREENS.map(green => smoothPlanLine(green.outline, true, 5)), wall: 2.504 },
    water: insideRafflesWater, within: (x, z) => x > -288 && x < 288 && z > -132 && z < 263,
  });
}
