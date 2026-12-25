/**
 * The ground of a district laid out from a plan (`PlanArea` and `PlanStreet`, level-plan.ts) at street level: the
 * streets' ground (street-ground.ts), with the district paved wall to wall in concrete off the carriageway, then the
 * plan's lawns, squares and walking streets, and the scene's own flat patches, laid on it, each cut back to the kerb. Chinatown, Geylang, Kampong
 * Glam, Katong and Little India lay their ground this way. Nothing here collides.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { planOutline, planPath, planRibbon, type PlanArea, type PlanPoint, type PlanStreet } from './level-plan';
import type { KerbedStreets } from './kerbed-streets';
import type { SceneKit } from './scene-kit';
import type { RegionId } from './region-ids';
import { streetGroundSteps, type StreetGroundOptions } from './street-ground';
import { takeAllSteps } from './district-standby';
import { clearOfPassages } from './passages';
import { streetKeepClear } from './street-furniture';
import { getFpsDistrict } from './fps-districts';
import { zoneSectors } from './zone-sectors';
import { DISTRICT_TEAM_ARENAS } from './district-team-arenas';
import type { WorldZoneId } from './world-zones';

const shapeOf = (outline: readonly PlanPoint[]) => { const shape = new THREE.Shape(); outline.forEach((q, i) => i ? shape.lineTo(q[0], -q[1]) : shape.moveTo(q[0], -q[1])); shape.closePath(); return shape; };

export interface PlanGroundOptions {
  key: string;
  /** The land the streets are cut out of, past the district's edge. */
  land: readonly PlanPoint[];
  areas: readonly PlanArea[];
  streets: readonly PlanStreet[];
  tarmac: string;
  lawn: THREE.Material; square: THREE.Material; lane: THREE.Material;
  /** Water the land has no pavement over (a river): its outlines. */
  waters?: readonly (readonly PlanPoint[])[];
  markings?: StreetGroundOptions['markings'];
}

/**
 * The district's ground, laid when `finish` is called, once the scene has handed over every flat patch of its own
 * (`flat`): a lawn is left out of the concrete, so the concrete is laid last of all.
 */
export function planGround(kit: SceneKit, kerbed: KerbedStreets, options: PlanGroundOptions) {
  const { scene, geo, mat } = kit;
  const ownMaterials: THREE.Material[] = [], ownTextures: THREE.Texture[] = [];
  const flatPart = (outline: readonly PlanPoint[], y: number) => { const part = new THREE.ShapeGeometry(shapeOf(outline)).rotateX(-Math.PI / 2).translate(0, y, 0); return part.index ? part.toNonIndexed() : part; };
  const greens: (readonly PlanPoint[])[] = options.areas.filter(area => area.kind === 'planting').map(area => planOutline(area));
  const layers = new Map<THREE.Material, THREE.BufferGeometry[]>();
  /** A flat patch laid on the ground at `y`: a lawn if its material is the district's lawn, paving otherwise. */
  const flat = (outline: readonly PlanPoint[], material: THREE.Material, y: number) => {
    if (material === options.lawn) greens.push(outline);
    else layers.set(material, [...layers.get(material) ?? [], flatPart(outline, y)]);
  };
  for (const area of options.areas) if (area.kind !== 'planting') flat(planOutline(area), options.square, 0.002);
  for (const street of options.streets) if (street.kind !== 'road') flat(planRibbon(planPath(street), street.width), options.lane, 0.006);
  const inside = (outline: readonly PlanPoint[], x: number, z: number) => {
    let hit = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [xi, zi] = outline[i], [xj, zj] = outline[j];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) hit = !hit;
    }
    return hit;
  };
  const waters = options.waters ?? [];
  return {
    flat,
    /**
     * Lays the ground, then the verges' trees and the crossings' bollards, which stop a bullet and a body, where they
     * are clear of what already stands, of the edge and of the places someone is put down (`own`, and the zone's).
     * Call it once everything else stands; returns the undo to call when the world is disposed.
     */
    finish(...of: Parameters<typeof finishSteps>) { return takeAllSteps(finishSteps(...of)); },
    finishSteps,
  };
  /** `finish`, able to stop between its parts. */
  function* finishSteps(region: RegionId, own: readonly { x: number; z: number }[], edge: { minX: number; maxX: number; minZ: number; maxZ: number }, bollard: THREE.Material) {
    const streets = yield* streetGroundSteps({ scene, geo, material: m => ownMaterials.push(m), texture: t => ownTextures.push(t) }, kerbed, {
      key: options.key, land: options.land, tarmac: mat(options.tarmac, 0.9), pave: -0.018,
      // Concrete wall to wall, but not under the lawns or over the water.
      pavement: { greens: [...greens, ...waters] },
      ...(waters.length ? { water: (x: number, z: number) => waters.some(w => inside(w, x, z)) } : {}),
      markings: options.markings,
    });
    // The lawns are one piece, cut back to the kerb where a road runs along one: ground cover grows grass inside
    // its own triangles (`exactFootprint`).
    const lawns = greens.map(outline => flatPart(outline, -0.07));
    const lawn = new THREE.Mesh(geo(yield* streets.offRoadSteps('lawns', mergeGeometries(lawns, false)!)), options.lawn);
    lawn.receiveShadow = true; lawn.userData.exactFootprint = true; scene.add(lawn); lawns.forEach(part => part.dispose());
    // Squares, the walking streets and the rest are draped paving: ground cover keeps grass off exactly where they
    // lie and leaves their height alone. Each stops at the kerb; a walk that meets a road goes over on a zebra.
    for (const [i, [material, parts]] of [...layers].entries()) {
      const mesh = new THREE.Mesh(geo(yield* streets.offRoadSteps(`layer-${i}`, mergeGeometries(parts, false)!)), material);
      mesh.userData.groundPaving = true; mesh.receiveShadow = true; scene.add(mesh); parts.forEach(part => part.dispose());
    }
    // The practice range's start, targets and vehicles too (a tree by the helicopter would stop it taking off), the
    // sectors' anchors, and the arenas' starts, patrols and control points with their stations.
    const range = getFpsDistrict(region as WorldZoneId), vehicles = Object.values(range.vehicles);
    const arenas = DISTRICT_TEAM_ARENAS.filter(a => a.region === region);
    const marks: { x: number; z: number }[] = [range.spawn, ...range.targets,
      ...zoneSectors(region as WorldZoneId).flatMap(s => [...s.anchors, ...s.foodAnchors ?? []]),
      ...arenas.flatMap(a => [...Object.values(a.spawns).flat(), ...a.patrols, ...(a.sites ?? []).flatMap(s => [s, { x: s.x, z: s.z - 5.5 }])])];
    const ground = yield* streets.finishSteps(), kept = streetKeepClear(region, own);
    const unclaimed = (x: number, z: number, room: number) => kept(x, z, room) && marks.every(p => Math.hypot(p.x - x, p.z - z) > room + 1.5) && vehicles.every(v => Math.hypot(v.x - x, v.z - z) > room + 6);
    const fits = (x: number, z: number, r: number) => x > edge.minX + 4 && x < edge.maxX - 4 && z > edge.minZ + 4 && z < edge.maxZ - 4 && clearOfPassages(region as WorldZoneId, x, z, r)
      && !kit.obstacles.some(o => x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
    for (const t of ground.trees) if (fits(t.x, t.z, 1.5) && unclaimed(t.x, t.z, 4)) { kit.plant((['yellow-rain-tree', 'tembusu', 'rain-tree'] as const)[t.species], t.x, t.z, 8); kit.solid(t.x, t.z, 1.2, 1.2); }
    for (const b of ground.bollards) if (fits(b.x, b.z, .3) && unclaimed(b.x, b.z, 2.5)) { kit.cylinder(b.x, 0.45, b.z, 0.1, 0.9, bollard); kit.solid(b.x, b.z, 0.25, 0.25); }
    return () => { ground.dispose(); ownMaterials.forEach(m => m.dispose()); ownTextures.forEach(t => t.dispose()); };
  }
}
