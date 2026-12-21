/**
 * Marina Bay's ground at street level (marina-streets, street-ground): the streets' own ground, the lawn the east
 * and south of the district stand on cut back to the kerb, the scene's flat slabs trimmed back to the footways, and
 * the paved ground of the landmarks stopped where the footways begin. World metres; laid after the authored scene
 * has been compacted.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { PlanPoint } from './level-plan';
import { buildStreetGround, type StreetGroundKit } from './street-ground';
import { cutBands, meshTriangles } from './kerbed-ground';
import type { RoadField } from './road-field';
import { behindFootways, clipToField } from './terrain-kerb-cut';
import { withoutWater } from './heartland-streets';
import { lazyRaycast } from './heartland-street-ground';
import { MARINA_KERBED, marinaCrossingRamps, marinaStreetRects, type StreetRect } from './marina-streets';
import { MARINA_RIVER } from './marina-river';
import { MARINA_BASIN } from './marina-basin';

/** The district's ground out past its edge. */
const EDGE = { minX: -216, maxX: 246, minZ: -210, maxZ: 186 };
/** The lawn, as the rectangles it was always laid in: everything east of the bay's apron and south of the west bank's
 * paving (marina-west-bank lays the city's paved ground west of x -44 and north of z 106). */
const LAWNS: readonly StreetRect[] = [
  { minX: -56.4, maxX: 53, minZ: 39.5, maxZ: 106 }, { minX: 53, maxX: EDGE.maxX, minZ: 30, maxZ: 106 },
  { minX: EDGE.minX, maxX: EDGE.maxX, minZ: 106, maxZ: EDGE.maxZ },
  { minX: -44, maxX: EDGE.maxX, minZ: EDGE.minZ, maxZ: -54 }, { minX: 53, maxX: EDGE.maxX, minZ: -54, maxZ: 30 },
];

/**
 * The land the streets are cut out of: the district with its water left out, so nothing of the street ground's bed
 * lies under the bay or the river. The river's upper reach is a notch in the west edge; the reach between the two
 * bridges and the bay with the river's mouth are holes. Under the two bridges the land runs on, and the streets with it.
 */
export function marinaStreetLand(): PlanPoint[] {
  const r = MARINA_RIVER, [upper, lower] = r.bridges, n = r.banks.north, s = r.banks.south;
  const upstream = (bank: readonly PlanPoint[], cut: readonly PlanPoint[]) => [...cut.filter(p => p[0] < bank[upper.from][0] - .01), bank[upper.from]];
  const downstream = (bank: readonly PlanPoint[], cut: readonly PlanPoint[]) => [bank[lower.to], ...cut.filter(p => p[0] > bank[lower.to][0] + .01)];
  const outer: PlanPoint[] = [[EDGE.minX, EDGE.minZ], [EDGE.maxX, EDGE.minZ], [EDGE.maxX, EDGE.maxZ], [EDGE.minX, EDGE.maxZ], ...upstream(s, r.south), ...upstream(n, r.north).reverse()];
  const between: PlanPoint[] = [...n.slice(upper.to, lower.from + 1), ...s.slice(upper.to, lower.from + 1).reverse()];
  // The bay's west wall stands on x -48; the river's mouth opens through it.
  const wall = MARINA_BASIN.north.minX;
  const bay: PlanPoint[] = [[wall, MARINA_BASIN.north.minZ], ...MARINA_BASIN.corner, ...[...MARINA_BASIN.rim].reverse(), [wall, r.mouth.south], ...downstream(s, r.south).reverse(), ...downstream(n, r.north), [wall, r.mouth.north]];
  return withoutWater(outer, [between, bay]);
}

/** A rectangle with others taken out of it, as rectangles. */
export function withoutRects(rect: StreetRect, cuts: readonly StreetRect[]): StreetRect[] {
  let parts = [rect];
  for (const c of cuts) parts = parts.flatMap(p => {
    if (c.minX >= p.maxX - 1e-6 || c.maxX <= p.minX + 1e-6 || c.minZ >= p.maxZ - 1e-6 || c.maxZ <= p.minZ + 1e-6) return [p];
    const out: StreetRect[] = [], x0 = Math.max(p.minX, c.minX), x1 = Math.min(p.maxX, c.maxX);
    if (c.minX > p.minX) out.push({ ...p, maxX: c.minX });
    if (c.maxX < p.maxX) out.push({ ...p, minX: c.maxX });
    if (c.minZ > p.minZ) out.push({ minX: x0, maxX: x1, minZ: p.minZ, maxZ: c.minZ });
    if (c.maxZ < p.maxZ) out.push({ minX: x0, maxX: x1, minZ: c.maxZ, maxZ: p.maxZ });
    return out;
  });
  return parts.filter(p => p.maxX - p.minX > .02 && p.maxZ - p.minZ > .02);
}

/** Flat ground cut back to a field's edge, kept from the first build: the streets are fixed, and the cut is most of the cost. */
const kept = new Map<string, Float32Array>();
/**
 * A flat piece of ground cut back to where `field` is not negative, each triangle at the height it was laid at. Unlike
 * the street ground's own `offRoad` it is not cut fine round the crossings or lowered with their dropped kerbs: for
 * ground that stops short of them.
 */
function cutFlat(name: string, geometry: THREE.BufferGeometry, field: RoadField) {
  let positions = kept.get(name);
  if (!positions) {
    const { triangles, heights } = meshTriangles(geometry), cut = cutBands(triangles, field, [0], { maxEdge: 6, tags: heights }).bands[1];
    positions = new Float32Array(cut.tags.length * 9);
    cut.tags.forEach((y, t) => {
      // Wound to face up, whichever way the piece came out of the cut.
      const q = cut.triangles.slice(t * 6, t * 6 + 6), up = (q[2] - q[0]) * (q[5] - q[1]) - (q[4] - q[0]) * (q[3] - q[1]) < 0, order = up ? [0, 1, 2] : [0, 2, 1];
      order.forEach((c, i) => positions!.set([q[c * 2], y, q[c * 2 + 1]], t * 9 + i * 3));
    });
    kept.set(name, positions);
  }
  geometry.dispose();
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(positions.slice(), 3)); out.computeVertexNormals();
  // Laid ground: the surface ownership pass leaves it to the ground cover, as it does the street ground's own.
  out.userData.laidGround = true;
  return out;
}

export interface MarinaStreetKit extends StreetGroundKit {
  /** The scene's shared unit box. */
  unit: THREE.BufferGeometry;
  box(x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material, parent?: THREE.Object3D, shadow?: boolean): THREE.Mesh;
  tarmac: THREE.Material; grass: THREE.Material;
}

/** Anything this low lies on the ground as paving, a slab or paint: it may not lie over a street. */
const LOW = .61;

export function buildMarinaStreetGround(kit: MarinaStreetKit) {
  const { scene } = kit, undo: (() => void)[] = [];
  const streets = buildStreetGround(kit, MARINA_KERBED, { key: 'marina-bay', land: marinaStreetLand(), tarmac: kit.tarmac });
  // A crossing's dropped kerbs slope further into the pavement than a narrow footway is wide: granite laid over all of it.
  for (const r of marinaCrossingRamps()) streets.addPaving(new THREE.PlaneGeometry(r.maxX - r.minX, r.maxZ - r.minZ).rotateX(-Math.PI / 2).translate((r.minX + r.maxX) / 2, 0, (r.minZ + r.maxZ) / 2));
  // The lawn is one sheet, cut back to the kerb: its own triangles are where grass grows (`exactFootprint`). It is
  // left out under the crossings' ramps, which are granite from kerb to back, so none of it has to come down with them.
  {
    const ramps = marinaCrossingRamps();
    const parts = LAWNS.flatMap(lawn => withoutRects(lawn, ramps)).map(r => { const part = new THREE.PlaneGeometry(r.maxX - r.minX, r.maxZ - r.minZ).rotateX(-Math.PI / 2).translate((r.minX + r.maxX) / 2, -.02, (r.minZ + r.maxZ) / 2); const flat = part.toNonIndexed(); part.dispose(); return flat; });
    // The aprons, courts and forecourts lie on it a few centimetres up: drawn a little away from the eye, it does not
    // flicker through them from across the district.
    const turf = kit.grass.clone() as THREE.MeshStandardMaterial; turf.polygonOffset = true; turf.polygonOffsetFactor = 1; turf.polygonOffsetUnits = 4; kit.material(turf);
    const lawn = new THREE.Mesh(kit.geo(cutFlat('marina-lawn', mergeGeometries(parts, false)!, MARINA_KERBED.field())), turf);
    lawn.name = 'marina-lawn'; lawn.userData.exactFootprint = true; lawn.receiveShadow = true; scene.add(lawn); undo.push(lazyRaycast(lawn)); parts.forEach(part => part.dispose());
  }
  const rects = marinaStreetRects(), back = behindFootways(MARINA_KERBED);
  /** The back of the footways, 0.3 m in under them, so no slit is left between a footway and the paving beyond it. */
  const under: RoadField = { ...back, signed: (x, z) => back.signed(x, z) + .3, inside: (x, z) => back.signed(x, z) + .3 < 0 };
  return {
    streets,
    /**
     * Every flat box of the scene that reaches into a straight street's ground is cut back to the footway: the
     * pieces left are boxes still, so the ground cover goes on reading them as it did. Call it once the boxes stand
     * where they will (after compaction and the snap to the module).
     */
    trimBoxes() {
      let trimmed = 0;
      for (const child of [...scene.children]) {
        if (!(child instanceof THREE.Mesh) || child.geometry !== kit.unit || child instanceof THREE.InstancedMesh) continue;
        if (child.rotation.x || child.rotation.y || child.rotation.z || child.position.y + child.scale.y / 2 > LOW) continue;
        const { x, y, z } = child.position, w = child.scale.x, h = child.scale.y, d = child.scale.z;
        const rect = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
        if (!rects.some(c => c.minX < rect.maxX - 1e-6 && c.maxX > rect.minX + 1e-6 && c.minZ < rect.maxZ - 1e-6 && c.maxZ > rect.minZ + 1e-6)) continue;
        scene.remove(child); trimmed++;
        for (const p of withoutRects(rect, rects)) {
          const piece = kit.box((p.minX + p.maxX) / 2, y, (p.minZ + p.maxZ) / 2, p.maxX - p.minX, h, p.maxZ - p.minZ, child.material as THREE.Material, scene, child.castShadow);
          piece.name = child.name; Object.assign(piece.userData, child.userData);
        }
      }
      return trimmed;
    },
    /** A flat piece of the west bank's ground that lies on its footways (a verge): cut back to the kerb and lowered with the dropped kerbs. */
    offRoad: streets.offRoad,
    /** A flat piece of the west bank's ground (paving, a square, a lane) stopped a hand under the back of the footways. */
    underFootways: (name: string, geometry: THREE.BufferGeometry) => cutFlat(`marina-${name}`, geometry, under),
    /** A landmark's own paved ground (a walk, a mall's paving, a forecourt) stopped where the streets' footways begin. */
    behindFootways(mesh: THREE.Mesh) {
      const cut = clipToField(mesh.geometry, back);
      mesh.geometry.dispose(); mesh.geometry = kit.geo(cut);
    },
    /** The verge trees and crossing bollards for the scene to stand, and the undo for the world's dispose. */
    finish() { const laid = streets.finish(); undo.push(laid.dispose); return { trees: laid.trees, bollards: laid.bollards, dispose: () => undo.forEach(u => u()) }; },
  };
}
