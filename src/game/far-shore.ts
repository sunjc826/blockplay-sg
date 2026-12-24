/**
 * The next district across the water, as it stands there: a still copy of what can be seen of it from this side, taken
 * from the district as built (`pnpm bake:far-shores`). Nobody can go there before crossing: it stops nothing, hides
 * nothing and is flown through. Its trees are planted by the game's own kits, where that district plants them.
 */
import * as THREE from 'three';
import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js';
import { FAR_COLUMNS, FAR_UNIT, type FarHeader } from './far-shore-format';
import type { FarShoreId } from './far-shores';
import { createPalmKit } from './palm-models';
import { createPlantKit } from './plant-models';
import type { RegionId } from './region-ids';
import type { RegionWorld } from './regions';
import { letteringTexture } from './scene-kit';
import type { Steps } from './district-standby';
import { batchTrees } from './tree-wind';
import { WORLD_GATEWAYS } from './world-zones';

/** The shore each district looks across at, and the gateway over the water to it. */
export const FAR_SHORE_OF: Partial<Record<RegionId, FarShoreId>> = { harbourfront: 'sentosa', sentosa: 'harbourfront' };
/** Marks everything of it: no cover, no obstacle to a flight, no part in what keeps out the night. */
const APART = { farShore: true, coverMetricIgnore: true, boundaryScenery: true, coverApart: true, noShadowCast: true };

/** A file for each shore, fetched when a district that looks across at it is wanted. */
const files = () => import.meta.glob<string>('./far-shores/*.bin', { query: '?url', import: 'default', eager: true });
const stored = new Map<FarShoreId, Uint8Array>(), asked = new Map<FarShoreId, Promise<void>>(), settled = new Set<FarShoreId>();
/** Whether a district can be built: it looks across at nothing, or its far shore is here, or could not be had. */
export const farShoreSettled = (id: RegionId) => { const to = FAR_SHORE_OF[id]; return !to || settled.has(to); };
/** Fetches what a district looks across at. Without it the district is built all the same, with open water there; the next load tries again. */
export function loadFarShore(id: RegionId): Promise<void> {
  const to = FAR_SHORE_OF[id]; if (!to || stored.has(to)) return Promise.resolve();
  let coming = asked.get(to);
  if (!coming) {
    coming = (async () => {
      const response = await fetch(files()[`./far-shores/${to}.bin`], { signal: AbortSignal.timeout(8000) }); if (!response.ok) throw new Error(`${response.status}`);
      storeFarShore(to, new Uint8Array(await response.arrayBuffer()));
    })().catch(error => { console.warn(`The shore of ${to} could not be loaded.`, error); }).then(() => { asked.delete(to); settled.add(to); });
    asked.set(to, coming);
  }
  return coming;
}
/** Puts a shore's file in place directly, as tests do. */
export function storeFarShore(id: FarShoreId, file: Uint8Array) { stored.set(id, file); settled.add(id); opened.delete(id); }

interface Opened { header: FarHeader; columns: Int16Array; tints: Uint8Array }
const opened = new Map<FarShoreId, Opened>();
/** The stored shore, unpacked once. */
export function openFarShore(id: FarShoreId): Opened {
  let found = opened.get(id);
  if (!found) {
    const file = stored.get(id); if (!file) throw new Error(`The shore of ${id} has not been loaded`);
    const bytes = gunzipSync(file), view = new DataView(bytes.buffer, bytes.byteOffset), length = view.getUint32(0, true), numbers = view.getUint32(4, true);
    const header = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + length))) as FarHeader, start = 8 + length;
    // Low bytes and then high ones: like beside like packs smaller.
    const columns = new Int16Array(numbers); for (let i = 0; i < numbers; i++) columns[i] = bytes[start + i] | bytes[start + numbers + i] << 8;
    found = { header, columns, tints: bytes.slice(start + numbers * 2) }; opened.set(id, found);
  }
  return found;
}
/** How far over this district the neighbour's own metres lie. */
export function farShoreOffset(id: RegionId, to: FarShoreId) {
  const out = WORLD_GATEWAYS.find(g => g.from === id && g.to === to)!, back = WORLD_GATEWAYS.find(g => g.from === to && g.to === id)!;
  return { x: out.position.x - back.position.x, z: out.position.z - back.position.z };
}

/** Draws it, if it is here. `wait` is for a build taken a step at a time: it stands aside until the file has come. */
export function* farShoreSteps<T extends RegionWorld>(id: RegionId, world: T, wait = false): Steps<T> {
  const to = FAR_SHORE_OF[id]; if (!to) return world;
  while (wait && !settled.has(to)) yield 'frame';
  if (!stored.has(to)) return world;
  const { header, columns, tints } = openFarShore(to), kept: { dispose(): void }[] = [], keep = (thing: { dispose(): void }) => { kept.push(thing); };
  yield 'far shore opened';
  const root = new THREE.Group(), offset = farShoreOffset(id, to); root.name = 'far-shore'; root.position.set(offset.x, 0, offset.z); world.scene.add(root);
  const boxes = header.boxes.reduce((a, b) => a + b, 0), corners = header.corners.reduce((a, b) => a + b, 0), codes = header.faces.reduce((a, b) => a + b, 0) * 3, trees = header.planted.reduce((a, b) => a + b, 0);
  const boxAt = (column: number, i: number) => columns[column * boxes + i], cornersFrom = boxes * FAR_COLUMNS.box, codesFrom = cornersFrom + corners * FAR_COLUMNS.corner, treesFrom = codesFrom + codes;
  const up = (n: number) => (n & 0xffff) * FAR_UNIT.up + FAR_UNIT.floor, side = (n: number) => (n & 0xffff) * FAR_UNIT.side;
  const unit = new THREE.BoxGeometry(1, 1, 1); keep(unit);
  const place = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), matrix = new THREE.Matrix4(), color = new THREE.Color();
  let box = 0, corner = 0, code = 0, dyed = 0;
  const nextTint = () => color.setRGB(tints[dyed * 3] / 255, tints[dyed * 3 + 1] / 255, tints[dyed++ * 3 + 2] / 255, THREE.SRGBColorSpace);
  for (const [n, s] of header.surfaces.entries()) {
    const material = new THREE.MeshStandardMaterial({ color: `#${s.color}`, roughness: s.roughness, metalness: s.metalness, vertexColors: !!s.tinted, side: s.double ? THREE.DoubleSide : THREE.FrontSide,
      ...(s.emissive ? { emissive: `#${s.emissive}`, emissiveIntensity: s.glow } : {}), ...(s.opacity !== undefined ? { transparent: true, opacity: s.opacity } : {}) });
    material.userData = { ...s.data }; keep(material);
    if (header.boxes[n]) {
      const mesh = new THREE.InstancedMesh(unit, material, header.boxes[n]); keep(mesh);
      for (let i = 0; i < header.boxes[n]; i++, box++) {
        place.set(boxAt(0, box) * FAR_UNIT.across, up(boxAt(1, box)), boxAt(2, box) * FAR_UNIT.across); size.set(side(boxAt(3, box)), side(boxAt(4, box)), side(boxAt(5, box)));
        turn.set(boxAt(6, box), boxAt(7, box), boxAt(8, box), boxAt(9, box)).normalize(); mesh.setMatrixAt(i, matrix.compose(place, turn, size)); if (s.dyed) mesh.setColorAt(i, nextTint());
      }
      mesh.computeBoundingBox(); mesh.computeBoundingSphere(); root.add(mesh);
    }
    if (header.faces[n]) {
      const own = new Float32Array(header.corners[n] * 3), last = [0, 0, 0];
      for (let i = 0; i < header.corners[n]; i++, corner++) for (let k = 0; k < 3; k++) {
        last[k] = last[k] + columns[cornersFrom + k * corners + corner] << 16 >> 16; own[i * 3 + k] = k === 1 ? up(last[k]) : last[k] * FAR_UNIT.across;
      }
      const count = header.faces[n] * 3, positions = new Float32Array(count * 3), painted = s.tinted ? new Float32Array(count * 3) : null; let known = 0;
      for (let i = 0; i < count; i++, code++) { const back = columns[codesFrom + code] & 0xffff, at = back ? known - back : known++; positions[i * 3] = own[at * 3]; positions[i * 3 + 1] = own[at * 3 + 1]; positions[i * 3 + 2] = own[at * 3 + 2]; }
      if (painted) for (let i = 0; i < count; i += 3) { nextTint(); for (let k = 0; k < 3; k++) painted.set([color.r, color.g, color.b], (i + k) * 3); }
      const geometry = new THREE.BufferGeometry(); keep(geometry); geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      if (painted) geometry.setAttribute('color', new THREE.BufferAttribute(painted, 3)); geometry.computeVertexNormals();
      root.add(new THREE.Mesh(geometry, material));
    }
    if (n % 6 === 5) yield 'far shore';
  }
  for (const sign of header.signs) {
    const texture = letteringTexture(sign.lettering), material = new THREE.MeshBasicMaterial(texture ? { map: texture } : { color: sign.lettering.color }), plate = new THREE.PlaneGeometry(sign.w, sign.h);
    keep(material); keep(plate); if (texture) keep(texture);
    const panel = new THREE.Mesh(plate, material); panel.applyMatrix4(matrix.fromArray(sign.matrix)); root.add(panel);
  }
  yield 'far shore signs';
  // They are most of its triangles, so a phone gets every third one.
  const every = globalThis.matchMedia?.('(pointer: coarse)').matches ? 3 : 1;
  const track = { geometry: keep, material: keep }, palms = createPalmKit(track), plants = createPlantKit(track); let tree = 0;
  for (const [n, kind] of header.trees.entries()) for (let i = 0; i < header.planted[n]; i++, tree++) {
    if (tree % every) continue;
    const [x, y, z, h] = [0, 1, 2, 3].map(k => columns[treesFrom + k * trees + tree]);
    if ('palm' in kind) palms.place(kind.palm, root, x * FAR_UNIT.across, up(y), z * FAR_UNIT.across, side(h)); else plants.place(kind.plant, root, x * FAR_UNIT.across, up(y), z * FAR_UNIT.across, side(h));
    if (tree % 40 === 39) yield 'far shore trees';
  }
  for (const batch of batchTrees(root as unknown as THREE.Scene, keep, keep, world.scene)) keep(batch);
  root.traverse(node => { Object.assign(node.userData, APART); node.raycast = () => {}; if (node instanceof THREE.Mesh) node.castShadow = false; });
  const { dispose } = world;
  world.dispose = () => { root.removeFromParent(); kept.forEach(thing => thing.dispose()); dispose.call(world); };
  return world;
}
