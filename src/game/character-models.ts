import * as THREE from 'three';

/**
 * Soldier figures built from MakeHuman (CC0) in Blender by `scripts/characters`, with
 * Mindfront's tactical vest and KZ45 helmet (CC-BY). Each GLB's skeleton was moved onto the
 * game rig's rest joints before export, so its skin rides the rig's own joints here: every
 * pose, aim and death the rig makes drives the new body unchanged.
 *
 * A template is loaded once per model and shared by every figure wearing it: geometry turned
 * to face -z in the figure's own frame, with its skin weights remapped from MakeHuman's bones
 * onto the rig's seventeen joints, plus the measurements the rig needs to sew badges onto the
 * vest and sleeves and to put the role band round the helmet.
 */

/** The rig's joints, in the order `createCharacterRig` lists them (checked by test). */
export const FIGURE_JOINTS = ['hips', 'spine', 'chest', 'neck', 'head', 'upperArmL', 'forearmL', 'handL', 'upperArmR', 'forearmR', 'handR',
  'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'] as const;
export type FigureJoint = typeof FIGURE_JOINTS[number];

/** Rest heights of the rig joints the measurements are taken against (CHARACTER_DIMENSIONS, summed). */
const CHEST_Y = 1.235, HEAD_Y = 1.585, SHOULDER_X = .172, SHOULDER_Y = 1.47;

/** The game joints, and their shares, that carry a MakeHuman game_engine bone. */
export function boneJoints(bone: string): [FigureJoint, number][] {
  const side = /_l$/.test(bone) ? 'L' : /_r$/.test(bone) ? 'R' : '';
  const base = bone.replace(/_[lr]$/, '');
  const sided = (name: string) => `${name}${side}` as FigureJoint;
  switch (base) {
    case 'Root': case 'pelvis': return [['hips', 1]];
    case 'spine_01': return [['spine', 1]];
    // Mid-back: bends with both, as it lies between them.
    case 'spine_02': return [['spine', .5], ['chest', .5]];
    case 'spine_03': case 'clavicle': return [['chest', 1]];
    case 'neck_01': return [['neck', 1]];
    case 'head': return [['head', 1]];
  }
  if (side) {
    if (base === 'upperarm') return [[sided('upperArm'), 1]];
    if (base === 'lowerarm') return [[sided('forearm'), 1]];
    if (base === 'thigh') return [[sided('thigh'), 1]];
    if (base === 'calf') return [[sided('shin'), 1]];
    if (base === 'foot' || base === 'ball') return [[sided('foot'), 1]];
    // The rig has no fingers: the hand carries them.
    if (/^(hand|thumb|index|middle|ring|pinky)/.test(base)) return [[sided('hand'), 1]];
  }
  return [['hips', 1]];
}

export type FigurePartKind = 'skin' | 'eyes' | 'brows' | 'lashes' | 'hair' | 'suit' | 'vest' | 'helmet' | 'shoes';
/** What a mesh of the export is, from its material or object name. */
export function partKind(name: string): FigurePartKind {
  const n = name.toLowerCase();
  if (/eyebrow/.test(n)) return 'brows';
  if (/eyelash/.test(n)) return 'lashes';
  if (/(low|high)-poly|eye/.test(n)) return 'eyes';
  if (/helmet/.test(n)) return 'helmet';
  if (/vest/.test(n)) return 'vest';
  if (/shoes|boot/.test(n)) return 'shoes';
  if (/suit|shirt|trouser/.test(n)) return 'suit';
  if (/short0|long0|ponytail|braid|bob0|afro|hair/.test(n)) return 'hair';
  return 'skin';
}

export interface FigurePart { kind: FigurePartKind; geometry: THREE.BufferGeometry; material: THREE.MeshStandardMaterial }
export interface FigureFit {
  /** Chest-joint frame: the vest's front (negative z) at the badge's height, and its back. */
  chestFront: number; chestBack: number;
  /** How far the sleeve stands out from the upper-arm joint, at the badge's height. */
  sleeve: number;
  /** Head-joint frame: centre of the role band round the helmet shell, and its half-widths. */
  band: { x: number; y: number; z: number; rx: number; rz: number } | null;
}
export interface FigureTemplate { id: string; parts: FigurePart[]; fit: FigureFit }

/**
 * A skinned mesh's geometry in the figure's frame (turned to face -z), with its weights moved
 * onto the game joints: at most four per vertex, the largest kept, summing to one.
 */
export function figureGeometry(geometry: THREE.BufferGeometry, boneNames: readonly string[], toFigure: THREE.Matrix4) {
  const out = new THREE.BufferGeometry(), count = geometry.getAttribute('position').count;
  const turn = new THREE.Matrix4().makeRotationY(Math.PI).multiply(toFigure), normalTurn = new THREE.Matrix3().getNormalMatrix(turn);
  const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal'), uv = geometry.getAttribute('uv');
  const positions = new Float32Array(count * 3), normals = new Float32Array(count * 3), uvs = new Float32Array(count * 2), v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(position, i).applyMatrix4(turn); v.toArray(positions, i * 3);
    if (normal) { v.fromBufferAttribute(normal, i).applyMatrix3(normalTurn).normalize(); v.toArray(normals, i * 3); }
    if (uv) { uvs[i * 2] = uv.getX(i); uvs[i * 2 + 1] = uv.getY(i); }
  }
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  if (normal) out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (geometry.index) out.setIndex(Array.from({ length: geometry.index.count }, (_, i) => geometry.index!.getX(i)));
  const skinIndex = geometry.getAttribute('skinIndex'), skinWeight = geometry.getAttribute('skinWeight');
  const indices = new Uint16Array(count * 4), weights = new Float32Array(count * 4);
  const joints = boneNames.map(boneJoints);
  for (let i = 0; i < count; i++) {
    const sum = new Map<number, number>();
    for (let k = 0; k < 4; k++) {
      const w = skinWeight ? skinWeight.getComponent(i, k) : k === 0 ? 1 : 0;
      if (w <= 0) continue;
      const bone = skinIndex ? skinIndex.getComponent(i, k) : 0;
      for (const [joint, share] of joints[bone] ?? [['hips', 1]]) {
        const j = FIGURE_JOINTS.indexOf(joint as FigureJoint);
        sum.set(j, (sum.get(j) ?? 0) + w * share);
      }
    }
    const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), total = top.reduce((s, [, w]) => s + w, 0) || 1;
    top.forEach(([j, w], k) => { indices[i * 4 + k] = j; weights[i * 4 + k] = w / total; });
    if (!top.length) weights[i * 4] = 1;
  }
  out.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
  out.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  out.computeBoundingSphere();
  return out;
}

/** The vest, sleeve and helmet measurements, taken from parts already in the figure's frame. */
export function measureFigure(parts: readonly { kind: FigurePartKind; geometry: THREE.BufferGeometry }[]): FigureFit {
  const each = (kind: FigurePartKind, visit: (x: number, y: number, z: number) => void) => {
    for (const part of parts) if (part.kind === kind) {
      const p = part.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) visit(p.getX(i), p.getY(i), p.getZ(i));
    }
  };
  // Badges: the front at chest + .19 (the rig's own placement), the back at chest + .065.
  let front = -.14, back = .14, sleeve = .06;
  const torso = parts.some(part => part.kind === 'vest') ? 'vest' : 'suit';
  each(torso, (x, y, z) => {
    if (Math.abs(x) > .06) return;
    if (Math.abs(y - (CHEST_Y + .19)) < .03) front = Math.min(front, z);
    if (Math.abs(y - (CHEST_Y + .065)) < .04) back = Math.max(back, z);
  });
  each('suit', (x, y) => { if (x > .1 && x < .3 && Math.abs(y - (SHOULDER_Y - .16)) < .04) sleeve = Math.max(sleeve, x - SHOULDER_X); });
  // The band: a slice of the shell a little below its crown, centred on itself (the chin strap would skew a whole-box centre).
  let top = -Infinity; each('helmet', (_x, y) => { top = Math.max(top, y); });
  let band: FigureFit['band'] = null;
  if (Number.isFinite(top)) {
    const y = top - .085; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    each('helmet', (x, yy, z) => { if (Math.abs(yy - y) < .006) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } });
    if (x1 > x0) band = { x: (x0 + x1) / 2, y: y - HEAD_Y, z: (z0 + z1) / 2, rx: (x1 - x0) / 2, rz: (z1 - z0) / 2 };
  }
  return { chestFront: front - .004, chestBack: back + .004, sleeve: sleeve + .003, band };
}

/** Builds a template from a loaded glTF scene. */
export function figureTemplateFrom(id: string, scene: THREE.Object3D): FigureTemplate {
  scene.updateMatrixWorld(true);
  const parts: FigurePart[] = [];
  scene.traverse(object => {
    if (!(object instanceof THREE.SkinnedMesh)) return;
    const source = (Array.isArray(object.material) ? object.material[0] : object.material) as THREE.MeshStandardMaterial;
    const kind = partKind(`${source.name} ${object.name}`);
    const geometry = figureGeometry(object.geometry, object.skeleton.bones.map(bone => bone.name), object.matrixWorld);
    const material = new THREE.MeshStandardMaterial({ name: `figure-${id}-${kind}`, map: source.map, normalMap: source.normalMap,
      roughness: kind === 'skin' ? .62 : kind === 'eyes' ? .2 : .85, metalness: 0 });
    if (source.normalMap) material.normalScale.copy(source.normalScale);
    // Cut-outs, not blending: hair, brows, lashes and the eye's clear cornea.
    if (kind === 'hair' || kind === 'brows' || kind === 'lashes' || kind === 'eyes') { material.alphaTest = .5; material.side = THREE.DoubleSide; }
    parts.push({ kind, geometry, material });
  });
  return { id, parts, fit: measureFigure(parts) };
}

/** Which models each faction draws from. Others keep the built figures. */
export const FIGURE_MODELS: Readonly<Record<string, readonly string[]>> = {
  'armed-forces': ['af-chinese', 'af-malay'],
  mercenaries: ['kite-a', 'kite-b'],
};
/** The model a soldier of `faction` wears, chosen by `seed` so a soldier keeps one face. */
export function figureModelFor(faction: string, seed: number) {
  const list = FIGURE_MODELS[faction];
  return list?.length ? list[seed % list.length] : undefined;
}
const templates = new Map<string, FigureTemplate>(), loads = new Map<string, Promise<FigureTemplate | null>>();
/** A loaded template, or undefined while it is still loading (or failed). */
export const figureTemplate = (id: string) => templates.get(id);
/** Puts a template in place directly (tests, or a page that built its own). */
export function setFigureTemplate(template: FigureTemplate) { templates.set(template.id, template); }

export function loadFigureModel(id: string): Promise<FigureTemplate | null> {
  let load = loads.get(id);
  if (!load) {
    load = (async () => {
      const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
        import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js')]);
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.loadAsync(`${import.meta.env.BASE_URL}models/people/${id}.glb`);
      const template = figureTemplateFrom(id, gltf.scene);
      templates.set(id, template);
      return template;
    })().catch(error => { console.warn('Figure model failed to load', id, error); return null; });
    loads.set(id, load);
  }
  return load;
}
/** Starts every soldier model loading; resolves when all have landed or failed. */
export function preloadFigureModels() {
  // Unit tests build arenas without a server to fetch from.
  if (import.meta.env.MODE === 'test' || typeof document === 'undefined') return Promise.resolve();
  return Promise.all(Object.values(FIGURE_MODELS).flat().map(loadFigureModel)).then(() => undefined);
}
