/**
 * What crosses the water between HarbourFront and Sentosa over the boardwalk: the cable car's ropes and the Sentosa
 * Express's beam. Both districts draw all of it from the numbers here, so it does not move when the border is crossed.
 */
import * as THREE from 'three';
import { boundaryScenery } from './scenery-marks';
import type { Obstacle } from './region-collision';
import type { SceneKit } from './scene-kit';

/** How far Sentosa's metres lie from HarbourFront's: a place here is there with these taken off. */
export const STRAIT_OFFSET = { x: 1, z: 415 };
const toSentosa = <T extends { x: number; z: number }>(p: T): T => ({ ...p, x: p.x - STRAIT_OFFSET.x, z: p.z - STRAIT_OFFSET.z });

/** The cable car over the water, in HarbourFront's metres: Tower Two's station, the pylon in the harbour, Imbiah's station. */
export const STRAIT_CABLE = { tower: { x: -130, y: 46, z: 52 }, pylon: { x: -67.8, y: 50, z: 200 }, imbiah: { x: -29, y: 20.4, z: 355 } };
export const SENTOSA_STRAIT_CABLE = { pylon: toSentosa(STRAIT_CABLE.pylon), tower: toSentosa(STRAIT_CABLE.tower) };

/** Where HarbourFront's straight beam ends, in its own metres, and Sentosa's in its. The beam comes down between them. */
export const HARBOURFRONT_RAIL_END = { x: 123, y: 19.6, z: 181 }, SENTOSA_RAIL_END = { x: 52, y: 7.8, z: -186 };
const PIERS = [.2, .5, .8];
/** Where its piers stand on a line of `straitRail`. */
export const straitPiers = (line: readonly THREE.Vector3[]) => PIERS.map(at => line[Math.round(at * (line.length - 1))]);
/**
 * The bend over the water as a line in the metres of the district asking. It keeps beside the boardwalk while it comes
 * down and crosses over it low, so that a helicopter leaving over the boardwalk has room above it and below.
 */
export function straitRail(side: 'harbourfront' | 'sentosa', step = 3) {
  const a = toSentosa(HARBOURFRONT_RAIL_END), b = SENTOSA_RAIL_END, move = side === 'sentosa' ? { x: 0, z: 0 } : STRAIT_OFFSET;
  const curve = new THREE.CubicBezierCurve3(new THREE.Vector3(a.x, a.y, a.z), new THREE.Vector3(a.x, 12, a.z + 40), new THREE.Vector3(b.x, b.y + .7, b.z - 34), new THREE.Vector3(b.x, b.y, b.z));
  return curve.getSpacedPoints(Math.ceil(curve.getLength() / step)).map(p => new THREE.Vector3(p.x + move.x, p.y, p.z + move.z));
}
/** Draws the bend on its piers, down to `bed`; `edge` is how far from its middle the district can be flown in. */
export function buildStraitRail(kit: SceneKit, side: 'harbourfront' | 'sentosa', material: THREE.Material, bed: number, edge: number) {
  const line = straitRail(side), overhead = kit.scene.userData.traversalObstacles ??= [] as Obstacle[];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], beam = kit.box((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, 1.2, 1.4, a.distanceTo(b) + .25, material, kit.scene, true);
    beam.rotation.order = 'YXZ'; beam.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); beam.rotation.x = -Math.asin((b.y - a.y) / a.distanceTo(b));
    if (Math.abs(a.z) > edge && Math.abs(b.z) > edge) { boundaryScenery(beam); continue; }
    overhead.push({ minX: Math.min(a.x, b.x) - .7, maxX: Math.max(a.x, b.x) + .7, minZ: Math.min(a.z, b.z), maxZ: Math.max(a.z, b.z), minY: Math.min(a.y, b.y) - .8, maxY: Math.max(a.y, b.y) + .8 });
  }
  for (const p of straitPiers(line)) {
    const top = p.y - .7;
    kit.box(p.x, (top + bed) / 2, p.z, 1.4, top - bed, 1.4, material, kit.scene, true);
    if (Math.abs(p.z) < edge) kit.obstacles.push({ minX: p.x - .75, maxX: p.x + .75, minZ: p.z - .75, maxZ: p.z + .75, minY: bed, maxY: top });
  }
}
