import * as THREE from 'three';
import { hitSurface, patchSurface, type SurfaceKind } from './fps-surfaces';

/**
 * What an armour-piercing round goes on through (the `penetration` trait): people, and cover no deeper than this in
 * metres along its path. The match host, the range and every screen's copy of the round ask the same question here.
 * Whatever is not known to be something lighter reads as concrete (`classifySurface`), so anything in doubt stops it.
 */
export const THIN_COVER: Readonly<Record<SurfaceKind, number>> = { wood: 1.3, metal: .3, glass: .5, foliage: 1.3, concrete: .12, dirt: 0, flesh: 0 };
/** A tree is solid wood, unlike a crate or a stall: only a slim trunk or the edge of a stout one lets a round by. */
const TRUNK = .3, TREE = /tree|trunk|bark/i;
const DEEPEST = Math.max(...Object.values(THIN_COVER));
/** Parts this close together are one thing: a crate and the battens on it. */
const TOUCHING = .03;
const forward = new THREE.Raycaster(), back = new THREE.Raycaster(), at = new THREE.Vector3(), heading = new THREE.Vector3();
const local = new THREE.Matrix4(), instance = new THREE.Matrix4(), turned = new THREE.Vector3(), normal = new THREE.Vector3(), normalMatrix = new THREE.Matrix3(), size = new THREE.Vector3();

/** Positive where the ray leaves the solid this face belongs to, whichever way the mesh is turned or mirrored. */
function facing(hit: THREE.Intersection, direction: THREE.Vector3) {
  local.copy(hit.object.matrixWorld);
  if (hit.instanceId !== undefined) { (hit.object as THREE.InstancedMesh).getMatrixAt(hit.instanceId, instance); local.multiply(instance); }
  normal.copy(hit.face!.normal).applyNormalMatrix(normalMatrix.getNormalMatrix(local));
  return turned.copy(direction).transformDirection(local.invert()).dot(hit.face!.normal);
}
/** A sheet drawn as a single face: a sign, an awning, a panel of cladding. */
function flat(hit: THREE.Intersection) {
  const geometry = (hit.object as THREE.Mesh).geometry;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  geometry.boundingBox!.getSize(size);
  return Math.min(size.x, size.y, size.z) < .005;
}

function ofTree(hit: THREE.Intersection) {
  const material = (hit.object as THREE.Mesh).material;
  if (TREE.test((Array.isArray(material) ? material[hit.face?.materialIndex ?? 0] : material)?.name ?? '')) return true;
  for (let node: THREE.Object3D | null = hit.object; node; node = node.parent) if (TREE.test(node.name)) return true;
  return false;
}

/**
 * How far a round that has just met cover at `point` travels before it is out on the other side, or null when the cover
 * stops it. `candidates` are the meshes near the path and `accept` the hits that are cover at all.
 */
export function throughCover(candidates: readonly THREE.Object3D[], point: { x: number; y: number; z: number }, direction: { x: number; y: number; z: number }, accept: (hit: THREE.Intersection) => boolean): number | null {
  heading.set(direction.x, direction.y, direction.z).normalize();
  const reach = DEEPEST + .1, list = candidates as THREE.Object3D[];
  forward.set(at.set(point.x, point.y, point.z).addScaledVector(heading, -.01), heading); forward.near = 0; forward.far = reach + .01;
  const fronts = forward.intersectObjects(list, false).filter(hit => hit.face && accept(hit));
  back.set(at.set(point.x, point.y, point.z).addScaledVector(heading, reach), turned.copy(heading).negate()); back.near = 0; back.far = reach + .01;
  const backs = back.intersectObjects(list, false).filter(hit => hit.face && accept(hit));
  // Each thing's own way in and out, so that a batten let into a crate does not end the crate.
  type Part = { edges: [number, 1 | -1][]; kind: SurfaceKind; deepest: number; flat: boolean; level: boolean };
  const parts = new Map<string, Part>();
  const part = (hit: THREE.Intersection) => {
    const key = `${hit.object.uuid}:${hit.instanceId ?? ''}:${patchSurface(hit) ?? ''}`; let found = parts.get(key);
    if (!found) { const upright = normal.y; const kind = hitSurface(hit, upright); parts.set(key, found = { edges: [], kind, deepest: kind === 'wood' && ofTree(hit) ? TRUNK : THIN_COVER[kind], flat: flat(hit), level: Math.abs(upright) > .7 }); }
    return found;
  };
  for (const hit of fronts) { const out = facing(hit, heading) > 0, p = part(hit); if (p.flat) p.edges.push([hit.distance - .01, 1], [hit.distance - .01, -1]); else if (!out) p.edges.push([hit.distance - .01, 1]); }
  for (const hit of backs) { const out = facing(hit, heading) > 0, p = part(hit); if (p.flat) p.edges.push([reach - hit.distance, 1], [reach - hit.distance, -1]); else if (out) p.edges.push([reach - hit.distance, -1]); }
  const spans: { from: number; to: number; part: Part }[] = [];
  for (const p of parts.values()) {
    p.edges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    let depth = 0, from = 0;
    for (const [x, way] of p.edges) {
      if (way === 1) { if (!depth++) from = x; }
      else if (depth > 0 && !--depth) spans.push({ from, to: x, part: p });
    }
    if (depth) spans.push({ from, to: Infinity, part: p });
  }
  spans.sort((a, b) => a.from - b.from);
  let end = 0, limit = Infinity, sheet: Part | undefined, solid = false;
  for (const span of spans) {
    if (span.from > end + TOUCHING) break;
    end = Math.max(end, span.to);
    if (span.part.flat) sheet ??= span.part; else { solid = true; limit = Math.min(limit, span.part.deepest); }
  }
  // Ground, water and floors drawn as one face have nothing to come out of; nor has a wall that is only its face.
  if (!solid) { if (!sheet || sheet.level || THIN_COVER[sheet.kind] < THIN_COVER.metal) return null; limit = THIN_COVER[sheet.kind]; }
  return end <= limit ? end : null;
}

/**
 * The things one stretch of a round's flight meets, nearest first, as far as the one that stops it. `passes` is how many
 * it may still go through; `body` names whoever a hit belongs to, met once however many parts of them are in the way.
 */
export function roundPath<T extends { distance: number }>(hits: readonly T[], passes: number, body: (hit: T) => string | number | undefined, through: (hit: T) => number | null, met = new Set<string | number>()) {
  const struck: T[] = []; let clear = -Infinity, stopped = false;
  for (const hit of hits) {
    const who = body(hit);
    if (who !== undefined ? met.has(who) : hit.distance < clear) continue;
    struck.push(hit);
    if (struck.length > passes) { stopped = true; break; }
    if (who !== undefined) { met.add(who); continue; }
    const depth = through(hit);
    if (depth === null) { stopped = true; break; }
    clear = hit.distance + depth + .01;
  }
  return { struck, stopped, clear };
}
