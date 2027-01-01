import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { itemById, type ShopItem } from './armory-catalog';
import { createProfile, resolveLoadout } from './armory-state';
import { dressWeapon } from './armory-visuals';
import { takeAllSteps, type Steps } from './district-standby';
import type { HeldGun } from './character-rig';
import { FESTIVE_PATTERNS } from './festive-patterns';
import { muzzleSocket } from './weapon-accessory-models';
import { weaponHands } from './weapon-hands';

/** Cell sizes a gun is thinned to, in metres across and along it: what a figure beside you holds, and one across the street. */
export const GUN_DETAIL = { near: [.0065, .02], far: [.016, .05] } as const;
export type GunDetail = keyof typeof GUN_DETAIL;

const averages = new WeakMap<object, THREE.Color>();
/** A texture's mean colour, linear; white where there is no canvas to read it with. */
function averageColour(texture: THREE.Texture) {
  const image = texture.image as CanvasImageSource | null, known = image && averages.get(image as object); if (known) return known;
  const mean = new THREE.Color(1, 1, 1); if (!image || typeof document === 'undefined') return mean;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 8; const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return mean;
  ctx.drawImage(image, 0, 0, 8, 8); const data = ctx.getImageData(0, 0, 8, 8).data, texel = new THREE.Color(); mean.setRGB(0, 0, 0);
  for (let i = 0; i < data.length; i += 4) mean.add(texel.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, THREE.SRGBColorSpace));
  mean.multiplyScalar(4 / data.length); averages.set(image as object, mean); return mean;
}

/**
 * A dressed gun as one light mesh. Its vertices are gathered into cells, each drawn from the point that best keeps the
 * faces meeting there, so flat sides and long edges stay where they were and only what is finer than a cell goes. Colour is
 * on the vertices; `print` marks the faces a skin covers, which `uv` maps at the pattern's true size (`tile` metres).
 */
export const lightGun = (root: THREE.Object3D, detail: GunDetail, print?: THREE.Texture | null, tile = .3) => takeAllSteps(lightGunSteps(root, detail, print, tile));
/** Triangles read, or drawn, before the rest waits for the next step: a couple of milliseconds' worth. */
const STEP = 4000;
function* lightGunSteps(root: THREE.Object3D, detail: GunDetail, print: THREE.Texture | null | undefined, tile: number): Steps<THREE.BufferGeometry> {
  root.updateMatrixWorld(true);
  // A gun as long as the fifty is drawn that much coarser, so it costs no more than the rest.
  const long = Math.max(1, new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()).z / 1.3) ** 1.5, [across, along] = GUN_DETAIL[detail].map(cell => cell * long);
  const toRoot = root.matrixWorld.clone().invert(), matrix = new THREE.Matrix4(), cells = new Map<number, number>(), sums: number[][] = [];
  const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], u = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3();
  const faces: { a: number; b: number; c: number; colour: THREE.Color; print: number }[] = [], seen = new Set<string>();
  const cellOf = (q: THREE.Vector3) => {
    const key = (Math.floor(q.x / across) + 512) + (Math.floor(q.y / across) + 512) * 1024 + (Math.floor(q.z / along) + 512) * 1048576;
    let id = cells.get(key); if (id === undefined) { id = sums.length; cells.set(key, id); sums.push([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); } return id;
  };
  let read = 0;
  const visit = function* (node: THREE.Object3D): Steps {
    if (!node.visible || node.name === 'fps-handling' || node.userData.fpsEffect || node.userData.sharedAsset) return;
    if (node instanceof THREE.Mesh && !(node instanceof THREE.InstancedMesh)) {
      const source = (Array.isArray(node.material) ? node.material[0] : node.material) as THREE.MeshStandardMaterial;
      if (source?.visible && source.color && !(source as unknown as THREE.ShaderMaterial).isShaderMaterial) {
        const printed = print && source.map === print ? 1 : 0, colour = printed ? new THREE.Color(1, 1, 1) : source.color.clone(); if (source.map && !printed) colour.multiply(averageColour(source.map));
        const at = node.geometry.getAttribute('position'), index = node.geometry.index, count = index ? index.count : at.count; matrix.multiplyMatrices(toRoot, node.matrixWorld);
        for (let i = 0; i + 2 < count; i += 3) {
          if (++read % STEP === 0) yield;
          p.forEach((q, k) => q.fromBufferAttribute(at, index ? index.getX(i + k) : i + k).applyMatrix4(matrix));
          n.crossVectors(u.subVectors(p[1], p[0]), v.subVectors(p[2], p[0])); const area = n.length(); if (area < 1e-12) continue; n.divideScalar(area);
          const d = -n.dot(p[0]), ids = p.map(cellOf);
          for (const [k, id] of ids.entries()) { const s = sums[id], q = p[k]; s[0] += area * n.x * n.x; s[1] += area * n.x * n.y; s[2] += area * n.x * n.z; s[3] += area * n.y * n.y; s[4] += area * n.y * n.z; s[5] += area * n.z * n.z; s[6] += area * n.x * d; s[7] += area * n.y * d; s[8] += area * n.z * d; s[9] += area * q.x; s[10] += area * q.y; s[11] += area * q.z; s[12] += area; }
          const [a, b, c] = ids; if (a === b || b === c || a === c) continue;
          const low = Math.min(a, b, c), turned = low === a ? `${a},${b},${c}` : low === b ? `${b},${c},${a}` : `${c},${a},${b}`; if (seen.has(turned)) continue; seen.add(turned);
          faces.push({ a, b, c, colour, print: printed });
        }
      }
    }
    for (const child of node.children) yield* visit(child);
  };
  for (const child of root.children) yield* visit(child);
  yield;
  const solve = new THREE.Matrix3(), points = sums.map(s => {
    // The mean of the cell, moved to where its faces' planes meet, and no further than the cell is wide.
    const w = s[12], mean = new THREE.Vector3(s[9] / w, s[10] / w, s[11] / w), e = .02 * w;
    const rhs = new THREE.Vector3(-s[6] + e * mean.x, -s[7] + e * mean.y, -s[8] + e * mean.z); solve.set(s[0] + e, s[1], s[2], s[1], s[3] + e, s[4], s[2], s[4], s[5] + e).invert(); rhs.applyMatrix3(solve);
    return new THREE.Vector3(THREE.MathUtils.clamp(rhs.x, mean.x - across / 2, mean.x + across / 2), THREE.MathUtils.clamp(rhs.y, mean.y - across / 2, mean.y + across / 2), THREE.MathUtils.clamp(rhs.z, mean.z - along / 2, mean.z + along / 2));
  });
  const position: number[] = [], color: number[] = [], uv: number[] = [], mark: number[] = [];
  for (const f of faces) {
    const q = [points[f.a], points[f.b], points[f.c]]; n.crossVectors(u.subVectors(q[1], q[0]), v.subVectors(q[2], q[0])); if (n.lengthSq() < 1e-14) continue;
    const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z);
    for (const o of q) { position.push(o.x, o.y, o.z); color.push(f.colour.r, f.colour.g, f.colour.b); mark.push(f.print); const [s, t] = x >= y && x >= z ? [o.z, o.y] : y >= z ? [o.z, o.x] : [o.x, o.y]; uv.push(s / tile, t / tile); }
  }
  yield;
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); made.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  if (print) { made.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); made.setAttribute('print', new THREE.Float32BufferAttribute(mark, 1)); }
  return toCreasedNormals(made, .7);
}

/** What light guns are drawn with: vertex colour, and a skin's pattern where its faces are marked for it. */
export function gunMaterial(print?: THREE.Texture | null) {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .15, map: print ?? null });
  if (print) {
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float print;\nvarying float vPrint;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPrint = print;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPrint;').replace('#include <map_fragment>', 'diffuseColor.rgb *= mix( vec3( 1. ), texture2D( map, vMapUv ).rgb, step( .5, vPrint ) );');
    };
    material.customProgramCacheKey = () => 'figure-gun-print';
  }
  return material;
}

/** How a gun sits in a figure's hands: its butt against the shoulder and its barrel this far above the rig's own grip line. */
const SEAT = { butt: .3, bore: .11, reach: -.2, /** As far ahead as the left arm gets; a longer fore-end is held nearer its back. */ fore: -.3 } as const;
const reachable = (palm: THREE.Vector3) => palm.setZ(Math.max(SEAT.fore, palm.z));

/**
 * The guns other people are seen holding, each made once from the model in the player's own hands and shared by everyone
 * with the same one. `model` gives a weapon family's undressed model, or nothing while it has not loaded.
 */
export function createFigureGuns(model: (family: number) => THREE.Object3D | null | undefined) {
  const made = new Map<string, HeldGun>(), prints = new Map<string, { texture: THREE.Texture | null; tile: number; material: THREE.Material }>();
  const equipped = (variant: ShopItem & { family: number }, skin?: string) => {
    const profile = createProfile(); profile.guns = profile.guns.map((gun, family) => family === variant.family ? { ...gun, variant: variant.id } : gun);
    if (skin) profile.guns[variant.family].skin = skin;
    profile.owned = [...profile.owned, variant.id, ...(skin ? [skin] : [])]; return resolveLoadout(profile).weapons[variant.family];
  };
  const keyOf = (variantId: string, skinId?: string) => `${variantId}|${skinId && itemById(skinId)?.category === 'skin' && itemById(skinId)?.palette ? skinId : ''}`;
  function* make(key: string): Steps {
    const [variantId, skin] = key.split('|'), item = itemById(variantId) as ShopItem & { family: number }, root = model(item.family)!; yield;
    const weapon = equipped(item, skin || undefined), undress = dressWeapon(root, weapon);
    try {
      yield;
      let print: THREE.Texture | null = null;
      if (skin) root.traverse(node => { if (node instanceof THREE.Mesh) for (const m of Array.isArray(node.material) ? node.material : [node.material]) if (/olive|polymer/i.test(m.name) && m.map) print = m.map; });
      let look = prints.get(skin);
      if (!look) {
        const pattern = skin ? itemById(skin)?.pattern : undefined, texture = print ? (print as THREE.Texture).clone() : null; if (texture) texture.needsUpdate = true;
        look = { texture, tile: pattern ? FESTIVE_PATTERNS[pattern].tile : .8, material: gunMaterial(texture) }; prints.set(skin, look);
      }
      const near = yield* lightGunSteps(root, 'near', print, look.tile); yield;
      const far = yield* lightGunSteps(root, 'far', print, look.tile), hands = weaponHands(item.family, root), pistol = weapon.id === 'p30-inspired';
      const muzzle = muzzleSocket(root, weapon.id); root.updateMatrixWorld(true); const tip = muzzle ? root.worldToLocal(muzzle.getWorldPosition(new THREE.Vector3())) : new THREE.Vector3(0, .19, -.5);
      near.computeBoundingBox(); near.computeBoundingSphere(); far.computeBoundingSphere();
      const at = new THREE.Vector3(0, SEAT.bore - tip.y, pistol ? SEAT.reach - hands.right.z : SEAT.butt - near.boundingBox!.max.z);
      made.set(key, { near, far, material: look.material, at, grip: hands.right.clone().setX(0).add(at), support: reachable(hands.support.clone().setX(-.004).add(at)), muzzle: tip.add(at) });
    } finally { undress(); }
  }
  /** Asked for and not made yet, in turn; the first is under way once `work` has been called. */
  const wanted: string[] = []; let making: Steps | null = null;
  return {
    /** The gun for a catalogue variant in a skin: null for what is not a gun, and undefined, with its making put in hand, until it is ready. */
    find(variantId: string, skinId?: string): HeldGun | null | undefined {
      const key = keyOf(variantId, skinId), known = made.get(key); if (known) return known;
      const item = itemById(variantId); if (item?.category !== 'weapon' || item.family === undefined) return null;
      if (!wanted.includes(key) && model(item.family)) wanted.push(key);
      return undefined;
    },
    /** One short step of whatever is being made. True while there is more to do. */
    work() {
      if (!wanted.length) return false;
      making ??= make(wanted[0]);
      if (making.next().done) { making = null; wanted.shift(); }
      return wanted.length > 0;
    },
    /** How many have been made. */
    get size() { return made.size; },
    dispose() {
      making?.return(undefined); making = null; wanted.length = 0;
      made.forEach(gun => { gun.near.dispose(); gun.far.dispose(); }); prints.forEach(({ texture, material }) => { texture?.dispose(); material.dispose(); }); made.clear(); prints.clear();
    },
  };
}
export type FigureGuns = ReturnType<typeof createFigureGuns>;
