/** The ground plan stood up as plain volumes: streets and ground as flat colour, blocks as grey solids.
 * Meshes carry names, so a sight ray through the massing reports what it struck. */
import * as THREE from 'three';
import { planAreasInOrder, planOutline, planPath, planRibbon, streetPavement, type LevelPlan, type PlanAreaKind, type PlanPoint } from './level-plan';

export const PLAN_COLORS: Record<PlanAreaKind | 'road' | 'walk' | 'bridge' | 'block' | 'kept' | 'land', string> = {
  land: '#b9b4a8', water: '#3f7f8c', pavement: '#d6d2c8', plaza: '#e6dfcf', planting: '#7f9f6a', road: '#4a4d52', walk: '#e2d9c3', bridge: '#c9c2b2', block: '#9a9ea6', kept: '#6f7c8f',
};
/** Flat layers are stacked a few centimetres apart so they never fight for the same depth. Water sits above paving, so a quay can be drawn as one outline around the water. */
const LIFT: Record<string, number> = { land: 0, planting: .03, pavement: .06, plaza: .09, water: .12, kerb: .15, road: .2, walk: .2 };

function shapeOf(outline: readonly PlanPoint[]) {
  const shape = new THREE.Shape(); outline.forEach((p, i) => i ? shape.lineTo(p[0], -p[1]) : shape.moveTo(p[0], -p[1])); shape.closePath(); return shape;
}
function flat(outline: readonly PlanPoint[], color: string, y: number, name: string) {
  // The lift alone is too small to separate layers seen from across the district, so each layer is also pulled towards the camera.
  const order = Math.round(y * 100), material = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, polygonOffset: order > 0, polygonOffsetFactor: -order / 3, polygonOffsetUnits: -order * 4 });
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(outline)).rotateX(-Math.PI / 2), material);
  mesh.position.y = y; mesh.name = name; return mesh;
}
function solid(outline: readonly PlanPoint[], color: string, base: number, height: number, name: string) {
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shapeOf(outline), { depth: height, bevelEnabled: false }).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color }));
  mesh.position.y = base; mesh.name = name; return mesh;
}

export function buildPlanMassing(plan: LevelPlan, bounds: { minX: number; maxX: number; minZ: number; maxZ: number }) {
  const group = new THREE.Group(); group.name = `Plan massing: ${plan.id}`;
  const land = flat([[bounds.minX, bounds.minZ], [bounds.maxX, bounds.minZ], [bounds.maxX, bounds.maxZ], [bounds.minX, bounds.maxZ]], PLAN_COLORS.land, LIFT.land, 'Plan ground');
  group.add(land);
  if (!plan.ground) return group;
  for (const area of planAreasInOrder(plan.ground.areas)) group.add(flat(planOutline(area), PLAN_COLORS[area.kind], LIFT[area.kind], `Plan ${area.kind}: ${area.name ?? area.id}`));
  for (const street of plan.ground.streets) {
    const line = planPath(street), label = street.name ?? street.id, pavement = streetPavement(street);
    if (street.kind === 'bridge') { group.add(solid(planRibbon(line, street.width), PLAN_COLORS.bridge, (street.deck ?? 3.6) - .6, .6, `Plan bridge: ${label}`)); continue; }
    if (pavement) group.add(flat(planRibbon(line, street.width + pavement * 2), PLAN_COLORS.pavement, LIFT.kerb, `Plan pavement: ${label}`));
    group.add(flat(planRibbon(line, street.width), PLAN_COLORS[street.kind], LIFT[street.kind], `Plan ${street.kind}: ${label}`));
  }
  for (const block of plan.ground.blocks) group.add(solid(planOutline(block), block.keep ? PLAN_COLORS.kept : PLAN_COLORS.block, block.base ?? 0, block.height, `Plan block: ${block.name ?? block.id}`));
  return group;
}
/** Even light from above with a soft fill, so grey volumes read by their faces without shadows. */
export function planLights() {
  const group = new THREE.Group(), sun = new THREE.DirectionalLight('#ffffff', 2.1); sun.position.set(-120, 260, 160);
  group.add(new THREE.HemisphereLight('#f3f6fb', '#8d8678', 1.5), sun); return group;
}
export function disposePlanGroup(group: THREE.Object3D) {
  group.traverse(node => { const mesh = node as THREE.Mesh; if (!mesh.isMesh) return; mesh.geometry.dispose(); (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(m => m.dispose()); });
}
/** The floor a person would stand on at a spot in the massing: the highest surface no taller than a bridge deck.
 * A block's roof is not a floor, so a spot inside a block stands on the ground under it. */
export function planFloor(massing: THREE.Object3D, x: number, z: number, tallest = 8) {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 400, z), new THREE.Vector3(0, -1, 0), 0, 500);
  return ray.intersectObject(massing, true).map(hit => hit.point.y).filter(y => y <= tallest).reduce((top, y) => Math.max(top, y), 0);
}
