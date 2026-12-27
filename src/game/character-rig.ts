import { buildKnifeModel } from './knife-viewmodel';
import * as THREE from 'three';
import { bailoutRoll } from './bailout-roll';
import { footCycle, footSample, GAIT, gaitShape, hipsFromFeet, idleWeight, spring, stepSpring, trailOvertake, type GaitShape } from './gait-motion';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { CamoPattern, PatchLook } from './arena-factions';
import { faceted, loft, taper, type LoftRing } from './character-shapes';
import { FIGURE_GRIPS, FIGURE_REST, figureTemplate, type FigurePart, type FigureTemplate } from './character-models';
import { SLEEVE_RADIUS, LEG_RADIUS, clothFront, sewingPlace, sewnPad, sewnPiece, slingStrap, type SewingSpot } from './figure-sewing';
import { CLIP, sampleMotionClip, type MotionClip } from './motion-clip';
import type { TubeGeneration } from './bot-night';
import { tubeFit, withoutFoldedTubes } from './night-tubes';

/**
 * One articulated humanoid shared by arena soldiers, remote players and
 * expedition locals. Each bone is a single merged, vertex-coloured mesh (about
 * fifteen draw calls a figure); limbs are posed with analytic two-bone IK so
 * feet stay planted on the walk cycle and hands stay on the weapon in any stance.
 * Everything is procedural: there is no clip data to load or keep in sync.
 */
export type CharacterHeadwear = 'helmet' | 'boonie' | 'cap' | 'headscarf' | 'none';
export type CharacterWeapon = 'rifle' | 'marksman' | 'lmg';
export type CharacterCarry = 'low' | 'port' | 'sling' | 'shoulder';
/** Where each carry puts the weapon in the chest's frame, and how it is turned (pitch, yaw, roll). */
/**
 * How the right hand is turned in a gesture that needs it, in the chest's frame. Hanging at rest its fingers point down
 * (-y), its thumb ahead (-z) and its palm in (-x); `fingers` and `palm` say where those two point instead.
 */
const handTurn = (fingers: [number, number, number], palm: [number, number, number]) => {
  const y = new THREE.Vector3(...fingers).normalize().negate(), x = new THREE.Vector3(...palm).negate(); x.addScaledVector(y, -x.dot(y)).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)));
};
const HAND_TURN: Partial<Record<CharacterGesture, THREE.Quaternion>> = { thumbs: handTurn([-.25, .1, -1], [-1, 0, .2]), salute: handTurn([-.86, .3, -.12], [-.1, -1, -.45]) };
const CARRY: Record<CharacterCarry, { at: [number, number, number]; turn: [number, number, number] }> = {
  low: { at: [.09, -.04, -.25], turn: [-.8, .52, .2] },
  port: { at: [.02, .08, -.26], turn: [.72, .62, -.1] },
  sling: { at: [.17, -.12, -.08], turn: [-1.25, .2, .15] },
  shoulder: { at: [.17, .15, -.07], turn: [1.95, .12, -.1] },
};
export type CharacterGesture = 'idle' | 'clasp' | 'behind' | 'wipe' | 'wave' | 'talk' | 'point' | 'offer' | 'hip' | 'thumbs' | 'salute' | 'carry';

export interface CharacterLook {
  skin: string; hair: string; top: string; bottom: string; shoes: string;
  /** Horizontal torso scale: about .92 slim to 1.18 heavy. */
  build?: number;
  headwear?: CharacterHeadwear; headwearColor?: string;
  hairStyle?: 'short' | 'long' | 'bald';
  sleeves?: 'long' | 'short'; shorts?: boolean; gloves?: string;
  /** A model figure's balaclava, where it wears one. */
  mask?: string;
  vest?: string; plates?: boolean; backpack?: string;
  /** Persistent faction silhouette; independent of rank, role and HUD colour. */
  uniform?: 'field' | 'contractor' | 'expeditionary' | 'collective';
  roleKit?: 'rifleman' | 'gunner' | 'marksman' | 'mortar' | 'lancer' | 'wayfinder' | 'bastion' | 'conductor';
  /** Prototype-faction armour panels and insignia, separate from role bands. */
  panel?: string;
  identification?: PatchLook;
  apron?: string; lanyard?: string; towel?: string;
  /** Team or role colour on the sleeves and helmet band. */
  accent?: string;
  /** An exercise's coloured cloth, round the helmet and both sleeves: which side a soldier is on when both wear one uniform. */
  team?: string;
  /** Printed camouflage on the uniform: shirt and sleeves, trousers too unless `on` is 'top', and the hat when `headwear` is set. */
  camo?: { pattern: CamoPattern; on: 'all' | 'top'; headwear: boolean };
  /** Sewn badges: one on the outside of each upper arm, one on the left breast. */
  patches?: { left?: PatchLook; right?: PatchLook; chest?: PatchLook };
  /** Wraparound shades. */
  eyewear?: string;
  weapon?: CharacterWeapon | null;
  /**
   * A soldier model (`character-models`) drawn in place of the built body when the rig is
   * `skinned` and the model has loaded. The built body stays, unseen, for bullets to strike.
   */
  figure?: string;
  /** Tint a model's skin towards `skin` (a named bot's own complexion); otherwise the model keeps its own. */
  figureSkin?: boolean;
}

export interface CharacterDrive {
  /** Seconds since a high-speed bailout, absent outside its short recovery. */
  bailoutAge?: number;
  /** Optional shared local-player footfall phase and sprint blend. */
  gaitPhase?: number; sprint?: number;
  /** Body-local velocity in m/s; -z is forward. */
  velocity?: { x: number; z: number };
  /** Yaw rate in rad/s, so turning on the spot shuffles the feet. */
  turn?: number;
  /** Aim pitch, positive up. */
  pitch?: number;
  crouch?: number; prone?: boolean; seated?: boolean; airborne?: boolean;
  /** Combat slide: seated low on the back hip, the left leg out in front and the right folded under it. */
  slide?: number;
  /** Unarmed surface stroke; the caller positions the body below the waterline. */
  swimming?: boolean;
  /** Seated with hands on the controls rather than the weapon. */
  driving?: boolean;
  /** 0 lowered, 1 shouldered. */
  aim?: number;
  /**
   * How a lowered weapon is carried by somebody standing about, in place of the low ready held square in front:
   * `low` across the body with the muzzle down to the left, `port` across the chest with the muzzle up, `sling` hung
   * at the right hip with the left hand free, and the right too while it gestures, `shoulder` rested back over the
   * right shoulder with the left hand free. It gives way to the aim and to
   * walking. Absent, the weapon is held as it always was.
   */
  carry?: CharacterCarry;
  /** Body-local point to look at. */
  lookAt?: THREE.Vector3 | null;
  gesture?: CharacterGesture;
  /** Both hands are off the gun, which hangs on its sling: for a gesture made by somebody armed. */
  handsFree?: boolean;
  /** Sat on the ground, knees up, the gun across the lap. `seated` is for a seat. */
  sitting?: boolean;
  /**
   * Progress through applying a field dressing, 0 to 1, or absent: the weapon
   * hangs on its sling while the right hand winds a dressing round the left
   * forearm.
   */
  healing?: number;
  /** The knife is out: the gun hangs on its sling and the right hand holds the blade up in front. */
  knife?: boolean;
  /** Host-confirmed water exposure: sustained shielding or intermittent mist wipes. */
  water?: 'cannon' | 'mist';
  /**
   * Recorded movement (motion-clip) played in place of the formulas, at `time` seconds into the clip. The trunk, head
   * and legs follow the recording, and the arms too unless they are on a weapon. The rig eases into it and back out
   * when it is taken away. The figure stays over its own root: a clip that travels is carried by whoever moves the
   * root, by `motionClipTravel`. `hands` is for a pose made with empty hands: a weapon is let hang on its sling and
   * the arms follow the clip.
   */
  motion?: { clip: MotionClip; time: number; loop?: boolean; hands?: boolean } | null;
}

/** A gun shared by everyone holding it, and where on it the hands go, in the frame the rig carries a weapon in. */
export interface HeldGun {
  near: THREE.BufferGeometry; far: THREE.BufferGeometry; material: THREE.Material;
  /** The model's origin; the palm on its grip and the one under its fore-end; the end of its barrel. */
  at: THREE.Vector3; grip: THREE.Vector3; support: THREE.Vector3; muzzle: THREE.Vector3;
}

export interface CharacterRig {
  root: THREE.Group;
  body: THREE.Group;
  weapon: THREE.Group | null;
  muzzle: THREE.Object3D | null;
  joints: Readonly<Record<JointName, THREE.Group>>;
  /** The body's skinned mesh when built with `skinned`, otherwise null. */
  skinned: THREE.SkinnedMesh | null;
  resources: { dispose(): void }[];
  update(dt: number, drive: CharacterDrive): void;
  /**
   * Lets `dt` pass without posing anything: the clocks (breathing, time since
   * going down) advance, the pose stays as it was. For figures nobody can see.
   * The next update() spanning that time does not advance the clocks again.
   */
  age(dt: number): void;
  fire(): void;
  /** One jab of the knife, or the overhand stroke for somebody's back; the gun is let go for it either way. */
  stab(back?: boolean): void;
  /**
   * A hit landed. `strength` is 0 to 1 (see `flinchStrength`); `bearing` is
   * where it came from in the body's own frame, clockwise from straight ahead,
   * and the body is thrown away from it. Unknown, it rocks back.
   */
  flinch(strength?: number, bearing?: number): void;
  setDown(down: boolean): void;
  /** Night vision down over the eyes (night-tubes), or none. Only a soldier model wears it, and only near. Says whether anything changed. */
  wearTube(tube: TubeGeneration): boolean;
  /** Puts a real gun in its hands in place of the plain one it was built with, or, given none, takes it back. Cheap to repeat. */
  hold(gun: HeldGun | null, far?: boolean): void;
  readonly down: boolean;
  /** Seconds since setDown(true); 0 when standing. */
  readonly downTime: number;
  dispose(): void;
}

type JointName = 'hips' | 'spine' | 'chest' | 'neck' | 'head'
  | 'upperArmL' | 'forearmL' | 'handL' | 'upperArmR' | 'forearmR' | 'handR'
  | 'thighL' | 'shinL' | 'footL' | 'thighR' | 'shinR' | 'footR';

export const CHARACTER_DIMENSIONS = {
  // Hip joint to ankle is .82 m standing: these leave the knee about 12° bent, 6° on a leg taking the weight.
  thigh: .421, shin: .404, ankle: .085, upperArm: .31, forearm: .28,
  standingHips: .935, seatedHips: .45,
  spine: .1, chest: .2, neck: .27, head: .08,
} as const;
const D = CHARACTER_DIMENSIONS;
/** The armed forces' pale canvas: webbing, bedroll and gaiters. */
const FIELD_CANVAS = '#a8ac82';
/** A figure's stroke with the knife, in seconds: the blade home, how long it stays, and the arm back. */
const STAB = { hit: .13, hold: .2, end: .5 } as const;
/** The rig's own standing eye height. The gameplay eye, and so the hit spheres, are measured from 1.75 m above the feet. */
export const CHARACTER_EYE = D.standingHips + D.spine + D.chest + D.neck + D.head + .12;

const WEAPONS: Record<CharacterWeapon, { length: number; fore: number; muzzle: number }> = {
  rifle: { length: .42, fore: -.18, muzzle: -.66 },
  marksman: { length: .46, fore: -.2, muzzle: -.86 },
  lmg: { length: .5, fore: -.2, muzzle: -.76 },
};

/** The palm on a plain gun's grip, in the gun's frame, and where each palm is in its own hand's. */
const PLAIN_GRIP = new THREE.Vector3(0, -.035, .018), GRIP_PALM = new THREE.Vector3(-.026, -.085, -.004), FORE_PALM = new THREE.Vector3(.024, -.078, 0);

const tmpMatrix = new THREE.Matrix4(), tmpQuat = new THREE.Quaternion(), tmpQuat2 = new THREE.Quaternion();
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3(), tmpD = new THREE.Vector3();
const X_AXIS = new THREE.Vector3(1, 0, 0);
const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
const smooth = (current: number, target: number, rate: number, dt: number) => current + (target - current) * (1 - Math.exp(-rate * dt));
const ease = (t: number) => t * t * (3 - 2 * t);

/** Sat on the ground: how high the hips are, and where the heels go. */
const SIT = { hips: .15, heels: -.5, spread: .13 } as const;
/**
 * The body's flinch: thrown in `peak` seconds, held a moment at the hit's
 * end of the swing, then recovered by `seconds`. Long enough to read at range,
 * where the old one-frame snap was gone before it was seen.
 */
export const RIG_FLINCH = { peak: .06, hold: .07, seconds: .55, /** The lightest hit still moves the body this much of the full throw. */ floor: .55 } as const;
export function rigFlinchEnvelope(age: number) {
  if (!(age >= 0) || age >= RIG_FLINCH.seconds) return 0;
  if (age < RIG_FLINCH.peak) return Math.sin(age / RIG_FLINCH.peak * Math.PI / 2);
  if (age < RIG_FLINCH.peak + RIG_FLINCH.hold) return 1;
  const t = (age - RIG_FLINCH.peak - RIG_FLINCH.hold) / (RIG_FLINCH.seconds - RIG_FLINCH.peak - RIG_FLINCH.hold);
  return (1 - ease(t)) * (1 - t);
}

/**
 * Two-bone IK in the upper joint's parent space. Bones point down local -Y and
 * hinge about local X; the middle joint bends toward `pole`. Unreachable targets
 * straighten the limb toward them.
 */
export function solveLimb(upper: THREE.Object3D, lower: THREE.Object3D, target: THREE.Vector3, pole: THREE.Vector3, a: number, b: number) {
  const d = tmpA.copy(target).sub(upper.position);
  const distance = Math.max(Math.abs(a - b) + 1e-3, Math.min(a + b - 1e-4, d.length()));
  if (d.lengthSq() < 1e-10) d.set(0, -1, 0); else d.normalize();
  const hinge = tmpB.crossVectors(d, pole);
  if (hinge.lengthSq() < 1e-8) hinge.crossVectors(d, Math.abs(d.y) < .9 ? THREE.Object3D.DEFAULT_UP : X_AXIS);
  hinge.normalize();
  const alpha = Math.acos(Math.max(-1, Math.min(1, (a * a + distance * distance - b * b) / (2 * a * distance))));
  // Rotating d about the hinge by +alpha swings it toward the pole side.
  const towardPole = tmpC.crossVectors(hinge, d);
  const upperDirection = tmpD.copy(d).multiplyScalar(Math.cos(alpha)).addScaledVector(towardPole, Math.sin(alpha)).normalize();
  const y = upperDirection.negate(), z = tmpC.crossVectors(hinge, y).normalize();
  upper.quaternion.setFromRotationMatrix(tmpMatrix.makeBasis(hinge, y, z));
  // The lower bone's direction, expressed in the upper bone's frame.
  const local = tmpA.copy(target).sub(upper.position).applyQuaternion(tmpQuat.copy(upper.quaternion).invert());
  local.y += a;
  lower.rotation.set(Math.atan2(-local.z, -local.y), 0, 0);
}

interface Part { geometry: THREE.BufferGeometry; color: string; fabric: boolean }
/** The skull in the head joint's frame, chin to crown; the face is the flat front. */
const HEAD_RINGS: readonly LoftRing[] = [
  { y: -.022, halfWidth: .04, front: .05, back: .045 },
  { y: -.004, halfWidth: .054, front: .09, back: .06 },
  { y: .034, halfWidth: .08, front: .104, back: .088 },
  { y: .072, halfWidth: .093, front: .104, back: .104 },
  { y: .108, halfWidth: .098, front: .101, back: .113 },
  { y: .142, halfWidth: .098, front: .1, back: .116 },
  { y: .182, halfWidth: .092, front: .092, back: .11 },
  { y: .212, halfWidth: .072, front: .066, back: .088 },
  { y: .228, halfWidth: .04, front: .03, back: .05 },
];
/** A rounded helmet shell from the brow up; the armed forces add a brim, everyone else wears it plain. */
const HELMET_RINGS: readonly LoftRing[] = [
  { y: .15, halfWidth: .13, front: .136, back: .149 },
  { y: .2, halfWidth: .122, front: .124, back: .138 },
  { y: .243, halfWidth: .092, front: .088, back: .1 },
  { y: .266, halfWidth: .045, front: .04, back: .05 },
];
/** Black Kite's helmet: slab-sided and taller, under a ridge that runs front to back. */
const KITE_HELMET_RINGS: readonly LoftRing[] = [
  { y: .15, halfWidth: .121, front: .128, back: .143 },
  { y: .215, halfWidth: .113, front: .114, back: .132 },
  { y: .254, halfWidth: .07, front: .078, back: .098 },
];
/** A soft cap with a flat crown. */
const CAP_RINGS: readonly LoftRing[] = [
  { y: .15, halfWidth: .108, front: .11, back: .125 },
  { y: .212, halfWidth: .102, front: .098, back: .118 },
  { y: .23, halfWidth: .08, front: .07, back: .09 },
];
/** Hair over the crown, from a hairline above the brow. */
const HAIR_TOP_RINGS: readonly LoftRing[] = [
  { y: .168, halfWidth: .101, front: .09, back: .12 },
  { y: .19, halfWidth: .098, front: .099, back: .118 },
  { y: .218, halfWidth: .08, front: .076, back: .097 },
  { y: .24, halfWidth: .046, front: .036, back: .056 },
];
/** Hair down the back of the head to the nape, behind the ears. */
const HAIR_BACK_RINGS: readonly LoftRing[] = [
  { y: .04, halfWidth: .082, front: -.045, back: .098 },
  { y: .1, halfWidth: .101, front: -.04, back: .12 },
  { y: .175, halfWidth: .1, front: -.03, back: .121 },
];


/**
 * Paints `pattern` over every vertex the rig marked as fabric. The pattern is
 * computed per fragment from the bone-local position, so it is crisp at any
 * mesh density and moves with the limb rather than swimming over it.
 */
function printCamo(material: THREE.MeshStandardMaterial, pattern: CamoPattern) {
  const uniforms = {
    camoA: { value: new THREE.Color(pattern.colors[0]) }, camoB: { value: new THREE.Color(pattern.colors[1]) },
    camoC: { value: new THREE.Color(pattern.colors[2]) }, camoScale: { value: pattern.scale },
  };
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float fabric;\nvarying float vFabric;\nvarying vec3 vFabricPosition;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFabric = fabric;\nvFabricPosition = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
${pattern.style === 'digital' ? '#define CAMO_DIGITAL' : ''}
uniform vec3 camoA, camoB, camoC;
uniform float camoScale;
varying float vFabric;
varying vec3 vFabricPosition;
float camoHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float camoNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(camoHash(i), camoHash(i + vec3(1, 0, 0)), f.x), mix(camoHash(i + vec3(0, 1, 0)), camoHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(camoHash(i + vec3(0, 0, 1)), camoHash(i + vec3(1, 0, 1)), f.x), mix(camoHash(i + vec3(0, 1, 1)), camoHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
vec3 camoColor(vec3 base) {
  vec3 p = vFabricPosition * camoScale;
#ifdef CAMO_DIGITAL
  // Square pixels, clustered by the larger block they fall in.
  float n = camoHash(floor(p / 3.) + 17.) * .62 + camoHash(floor(p)) * .38;
  return n < .42 ? base : n < .6 ? camoA : n < .74 ? camoB : camoC;
#else
  float n = camoNoise(p) * .72 + camoNoise(p * 2.7 + 11.) * .28;
  return n < .44 ? base : n < .58 ? camoA : n < .68 ? camoB : n < .76 ? base : camoC;
#endif
}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (vFabric > .5) diffuseColor.rgb = camoColor(diffuseColor.rgb);');
  };
  // One program per style, shared by every figure; the colours stay per material.
  material.customProgramCacheKey = () => `character-camo-${pattern.style}`;
}

/** Figure-frame height above which a model's suit is the shirt, below it the trousers. */
const FIGURE_WAIST = 1.0;
/**
 * Paints a model part in its faction's colours over the cloth's own shading: the texture's
 * luminance against `luma` (its typical value) keeps folds, seams and pouches; the colour
 * comes from `top` above `split` and `bottom` below, with `pattern` printed where asked. `metres` is
 * the size of the geometry's own unit, for a part built to be stretched.
 */
export function printFigure(material: THREE.MeshStandardMaterial, kind: string, colors: { top: string; bottom: string }, luma: number,
  camo?: { pattern: CamoPattern; on: 'all' | 'top' }, metres: readonly [number, number, number] = [1, 1, 1]) {
  const uniforms = {
    figTop: { value: new THREE.Color(colors.top) }, figBottom: { value: new THREE.Color(colors.bottom) }, figLuma: { value: luma },
    camoA: { value: new THREE.Color(camo?.pattern.colors[0] ?? colors.top) }, camoB: { value: new THREE.Color(camo?.pattern.colors[1] ?? colors.top) },
    camoC: { value: new THREE.Color(camo?.pattern.colors[2] ?? colors.top) }, camoScale: { value: camo?.pattern.scale ?? 0 },
  };
  const style = camo ? camo.pattern.style : 'plain', topOnly = camo?.on === 'top';
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFigure;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvFigure = position * vec3(${metres.map(size => size.toFixed(4)).join(', ')});`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
${style === 'digital' ? '#define CAMO_DIGITAL' : ''}${style === 'plain' ? '#define CAMO_PLAIN' : ''}${topOnly ? '\n#define CAMO_TOP_ONLY' : ''}
uniform vec3 figTop, figBottom, camoA, camoB, camoC;
uniform float figLuma, camoScale;
varying vec3 vFigure;
float camoHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float camoNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(camoHash(i), camoHash(i + vec3(1, 0, 0)), f.x), mix(camoHash(i + vec3(0, 1, 0)), camoHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(camoHash(i + vec3(0, 0, 1)), camoHash(i + vec3(1, 0, 1)), f.x), mix(camoHash(i + vec3(0, 1, 1)), camoHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
vec3 figureCloth(vec3 base, bool printed) {
#ifdef CAMO_PLAIN
  return base;
#else
  if (!printed) return base;
  vec3 p = vFigure * camoScale;
#ifdef CAMO_DIGITAL
  float n = camoHash(floor(p / 3.) + 17.) * .62 + camoHash(floor(p)) * .38;
  return n < .42 ? base : n < .6 ? camoA : n < .74 ? camoB : camoC;
#else
  float n = camoNoise(p) * .72 + camoNoise(p * 2.7 + 11.) * .28;
  return n < .44 ? base : n < .58 ? camoA : n < .68 ? camoB : n < .76 ? base : camoC;
#endif
#endif
}`).replace('#include <color_fragment>', `#include <color_fragment>
  {
    float shade = clamp(dot(diffuseColor.rgb, vec3(.2126, .7152, .0722)) / figLuma, .45, 1.6);
    bool upper = vFigure.y > ${FIGURE_WAIST.toFixed(2)};
#ifdef CAMO_TOP_ONLY
    bool printed = upper;
#else
    bool printed = true;
#endif
    diffuseColor.rgb = figureCloth(upper ? figTop : figBottom, printed) * shade;
  }`);
  };
  material.customProgramCacheKey = () => `figure-${kind}-${style}${topOnly ? '-top' : ''}-${metres.join()}`;
}
const noRaycast = () => {};
/** A model figure's backpack: how deep it is, how it stands off the back it hangs on, and its lean. */
const PACK = { depth: .16, gap: .002, tilt: .06 } as const;
/** The plates over its vest, front and back: how high on the chest their middles are, and their lean. */
const PLATE = { depth: .035, gap: .012, front: { y: .1, tilt: -.05 }, back: { y: .08, tilt: .04 } } as const;
/** An expeditionary shoulder's soft pad: a squashed ball over the top of the arm. */
const SHOULDER_PAD = { r: .075, y: -.025, squash: .7 } as const;
/** The outer face of the pack or plate worn at one side of a model's chest, `y` up from the chest's joint, and how it leans. */
function wornFace(figure: FigureTemplate, look: CharacterLook, facing: 'front' | 'back', y: number) {
  if (facing === 'back' && look.backpack) return { z: figure.fit.chestBack + PACK.gap + PACK.depth + (look.plates ? .03 : 0) + y * Math.tan(PACK.tilt), tilt: PACK.tilt };
  const plate = PLATE[facing], out = facing === 'front' ? -1 : 1, from = facing === 'front' ? figure.fit.chestFront : figure.fit.chestBack;
  return { z: from + out * (PLATE.gap + PLATE.depth / 2) + (y - plate.y) * Math.tan(plate.tilt), tilt: plate.tilt };
}
const HALF_TURN = new THREE.Matrix4().makeRotationY(Math.PI), HALF_TURN_QUATERNION = new THREE.Quaternion(0, 1, 0, 0);
/**
 * A model's parts on the rig's joints: each is skinned to the joints by the template's weights,
 * bound at the joints' rest (where the model's skeleton was put before export).
 */
function addFigureModel(figure: FigureTemplate, look: CharacterLook, name: string, root: THREE.Group, jointList: THREE.Object3D[],
  head: THREE.Object3D, chest: THREE.Object3D, sewn: THREE.BufferGeometry[], closing: THREE.SkinnedMesh[], resources: { dispose(): void }[]): CharacterRig['wearTube'] {
  root.updateMatrixWorld(true);
  const rootInverse = root.matrixWorld.clone().invert();
  // The arm solver's hinge points across the body, which turns every posed arm half round from its rest. The model's arm
  // is turned back, or the cloth wrings at the shoulder and the inside of the sleeve faces out.
  const inverses = jointList.map(joint => {
    const inverse = new THREE.Matrix4().multiplyMatrices(rootInverse, joint.matrixWorld).invert();
    return /^(upperArm|forearm)[LR]$/.test(joint.name.replace(/^.*-/, '')) ? inverse.premultiply(HALF_TURN) : inverse;
  });
  const skeleton = new THREE.Skeleton(jointList as THREE.Bone[], inverses); resources.push(skeleton);
  const hat = look.headwearColor ?? look.hair;
  const dress = (part: FigurePart) => {
    const material = part.material.clone(); resources.push(material);
    if (part.kind === 'suit') printFigure(material, 'suit', { top: look.top, bottom: look.bottom }, .28, look.camo);
    if (part.kind === 'vest') printFigure(material, 'vest', { top: look.vest ?? look.top, bottom: look.vest ?? look.top }, .2);
    if (part.kind === 'helmet') printFigure(material, 'helmet', { top: hat, bottom: hat }, .14, look.camo?.headwear ? { pattern: look.camo.pattern, on: 'all' } : undefined);
    if (part.kind === 'shoes') printFigure(material, 'shoes', { top: look.shoes, bottom: look.shoes }, .12);
    if (part.kind === 'band') { material.color.set(look.team ? hat : look.accent ?? hat); material.roughness = .7; material.side = THREE.DoubleSide; }
    if (part.kind === 'hat') printFigure(material, 'hat', { top: hat, bottom: hat }, .3, look.camo?.headwear ? { pattern: look.camo.pattern, on: 'all' } : undefined);
    if (part.kind === 'hair' || part.kind === 'brows') printFigure(material, part.kind, { top: look.hair, bottom: look.hair }, part.kind === 'hair' ? .22 : .3);
    if (part.kind === 'glasses') { material.color.set(look.eyewear ?? '#141516'); material.roughness = .25; material.metalness = .5; }
    if (part.kind === 'mask') printFigure(material, 'mask', { top: look.mask ?? '#26272a', bottom: look.mask ?? '#26272a' }, .3);
    if (part.kind === 'skin' && look.figureSkin && figure.skinMean) {
      // Towards the look's complexion, keeping the texture's own variation: its colour over the texture's median.
      const want = new THREE.Color(look.skin);
      material.color.setRGB(...([want.r, want.g, want.b].map((v, i) => Math.min(2.5, Math.max(.3, v / Math.max(figure.skinMean![i], 1e-3)))) as [number, number, number]));
    }
    if (part.kind === 'skin' && look.gloves) gloveSkin(material, look.gloves);
    return material;
  };
  const skin = (part: FigurePart, parent: THREE.Object3D, suffix = '') => {
    const mesh = new THREE.SkinnedMesh(part.geometry, dress(part));
    mesh.bind(skeleton, IDENTITY);
    mesh.name = `${name}-figure-${part.kind}${suffix}`;
    mesh.boundingSphere = SKINNED_FIGURE_BOUNDS.clone();
    // Shots strike the built body; a model's own skinned triangles would be posed on the CPU for every ray.
    mesh.raycast = noRaycast; mesh.userData.figureSkin = true;
    if (part.geometry.morphAttributes.position) closing.push(mesh);
    parent.add(mesh); return mesh;
  };
  // What night vision changes: the group its parts go in, and the helmet fittings some have a pair folded up on.
  let beside: THREE.Object3D = root; const fittings: { mesh: THREE.SkinnedMesh; part: FigurePart }[] = [];
  const near = (part: FigurePart, parent: THREE.Object3D) => { const mesh = skin(part, parent); if (part.kind === 'gear') fittings.push({ mesh, part }); };
  if (figure.far?.length) {
    // Near and far models, chosen each frame by the camera's distance (three updates a LOD as it renders).
    const close = new THREE.Group(), far = new THREE.Group(), lod = new THREE.LOD(); beside = close;
    close.name = `${name}-figure-near`; far.name = `${name}-figure-far`; lod.name = `${name}-figure-lod`;
    for (const part of figure.parts) near(part, close);
    for (const part of figure.far) skin(part, far, '-far');
    lod.addLevel(close, 0); lod.addLevel(far, FIGURE_FAR_DISTANCE, .1);
    lod.raycast = noRaycast; root.add(lod);
  } else for (const part of figure.parts) near(part, root);
  // Badges and markings, sewn to the cloth and moving with it.
  const badges = sewn.length ? mergeGeometries(sewn, false) : null; sewn.forEach(geometry => geometry.dispose());
  if (badges) {
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }), mesh = new THREE.SkinnedMesh(badges, material); resources.push(badges, material);
    mesh.bind(skeleton, IDENTITY); mesh.name = `${name}-sewn`; mesh.boundingSphere = SKINNED_FIGURE_BOUNDS.clone();
    mesh.raycast = noRaycast; mesh.userData.figureSkin = true; root.add(mesh);
  }
  // The role band round the helmet shell.
  const band = figure.fit.band;
  if (band && look.accent && !look.team && figure.parts.some(part => part.kind === 'helmet') && !figure.parts.some(part => part.kind === 'band')) {
    const geometry = new THREE.CylinderGeometry(1, 1.04, .024, 40, 1, true);
    geometry.scale(band.rx * 1.025, 1, band.rz * 1.025);
    const material = new THREE.MeshStandardMaterial({ color: look.accent, roughness: .7, side: THREE.DoubleSide });
    resources.push(geometry, material);
    const ring = new THREE.Mesh(geometry, material);
    ring.position.set(band.x, band.y, band.z); ring.name = `${name}-figure-band`; ring.raycast = noRaycast; ring.userData.figureSkin = true;
    head.add(ring);
  }
  // The exercise's ribbon, in place of the role band. A cap's peak is in the way of one, and a bare head has nothing to tie it to.
  const tied = look.team && (look.headwear === 'helmet' || look.headwear === 'boonie') ? figure.fit.ribbon : null;
  if (tied) {
    const around = 40, positions: number[] = [], index: number[] = [];
    for (let i = 0; i <= around; i++) for (const edge of [tied.over, tied.under]) { const a = i / around * Math.PI * 2; positions.push(edge.x + Math.cos(a) * (edge.rx + .006), edge.y, edge.z + Math.sin(a) * (edge.rz + .006)); }
    for (let i = 0; i < around; i++) { const k = i * 2; index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setIndex(index); geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ color: look.team, roughness: .8, side: THREE.DoubleSide }); resources.push(geometry, material);
    const ring = new THREE.Mesh(geometry, material); ring.name = `${name}-figure-ribbon`; ring.raycast = noRaycast; ring.userData.figureSkin = true; head.add(ring);
  }
  const shades = addFigureKit(figure, look, name, chest, head, resources);
  let worn: TubeGeneration = 0, device: THREE.SkinnedMesh | null = null, glow: THREE.SkinnedMesh | null = null;
  return tube => {
    if (tube === worn) return false;
    worn = tube;
    for (const piece of shades) piece.visible = !tube;
    for (const { mesh, part } of fittings) mesh.geometry = tube ? withoutFoldedTubes(part) : part.geometry;
    if (device) device.visible = !!tube; if (glow) glow.visible = !!tube;
    if (!tube) return true;
    const fit = tubeFit(figure, tube);
    if (!device || !glow) {
      const add = (geometry: THREE.BufferGeometry, material: THREE.Material, part: string) => {
        const mesh = new THREE.SkinnedMesh(geometry, material); resources.push(material);
        mesh.bind(skeleton, IDENTITY); mesh.name = `${name}-tube-${part}`; mesh.boundingSphere = SKINNED_FIGURE_BOUNDS.clone();
        mesh.raycast = noRaycast; mesh.userData.figureSkin = true; beside.add(mesh); return mesh;
      };
      device = add(fit.device, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), 'device');
      glow = add(fit.glow, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }), 'glow');
      (device.material as THREE.Material).userData.lookFigure = true;
    }
    device.geometry = fit.device; glow.geometry = fit.glow;
    return true;
  };
}

/** Gloves painted over the skin texture where the skin follows a hand (the template's `figureHand`). */
function gloveSkin(material: THREE.MeshStandardMaterial, color: string) {
  const glove = { value: new THREE.Color(color) };
  material.onBeforeCompile = shader => {
    shader.uniforms.figureGlove = glove;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float figureHand;\nvarying float vFigureHand;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFigureHand = figureHand;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 figureGlove;\nvarying float vFigureHand;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  diffuseColor.rgb = mix(diffuseColor.rgb, figureGlove * (.75 + .5 * dot(diffuseColor.rgb, vec3(.2126, .7152, .0722))), smoothstep(.55, .75, vFigureHand));`);
    material.roughness = .8;
  };
  material.customProgramCacheKey = () => 'figure-gloved-skin';
}

/**
 * What a look carries over the model's own clothes, fitted to its measured chest and neck: plates
 * over the vest, a backpack, a lanyard with its card, a towel round the neck.
 */
function addFigureKit(figure: FigureTemplate, look: CharacterLook, name: string, chest: THREE.Object3D, head: THREE.Object3D, resources: { dispose(): void }[]) {
  /** The sunglasses, which come off for night vision. */
  const fit = figure.fit, shades: THREE.Mesh[] = [];
  const piece = (geometry: THREE.BufferGeometry, color: string, roughness: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, on = chest, metalness = 0) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness, metalness }); resources.push(geometry, material);
    const mesh = new THREE.Mesh(geometry, material); mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz);
    mesh.name = `${name}-figure-kit`; mesh.raycast = noRaycast; mesh.userData.figureSkin = true; on.add(mesh);
    return mesh;
  };
  if (look.uniform === 'contractor' && look.headwear === 'helmet' && fit.crest.length > 2) {
    // Black Kite's ridge, front to back along the top of the helmet.
    const path = new THREE.CatmullRomCurve3(fit.crest.map(([x, y, z]) => new THREE.Vector3(x, y + .008, z)));
    piece(new THREE.TubeGeometry(path, 24, .008, 6), `#${new THREE.Color(look.headwearColor ?? look.hair).multiplyScalar(2.4).getHexString()}`, .6, 0, 0, 0, 0, 0, 0, head);
  }
  if (look.eyewear) {
    // Sunglasses: two rounded lenses bent round the face on a 9 cm radius, a bridge, and arms back to the ears.
    const { eyes } = fit, r = .09, front = eyes.z - .014, half = Math.max(.028, eyes.span * .62);
    const bend = (geometry: THREE.BufferGeometry) => {
      const p = geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) { const a = p.getX(i) / r; p.setXYZ(i, r * Math.sin(a), p.getY(i), r * (1 - Math.cos(a))); }
      geometry.computeVertexNormals(); return geometry;
    };
    const lensShape = (cx: number) => {
      const shape = new THREE.Shape(), w = .026, h = .017;
      shape.moveTo(cx - w, h * .6); shape.quadraticCurveTo(cx - w, h, cx - w * .4, h); shape.lineTo(cx + w * .6, h);
      shape.quadraticCurveTo(cx + w, h, cx + w, h * .3); shape.quadraticCurveTo(cx + w * .95, -h, cx + w * .1, -h);
      shape.quadraticCurveTo(cx - w, -h * .9, cx - w, h * .6);
      return shape;
    };
    const lenses = bend(new THREE.ShapeGeometry([lensShape(-half), lensShape(half)], 8));
    const glass = new THREE.MeshStandardMaterial({ color: look.eyewear, roughness: .08, metalness: .9, side: THREE.DoubleSide });
    resources.push(lenses, glass);
    const lensMesh = new THREE.Mesh(lenses, glass); lensMesh.position.set(0, eyes.y, front);
    lensMesh.name = `${name}-figure-kit`; lensMesh.raycast = noRaycast; lensMesh.userData.figureSkin = true; head.add(lensMesh);
    shades.push(lensMesh, piece(bend(new THREE.BoxGeometry(half * 2 - .05, .004, .004)), '#1a1b1d', .4, 0, eyes.y + .012, front, 0, 0, 0, head, .6));
    const reach = half + .026, temple = new THREE.Vector3(r * Math.sin(reach / r), 0, r * (1 - Math.cos(reach / r)));
    for (const side of [-1, 1]) shades.push(piece(new THREE.BoxGeometry(.004, .005, .11), '#1a1b1d', .4, side * temple.x, eyes.y + .008, front + temple.z + .055, 0, 0, 0, head, .6));
  }
  if (look.plates) {
    const plate = `#${new THREE.Color(look.vest ?? look.top).multiplyScalar(.8).getHexString()}`;
    piece(new RoundedBoxGeometry(.27, .31, PLATE.depth, 3, .012), plate, .75, 0, PLATE.front.y, fit.chestFront - PLATE.gap, PLATE.front.tilt);
    piece(new RoundedBoxGeometry(.28, .32, PLATE.depth, 3, .012), plate, .75, 0, PLATE.back.y, fit.chestBack + PLATE.gap, PLATE.back.tilt);
  }
  if (look.backpack) piece(new RoundedBoxGeometry(.3, .4, PACK.depth, 3, .03), look.backpack, .85, 0, .0, fit.chestBack + PACK.gap + PACK.depth / 2 + (look.plates ? .03 : 0), PACK.tilt);
  const { neck } = fit;
  if (look.lanyard) {
    // A cord from behind the neck, round both sides and down to a card on the chest.
    const front = fit.chestFront - .006, cardY = .15;
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, neck.y + .01, neck.z + neck.rz + .004), new THREE.Vector3(side * (neck.rx + .006), neck.y, neck.z),
        ...[[.052, .75], [.038, .4]].map(([x, up]) => { const y = cardY + .05 + (neck.y - cardY - .05) * up; return new THREE.Vector3(side * x, y, Math.min(clothFront(figure, side * x, FIGURE_REST.chestY + y, front), neck.z) - .005); }),
        new THREE.Vector3(side * .02, cardY + .05, Math.min(front, clothFront(figure, side * .02, FIGURE_REST.chestY + cardY + .05, front) - .005))]);
      piece(new THREE.TubeGeometry(curve, 16, .0035, 5), look.lanyard, .7, 0, 0, 0);
    }
    piece(new THREE.BoxGeometry(.055, .075, .004), '#eef0ea', .5, 0, cardY, front - .002);
    piece(new THREE.BoxGeometry(.055, .014, .005), look.lanyard, .6, 0, cardY + .03, front - .003);
  }
  if (look.towel) {
    // A towel rolled round the neck, its ends hanging down the chest either side of the vest's opening.
    const front = fit.chestFront - .014, wide = neck.rx + .03, deep = neck.rz + .03;
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.07, neck.y - .2, front), new THREE.Vector3(-.075, neck.y - .08, front + .01),
      new THREE.Vector3(-wide, neck.y - .01, neck.z - deep * .5), new THREE.Vector3(-wide * .7, neck.y + .01, neck.z + deep * .8),
      new THREE.Vector3(0, neck.y + .015, neck.z + deep), new THREE.Vector3(wide * .7, neck.y + .01, neck.z + deep * .8),
      new THREE.Vector3(wide, neck.y - .01, neck.z - deep * .5), new THREE.Vector3(.075, neck.y - .08, front + .01), new THREE.Vector3(.07, neck.y - .2, front)]);
    piece(new THREE.TubeGeometry(path, 48, .017, 8), look.towel, .95, 0, 0, 0);
  }
  return shades;
}

/** The sling a model figure's weapon hangs on at the hip, there to be seen while it hangs. */
function addSling(figure: FigureTemplate, look: CharacterLook, name: string, chest: THREE.Object3D, weapon: THREE.Object3D, resources: { dispose(): void }[]) {
  const pose = CARRY.sling, hung = new THREE.Matrix4().compose(new THREE.Vector3(...pose.at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...pose.turn, 'YXZ')), new THREE.Vector3(1, 1, 1));
  const end = (z: number) => new THREE.Vector3(.026, .03, z).applyMatrix4(hung).add(new THREE.Vector3(0, FIGURE_REST.chestY, 0));
  const geometry = slingStrap(figure, end(.27), end(WEAPONS[look.weapon!].fore)).translate(0, -FIGURE_REST.chestY, 0);
  const material = new THREE.MeshStandardMaterial({ color: '#1d2019', roughness: .95, side: THREE.DoubleSide }); resources.push(geometry, material);
  const strap = new THREE.Mesh(geometry, material); strap.name = `${name}-figure-sling`; strap.raycast = noRaycast; strap.userData.figureSkin = true; strap.userData.heat = weapon.userData.heat; strap.visible = false;
  chest.add(strap); return strap;
}

interface SkinnedPiece { joint: THREE.Object3D; index: number; geometry: THREE.BufferGeometry }

/**
 * Bounds in the figure root's frame for every pose `update` makes: standing,
 * crouched, seated, swimming, rolling, prone (laid out ahead along +z) and
 * fallen (laid back along -z). Fixed, because a skinned mesh's own bounds are
 * taken from whatever pose it had when first culled. Checked in the tests.
 */
export const SKINNED_FIGURE_BOUNDS = new THREE.Sphere(new THREE.Vector3(0, .75, .35), 2.1);
/** Metres from the camera past which a model figure is drawn from its far model. */
export const FIGURE_FAR_DISTANCE = 28;
const IDENTITY = new THREE.Matrix4();
const rayProxy = new THREE.Mesh(), rayHits: THREE.Intersection[] = [], raySphere = new THREE.Sphere();
const figureInverse = new THREE.Matrix4(), jointToFigure = new THREE.Matrix4();

/**
 * One skinned mesh for every joint's piece. Vertices stay in their joint's own
 * frame and every bind matrix is the identity, so the GPU draws each one at
 * joint.matrixWorld × position: exactly where a mesh parented to that joint
 * would be, and the camouflage, keyed to that local position, is unchanged.
 */
function createSkinnedFigure(pieces: SkinnedPiece[], joints: THREE.Object3D[], material: THREE.Material, resources: { dispose(): void }[]) {
  const tagged = pieces.map(({ index, geometry }) => {
    const copy = geometry.clone(), count = copy.getAttribute('position').count;
    const bones = new Uint16Array(count * 4), weights = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) { bones[i * 4] = index; weights[i * 4] = 1; }
    copy.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bones, 4));
    copy.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    return copy;
  });
  const merged = mergeGeometries(tagged, false)!;
  tagged.forEach(geometry => geometry.dispose());
  resources.push(merged);
  const mesh = new THREE.SkinnedMesh(merged, material);
  // The joints are plain groups; a skeleton only reads their world matrices.
  const skeleton = new THREE.Skeleton(joints as THREE.Bone[], joints.map(() => new THREE.Matrix4()));
  mesh.bind(skeleton, IDENTITY);
  resources.push(skeleton);
  mesh.boundingSphere = SKINNED_FIGURE_BOUNDS.clone();
  // Raycasting a skinned mesh poses every vertex on the CPU. Instead, test each
  // joint's own triangles in that joint's frame, as the per-joint meshes were,
  // and report the hits against this mesh with normals in its frame.
  mesh.raycast = function (this: THREE.SkinnedMesh, raycaster: THREE.Raycaster, intersects: THREE.Intersection[]) {
    raySphere.copy(this.boundingSphere!).applyMatrix4(this.matrixWorld);
    if (!raycaster.ray.intersectsSphere(raySphere)) return;
    figureInverse.copy(this.matrixWorld).invert();
    rayProxy.material = this.material;
    for (const { joint, geometry } of pieces) {
      rayProxy.geometry = geometry; rayProxy.matrixWorld.copy(joint.matrixWorld);
      rayHits.length = 0;
      THREE.Mesh.prototype.raycast.call(rayProxy, raycaster, rayHits);
      if (!rayHits.length) continue;
      jointToFigure.multiplyMatrices(figureInverse, joint.matrixWorld);
      for (const hit of rayHits) {
        hit.object = this;
        hit.face?.normal.transformDirection(jointToFigure);
        hit.normal?.transformDirection(jointToFigure);
        intersects.push(hit);
      }
    }
  };
  return mesh;
}

/** Deterministic, so a named local looks the same on every visit. */
export function hashString(text: string) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) { hash ^= text.charCodeAt(i); hash = Math.imul(hash, 16777619); }
  return hash >>> 0;
}

/** The shapes a badge is made of, in its own plane: across, up, width, height, turn, colour, and whether it is the device on the cloth. */
function patchPieces(badge: PatchLook, w: number, h: number, piece: (u: number, v: number, width: number, height: number, angle: number, color: string, device: boolean) => void) {
  const cloth = false, device = true, { field, mark } = badge;
  piece(0, 0, w, h, 0, field, cloth);
  if (badge.design === 'flag') piece(0, h / 4, w, h / 2, 0, mark, device);
  if (badge.design === 'bar') piece(0, 0, w, h * .28, 0, mark, device);
  if (badge.design === 'bars') for (const v of [-.22, .22]) piece(0, h * v, w * .8, h * .16, 0, mark, device);
  if (badge.design === 'diamond') piece(0, 0, Math.min(w, h) * .5, Math.min(w, h) * .5, Math.PI / 4, mark, device);
  if (badge.design === 'wing') {
    piece(0, 0, w * .12, h * .7, 0, mark, device);
    for (const side of [-1, 1]) for (let row = 0; row < 2; row++) piece(side * w * .23, h * (.17 - row * .28), w * .42, h * .12, side * .3, mark, device);
  }
  if (badge.design === 'gate') {
    for (const side of [-1, 1]) piece(side * w * .28, 0, w * .16, h * .7, 0, mark, device);
    piece(0, h * .27, w * .7, h * .16, 0, mark, device);
  }
  if (badge.design === 'chevron') for (const s of [-1, 1]) piece(s * w * .17, h * .05, w * .44, h * .2, s * .62, mark, device);
  // Rank stripes: one chevron per grade, stacked point up.
  if (badge.design === 'chevrons') {
    const count = Math.max(1, Math.min(3, badge.count ?? 1));
    for (let i = 0; i < count; i++) for (const s of [-1, 1]) piece(s * w * .17, h * .26 * ((count - 1) / 2 - i), w * .46, h * .14, s * .62, mark, device);
  }
  // A star's badge in place of rank stripes: one pip per level of talent, in rows of three at most.
  if (badge.design === 'stars') {
    const count = Math.max(1, Math.min(5, badge.count ?? 1)), rows = count > 3 ? [count - 3, 3] : [count], pip = Math.min(w, h) * .19;
    rows.forEach((row, r) => { for (let i = 0; i < row; i++) piece(w * .3 * (i - (row - 1) / 2), h * .28 * ((rows.length - 1) / 2 - r), pip, pip, Math.PI / 4, mark, device); });
  }
  // A name tape: two dark strokes for the lettering.
  if (badge.design === 'tape') for (const [u, length] of [[-w * .22, w * .34], [w * .2, w * .28]]) piece(u, 0, length, h * .3, 0, mark, device);
}

export interface CharacterRigOptions {
  /**
   * Draw the body as one skinned mesh (plus one for eyewear) whose bones are
   * the joints, instead of a mesh per joint: about two draw calls a figure
   * rather than twenty. Joints still animate and still carry the aim points,
   * the weapon and the dressing, but hiding a joint no longer hides its part
   * of the body, so the first-person body keeps the per-joint meshes.
   */
  skinned?: boolean;
}

export function createCharacterRig(look: CharacterLook, name = 'character', options: CharacterRigOptions = {}): CharacterRig {
  const build = look.build ?? 1;
  const resources: { dispose(): void }[] = [];
  const skinMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0 });
  const gearMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .35 });
  resources.push(skinMaterial, gearMaterial);
  if (look.camo) printCamo(skinMaterial, look.camo.pattern);
  const topFabric = !!look.camo, bottomFabric = !!look.camo && look.camo.on === 'all', hatFabric = !!look.camo?.headwear;
  const root = new THREE.Group(); root.name = name;
  // Bullets that strike any part of a figure draw blood rather than chips (fps-surfaces).
  root.userData.impactSurface = 'flesh';
  root.userData.wetSurface = true;
  const body = new THREE.Group(); body.name = 'rig-body'; root.add(body);
  const joint = (jointName: JointName, parent: THREE.Object3D, x: number, y: number, z: number) => {
    const group = new THREE.Group(); group.name = `rig-${jointName}`; group.position.set(x, y, z); parent.add(group); return group;
  };
  const hips = joint('hips', body, 0, D.standingHips, 0);
  const spine = joint('spine', hips, 0, D.spine, 0);
  const chest = joint('chest', spine, 0, D.chest, 0);
  const neck = joint('neck', chest, 0, D.neck, 0);
  const head = joint('head', neck, 0, D.head, 0);
  const shoulderX = .172 * build;
  const upperArmL = joint('upperArmL', chest, -shoulderX, .235, 0), forearmL = joint('forearmL', upperArmL, 0, -D.upperArm, 0), handL = joint('handL', forearmL, 0, -D.forearm, 0);
  const upperArmR = joint('upperArmR', chest, shoulderX, .235, 0), forearmR = joint('forearmR', upperArmR, 0, -D.upperArm, 0), handR = joint('handR', forearmR, 0, -D.forearm, 0);
  const thighL = joint('thighL', hips, -.1, -.03, 0), shinL = joint('shinL', thighL, 0, -D.thigh, 0), footL = joint('footL', shinL, 0, -D.shin, 0);
  const thighR = joint('thighR', hips, .1, -.03, 0), shinR = joint('shinR', thighR, 0, -D.thigh, 0), footR = joint('footR', shinR, 0, -D.shin, 0);
  const joints = { hips, spine, chest, neck, head, upperArmL, forearmL, handL, upperArmR, forearmR, handR, thighL, shinL, footL, thighR, shinR, footR };
  const figure = options.skinned && look.figure ? figureTemplate(look.figure) : undefined;
  // Badges and identification marks stay visible on a model figure, sewn onto its own vest and sleeves.
  const marks = new Map<THREE.Object3D, Part[]>();

  // Parts are authored in each joint's frame and merged once per joint.
  const parts = new Map<THREE.Object3D, Part[]>(), gear = new Map<THREE.Object3D, Part[]>();
  const place = (geometry: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) =>
    geometry.applyMatrix4(tmpMatrix.compose(tmpA.set(x, y, z), tmpQuat.setFromEuler(new THREE.Euler(rx, ry, rz)), tmpB.set(sx, sy, sz)));
  const add = (bone: THREE.Object3D, geometry: THREE.BufferGeometry, color: string, metal = false, fabric = false) => {
    const list = (metal ? gear : parts).get(bone) ?? []; list.push({ geometry, color, fabric }); (metal ? gear : parts).set(bone, list);
  };
  const sphere = (r: number, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const cylinder = (top: number, bottom: number, height: number, segments = 10) => new THREE.CylinderGeometry(top, bottom, height, segments);
  // A revolved profile, flattened front-to-back: one smooth torso section.
  const lathe = (profile: readonly [number, number][]) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 16);
  const shade = (color: string, amount: number) => `#${new THREE.Color(color).multiplyScalar(amount).getHexString()}`;
  const limb = (bone: THREE.Object3D, length: number, top: number, bottom: number, color: string, from = 0, to = length, fabric = false) => {
    add(bone, place(cylinder(top - (top - bottom) * from / length, top - (top - bottom) * to / length, to - from), 0, -(from + to) / 2, 0), color, false, fabric);
  };
  /**
   * A badge sewn flat on a surface whose outward normal is ±x (a sleeve) or -z
   * (the chest) or +z (the back). Pieces are laid out in the badge's own plane: u across, v up.
   */
  // The front and back the built figure's kit was placed against, and the model's in their place: its vest, or the
  // plates and pack fitted over it (addFigureKit).
  const builtFront = look.plates ? -.185 : -.135, builtBack = look.backpack ? .25 : look.plates ? .185 : .135;
  const figureFront = (model: FigureTemplate) => model.fit.chestFront - (look.plates ? .03 : 0);
  const figureBack = (model: FigureTemplate) => model.fit.chestBack + (look.backpack ? PACK.gap + PACK.depth : 0) + (look.plates ? .03 : 0);
  const sewn: THREE.BufferGeometry[] = [];
  if (figure && look.uniform === 'contractor') {
    // Black Kite kneel on hard ground: pads strapped over the trousers at the knee, bending with them.
    const pad = `#${new THREE.Color(look.vest ?? look.bottom).multiplyScalar(1.3).getHexString()}`, third = Math.PI * 2 / 3, y = FIGURE_REST.kneeY;
    for (const side of [-1, 1] as const) {
      sewn.push(sewnPad(sewingPlace(figure, { on: 'leg', side, y }, .1, .125), .1, .125, .018, pad));
      // The strap goes on in three lengths, to lie close all the way round.
      for (const turn of [0, third, -third]) sewn.push(sewnPiece(sewingPlace(figure, { on: 'leg', side, y: y - .035, turn }, third * LEG_RADIUS, .02), 0, 0, third * LEG_RADIUS, .02, 0, .004, '#16181c'));
    }
  }
  /**
   * Kit that says which side and which job (the black-ops sides' panels, shells and role kit): built as ever for
   * shots, and on a model figure drawn too, moved from the built chest's front or back onto the model's.
   */
  // A box for carried kit: its edges rounded on a model figure, beside the model's smooth cloth.
  const kitBox = (w: number, h: number, d: number) => {
    if (!figure) return box(w, h, d);
    // Indexed like every other part, so the joint's parts still merge into one.
    const rounded = new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .22);
    rounded.setIndex([...Array(rounded.getAttribute('position').count).keys()]);
    return rounded;
  };
  const carry = (bone: THREE.Object3D, geometry: THREE.BufferGeometry, color: string) => {
    if (figure) {
      const copy = geometry.clone();
      if (bone === chest) {
        copy.computeBoundingBox(); const z = (copy.boundingBox!.min.z + copy.boundingBox!.max.z) / 2;
        copy.translate(0, 0, z < 0 ? figureFront(figure) - builtFront : figureBack(figure) - builtBack);
      }
      const list = marks.get(bone) ?? []; list.push({ geometry: copy, color, fabric: false }); marks.set(bone, list);
    }
    add(bone, geometry, color);
  };
  const sew = (bone: THREE.Object3D, badge: PatchLook, x: number, y: number, z: number, normal: 1 | -1 | 'front' | 'back', w: number, h: number) => {
    const put = figure ? (on: THREE.Object3D, geometry: THREE.BufferGeometry, color: string) => {
      const list = marks.get(on) ?? []; list.push({ geometry, color, fabric: false }); marks.set(on, list);
    } : add;
    if (figure) {
      // On the model's own vest, or on the plates and pack fitted over it; a faction's own marks stand as proud of
      // their panels and shield as they do on the built figure.
      const proud = !!look.identification && badge === look.identification;
      const bare = typeof normal === 'number' && look.uniform === 'expeditionary';
      // What a side wears on its chest and shoulders carries its mark; its back and a plain shoulder pad are laid over like cloth.
      if (!proud || normal === 'back' || bare) {
        const height = FIGURE_REST.chestY + y, facing = normal === 'front' || normal === 'back' ? normal : undefined;
        const worn = facing === 'front' ? look.plates : look.plates || look.backpack;
        // A short sleeve ends above where a long one carries its lower badge, and has room only for its side's mark.
        if (!facing && look.sleeves === 'short' && look.uniform && y < -.1) return;
        const spot: SewingSpot = !facing ? { on: 'sleeve', side: bone === upperArmL ? -1 : 1, y: FIGURE_REST.shoulderY + y, ...(proud ? { pad: SHOULDER_PAD } : {}) }
          : worn ? { on: 'plate', facing, x, y: height, ...wornFace(figure, look, facing, y) }
          : { on: facing, x, y: height };
        const place = sewingPlace(figure, spot, w, h);
        patchPieces(badge, w, h, (u, v, pw, ph, angle, color, device) => sewn.push(sewnPiece(place, u, v, pw, ph, facing ? angle : -angle, device ? .0055 : .0035, color)));
        return;
      }
      if (normal === 'front') z = figureFront(figure) + Math.min(0, z - builtFront);
      else x = normal * Math.max(figure.fit.sleeve, Math.abs(x));
    }
    const piece = (u: number, v: number, pw: number, ph: number, angle: number, color: string, depth: number) => {
      if (normal === 'front' || normal === 'back') put(bone, place(box(pw, ph, depth), x + u, y + v, z + (normal === 'front' ? -1 : 1) * depth / 2, 1, 1, 1, 0, 0, angle), color);
      else put(bone, place(box(depth, ph, pw), x + normal * depth / 2, y + v, z + u, 1, 1, 1, angle), color);
    };
    patchPieces(badge, w, h, (u, v, pw, ph, angle, color, device) => piece(u, v, pw, ph, angle, color, device ? .012 : .008));
  };

  const combat = !!look.vest || look.headwear === 'helmet';
  const belt = combat ? '#2b2f29' : shade(look.bottom, .55);
  // Pelvis and belt.
  add(hips, place(lathe([[0, -.115], [.1, -.1], [.16, -.06], [.168, .01], [.152, .1], [0, .1]]), 0, 0, 0, build, 1, .7), look.bottom, false, bottomFabric);
  add(hips, place(cylinder(.5, .5, 1, 14), 0, .07, 0, .335 * build, .05, .225), belt);
  if (look.apron) add(hips, place(box(.34 * build, .46, .015), 0, -.17, -.122, 1, 1, 1, .08), look.apron);
  if (combat) for (const x of [-.14, .14]) add(hips, place(box(.07, .1, .09), x * build, -.02, -.04), shade(look.vest ?? belt, .85));
  // Abdomen and chest.
  add(spine, place(lathe([[0, -.03], [.148, -.03], [.142, .08], [.152, .2], [0, .21]]), 0, 0, 0, build, 1, .68), look.top, false, topFabric);
  add(chest, place(lathe([[0, -.06], [.15, -.06], [.165, .06], [.182, .17], [.186, .235], [.16, .29], [.075, .32], [0, .325]]), 0, 0, 0, build, 1, .64), look.top, false, topFabric);
  if (look.apron) add(chest, place(box(.24 * build, .24, .012), 0, .03, -.104), look.apron);
  if (look.lanyard) {
    for (const side of [-1, 1]) add(chest, place(box(.012, .25, .008), side * .055, .17, -.118, 1, 1, 1, -.15, 0, side * .3), look.lanyard);
    add(chest, place(box(.07, .095, .008), 0, .02, -.125), '#eef2ec');
  }
  if (look.towel) add(chest, place(box(.1, .022, .24), -.11 * build, .272, 0, 1, 1, 1, 0, 0, .3), look.towel);
  if (look.vest) {
    const vest = look.vest;
    add(spine, place(box(.33 * build, .14, .24), 0, .13, 0), vest);
    add(chest, place(box(.36 * build, .32, .27), 0, .1, 0), vest);
    for (const x of [-.1, 0, .1]) add(chest, place(box(.075, .1, .05), x * build, .0, -.15), shade(vest, .78));
    add(chest, place(box(.1, .06, .03), .09 * build, .17, -.145), shade(vest, .7));
    if (look.plates) {
      add(chest, place(box(.38 * build, .34, .05), 0, .12, -.16), shade(vest, 1.15));
      add(chest, place(box(.38 * build, .34, .05), 0, .12, .16), shade(vest, 1.15));
      add(spine, place(box(.36 * build, .12, .29), 0, -.02, 0), shade(vest, .9));
    }
  }
  if (look.patches?.chest) {
    // Over the plates, the carrier or the shirt, whichever is outermost.
    const front = look.plates && look.vest ? -.185 : look.vest ? -.135 : -.118;
    const tape = look.patches.chest.design === 'tape';
    sew(chest, look.patches.chest, -.085 * build, tape ? figure ? .215 : .2 : .19, front, 'front', tape ? .1 : .055, tape ? .026 : .055);
  }
  if (look.backpack) {
    add(chest, place(box(.3 * build, .36, .14), 0, .1, .18), look.backpack);
    add(chest, place(box(.24 * build, .12, .06), 0, -.03, .26), shade(look.backpack, .8));
  }
  // Faction identity is authored into the same bone meshes, adding no draws.
  // Field troops have open webbing and a broad bedroll; contractors have a
  // hard raised collar, clipped shoulder armour and a covered lower face.
  const contractor = look.uniform === 'contractor', field = look.uniform === 'field';
  const kit = look.vest ?? belt, idField = look.team ?? '#202723', idMark = look.team ? '#1b211d' : '#e8e2cc';
  if (field) {
    const front = look.plates ? -.199 : -.151;
    for (const side of [-1, 1]) {
      add(chest, place(box(.038, .33, .025), side * .13 * build, .115, front), FIELD_CANVAS);
      add(chest, place(box(.052, .025, .032), side * .13 * build, .19, front - .009), '#333b2d');
    }
    // A long pale bedroll across the top of the back squares the shoulders into a T from any side.
    const rollZ = look.backpack ? .28 : .2;
    add(chest, place(faceted(cylinder(.072, .072, .47, 8)), 0, .235, rollZ, 1, 1, 1, 0, 0, Math.PI / 2), FIELD_CANVAS);
    for (const side of [-1, 1]) add(chest, place(box(.03, .155, .155), side * .14, .235, rollZ), '#333b2d');
  }
  if (contractor) {
    for (const side of [-1, 1]) add(chest, place(box(.065, .13, .25), side * .09, .29, .012, 1, 1, 1, 0, 0, side * .18), kit);
    add(chest, place(box(.19, .09, .055), 0, .29, .12), kit);
    // The kite itself: two crossed pale diamonds on a short mast behind the left shoulder,
    // level with the head, so the side reads from the front, the flank and the rear.
    add(chest, place(box(.014, .34, .014), -.17, .31, .1), '#14171c');
    for (const turn of [0, 1]) add(chest, place(faceted(cylinder(.5, .5, .008, 4)), -.17, .48, .1, turn ? .22 : .15, 1, turn ? .15 : .22, turn ? 0 : Math.PI / 2, 0, turn ? Math.PI / 2 : 0), idMark);
    add(chest, place(box(.012, .09, .012), -.17, .325, .1), look.patches?.left?.mark ?? idMark);
    add(head, place(box(.19, .075, .12), 0, .025, -.075), shade(kit, 1.2));
    // Two diagonal seams keep the mask legible as fabric rather than a new face.
    for (const side of [-1, 1]) add(head, place(box(.075, .009, .008), side * .038, .032, -.14, 1, 1, 1, 0, 0, side * .22), '#70777c');
  }
  if (field || contractor) {
    const badge: PatchLook = { design: contractor ? 'diamond' : 'bars', field: idField, mark: idMark };
    const front = look.plates ? -.19 : -.14;
    // A model's collar is open at the throat: the mark sits below it, and above the pouches.
    if (figure && !look.plates) sew(chest, badge, -.03, .135, front, 'front', .14, .12);
    else sew(chest, badge, 0, .19, front - .025, 'front', .15, .12);
    const back = look.backpack ? .255 : look.plates ? .19 : .14;
    if (figure && !look.plates && !look.backpack) sew(chest, badge, 0, .02, back, 'back', .16, .14);
    else sew(chest, badge, 0, .065, back + .025, 'back', .23, .20);
  }
  const expeditionary = look.uniform === 'expeditionary', collective = look.uniform === 'collective';
  const panel = look.panel ?? kit;
  if (expeditionary) {
    // Tapered expeditionary plate with open shoulders and pale outer ribs.
    carry(chest, place(cylinder(.14 * build, .18 * build, .27, 6), 0, .12, -.17, 1, 1, .26), panel);
    for (const side of [-1, 1]) {
      carry(chest, place(kitBox(.033, .30, .035), side * .16 * build, .12, -.17, 1, 1, 1, 0, 0, side * -.12), kit);
      add(head, place(box(.045, .085, .095), side * .126, .085, .015), panel);
    }
    // Folded twin optical pods and a short boom microphone, not active optics.
    add(head, place(box(.12, .035, .04), 0, .255, -.025), kit);
    for (const side of [-1, 1]) add(head, place(cylinder(.024, .024, .07, 10), side * .036, .30, -.025), '#303b44');
    add(head, place(box(.012, .012, .14), -.13, .055, -.08), panel);
    add(head, place(box(.035, .018, .025), -.11, .055, -.15), '#303b44');
  }
  if (collective) {
    // A continuous visor and jaw guard distinguish even a head-only sighting.
    add(head, place(box(.245, .075, .065), 0, .125, -.115), '#253d43');
    add(head, place(box(.23, .014, .07), 0, .171, -.115), panel);
    for (const side of [-1, 1]) add(head, place(box(.046, .10, .11), side * .11, .04, -.065, 1, 1, 1, 0, 0, side * .16), panel);
    add(head, place(box(.19, .045, .055), 0, -.005, -.10), panel);
    carry(chest, place(kitBox(.40 * build, .29, .055), 0, .13, -.20), panel);
    for (const side of [-1, 1]) {
      carry(hips, place(kitBox(.13, .22, .045), side * .125 * build, -.13, -.12, 1, 1, 1, -.1, 0, side * -.10), panel);
      carry(chest, place(kitBox(.055, .24, .025), side * .19 * build, .12, -.238), kit);
    }
  }
  if (look.identification) {
    sew(chest, look.identification, 0, .19, collective ? -.23 : figure ? -.205 : -.225, 'front', .15, .12);
    sew(chest, look.identification, 0, .09, look.backpack ? .295 : .19, 'back', .22, .17);
  }
  if (look.roleKit === 'lancer') {
    // Compact breaching-tool scabbard and chunky explosive/tool pouch.
    carry(hips, place(kitBox(.085, .28, .075), -.20 * build, -.11, .035, 1, 1, 1, 0, 0, -.12), panel);
    carry(hips, place(kitBox(.12, .035, .06), -.22 * build, .04, .035), '#303b44');
    carry(hips, place(kitBox(.12, .12, .09), .20 * build, -.04, -.02), kit);
  }
  if (look.roleKit === 'wayfinder') {
    carry(chest, place(kitBox(.11, .24, .12), .19, .12, .22), panel);
    carry(chest, place(cylinder(.007, .007, .43, 6), .19, .43, .22), '#303b44');
    carry(chest, place(kitBox(.07, .055, .045), .19, .66, .22), panel);
    carry(chest, place(kitBox(.12, .08, .045), -.12, .03, -.23), kit);
  }
  if (look.roleKit === 'bastion') {
    // Slung shield is an equipment study; it has no collision/blocking logic.
    carry(chest, place(kitBox(.27, .57, .045), -.25 * build, .09, .31, 1, 1, 1, 0, 0, -.10), panel);
    carry(chest, place(kitBox(.20, .085, .052), -.25 * build, .23, .31, 1, 1, 1, 0, 0, -.10), '#253d43');
    if (look.identification) sew(chest, look.identification, -.25 * build, .015, .34, 'back', .16, .16);
  }
  if (look.roleKit === 'conductor') {
    // Symmetric raised sensor heads and a hard command-tablet case.
    for (const side of [-1, 1]) {
      carry(chest, place(cylinder(.012, .012, .27, 8), side * .17, .36, .24), kit);
      carry(chest, place(kitBox(.085, .065, .08), side * .17, .51, .24), panel);
      carry(chest, place(kitBox(.045, .027, .008), side * .17, .51, .195), '#253d43');
    }
    carry(hips, place(kitBox(.045, .21, .15), .21 * build, -.05, -.025), panel);
  }
  // Jobs remain readable when a weapon or helmet is hidden by the pose.
  if (look.roleKit === 'gunner') {
    for (const side of [-1, 1]) {
      add(hips, place(box(.13, .18, .13), side * .21 * build, -.035, .005), kit);
      add(hips, place(box(.09, .025, .14), side * .21 * build, .06, .005), '#92977b');
    }
  }
  if (look.roleKit === 'marksman') {
    // A short split shoulder drape, leaving the faction plate and insignia exposed.
    for (const side of [-1, 1]) {
      add(chest, place(box(.13, .06, .30), side * .19 * build, .235, .015, 1, 1, 1, 0, 0, side * -.16), look.top, false, topFabric);
      for (let i = 0; i < 4; i++) add(chest, place(box(.035, .11 + i % 2 * .025, .025), side * (.14 + i * .03) * build, .16, .17), look.top, false, topFabric);
    }
  }
  if (look.roleKit === 'mortar') {
    // Two tall, capped shell carriers extend above either shoulder, behind the head.
    for (const side of [-1, 1]) {
      add(chest, place(cylinder(.048, .048, .51, 10), side * .14 * build, .22, .30), kit);
      for (const y of [.005, .43]) add(chest, place(cylinder(.053, .053, .035, 10), side * .14 * build, y, .30), '#9a9e8a');
    }
  }
  // Neck and head. The face points down -z. The head is a faceted skull, not a
  // ball: a narrow chin widening to the cheekbones, a flat face plane with
  // brow, nose, lips and ears standing off it, and hair as its own pieces.
  add(neck, place(faceted(cylinder(.05, .06, .13, 8)), 0, .02, 0), shade(look.skin, .94));
  if (look.headwear === 'headscarf') add(neck, place(cylinder(.1, .19 * build, .16, 14), 0, -.04, .005), look.headwearColor ?? look.hair);
  add(head, loft(HEAD_RINGS), look.skin);
  // Brow ridge and eyebrows over set-back eyes; the whites make the gaze readable up close.
  add(head, place(taper({ x: .15, z: .016 }, { x: .16, z: .008 }, .022, 'back'), 0, .142, -.1), look.skin);
  for (const side of [-1, 1]) {
    add(head, place(box(.05, .011, .012), side * .044, .147, -.115, 1, 1, 1, 0, 0, side * -.1), shade(look.hair, .85));
    add(head, place(box(.032, .015, .006), side * .043, .118, -.104), '#e6e0d4');
    add(head, place(box(.014, .015, .006), side * .041, .118, -.1065), '#1c1a18');
    // Ears: a flat outer plane angled back, with a lobe.
    add(head, place(taper({ x: .014, z: .034 }, { x: .012, z: .022 }, .056), side * .101, .1, .012, 1, 1, 1, 0, side * -.3, side * -.12), shade(look.skin, .9));
    // Cheekbones give the face plane a second level under the eyes.
    add(head, place(taper({ x: .04, z: .012 }, { x: .026, z: .004 }, .034, 'back'), side * .058, .086, -.097, 1, 1, 1, 0, side * -.5), shade(look.skin, .97));
  }
  // Nose: narrow at the bridge, wide and proud at the tip, with a darker underside block.
  add(head, place(taper({ x: .018, z: .012 }, { x: .036, z: .034 }, .062, 'back'), 0, .098, -.103), shade(look.skin, .95));
  add(head, place(box(.03, .008, .022), 0, .064, -.116), shade(look.skin, .72));
  // Lips and a square chin.
  add(head, place(box(.05, .009, .008), 0, .041, -.108), shade(look.skin, .68));
  add(head, place(taper({ x: .05, z: .012 }, { x: .042, z: .018 }, .012, 'back'), 0, .031, -.104), shade(look.skin, .9));
  add(head, place(taper({ x: .056, z: .014 }, { x: .044, z: .02 }, .03, 'back'), 0, .008, -.092), look.skin);
  if (look.eyewear) {
    add(head, place(box(.13, .03, .018), 0, .12, -.118), look.eyewear, true);
    for (const side of [-1, 1]) add(head, place(box(.008, .012, .1), side * .1, .125, -.07), look.eyewear, true);
  }
  const headwear = look.headwear ?? 'none', hat = look.headwearColor ?? look.hair;
  const dome = (r: number, cover: number) => new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI * cover);
  if (headwear !== 'headscarf' && look.hairStyle !== 'bald') {
    // Hair stands a little off the skull: sides and back always, the top only when no hat covers it.
    add(head, loft(HAIR_BACK_RINGS, 8), look.hair);
    for (const side of [-1, 1]) add(head, place(box(.008, .052, .022), side * .097, .151, -.01), look.hair);
    if (headwear === 'none') add(head, loft(HAIR_TOP_RINGS), look.hair);
    if (look.hairStyle === 'long') add(head, place(taper({ x: .2, z: .07 }, { x: .17, z: .05 }, .2), 0, .0, .09), look.hair);
  }
  if (headwear === 'helmet') {
    // The shell stops at the brow in front and comes down over the ears and nape behind,
    // so the face stays open. Contractors wear the slab-sided, ridged one.
    const angular = contractor;
    add(head, loft(angular ? KITE_HELMET_RINGS : HELMET_RINGS, 10, angular ? .5 : .8), hat, false, hatFabric);
    add(head, loft(angular
      ? [{ y: .02, halfWidth: .116, front: .035, back: .138 }, { y: .152, halfWidth: .121, front: .035, back: .143 }]
      : [{ y: .07, halfWidth: .124, front: -.005, back: .142 }, { y: .152, halfWidth: .13, front: -.005, back: .149 }], 8, angular ? .5 : .8), hat, false, hatFabric);
    const band = angular ? { halfWidth: .124, front: .131, back: .146 } : { halfWidth: .133, front: .139, back: .152 };
    add(head, loft([{ y: .152, ...band }, { y: look.team ? .19 : .174, ...band }], 10, angular ? .5 : .8), look.team ?? look.accent ?? shade(hat, .8));
    if (angular) add(head, place(taper({ x: .012, z: .15 }, { x: .034, z: .23 }, .05), 0, .278, .012), shade(hat, 1.5));
    else add(head, loft([{ y: .146, halfWidth: .15, front: .168, back: .162 }, { y: .156, halfWidth: .146, front: .162, back: .158 }], 10, .8), shade(hat, .82), false, hatFabric);
    add(head, place(box(.07, .035, .03), 0, .205, angular ? -.118 : -.125, 1, 1, 1, -.35), '#1e2426');
    for (const side of [-1, 1]) add(head, place(box(.012, .14, .012), side * .1, .06, -.03, 1, 1, 1, 0, 0, side * .12), '#2a2c28');
  }
  if (headwear === 'boonie') {
    add(head, place(faceted(cylinder(.205, .215, .012, 12)), 0, .2, 0), hat, false, hatFabric);
    add(head, place(faceted(cylinder(.108, .122, .09, 12)), 0, .245, 0), hat, false, hatFabric);
    add(head, place(faceted(cylinder(.125, .125, look.team ? .04 : .02, 12)), 0, look.team ? .225 : .215, 0), look.team ?? look.accent ?? shade(hat, .8));
  }
  if (headwear === 'cap') {
    add(head, loft(CAP_RINGS, 10, .6), hat);
    add(head, place(taper({ x: .15, z: .1 }, { x: .16, z: .105 }, .012, 'back'), 0, .158, -.1, 1, 1, 1, .1), shade(hat, .85));
  }
  if (headwear === 'headscarf') {
    const r = .5, gap = .95;
    add(head, place(new THREE.SphereGeometry(r, 18, 14, Math.PI * 1.5 + gap, Math.PI * 2 - 2 * gap), 0, .1, .005, .228, .275, .255), hat);
    add(head, place(dome(.5, .5), 0, .115, 0, .225, .275, .25), hat);
  }
  // Arms.
  const sleeve = look.accent && combat ? look.accent : look.top, glove = look.gloves ?? look.skin;
  for (const [upper, fore, hand, side] of [[upperArmL, forearmL, handL, -1], [upperArmR, forearmR, handR, 1]] as const) {
    add(upper, place(sphere(.066), 0, -.012, 0), look.top, false, topFabric);
    if (look.sleeves === 'short') { limb(upper, D.upperArm, .066, .052, look.top, 0, .14, topFabric); limb(upper, D.upperArm, .06, .05, look.skin, .14, D.upperArm); }
    else limb(upper, D.upperArm, .066, .054, look.top, 0, D.upperArm, topFabric);
    if (expeditionary) carry(upper, place(sphere(SHOULDER_PAD.r, 10, 6), 0, SHOULDER_PAD.y, 0, 1, SHOULDER_PAD.squash, 1), panel);
    if (collective) carry(upper, place(kitBox(.17, .10, .19), 0, -.015, 0, 1, 1, 1, 0, 0, side * .15), panel);
    if (look.identification) sew(upper, look.identification, -side * (collective ? .091 : .079), -.04, 0, side < 0 ? 1 : -1, .09, .075);
    if (contractor || look.roleKit === 'gunner') {
      // Faceted guards widen the contractor silhouette even on recruits.
      const radius = look.roleKit === 'gunner' ? .10 : .087;
      add(upper, place(cylinder(radius, radius * .85, .12, 5), 0, -.035, 0), kit);
    }
    if ((field || contractor) && !look.team) {
      const x = -side * (contractor || look.roleKit === 'gunner' ? .094 : .071);
      sew(upper, { design: contractor ? 'diamond' : 'bars', field: idField, mark: idMark }, x, -.035, 0, side < 0 ? 1 : -1, .09, .085);
    }
    // Badges replace the plain armband: they carry the side, the helmet band the role.
    // The arm IK keeps each upper arm's local +x on the hinge, which points
    // across the body, so the outside of either arm is local -side·x.
    const badge = side < 0 ? look.patches?.left : look.patches?.right;
    if (badge) sew(upper, badge, -side * .062, look.uniform ? -.155 : -.085, 0, side < 0 ? 1 : -1, .062, .07);
    else if (combat && look.accent) add(upper, place(cylinder(.068, .066, .045), 0, -.1, 0), sleeve);
    if (look.team) {
      // The exercise's armband: a strip of cloth all the way round, in place of the bars and above the badge.
      const at = -.07, deep = .07;
      add(upper, place(new THREE.CylinderGeometry(.071, .069, deep, 14), 0, at, 0), look.team);
      if (figure) {
        const round = 2 * Math.PI * SLEEVE_RADIUS;
        sewn.push(sewnPiece(sewingPlace(figure, { on: 'sleeve', side: side < 0 ? -1 : 1, y: FIGURE_REST.shoulderY + at }, round, deep), 0, 0, round, deep, 0, .008, look.team));
      }
    }
    const sleeved = look.sleeves !== 'short';
    add(fore, place(sphere(.053), 0, 0, 0), sleeved ? look.top : look.skin, false, sleeved && topFabric);
    limb(fore, D.forearm, .052, .04, sleeved ? look.top : look.skin, 0, sleeved ? .2 : D.forearm, sleeved && topFabric);
    if (look.sleeves !== 'short') limb(fore, D.forearm, .041, .038, look.skin, .2, D.forearm);
    add(hand, place(box(.075, .085, .035), 0, -.045, 0), glove);
    add(hand, place(box(.025, .05, .025), side * -.04, -.025, -.012, 1, 1, 1, 0, 0, side * .4), glove);
  }
  // Legs and boots.
  for (const [thigh, shin, foot] of [[thighL, shinL, footL], [thighR, shinR, footR]] as const) {
    add(thigh, place(sphere(.097), 0, 0, 0), look.bottom, false, bottomFabric);
    limb(thigh, D.thigh, .097, .072, look.bottom, 0, look.shorts ? .28 : D.thigh, bottomFabric);
    if (look.shorts) limb(thigh, D.thigh, .068, .064, look.skin, .28, D.thigh);
    add(shin, place(sphere(.068), 0, 0, 0), look.shorts ? look.skin : look.bottom, false, !look.shorts && bottomFabric);
    limb(shin, D.shin, .068, .05, look.shorts ? look.skin : look.bottom, 0, D.shin, !look.shorts && bottomFabric);
    if (combat) limb(shin, D.shin, .064, .06, look.shoes, .27, D.shin);
    // Pale canvas gaiters: a light band at the shin that still shows when the uniform is a dark shape.
    if (field) limb(shin, D.shin, .071, .067, FIELD_CANVAS, .15, .28);
    add(foot, place(box(.1, .08, .24), 0, -.035, -.055), look.shoes);
    add(foot, place(box(.106, .02, .25), 0, -.075, -.055), shade(look.shoes, .55));
  }

  // Weapon, carried in the chest frame. Its origin is the pistol grip; the
  // barrel points down -z.
  let weapon: THREE.Group | null = null, muzzle: THREE.Object3D | null = null;
  let grip: THREE.Object3D | null = null, fore: THREE.Object3D | null = null;
  /** The real gun in its hands, if any, and the mesh that draws it. */
  let held: HeldGun | null = null, carried: THREE.Mesh | null = null;
  const plainFore = new THREE.Vector3(), plainMuzzle = new THREE.Vector3();
  if (look.weapon) {
    const spec = WEAPONS[look.weapon], dark = '#1d2326', furniture = look.weapon === 'marksman' ? '#5a5240' : '#2c3330';
    weapon = new THREE.Group(); weapon.name = 'rig-weapon'; chest.add(weapon);
    // Steel and polymer, not part of the body's heat (fps-vision).
    weapon.userData.heat = 'none';
    const heavy = look.weapon === 'lmg';
    add(weapon, place(box(heavy ? .075 : .055, heavy ? .1 : .085, spec.length), 0, .045, -.08), dark, true);
    add(weapon, place(box(heavy ? .07 : .06, .06, .2), 0, .035, spec.fore - .02), furniture, true);
    add(weapon, place(cylinder(.012, .012, -spec.muzzle + spec.fore - .05, 8), 0, .05, (spec.muzzle + spec.fore) / 2 - .05, 1, 1, 1, Math.PI / 2), dark, true);
    add(weapon, place(cylinder(.019, .016, .06, 8), 0, .05, spec.muzzle + .03, 1, 1, 1, Math.PI / 2), '#111416', true);
    add(weapon, place(box(.032, .085, .045), 0, -.03, .015, 1, 1, 1, .3), furniture, true);
    add(weapon, place(box(.045, .09, .2), 0, .02, .2), furniture, true);
    add(weapon, place(box(.05, .11, .03), 0, .01, .3), '#151a1c', true);
    if (heavy) {
      add(weapon, place(box(.1, .11, .12), -.06, -.03, -.08), '#3a4236', true);
      for (const side of [-1, 1]) add(weapon, place(box(.012, .012, .24), side * .02, -.005, spec.muzzle + .2, 1, 1, 1, 0, side * .05), dark, true);
      add(weapon, place(box(.02, .04, .12), 0, .11, -.1), dark, true);
    } else add(weapon, place(box(.035, .15, .065), 0, -.055, -.1, 1, 1, 1, -.18), dark, true);
    if (look.weapon === 'marksman') {
      add(weapon, place(cylinder(.024, .024, .28, 12), 0, .12, -.1, 1, 1, 1, Math.PI / 2), '#141819', true);
      add(weapon, place(cylinder(.032, .028, .05, 12), 0, .12, -.25, 1, 1, 1, Math.PI / 2), '#141819', true);
    } else add(weapon, place(box(.04, .045, .09), 0, .115, -.08), '#141819', true);
    // Where each wrist goes, and how the hand on it is turned: fingers down local -y, the palm facing across the body,
    // the thumb ahead. The right closes on the pistol grip from behind, its thumb up; the left lies under the fore-end,
    // palm up, its fingers round the far side.
    const hold = (palmAt: THREE.Vector3, palm: THREE.Vector3, turn: THREE.Quaternion) => {
      const wrist = new THREE.Object3D(); wrist.quaternion.copy(turn); wrist.position.copy(palmAt).sub(palm.applyQuaternion(turn)); weapon!.add(wrist); return wrist;
    };
    grip = hold(PLAIN_GRIP, GRIP_PALM.clone(), new THREE.Quaternion().setFromAxisAngle(X_AXIS, 1.2));
    const fingers = new THREE.Vector3(.62, -.12, -.78).normalize(), palmUp = new THREE.Vector3(.1, 1, 0).addScaledVector(fingers, -fingers.dot(new THREE.Vector3(.1, 1, 0))).normalize(), down = fingers.clone().negate();
    plainFore.set(-.004, .006, spec.fore - .045); plainMuzzle.set(0, .05, spec.muzzle);
    fore = hold(plainFore, FORE_PALM.clone(), new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(palmUp, down, new THREE.Vector3().crossVectors(palmUp, down))));
    muzzle = new THREE.Object3D(); muzzle.name = 'rig-muzzle'; muzzle.position.set(0, .05, spec.muzzle); weapon.add(muzzle);
  }

  const jointList = Object.values(joints);
  let strap: THREE.Mesh | null = null, wearTube: CharacterRig['wearTube'] | null = null;
  /** The model's skin, whose hands close, and how far each has. */
  const closing: THREE.SkinnedMesh[] = [], closed = [0, 0];
  let skinned: THREE.SkinnedMesh | null = null;
  for (const [bones, material] of [[parts, skinMaterial], [gear, gearMaterial]] as const) {
    const pieces: SkinnedPiece[] = [];
    for (const [bone, list] of bones) {
      const colored = list.map(({ geometry, color, fabric }) => {
        const tint = new THREE.Color(color), count = geometry.getAttribute('position').count, colors = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) colors.set([tint.r, tint.g, tint.b], i * 3);
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        // Merging needs every part to carry the same attributes, so a camouflaged figure marks all of them.
        if (look.camo && material === skinMaterial) geometry.setAttribute('fabric', new THREE.BufferAttribute(new Float32Array(count).fill(fabric ? 1 : 0), 1));
        return geometry;
      });
      const merged = mergeGeometries(colored, false);
      colored.forEach(geometry => geometry.dispose());
      if (!merged) continue;
      resources.push(merged);
      // The weapon is shown and hidden on its own, so it always keeps its own mesh.
      const index = options.skinned ? jointList.indexOf(bone as THREE.Group) : -1;
      if (index >= 0) { pieces.push({ joint: bone, index, geometry: merged }); continue; }
      const mesh = new THREE.Mesh(merged, material); mesh.name = `${bone.name}-mesh`; bone.add(mesh);
    }
    if (pieces.length) {
      // A material drawn by both a skinned and a plain mesh (the gear on the weapon) costs a
      // shader program switch on every draw, so skinned eyewear gets its own copy.
      const own = material === gearMaterial ? gearMaterial.clone() : material;
      if (own !== material) resources.push(own);
      const mesh = createSkinnedFigure(pieces, jointList, own, resources);
      mesh.name = `${name}-${material === skinMaterial ? 'body' : 'gear'}`; root.add(mesh);
      if (material === skinMaterial) skinned = mesh;
    }
  }
  if (figure) {
    // The built body and its gear stay for bullets to strike (their raycast tests the same shapes) but are not drawn.
    for (const child of root.children) if (child instanceof THREE.SkinnedMesh) (child.material as THREE.Material).visible = false;
    const pieces: SkinnedPiece[] = [];
    for (const [bone, list] of marks) {
      const index = jointList.indexOf(bone as THREE.Group);
      const colored = list.map(({ geometry, color }) => {
        const tint = new THREE.Color(color), count = geometry.getAttribute('position').count, colors = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) colors.set([tint.r, tint.g, tint.b], i * 3);
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        return geometry;
      });
      const merged = mergeGeometries(colored, false); colored.forEach(geometry => geometry.dispose());
      if (merged && index >= 0) { resources.push(merged); pieces.push({ joint: bone, index, geometry: merged }); }
    }
    if (pieces.length) {
      const markMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 }); resources.push(markMaterial);
      const mesh = createSkinnedFigure(pieces, jointList, markMaterial, resources);
      mesh.name = `${name}-marks`; mesh.raycast = () => {}; mesh.userData.figureSkin = true; root.add(mesh);
    }
    wearTube = addFigureModel(figure, look, name, root, jointList, joints.head, joints.chest, sewn, closing, resources);
    if (weapon && look.weapon) strap = addSling(figure, look, name, chest, weapon, resources);
    // A person is lit as a person: the district look's wall and ground surface variation stays off them.
    root.traverse(node => {
      if (!node.userData.figureSkin || !(node instanceof THREE.Mesh)) return;
      for (const material of Array.isArray(node.material) ? node.material : [node.material]) material.userData.lookFigure = true;
    });
  }
  // A roll of field dressing in the left hand, shown only while it is being applied.
  let dressing: THREE.Mesh | null = null;
  if (look.weapon) {
    const geometry = new THREE.CylinderGeometry(.034, .034, .07, 10), material = new THREE.MeshStandardMaterial({ color: '#e9e6da', roughness: .95 });
    resources.push(geometry, material);
    dressing = new THREE.Mesh(geometry, material); dressing.name = 'rig-dressing'; dressing.position.set(0, -.06, -.035); dressing.rotation.z = Math.PI / 2; dressing.visible = false;
    handL.add(dressing);
  }
  // Rendered aim points for perception code: the chest and the face.
  const chestPoint = new THREE.Object3D(); chestPoint.name = 'avatar-aim-chest'; chestPoint.position.set(0, .1, 0); chest.add(chestPoint);
  const headPoint = new THREE.Object3D(); headPoint.name = 'avatar-aim-head'; headPoint.position.set(0, .1, 0); head.add(headPoint);

  // Animation state.
  let time = hashString(name) % 1000 / 37, phase = 0, moveWeight = 0, speedSmoothed = 0, stepSpeed = 0, shapeSpeed = 0, runWeight = 0;
  let sit = 0, crouch = 0, prone = 0, seated = 0, slide = 0, air = 0, aim = 1, driving = 0, kick = 0, flinch = 0, flinchSide = 1;
  // The flinch in flight: seconds since the hit, its size, and the body-local way it throws the trunk (+z is backwards).
  let flinchAge: number = RIG_FLINCH.seconds, flinchSize = 0, flinchX = 0, flinchZ = 1;
  let heal = 0, healTime = 0;
  // The knife: how far it is up, and the stroke under way. Built the first time it is drawn, since most never do.
  let knifeUp = 0, stabAge = Infinity, stabBack = false, blade: ReturnType<typeof buildKnifeModel> | null = null, thumbUp: THREE.Mesh | null = null;
  const busy = () => Math.max(heal, knifeUp);
  let waterBlind = 0, waterMist = 0, waterTime = 0;
  let lastWater: CharacterDrive['water'];
  let carryKind: CharacterCarry = 'low', carryBlend = 0, carryEase = 0;
  let down = false, downTime = 0, gestureTime = 0, gesture: CharacterGesture = 'idle', gestureBlend = 0, lookYaw = 0, lookPitch = 0;
  const moveDirection = new THREE.Vector2(0, -1);
  const target = new THREE.Vector3(), world = new THREE.Vector3(), pole = new THREE.Vector3();
  const waterTarget = new THREE.Vector3();
  const footLevel = new THREE.Quaternion(), footEuler = new THREE.Euler();
  // Secondary motion: cycle shape, both feet, filtered arm swing, body-local
  // velocity for acceleration, springs for lean and the weapon's lag, and how
  // hard the figure is breathing. All presentation only.
  const gait: GaitShape = { blend: 0, duty: .6, stride: 1, reach: 0, lag: .5 };
  const feet = [footSample(), footSample()] as const, armSwing = [0, 0], settleLift = [0, 0];
  const lastFoot = [new THREE.Vector3(), new THREE.Vector3()];
  let sideways = 0, localX = 0, localZ = 0, exertion = 0, breath = time * 1.7, hipDrop = 0;
  const leanSpring = spring(), rollSpring = spring(), weaponLag = spring();
  // Recorded movement: the frame being played, how much of it shows, and where over the ground its hips are.
  const motionFrame = new Float32Array(CLIP.stride), motionQuat = new THREE.Quaternion(), motionPoint = new THREE.Vector3();
  let motionWeight = 0, motionX = 0, motionZ = 0, motionHands = 0;
  const motionTurn = (at: number) => motionQuat.set(motionFrame[at], motionFrame[at + 1], motionFrame[at + 2], motionFrame[at + 3]);

  /** Radians between the way the stride runs and the way the body is now going beyond which it has reversed. */
  const REVERSAL = 2.2;
  function turnTowards(angle: number, amount: number) {
    const now = Math.atan2(moveDirection.y, moveDirection.x), next = now + Math.atan2(Math.sin(angle - now), Math.cos(angle - now)) * amount;
    moveDirection.set(Math.cos(next), Math.sin(next));
  }
  /** Body-space point → the given joint's parent frame. */
  function toParent(point: THREE.Vector3, bone: THREE.Object3D) {
    world.copy(point); body.localToWorld(world); return bone.parent!.worldToLocal(world);
  }
  function handTarget(side: -1 | 1, out: THREE.Vector3) {
    // Each arm swings with the opposite leg, a beat behind it; running, the
    // elbows bend and the hands pump higher and closer in.
    const run = gait.blend * moveWeight, forward = armSwing[side < 0 ? 0 : 1];
    const swing = forward * (.17 + run * .07) * moveWeight * (1 - crouch * .5);
    const hipY = hips.position.y;
    const rest = out.set(side * (.235 * build + .02 - run * .05), hipY - .02 + run * (.2 + Math.max(0, forward) * .1), -.02 - run * .05 - swing);
    if (down) return rest.set(side * .42, hipY + .1, .05);
    if (seated > .5 && driving > .5) return out.set(side * .19, D.seatedHips + .48, -.42);
    if (heal > .001) {
      // The left forearm held out across the body; the right hand winds round it.
      const wind = healTime * 6.5, pose = side < 0 ? tmpD.set(-.03, hipY + .34, -.3)
        : tmpD.set(-.05 + Math.cos(wind) * .075, hipY + .37 + Math.sin(wind) * .055, -.31 + Math.sin(wind) * .035);
      return rest.lerp(pose, heal);
    }
    if (knifeUp > .001) {
      // Held up in front with the other hand out for guard; a jab goes straight ahead, the one from behind over the top.
      const t = stabAge, drive = t < STAB.hit ? Math.max(0, t / STAB.hit * 2 - 1) ** 2 : 1 - Math.min(1, Math.max(0, (t - STAB.hold) / (STAB.end - STAB.hold))), wound = t < STAB.hit ? Math.min(1, t / STAB.hit * 2) : 0;
      const pose = side < 0 ? tmpD.set(-.2, hipY + .32, -.3) : tmpD.set(.2, hipY + .36, -.34);
      if (side > 0 && t < STAB.end) pose.lerp(stabBack ? tmpA.set(.22, hipY + .86, -.12) : tmpA.set(.27, hipY + .3, -.08), wound * (1 - drive)).lerp(stabBack ? tmpA.set(.02, hipY + .34, -.6) : tmpA.set(.03, hipY + .42, -.68), drive);
      return rest.lerp(pose, knifeUp);
    }
    // Sat down, the forearms rest on the knees.
    if (sit > .001) rest.lerp(tmpD.set(side * .15, hipY + .33, -.36), sit);
    const blend = gestureBlend, t = gestureTime;
    if (blend <= .001) return rest;
    const pose = tmpC;
    switch (gesture) {
      case 'clasp': pose.set(side * .035, hipY + .02, -.17); break;
      case 'behind': pose.set(side * .05, hipY + .04, .14); break;
      // A hand on the hip, elbow out.
      case 'hip': pose.set(side * .17 * build, hipY + .07, .03); break;
      case 'wipe': pose.copy(side > 0 ? tmpD.set(.16 + Math.cos(t * 5) * .1, hipY + .05, -.42 + Math.sin(t * 5) * .06) : tmpD.set(-.12, hipY + .05, -.3)); break;
      case 'wave': pose.copy(side > 0 ? tmpD.set(.36 + Math.sin(t * 9) * .07, hipY + .82, -.08) : rest); break;
      case 'talk': pose.set(side * (.17 + Math.sin(t * 3.1 + side) * .05), hipY + .28 + Math.sin(t * 4.3 + side * 2) * .06, -.32); break;
      case 'point': pose.copy(side > 0 ? tmpD.set(.26, hipY + .55, -.55) : rest); break;
      // A fist held out in front of the shoulder, the thumb up.
      case 'thumbs': pose.copy(side > 0 ? tmpD.set(.21, hipY + .5 + Math.max(0, .06 - t * .12), -.4) : rest); break;
      // Fingertips to the brim by the temple, the elbow out.
      case 'salute': pose.copy(side > 0 ? tmpD.set(.27, hipY + .76, -.11) : rest); break;
      // Something heavy held against the belly, a hand under either end.
      case 'carry': pose.set(side * .29, hipY + .14, -.34); break;
      case 'offer': pose.copy(side > 0 ? tmpD.set(.1, hipY + .3, -.48) : tmpD.set(-.04, hipY + .28, -.42)); break;
      default: pose.copy(rest);
    }
    return out.copy(rest).lerp(pose, blend);
  }
  function solveFoot(thigh: THREE.Group, shin: THREE.Group, foot: THREE.Group, point: THREE.Vector3, polePoint: THREE.Vector3, pitch: number) {
    solveLimb(thigh, shin, toParent(point, thigh), polePoint, D.thigh, D.shin);
    thigh.updateMatrixWorld(true);
    // Keep the sole level with the body, whatever the knee is doing.
    shin.getWorldQuaternion(tmpQuat2).invert();
    body.getWorldQuaternion(footLevel).multiply(tmpQuat.setFromEuler(footEuler.set(pitch, 0, 0)));
    foot.quaternion.copy(tmpQuat2.multiply(footLevel));
  }

  let aged = 0;
  function update(dt: number, drive: CharacterDrive) {
    dt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, .1)) : 0;
    // Time already passed by age() is not counted twice.
    const clock = Math.max(0, dt - aged); aged = 0;
    time += clock;
    const velocity = drive.velocity ?? { x: 0, z: 0 };
    const turnSpeed = Math.abs(drive.turn ?? 0) * .3;
    const linear = Math.hypot(velocity.x, velocity.z);
    const speed = down ? 0 : Math.max(linear, turnSpeed);
    speedSmoothed = smooth(speedSmoothed, speed, 8, dt);
    // The cycle itself keeps closer time with the body than the shape of the stride does: through a change of side
    // the body all but stops, and feet still stepping at the eased speed slid under it.
    stepSpeed = smooth(stepSpeed, speed, 40, dt);
    // Turned through the angle, not blended as vectors: a lerp between opposite
    // directions never flips, and backing away kept the forward stride.
    if (linear > .05) {
      // Going back the way it came (a sidestep reversed) is the same step run the other way, not a turn: turning
      // the stride round through the angle swung both legs through a step ahead on every change of side, and a bot
      // going left and right looked to be on noodles. The cycle is mirrored about mid-stance, which leaves each foot
      // exactly where it is: the planted one stays planted, with the whole of its stance now ahead of it.
      const wanted = Math.atan2(velocity.z, velocity.x), now = Math.atan2(moveDirection.y, moveDirection.x);
      if (drive.gaitPhase === undefined && Math.abs(Math.atan2(Math.sin(wanted - now), Math.cos(wanted - now))) > REVERSAL) {
        moveDirection.multiplyScalar(-1);
        phase = (Math.PI * 2 - phase + (gait.lag - .5) * Math.PI * 2) % (Math.PI * 4); if (phase < 0) phase += Math.PI * 4;
      }
      turnTowards(wanted, 1 - Math.exp(-10 * dt));
    }
    else if (turnSpeed > .05) turnTowards(0, 1 - Math.exp(-6 * dt));
    crouch = smooth(crouch, down ? Math.min(1, downTime * 4) : clamp01(drive.crouch ?? 0), 10, dt);
    prone = smooth(prone, drive.prone && !down ? 1 : 0, 6, dt);
    sit = smooth(sit, drive.sitting && !down && !drive.seated && !drive.prone ? 1 : 0, 7, dt);
    slide = smooth(slide, down ? 0 : clamp01(drive.slide ?? 0), 14, dt);
    seated = smooth(seated, drive.seated && !down ? 1 : 0, 10, dt);
    driving = smooth(driving, drive.driving ? 1 : 0, 10, dt);
    air = smooth(air, drive.airborne && !down ? 1 : 0, 9, dt);
    aim = smooth(aim, clamp01(drive.aim ?? 1), 9, dt);
    if (drive.carry) carryKind = drive.carry;
    carryBlend = smooth(carryBlend, drive.carry ? 1 : 0, 6, dt);
    const healing = drive.healing !== undefined && !down;
    heal = smooth(heal, healing ? 1 : 0, 8, dt); healTime = healing ? healTime + dt : 0;
    stabAge += dt; knifeUp = down ? 0 : smooth(knifeUp, drive.knife || stabAge < STAB.end ? 1 : 0, stabAge < STAB.end ? 45 : 14, dt);
    if (knifeUp > .3 && !blade) {
      blade = buildKnifeModel(); resources.push(blade); handR.add(blade.root); blade.root.position.set(0, -.075, -.012);
      blade.root.traverse(node => { node.userData.figureSkin = true; node.raycast = () => {}; });
    }
    if (blade) { blade.root.visible = knifeUp > .3; blade.root.rotation.x = stabBack && stabAge < STAB.end ? Math.PI / 2 + .35 : -Math.PI / 2 - .75; }
    // Special poses keep their own hands/controls. Water never changes movement or hit authority.
    const waterAllowed = !down && !drive.swimming && !drive.driving && !healing && !bailoutRoll(drive.bailoutAge).active;
    const water = waterAllowed ? drive.water : undefined;
    if (water && water !== lastWater) waterTime = 0;
    lastWater = water; waterTime += clock;
    waterBlind = waterAllowed ? smooth(waterBlind, water === 'cannon' ? 1 : 0, 14, dt) : 0;
    waterMist = waterAllowed ? smooth(waterMist, water === 'mist' ? 1 : 0, 14, dt) : 0;
    const wipe = ease(clamp01((Math.sin(waterTime * 3.8) + .3) / .8));
    const waterShield = waterBlind + waterMist * wipe;
    if (dressing) { dressing.visible = heal > .35; dressing.scale.setScalar(.6 + clamp01(drive.healing ?? 0) * .6); }
    kick = Math.max(0, kick - clock * 9); flinchAge = Math.min(RIG_FLINCH.seconds, flinchAge + clock);
    // Lying down there is little to throw, and a body going down has its own fall.
    flinch = down ? 0 : flinchSize * rigFlinchEnvelope(flinchAge) * (1 - prone * .6);
    // Thrown back or forward along the shot, tipped to the side it pushes, and twisted off the aim.
    const flinchBack = flinch * flinchZ, flinchTip = flinch * flinchX, flinchTwist = flinch * flinchSide;
    if (down) downTime += clock;
    // A released gesture fades back to rest before it is forgotten.
    const requested = drive.gesture ?? 'idle';
    if (requested !== 'idle' && requested !== gesture) { gesture = requested; gestureTime = 0; }
    const gesturing = requested !== 'idle' && seated < .5 && !down;
    gestureTime += dt;
    gestureBlend = smooth(gestureBlend, gesturing ? 1 : 0, 7, dt);
    if (!gesturing && gestureBlend < .02) gesture = 'idle';
    // The hand only closes as a whole, thumb and all, so the one held up is a piece of its own. Built the first time it is wanted.
    const thumbing = gesture === 'thumbs' && gestureBlend > .45;
    if (thumbing && !thumbUp) {
      const shape = new THREE.CapsuleGeometry(.0125, .05, 4, 10).rotateX(Math.PI / 2 + .12), paint = new THREE.MeshStandardMaterial({ color: look.gloves ?? look.skin, roughness: .85 });
      thumbUp = new THREE.Mesh(shape, paint); thumbUp.name = 'thumb'; thumbUp.position.set(-.012, -.062, -.056); thumbUp.userData.figureSkin = true; thumbUp.raycast = () => {};
      resources.push(shape, paint); handR.add(thumbUp);
    }
    if (thumbUp) thumbUp.visible = thumbing;
    // The last frame played stays in hand while the recording fades out.
    const recorded = drive.motion && !down ? drive.motion : null;
    if (recorded) {
      sampleMotionClip(recorded.clip, recorded.time, motionFrame, recorded.loop);
      motionX = motionFrame[CLIP.hips]; motionZ = motionFrame[CLIP.hips + 2];
    }
    motionWeight = down ? 0 : smooth(motionWeight, recorded ? 1 : 0, 7, dt);
    motionHands = down ? 0 : smooth(motionHands, recorded?.hands || drive.handsFree ? 1 : 0, 9, dt);
    const motion = motionWeight > .999 ? 1 : motionWeight < .001 ? 0 : motionWeight;

    const walking = speedSmoothed * (1 - seated) * (1 - air) * (1 - slide);
    moveWeight = smooth(moveWeight, clamp01((walking - .12) / .9), 10, dt);
    runWeight = smooth(runWeight, drive.sprint === undefined ? clamp01((walking - 2.4) / 2.8) : clamp01(drive.sprint), 6, dt);
    const crawling = prone > .5;
    // Full left/right cycle. Cadence rises with speed so a planted foot covers
    // exactly the ground the body does (gait-motion).
    // Travel across the body becomes a sidestep: the foot on the side of travel
    // leads, the other closes behind it, and they never cross.
    // Eased, so the step pattern changes over a few steps instead of skating as the direction swings round.
    sideways = smooth(sideways, crawling ? 0 : THREE.MathUtils.smoothstep(Math.abs(moveDirection.x), .35, .9), 6, dt);
    // The shape of the stride follows a rise in speed at once and a fall slowly: the dip in the middle of a change of
    // side is not a slower walk, and reshaping the step for it threw the feet about.
    shapeSpeed = walking >= shapeSpeed ? walking : smooth(shapeSpeed, walking, 2.5, dt);
    gaitShape(shapeSpeed, crouch, gait, sideways);
    const stride = crawling ? .55 : gait.stride;
    phase = drive.gaitPhase ?? (phase + stepSpeed * (1 - seated) * (1 - air) * (1 - slide) * dt / stride * Math.PI * 2) % (Math.PI * 4);
    const stepReach = (crawling ? Math.min(stride / 5, .52) : gait.reach) * moveWeight;
    const lift = (.09 + gait.blend * .2 - crouch * .03) * moveWeight * (1 - sideways * .35);
    const trailLag = (gait.lag - .5) * Math.PI * 2, leadRight = moveDirection.x >= 0;
    // A side-skip lands moving at full speed (its feet are low, so the overshoot costs no reach).
    const slopeCap = 3 + sideways * 2;
    footCycle(phase - (leadRight ? trailLag : 0), gait.duty, feet[0], gait.blend, slopeCap);
    footCycle(phase + Math.PI - (leadRight ? 0 : trailLag), gait.duty, feet[1], gait.blend, slopeCap);
    // Across the body the feet stand wide enough apart that the trailing one, closing up, stops short of the lead.
    const across = Math.abs(moveDirection.x) * stepReach;
    const sideSpread = across > .005 ? (GAIT.sideClearance + across * Math.max(0, trailOvertake(gait.duty, gait.lag, 16, slopeCap))) / 2 : 0;
    // Body-local acceleration leans the figure into starts, stops and turns.
    const gx = localX, gz = localZ;
    localX = smooth(localX, down ? 0 : velocity.x, 12, dt); localZ = smooth(localZ, down ? 0 : velocity.z, 12, dt);
    const upright = (1 - seated) * (1 - prone) * (1 - slide) * (1 - air) * (down ? 0 : 1);
    const forwardAccel = dt > 0 ? -(localZ - gz) / dt : 0, sideAccel = dt > 0 ? (localX - gx) / dt : 0;
    stepSpring(leanSpring, THREE.MathUtils.clamp(forwardAccel * .028, -.16, .2) * upright, 10, .42, dt);
    stepSpring(rollSpring, THREE.MathUtils.clamp((drive.turn ?? 0) * linear * .03 - sideAccel * .018, -.18, .18) * upright, 9, .5, dt);
    // Breathing quickens and deepens after a run and calms over several seconds.
    exertion = smooth(exertion, runWeight * moveWeight, runWeight * moveWeight > exertion ? 1.2 : .12, dt);
    breath += clock * (1.7 + exertion * 2.2);
    for (let i = 0; i < 2; i++) armSwing[i] = smooth(armSwing[i], feet[1 - i].along * -moveDirection.y, 11, dt);

    // Whole-body placement: prone lies the figure face-down with its head over
    // the root (the eye column); death topples it backwards.
    const fall = down && prone < .5 ? ease(clamp01((downTime - .18) / .55)) : 0;
    body.rotation.set(-prone * Math.PI / 2 + fall * Math.PI / 2, 0, 0);
    body.position.set(0, prone * .14 + fall * .13, prone * 1.62 - fall * 1.05);

    // Trunk.
    const still = 1 - moveWeight, deep = 1 + exertion * 1.6;
    const breathe = Math.sin(breath) * still;
    // A walk vaults over each planted leg; a run sinks into it. The hips sit
    // over the supporting foot and its side rides up as the swing side drops.
    const stepping = moveWeight * (1 - prone) * (1 - seated);
    const support = hipsFromFeet(feet[0], feet[1], gait.blend, .04, .05);
    // A wide sidestep sinks the hips just enough for the outstretched leg to reach the ground.
    // Only a planted foot needs the reach, and only as far out as it is right now.
    let wide = 0;
    for (const [i, side] of [[0, -1], [1, 1]] as const) if (feet[i].stance >= 0) {
      wide = Math.max(wide, Math.abs(side * (Math.max(.1, sideSpread) - .1) + moveDirection.x * feet[i].along * stepReach));
    }
    const legReach = (D.thigh + D.shin) * .99;
    const sideDrop = legReach - Math.sqrt(Math.max(0, legReach * legReach - wide * wide));
    // The running crouch is for long strides ahead; a sidestep keeps its height and only sinks to reach.
    const bob = support.drop * stepping * (1 - sideways * .5) + gait.blend * .07 * moveWeight * (1 - sideways) + sideDrop * (1 - seated) * (1 - prone);
    // Standing, the weight drifts from leg to leg instead of swaying evenly.
    const standing = still * (1 - crouch) * upright;
    const weight = idleWeight(time) * standing;
    const sway = weight * .03;
    const crouchDrop = crouch * (.4 - seated * .4);
    const hipHeight = seated > .01 ? THREE.MathUtils.lerp(D.standingHips, D.seatedHips, seated) : THREE.MathUtils.lerp(D.standingHips, SIT.hips, sit);
    // Leaning into a stop or start dips the hips a little as the legs take it.
    const settle = Math.abs(leanSpring.value) * .12 + Math.abs(rollSpring.value) * .08;
    hips.position.set(sway + support.shift * (.022 - gait.blend * .012) * stepping - rollSpring.value * .2, hipHeight - crouchDrop - bob - settle + air * .06 - slide * .16, crouch * .08 * (1 - seated) + seated * .02 + slide * .1);
    // The hit shoves the hips along its line and buckles the knees; the planted feet stay where they are.
    const shove = (1 - seated) * (1 - prone);
    hips.position.x += flinchTip * .07 * shove; hips.position.z += flinchBack * .09 * shove; hips.position.y -= flinch * .06 * shove;
    const lean = runWeight * .28 + moveWeight * .05 * -moveDirection.y;
    // The pelvis turns with the leading leg; the shoulders turn against it.
    const pelvisYaw = (feet[1].along - feet[0].along) * .5 * (.12 + gait.blend * .05) * stepping * -moveDirection.y;
    const pelvisRoll = support.roll * .045 * (1 - gait.blend * .5) * stepping + weight * .035;
    hips.rotation.set(-(crouch * .35 * (1 - seated)) - lean * .4 + slide * .75 - leanSpring.value * .5, pelvisYaw + flinchTwist * .08, pelvisRoll - flinchTip * .08, 'YXZ');
    hips.rotation.x += flinchBack * .06;
    const pitchAim = (drive.pitch ?? 0) * (1 - prone * .3);
    const gestureLean = gesture === 'wipe' ? .22 * gestureBlend : gesture === 'offer' ? .1 * gestureBlend : 0;
    // A shouldered weapon keeps the chest square to the aim; empty hands let the shoulders swing.
    const holding = !!weapon && weapon.visible && !down && busy() <= .5;
    const twist = holding ? 1 : 1.6, steady = holding ? aim : 0;
    // The hips roll back into a slide; the spine curls forward again so the head and gun stay level.
    spine.rotation.set(-crouch * .05 * (1 - seated) - lean * .35 - gestureLean * .5 + breathe * .012 * deep + flinchBack * .2 + seated * .05 - slide * .3 - leanSpring.value * .4,
      -pelvisYaw * twist * .55 + flinchTwist * .1, -pelvisRoll * .75 + rollSpring.value * .7 - flinchTip * .16);
    chest.rotation.set(-(pitchAim * .35 * aim) - lean * .25 - gestureLean * .5 + breathe * .02 + flinchBack * .26 + crouch * .25 * (1 - seated) + fall * .3 - slide * .4 + (leanSpring.value * .9 - breathe * .012 * (deep - 1)) * steady,
      -pelvisYaw * twist * .45 + lookYaw * .3 + flinchTwist * .22, -flinchTip * .2 - rollSpring.value * .5 * steady);
    spine.rotation.x += waterBlind * (.1 + .035 * Math.sin(waterTime * 8));
    chest.rotation.x += waterBlind * .12 - waterMist * .06;
    chest.rotation.z += waterBlind * Math.sin(waterTime * 7) * .035;
    chest.scale.set(1, 1 + breathe * .006 * deep, 1 + breathe * .012 * deep);

    hipDrop = bob + settle; stepSpring(weaponLag, hipDrop, 14, .35, dt);
    // Head look and aim.
    let wantYaw = 0, wantPitch = 0;
    if (drive.lookAt && !down) {
      neck.updateWorldMatrix(true, false);
      const eye = body.worldToLocal(neck.getWorldPosition(tmpA));
      const dx = drive.lookAt.x - eye.x, dz = drive.lookAt.z - eye.z, dy = drive.lookAt.y - eye.y - .1;
      wantYaw = THREE.MathUtils.clamp(Math.atan2(-dx, -dz), -1.15, 1.15);
      wantPitch = THREE.MathUtils.clamp(Math.atan2(dy, Math.hypot(dx, dz)), -.6, .5);
    } else if (!drive.lookAt && gesture === 'idle') wantYaw = Math.sin(time * .31) * .35 * (1 - moveWeight) * (1 - aim * (weapon ? 1 : 0));
    lookYaw = smooth(lookYaw, wantYaw, 5, dt); lookPitch = smooth(lookPitch, wantPitch, 5, dt);
    const nod = gesture === 'offer' || gesture === 'talk' ? Math.max(0, Math.sin(gestureTime * 5)) * .1 * gestureBlend * (gestureTime < 1.3 ? 1 : 0) : 0;
    // The head stays level and facing the way the figure is going while the trunk rolls and twists under it.
    const trunkRoll = hips.rotation.z + spine.rotation.z + chest.rotation.z, trunkYaw = pelvisYaw * (1 - twist);
    neck.rotation.set(-chest.rotation.x * .4 + pitchAim * .3 * aim + lookPitch * .4 + prone * .55, lookYaw * .35 - trunkYaw * .75 * upright, -trunkRoll * .7 * upright);
    head.rotation.set(pitchAim * .35 * aim + lookPitch * .6 - nod + prone * .65 - fall * .5 + flinchBack * .3 + flinch * .12, lookYaw * .5 - flinchTwist * .15, -flinchTip * .22 + flinchTwist * .1);

    head.rotation.y += waterBlind * (.2 + Math.sin(waterTime * 9) * .18) + waterMist * Math.sin(waterTime * 2.8) * .16;
    head.rotation.x -= waterBlind * .12 + waterMist * (.07 + wipe * .06);
    head.rotation.z += waterBlind * Math.sin(waterTime * 7) * .07;

    // Weapon: shouldered when aiming, low ready on the move, across the chest
    // at a run, stowed on the back while driving.
    if (weapon) {
      const ready = aim * (1 - waterBlind * .95 - waterMist * .2) * (1 - runWeight * (1 - aim)), low = 1 - ready, run = runWeight * low;
      weapon.visible = driving < .5 || seated < .5;
      if (busy() > .5 && !down) {
        // Hung on its sling, muzzle down at the right hip, while both hands are busy.
        weapon.position.set(.16, -.12, -.08); weapon.rotation.set(-1.25, .2, .15, 'YXZ');
      } else if (down) {
        // Dropped across the chest as the body falls.
        weapon.position.set(0, .08, -.2); weapon.rotation.set(0, 1.4, .1, 'YXZ');
      } else {
        // Prone, the chest frame's -z faces the ground and +y points ahead.
        weapon.position.set(.065 - run * .1 + prone * .05, .135 - low * .1 + prone * .3, -.33 + low * .03 - run * .06 + kick * .045 + prone * .39);
        const swing = run * moveWeight * (1 - prone) * (1 - air) * (1 - slide);
        weapon.position.x += Math.sin(phase) * .018 * swing;
        weapon.position.y += Math.cos(phase * 2) * .012 * swing;
        // A lowered weapon trails the body's bob a moment behind; a shouldered one stays on the sight line.
        weapon.position.y += (hipDrop - weaponLag.value) * low * (1 - prone);
        weapon.rotation.set(pitchAim * .65 * ready - low * .42 - run * .15 + kick * .09 + prone * Math.PI / 2, run * .55 - .04 * ready + Math.sin(phase) * .05 * swing, run * .25 + Math.sin(phase) * .06 * swing, 'YXZ');
        // The hit knocks the weapon off the shoulder line: muzzle up and aside, pulled in to the chest.
        weapon.rotation.x += flinch * .22 * (1 - prone); weapon.rotation.y += flinchTwist * .2; weapon.rotation.z += flinchTwist * .12;
        weapon.position.y -= flinch * .03; weapon.position.z += flinch * .035;
        // Standing about with it lowered, the weapon goes to its carry.
        carryEase = carryBlend * low * (1 - moveWeight) * (1 - prone) * (1 - seated) * (1 - air);
        if (carryEase > .001) {
          const pose = CARRY[carryKind], r = weapon.rotation;
          weapon.position.lerp(tmpD.set(pose.at[0], pose.at[1], pose.at[2]), carryEase);
          r.set(r.x + (pose.turn[0] - r.x) * carryEase, r.y + (pose.turn[1] - r.y) * carryEase, r.z + (pose.turn[2] - r.z) * carryEase, 'YXZ');
        }
        // Sat down, it lies across the lap.
        if (sit > .001) {
          const r = weapon.rotation; weapon.position.lerp(tmpD.set(.12, -.13, -.17), sit);
          r.set(r.x * (1 - sit), r.y + (1.45 - r.y) * sit, r.z * (1 - sit), 'YXZ');
        }
        // A pose made with empty hands lets it hang on its sling.
        if (motionHands > .001) {
          const pose = CARRY.sling, r = weapon.rotation;
          weapon.position.lerp(tmpD.set(pose.at[0], pose.at[1], pose.at[2]), motionHands);
          r.set(r.x + (pose.turn[0] - r.x) * motionHands, r.y + (pose.turn[1] - r.y) * motionHands, r.z + (pose.turn[2] - r.z) * motionHands, 'YXZ');
        }
      }
    }

    if (motion) {
      hips.position.lerp(motionPoint.set(motionFrame[CLIP.hips] - motionX, motionFrame[CLIP.hips + 1], motionFrame[CLIP.hips + 2] - motionZ), motion);
      hips.quaternion.slerp(motionTurn(CLIP.hipsTurn), motion); spine.quaternion.slerp(motionTurn(CLIP.spine), motion);
      chest.quaternion.slerp(motionTurn(CLIP.chest), motion); neck.quaternion.slerp(motionTurn(CLIP.neck), motion); head.quaternion.slerp(motionTurn(CLIP.head), motion);
    }
    root.updateWorldMatrix(true, true);

    // Legs.
    const proneCrawl = crawling ? moveWeight : 0;
    for (const [thigh, shin, foot, side, index] of [[thighL, shinL, footL, -1, 0], [thighR, shinR, footR, 1, 1]] as const) {
      const cycle = feet[index];
      const along = cycle.along * stepReach * (1 - prone);
      let up = cycle.lift * lift * (1 - prone);
      // Toe-off raises the heel (the ankle lifts, the toe stays down); the toes come up before heel strike.
      // A sidestep has no heel-to-toe roll; it lands on the ball of the foot and settles onto the heel.
      const roll = stepping * (1 - crouch * .5), heel = cycle.heel * .45 * roll * (1 - sideways), toes = cycle.toe * .25 * roll * (1 - sideways);
      const ball = cycle.toe * .2 * roll * sideways;
      // Through swing too, so the ankle height runs on unbroken into and out of each stance.
      up += Math.sin(heel) * .17 + Math.sin(toes) * .065 + Math.sin(ball) * .17;
      // Standing on one leg, the other knee relaxes with its foot a little forward.
      const relaxed = Math.max(0, -weight * side);
      const spread = Math.max(.1 + crouch * .04 * (1 - seated) + air * .02 - gait.blend * .025 * moveWeight, sideSpread);
      // The planted foot moves under the body at its full speed in any direction;
      // the sidestep spacing (sideSpread) is what keeps the feet from crossing.
      target.set(side * spread + moveDirection.x * along, D.ankle + up + relaxed * .006, moveDirection.y * along - relaxed * .05);
      // A foot dragged into place when the cycle winds down (a stop, a settle) is stepped, not slid.
      const moved = dt > 0 ? Math.hypot(target.x - lastFoot[index].x, target.z - lastFoot[index].z) / dt : 0;
      lastFoot[index].copy(target);
      const other = feet[1 - index], leads = Math.abs(cycle.along) >= Math.abs(other.along);
      settleLift[index] = smooth(settleLift[index], leads ? Math.min(.07, moved * .12) * (1 - moveWeight) * upright : 0, 25, dt);
      target.y += Math.max(0, settleLift[index] - up);
      // Kneel the right leg back in a deep crouch; tuck both in the air.
      target.z += crouch * (1 - seated) * (side > 0 ? .16 : -.12);
      target.y += air * (side > 0 ? .3 : .2) + crouch * (1 - seated) * (side > 0 ? .06 : 0);
      if (seated > .01) target.lerp(tmpB.set(side * .14, D.ankle, -.42), seated);
      if (sit > .01) target.lerp(tmpB.set(side * SIT.spread, D.ankle, SIT.heels), sit);
      if (prone > .01) {
        const crawl = Math.max(0, Math.sin(phase + index * Math.PI)) * proneCrawl;
        target.lerp(tmpB.set(side * (.15 + crawl * .14), hips.position.y - D.thigh - D.shin + .02 + crawl * .3, .05 - crawl * .04), prone);
      }
      // Lying on the back, body-space +z is down: keep the heels on the ground.
      if (fall > .01) target.lerp(tmpB.set(side * .19, hips.position.y - D.thigh - D.shin + .01 + (side > 0 ? .14 : 0), .03), fall);
      if (slide > .01) target.lerp(tmpB.set(side * .15, D.ankle, side < 0 ? -.68 : -.14), slide);
      pole.set(side * (.15 + prone * .9 + slide * .5 + sit * .1), sit * 1.6, -1).normalize();
      // The pole is a direction in the thigh parent's frame (hips).
      if (motion) {
        const at = side < 0 ? CLIP.footL : CLIP.footR;
        target.lerp(motionPoint.set(motionFrame[at] - motionX, motionFrame[at + 1], motionFrame[at + 2] - motionZ), motion);
        pole.lerp(motionPoint.set(motionFrame[at + 3], motionFrame[at + 4], motionFrame[at + 5]), motion).normalize();
      }
      solveFoot(thigh, shin, foot, target, pole, -.04 + (toes - heel - ball) * (1 - prone) + prone * .9);
      if (motion) {
        // The recorded foot is turned in the body's frame, as the level one is.
        shin.getWorldQuaternion(tmpQuat2).invert();
        body.getWorldQuaternion(footLevel).multiply(motionTurn(side < 0 ? CLIP.footTurnL : CLIP.footTurnR));
        foot.quaternion.slerp(tmpQuat2.multiply(footLevel), motion);
      }
    }
    if (strap) strap.visible = !!weapon?.visible && !down && (carryKind === 'sling' && carryEase > .6 || motionHands > .6);
    root.updateWorldMatrix(false, true);

    // Arms: on the weapon when carried, otherwise relaxed or gesturing.
    const armed = !!weapon && weapon.visible && !down && busy() <= .5;
    for (const [upper, lower, hand, side] of [[upperArmL, forearmL, handL, -1], [upperArmR, forearmR, handR, 1]] as const) {
      let goal: THREE.Vector3;
      // A slung weapon leaves the left hand free, and the right as well while it gestures.
      const offHand = gesture === 'hip' || gesture === 'behind';
      const free = (carryKind === 'sling' || carryKind === 'shoulder') && carryEase > .5 && (side < 0 || carryKind === 'sling' && gestureBlend > .05 && !offHand);
      const held = armed && !free && motionHands < .5 && sit < .5;
      if (held && grip && fore) {
        const anchor = side > 0 ? grip : fore;
        goal = upper.parent!.worldToLocal(anchor.getWorldPosition(world));
        // Prone, elbows go down to the ground (chest -z).
        pole.set(side * .8, -1 + prone * .8, (side > 0 ? .5 : .1) - prone * 1.4).normalize();
      } else {
        goal = toParent(handTarget(side, target), upper);
        const raised = (gesture === 'wave' || gesture === 'salute') && side > 0 ? gestureBlend : 0;
        const akimbo = gesture === 'hip' ? gestureBlend : 0;
        pole.set(side * (.35 + raised + akimbo * .9), -.2 * (1 - raised), 1 - raised * .6).normalize();
        if (motion) {
          // The recorded wrist is measured from the shoulder in the chest's frame, which is the frame the arm is solved in.
          const at = side < 0 ? CLIP.handL : CLIP.handR;
          goal.lerp(motionPoint.set(motionFrame[at], motionFrame[at + 1], motionFrame[at + 2]).add(upper.position), motion);
          pole.lerp(motionPoint.set(motionFrame[at + 3], motionFrame[at + 4], motionFrame[at + 5]), motion).normalize();
        }
      }
      // Keep the firing hand on the lowered weapon; blend the off hand to the brow.
      // Head-local targets work for standing, crouched and prone figures alike.
      const shield = side < 0 ? waterShield : 0;
      if (shield > .001) {
        waterTarget.set(-.08 + Math.sin(waterTime * (waterBlind > .5 ? 8 : 5)) * .09, .17, -.23);
        head.localToWorld(waterTarget); upper.parent!.worldToLocal(waterTarget);
        goal.lerp(waterTarget, shield);
        pole.lerp(waterTarget.set(-1, -.2, -.25).normalize(), shield).normalize();
      }
      solveLimb(upper, lower, goal, pole, D.upperArm, D.forearm);
      if (held && weapon) {
        upper.updateMatrixWorld(true);
        lower.getWorldQuaternion(tmpQuat2).invert();
        (side > 0 ? grip! : fore!).getWorldQuaternion(tmpQuat);
        hand.quaternion.copy(tmpQuat2.multiply(tmpQuat));
      } else {
        // Turned back from the arm's half turn, so the thumb points ahead and the palm to the thigh.
        hand.rotation.set(gesture === 'wave' && side > 0 ? .2 * gestureBlend : -.05, 0, side * -.08); hand.quaternion.multiply(HALF_TURN_QUATERNION);
        if (side > 0 && gestureBlend > .001 && HAND_TURN[gesture]) {
          upper.updateMatrixWorld(true);
          lower.getWorldQuaternion(tmpQuat2).invert(); chest.getWorldQuaternion(tmpQuat).multiply(HAND_TURN[gesture]!);
          hand.quaternion.slerp(tmpQuat2.multiply(tmpQuat), gestureBlend);
        }
        const turn = side < 0 ? CLIP.handTurnL : CLIP.handTurnR;
        // A clip that says how the hand is turned says it in the chest's frame; most say nothing.
        if (motion && Math.abs(motionFrame[turn]) + Math.abs(motionFrame[turn + 1]) + Math.abs(motionFrame[turn + 2]) + Math.abs(motionFrame[turn + 3]) > .5) {
          upper.updateMatrixWorld(true);
          lower.getWorldQuaternion(tmpQuat2).invert(); chest.getWorldQuaternion(tmpQuat).multiply(motionTurn(turn));
          hand.quaternion.slerp(tmpQuat2.multiply(tmpQuat), motion);
        }
      }
      if (closing.length) {
        // Closed on the weapon, open in a gesture, half curled at rest.
        const index = side < 0 ? FIGURE_GRIPS.L : FIGURE_GRIPS.R, open = gestureBlend > .5 && !offHand && gesture !== 'thumbs' || shield > .5, fist = gesture === 'thumbs' && side > 0 && gestureBlend > .5;
        const want = fist ? 1 : held || side > 0 && knifeUp > .5 ? side > 0 ? 1 : .8 : open || motionHands > .5 ? .12 : .42;
        closed[index] = dt > 0 ? smooth(closed[index], want, 10, dt) : want;
        for (const mesh of closing) mesh.morphTargetInfluences![index] = closed[index];
      }
      if (shield > .001) {
        // Open palm across the eyes instead of retaining the rifle-grip wrist angle.
        hand.quaternion.slerp(tmpQuat.setFromEuler(footEuler.set(-.25, 0, -.3)).multiply(HALF_TURN_QUATERNION), shield);
      }
    }
    if(drive.swimming && !down){
      const stroke=time*3.5;
      for(const [side,sign] of [['L',-1],['R',1]] as const){
        const phase=stroke+(side==='L'?0:Math.PI);
        // The same half turn the arm solver leaves in an arm, so the elbow bends the other way about it.
        joints[`upperArm${side}`].rotation.set(-1.1+Math.sin(phase)*.55,0,sign*(.5+Math.cos(phase)*.18)); joints[`upperArm${side}`].quaternion.multiply(HALF_TURN_QUATERNION);
        joints[`forearm${side}`].rotation.set(.65-Math.cos(phase)*.25,0,0);
        joints[`thigh${side}`].rotation.x=Math.sin(phase)*.18;
      }
    }
    const roll = bailoutRoll(drive.bailoutAge);
    if (roll.active && !down && !drive.seated) {
      // Rotate a tucked figure about the hips, lowering that pivot toward the ground.
      body.rotation.set(roll.angle, 0, Math.sin(roll.angle) * .18);
      body.position.set(0, D.standingHips * (1 - Math.cos(roll.angle)) - roll.tuck * .3, -D.standingHips * Math.sin(roll.angle));
      spine.rotation.x += roll.tuck * .9;
      chest.rotation.x += roll.tuck * .4;
      for (const side of ['L', 'R'] as const) {
        joints[`thigh${side}`].rotation.x = -roll.tuck * 1.9;
        joints[`shin${side}`].rotation.x = roll.tuck * 2.3;
        joints[`upperArm${side}`].rotation.x = -roll.tuck * .8;
        joints[`forearm${side}`].rotation.x = -roll.tuck * 1.8;
      }
    }
  }

  const rig: CharacterRig = {
    root, body, weapon, muzzle, joints, skinned, resources,
    update,
    age(dt: number) { if (!Number.isFinite(dt) || dt <= 0) return; aged += dt; time += dt; breath += dt * (1.7 + exertion * 2.2); if (down) downTime += dt; kick = Math.max(0, kick - dt * 9); flinchAge = Math.min(RIG_FLINCH.seconds, flinchAge + dt); },
    stab(back = false) { stabAge = 0; stabBack = back; },
    fire() { kick = 1; aim = Math.max(aim, .8); },
    flinch(strength = 1, bearing?: number) {
      if (!(strength > 0)) return;
      // A second hit during the first refreshes it rather than stacking.
      flinchSize = Math.max(flinchSize * rigFlinchEnvelope(flinchAge), RIG_FLINCH.floor + (1 - RIG_FLINCH.floor) * Math.min(1, strength));
      flinchAge = 0;
      const known = bearing !== undefined && Number.isFinite(bearing);
      // The body faces -z, so a hit from ahead throws it to +z; from the right (+x), to -x.
      flinchX = known ? -Math.sin(bearing!) : 0; flinchZ = known ? Math.cos(bearing!) : 1;
      // The shoulder on the hit's side goes back; dead ahead or behind, either one.
      flinchSide = Math.abs(flinchX) > .25 ? Math.sign(flinchX) : Math.random() < .5 ? -1 : 1;
    },
    hold(gun: HeldGun | null, far = false) {
      if (!weapon || !grip || !fore || !muzzle) return;
      const wanted = gun && (far ? gun.far : gun.near);
      if (gun !== held) {
        held = gun; const plain = weapon.children.find(child => child instanceof THREE.Mesh && child !== carried) as THREE.Mesh | undefined;
        if (plain) plain.visible = !gun;
        grip.position.copy(gun?.grip ?? PLAIN_GRIP).sub(tmpA.copy(GRIP_PALM).applyQuaternion(grip.quaternion));
        fore.position.copy(gun?.support ?? plainFore).sub(tmpA.copy(FORE_PALM).applyQuaternion(fore.quaternion));
        muzzle.position.copy(gun?.muzzle ?? plainMuzzle);
        if (gun) {
          if (!carried) { carried = new THREE.Mesh(gun.near, gun.material); carried.name = 'rig-held-gun'; carried.raycast = noRaycast; carried.userData.figureSkin = true; carried.userData.heat = 'none'; carried.castShadow = !!plain?.castShadow; carried.receiveShadow = !!plain?.receiveShadow; weapon.add(carried); }
          carried.material = gun.material; carried.position.copy(gun.at);
        }
        if (carried) carried.visible = !!gun;
      }
      if (carried && wanted && carried.geometry !== wanted) carried.geometry = wanted;
    },
    setDown(next: boolean) { if (next === down) return; down = next; downTime = 0; waterBlind = waterMist = waterTime = 0; lastWater = undefined; if (!next) { crouch = 0; prone = 0; } },
    wearTube(tube: TubeGeneration) { return wearTube?.(tube) ?? false; },
    get down() { return down; },
    get downTime() { return downTime; },
    dispose() { root.removeFromParent(); resources.forEach(resource => resource.dispose()); resources.length = 0; },
  };
  update(0, {});
  return rig;
}
