import * as THREE from 'three';
import { getArenaFaction, PLAYER_FACTION } from './arena-factions';
import { printFigure } from './character-rig';

/**
 * The modelled first-person hand: a gloved hand skinned to its finger joints and a sleeve in the player's uniform,
 * built by `scripts/characters/hands.py`. One left hand is loaded; the right is its mirror.
 *
 * It has no poses of its own. The plain hands in `fps-viewmodel-hand` and `fps-viewmodel` stay what the animation
 * moves and what tests measure, and a `HandModel` copies their joints' angles as its matrices are brought up to date.
 * Until the model has loaded (or if it cannot be) the plain hand is what is drawn.
 */
export interface HandTemplate {
  glove: { geometry: THREE.BufferGeometry; material: THREE.MeshStandardMaterial };
  /** `right` is the same sleeve turned half round, so the two arms do not wear one print mirrored. */
  sleeve: { geometry: THREE.BufferGeometry; right: THREE.BufferGeometry; material: THREE.MeshStandardMaterial };
  /** The sleeve cut at the elbow, each half a metre-long tube of unit radius for an arm drawn between two points. */
  forearm: THREE.BufferGeometry; upperArm: THREE.BufferGeometry; reach: THREE.MeshStandardMaterial;
  joints: { name: string; parent: number; position: THREE.Vector3; quaternion: THREE.Quaternion }[];
  inverses: THREE.Matrix4[];
}
/** The joints of a plain hand, as whatever poses it leaves them. */
export interface HandDrive {
  /** First finger to little finger; each a knuckle (one node, or several nested ones) and two joints beyond it. */
  fingers: { knuckle: THREE.Object3D[]; mid: THREE.Object3D; tip: THREE.Object3D }[];
  thumb: THREE.Object3D; thumbTip: THREE.Object3D;
  /** Runs from the wrist down its own −y. */
  arm: THREE.Object3D;
  /** What to stop drawing once the model is there. */
  plain: THREE.Object3D[];
}
export const HAND_FINGERS = ['index', 'middle', 'ring', 'pinky'] as const;
/** The model's wrist in a hand's own space, whose origin is the middle of the palm. */
const WRIST = new THREE.Vector3(.0095, -.0714, .006);
/** Where along the sleeve the elbow is, and where the forearm starts below the cuff. */
const CUFF = -.034, ELBOW = -.29, SLEEVE_END = -.56;

/** Part of a tube along −y between two heights, as a unit tube standing on the origin's middle with `from` at its top. */
function tubeBetween(source: THREE.BufferGeometry, from: number, to: number, radius: number) {
  const flat = source.index ? source.toNonIndexed() : source.clone(), at = flat.getAttribute('position'), kept: number[] = [];
  for (let i = 0; i < at.count; i += 3) {
    const y = (at.getY(i) + at.getY(i + 1) + at.getY(i + 2)) / 3;
    if (y <= from && y >= to) kept.push(i, i + 1, i + 2);
  }
  const part = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const old = flat.getAttribute(name); if (!old) continue;
    const values = new Float32Array(kept.length * old.itemSize);
    kept.forEach((vertex, i) => { for (let k = 0; k < old.itemSize; k++) values[i * old.itemSize + k] = old.getComponent(vertex, k); });
    part.setAttribute(name, new THREE.BufferAttribute(values, old.itemSize));
  }
  part.computeBoundingBox();
  const middle = part.boundingBox!.getCenter(new THREE.Vector3()), length = from - to;
  part.applyMatrix4(new THREE.Matrix4().makeScale(1 / radius, 1 / length, 1 / radius).multiply(new THREE.Matrix4().makeTranslation(-middle.x, -(from + to) / 2, -middle.z)));
  flat.dispose();
  return part;
}

/** A cloth colour washed towards its own grey. */
const faded = (hex: string) => { const colour = new THREE.Color(hex), grey = colour.r * .2126 + colour.g * .7152 + colour.b * .0722; return `#${colour.lerp(new THREE.Color(grey, grey, grey), .32).getHexString()}`; };
export function handTemplateFrom(scene: THREE.Object3D): HandTemplate {
  scene.updateMatrixWorld(true);
  const found = new Map<string, THREE.SkinnedMesh>();
  scene.traverse(node => { if ((node as THREE.SkinnedMesh).isSkinnedMesh) found.set(node.name, node as THREE.SkinnedMesh); });
  const glove = found.get('glove'), sleeve = found.get('sleeve');
  if (!glove || !sleeve) throw new Error('The hand model needs a glove and a sleeve');
  const bones = glove.skeleton.bones, cloth = sleeve.geometry.clone();
  for (const name of ['skinIndex', 'skinWeight']) cloth.deleteAttribute(name);
  const gloveMaterial = glove.material as THREE.MeshStandardMaterial, sleeveMaterial = (sleeve.material as THREE.MeshStandardMaterial).clone();
  gloveMaterial.name = 'first-person-glove'; sleeveMaterial.name = 'first-person-sleeve';
  // Seen from inside at the cuff.
  sleeveMaterial.side = THREE.DoubleSide; sleeveMaterial.metalness = gloveMaterial.metalness = 0;
  const { palette, camo } = getArenaFaction(PLAYER_FACTION)!;
  // The uniform's own print, its pixels drawn finer and its colours quieter: this cloth is seen from a hand's length away.
  const [a, b, c] = camo.pattern.colors, top = faded(palette.top);
  const print = { pattern: { ...camo.pattern, colors: [faded(a), faded(b), faded(c)] as const, scale: SLEEVE_PRINT }, on: 'all' as const };
  const reach = sleeveMaterial.clone(); reach.name = 'first-person-reach-sleeve';
  printFigure(sleeveMaterial, 'sleeve', { top, bottom: top }, .8, print);
  // An arm drawn between two points is a unit tube stretched to fit, so its print is measured in about the size it comes to.
  printFigure(reach, 'sleeve', { top, bottom: top }, .8, print, [.042, .28, .042]);
  return {
    glove: { geometry: glove.geometry, material: gloveMaterial }, sleeve: { geometry: cloth, right: cloth.clone().rotateY(Math.PI), material: sleeveMaterial },
    forearm: tubeBetween(cloth, CUFF, ELBOW, .04), upperArm: tubeBetween(cloth, ELBOW, SLEEVE_END, .055), reach,
    joints: bones.map(bone => ({ name: bone.name, parent: bones.indexOf(bone.parent as THREE.Bone), position: bone.position.clone(), quaternion: bone.quaternion.clone() })),
    inverses: glove.skeleton.boneInverses.map(inverse => inverse.clone()),
  };
}
/** Printed pixels a metre. */
const SLEEVE_PRINT = 165;

let template: HandTemplate | null = null, load: Promise<HandTemplate | null> | null = null;
export const handTemplate = () => template;
/** Puts a template in place directly (tests, or a page that built its own); null goes back to the plain hands. */
export function setHandTemplate(next: HandTemplate | null) { template = next; }
/** Loads the model once; resolves to null, leaving the plain hands, when it cannot be had. */
export function loadHandModel() {
  if (import.meta.env.MODE === 'test' || typeof document === 'undefined') return Promise.resolve(template);
  return load ??= (async () => {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js')]);
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${import.meta.env.BASE_URL}models/hands/glove.glb`);
    return template = handTemplateFrom(gltf.scene);
  })().catch(error => { console.warn('Hand model failed to load', error); return null; });
}

/** Swaps an arm's two plain tubes, drawn from shoulder to elbow to wrist, for the modelled sleeve's halves once there is one. */
export function dressReachArm(upper: THREE.Mesh, forearm: THREE.Mesh) {
  if (!template || forearm.material === template.reach) return;
  upper.geometry = template.upperArm; forearm.geometry = template.forearm; upper.material = forearm.material = template.reach;
  upper.userData.sharedAsset = forearm.userData.sharedAsset = true;
}
/** Where such an arm meets its (left) hand, in the hand's space: `plain` is the plain hand's wrist. */
export const reachWrist = (target: THREE.Vector3, plain: readonly [number, number, number]) => template ? target.copy(WRIST) : target.fromArray(plain);
/** Where the forearm's sleeve stops short of `wrist`, leaving the glove's strap out. All three points share a space. */
export function reachCuff(target: THREE.Vector3, wrist: THREE.Vector3, elbow: THREE.Vector3) {
  target.copy(wrist); if (!template) return target;
  return target.lerp(elbow, Math.min(.5, -CUFF * .9 / Math.max(.05, wrist.distanceTo(elbow))));
}
/** Turns a hand's own (hidden) forearm to run at `elbow`, given in world space, so the wrist bends to meet an arm drawn apart from it. */
export function aimForearm(arm: THREE.Object3D, elbow: THREE.Vector3) {
  arm.parent!.updateWorldMatrix(true, false);
  arm.quaternion.setFromUnitVectors(DOWN, arm.parent!.worldToLocal(elbow.clone()).sub(arm.position).normalize());
}
const DOWN = new THREE.Vector3(0, -1, 0);

const IDENTITY = new THREE.Matrix4(), noRaycast = () => {};
const turn = new THREE.Quaternion(), step = new THREE.Quaternion(), euler = new THREE.Euler();

export class HandModel extends THREE.Group {
  private joints: Record<string, THREE.Object3D> | null = null;
  private thumbRest: THREE.Quaternion[] = [];
  private sleeve: THREE.Mesh | null = null;
  private skeleton: THREE.Skeleton | null = null;
  constructor(private readonly left: boolean, private readonly drive: HandDrive) {
    super(); this.name = 'hand-model';
    // The model is a left hand; the right is the same one through a mirror.
    if (!left) this.scale.x = -1;
  }
  /** Whether the model is drawn, rather than the plain hand. */
  get shown() { return !!this.joints; }
  private build({ glove, sleeve, joints, inverses }: HandTemplate) {
    const nodes = joints.map(joint => { const node = new THREE.Object3D(); node.name = `hand-model-${joint.name}`; node.position.copy(joint.position); node.quaternion.copy(joint.quaternion); return node; });
    joints.forEach((joint, i) => { if (joint.parent >= 0) nodes[joint.parent].add(nodes[i]); else { nodes[i].position.add(WRIST); this.add(nodes[i]); } });
    this.joints = Object.fromEntries(joints.map((joint, i) => [joint.name, nodes[i]]));
    this.thumbRest = [1, 2, 3].map(i => this.joints![`thumb_${i}`].quaternion.clone());
    this.skeleton = new THREE.Skeleton(nodes as THREE.Bone[], inverses);
    const skin = new THREE.SkinnedMesh(glove.geometry, glove.material); skin.name = 'hand-model-glove';
    skin.bind(this.skeleton, IDENTITY); this.sleeve = new THREE.Mesh(this.left ? sleeve.geometry : sleeve.right, sleeve.material); this.sleeve.name = 'hand-model-sleeve';
    for (const mesh of [skin, this.sleeve]) { mesh.frustumCulled = false; mesh.userData.sharedAsset = true; }
    // A ray would pose every skinned triangle on the CPU. The sleeve still answers one, so an arm hides what is behind it from the pilot.
    skin.raycast = noRaycast;
    this.add(skin); this.joints.arm.add(this.sleeve);
  }
  /** `q` as it looks through the mirror, for the right hand. */
  private mirrored(q: THREE.Quaternion) { return this.left ? q : q.set(q.x, -q.y, -q.z, q.w); }
  private pose() {
    // Every time: the loading warm-up shows everything hidden, then puts back what it found.
    for (const node of this.drive.plain) node.visible = false;
    const joints = this.joints!, { fingers, thumb, thumbTip, arm } = this.drive;
    HAND_FINGERS.forEach((name, i) => {
      const { knuckle, mid, tip } = fingers[i];
      turn.identity(); for (const node of knuckle) turn.multiply(node.quaternion);
      joints[`${name}_1`].quaternion.copy(this.mirrored(turn));
      joints[`${name}_2`].quaternion.copy(this.mirrored(turn.copy(mid.quaternion)));
      joints[`${name}_3`].quaternion.copy(this.mirrored(turn.copy(tip.quaternion)));
    });
    // The plain thumb swings about one point; a real one folds over the palm at its root and bends at two joints.
    // `close` is how far it has come in towards the fingers; its shares were solved so a pinch brings the thumb's
    // pad onto the first finger's (hand-model.test.ts).
    const fold = -thumb.rotation.x, close = Math.max(0, .55 - Math.abs(thumb.rotation.z)), bend = -thumbTip.rotation.x;
    // Swung out further than an open or a reloading hand's, it stands square to the palm: a thumbs up.
    const out = Math.max(0, Math.abs(thumb.rotation.z) - .95);
    step.setFromEuler(euler.set(-fold * .5 + close * 2, -close * 1.04, close * 3.2 - out * .79));
    joints.thumb_1.quaternion.copy(step).multiply(this.thumbRest[0]);
    joints.thumb_2.quaternion.copy(this.thumbRest[1]).multiply(step.setFromEuler(euler.set(-fold * .35 - close * .3, 0, 0)));
    joints.thumb_3.quaternion.copy(this.thumbRest[2]).multiply(step.setFromEuler(euler.set(-bend * .8 + close * 2.36, 0, 0)));
    joints.arm.quaternion.copy(this.mirrored(turn.copy(arm.quaternion))); joints.arm.scale.y = arm.scale.y;
    this.sleeve!.visible = arm.visible;
  }
  override updateMatrixWorld(force?: boolean) {
    if (!this.joints && template) this.build(template);
    if (this.joints) this.pose();
    super.updateMatrixWorld(force);
  }
  dispose() { this.skeleton?.dispose(); }
}
