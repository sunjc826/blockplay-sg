import * as THREE from 'three';
import { smoothStep } from './fps-weapon-motion';
import type { GunHold } from './weapon-hold';

/** What K shows: both sides of the gun, its magazine taken out (with Shift), or what is in its chamber (with Alt). */
export type InspectLook = 'over' | 'magazine' | 'chamber';
/** A left hand on something: where its palm is from that thing, how it is turned, each finger's bend, the little finger first, and the thumb's. */
export interface HandPose { at: THREE.Vector3; turn: THREE.Quaternion; curl: readonly number[]; thumb: number }
interface GunLook {
  /** How the gun is held for it. */
  gun: GunHold;
  hand: HandPose;
}
interface MagazineLook extends GunLook { /** Where the magazine is held up, in the gun's own frame. */ held: THREE.Vector3; turn: THREE.Quaternion }
interface ChamberLook extends GunLook {
  /** How far back the bolt or slide is drawn, in metres. */
  draw: number;
  /** The middle of the round it shows, with the action shut: from the one drawn in the gun's port, or on the pistol from where its cases leave. */
  round: readonly [number, number, number];
}

type Triple = readonly [number, number, number];
const turned = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
/** A hand with its fingers along `fingers` and its palm towards `palm`. */
export function handFacing(fingers: THREE.Vector3, palm: THREE.Vector3) {
  const y = fingers.clone().normalize(), z = palm.clone().normalize().negate(), x = new THREE.Vector3().crossVectors(y, z).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z));
}
const facing = (fingers: Triple, palm: Triple) => handFacing(new THREE.Vector3(...fingers), new THREE.Vector3(...palm));
/** The gun turned so, with the point `of` it at `to` in front of the eye. */
function showing(of: Triple, to: Triple, [pitch, yaw, roll]: Triple): GunHold {
  const at = new THREE.Vector3(...to).sub(new THREE.Vector3(...of).applyEuler(new THREE.Euler(pitch, yaw, roll)));
  return { x: at.x, y: at.y, z: at.z, pitch, yaw, roll };
}
/** `at` and `turn` are where the magazine is held in front of the eye; it is kept as a place beside the gun, so the two move together. */
function magazineLook(gun: GunHold, at: Triple, turn: Triple, hand: HandPose): MagazineLook {
  const inverse = new THREE.Matrix4().compose(new THREE.Vector3(gun.x, gun.y, gun.z), turned(gun.pitch, gun.yaw, gun.roll), new THREE.Vector3(1, 1, 1)).invert();
  const held = new THREE.Vector3(), rotation = new THREE.Quaternion();
  inverse.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...at), turned(...turn), new THREE.Vector3(1, 1, 1))).decompose(held, rotation, new THREE.Vector3());
  return { gun, hand, held, turn: rotation };
}

// Held by its foot from the left, its back to the eye and its mouth tipped towards it.
const RIFLE_FOOT = { turn: facing([.25, .35, -.9], [.9, .25, .2]), curl: [.35, .4, .5, .6], thumb: -.75 };
const rifleMagazine = (foot: Triple, lips = 0) => magazineLook(showing([0, .15, .02], [.16, -.15, -.50], [.25, .12, -.2]), [-.05, .030 - lips, -.28], [.5, .15, .08], { at: new THREE.Vector3(...foot), ...RIFLE_FOOT });
const PORT_TURN: Triple = [.15, -.62, .55];
const SIDE_HANDLE: HandPose = { at: new THREE.Vector3(-.036, -.012, .010), turn: turned(-.15, -1.4, .02), curl: [.9, .9, .9, .9], thumb: -.8 };
const rifleChamber = (port: Triple, hand = SIDE_HANDLE, draw = .034, to: Triple = [.03, -.045, -.25]): ChamberLook => ({ gun: showing(port, to, PORT_TURN), hand, draw, round: [.002, .006, -.016 - draw] });

const LOOKS: Readonly<Record<string, { magazine: MagazineLook; chamber: ChamberLook }>> = {
  'p30-inspired': {
    magazine: magazineLook(showing([0, .18, .02], [.13, -.13, -.40], [.2, .1, -.15]), [-.05, -.075, -.24], [.4, .15, .08],
      { at: new THREE.Vector3(-.022, -.050, .004), turn: facing([.25, .15, -.95], [.9, .3, .2]), curl: [.3, .4, .7, .8], thumb: -.75 }),
    chamber: { gun: showing([0, .2, 0], [.02, -.045, -.21], [.15, -.5, .45]), draw: .014, round: [.004, .206, -.002],
      hand: { at: new THREE.Vector3(-.040, -.002, .060), turn: facing([.5, .45, -.75], [.8, -.5, .2]), curl: [.5, .6, .8, .9], thumb: -.3 } },
  },
  'm16-inspired': { magazine: rifleMagazine([-.026, -.170, -.025], -.02), chamber: rifleChamber([.014, .189, -.002], undefined, .034, [.03, -.045, -.31]) },
  'ff-scar-l': { magazine: rifleMagazine([-.026, -.172, -.008]), chamber: rifleChamber([.02, .185, -.10]) },
  'ff-scar-h': { magazine: rifleMagazine([-.029, -.135, 0]), chamber: rifleChamber([.02, .185, -.12]) },
  'ff-longwatch': { magazine: rifleMagazine([-.029, -.133, 0]), chamber: rifleChamber([.02, .185, -.12]) },
  'g36-inspired': { magazine: rifleMagazine([-.027, -.165, -.010], .008), chamber: rifleChamber([.02, .19, -.04]) },
  'xm8-inspired': { magazine: rifleMagazine([-.027, -.150, -.010], .010), chamber: rifleChamber([.02, .185, -.105]) },
  'mp5-inspired': { magazine: rifleMagazine([-.025, -.205, -.034], .006), chamber: rifleChamber([.015, .198, .004], undefined, .026) },
};
/** Whether this gun can be looked at so. Every gun can be looked over. */
export const canInspect = (weaponId: string, look: InspectLook) => look === 'over' || !!LOOKS[weaponId];
export const inspectLook = <L extends 'magazine' | 'chamber'>(weaponId: string, look: L) => LOOKS[weaponId]?.[look];

/** Seconds. The turns are slow and smooth: nobody is in a hurry, and a shot or a reload cuts any of it short. */
export const MAGAZINE_LOOK = { length: 4, out: .68, in: 2.86 } as const;
export const CHAMBER_LOOK = { length: 3.3, back: .85, release: 2.10 } as const;
/** How long the gun takes to come back when one is cut short, in seconds. */
export const INSPECT_CUT = .14;
const ramp = (t: number, from: number, length: number) => smoothStep((t - from) / length);

/** How far each part of a magazine check has gone at `progress` of the way through, all 0 to 1. */
export function magazineBeats(progress: number) {
  const t = progress * MAGAZINE_LOOK.length;
  return {
    turn: ramp(t, 0, .60) * (1 - ramp(t, 3.30, .70)),
    /** The hand, from the fore-end to the magazine and back. */
    reach: ramp(t, .12, .48) * (1 - ramp(t, 3.20, .55)),
    /** The magazine, drawn down its well, then held up to the eye. */
    strip: ramp(t, .66, .30) * (1 - ramp(t, 2.84, .26)),
    lift: ramp(t, .84, .46) * (1 - ramp(t, 2.44, .46)),
  };
}
/** The same of a chamber check. Locked open there is nothing to draw, and the hand stays where it is. */
export function chamberBeats(progress: number, lockedOpen = false) {
  const t = progress * CHAMBER_LOOK.length, hand = lockedOpen ? 0 : 1;
  return {
    turn: ramp(t, 0, .70) * (1 - ramp(t, 2.50, .80)),
    reach: hand * ramp(t, .20, .50) * (1 - ramp(t, 2.36, .55)),
    draw: hand * ramp(t, .80, .28) * (1 - ramp(t, 2.04, .18)),
  };
}
/** What the view model is told: which look, how far through, how much of it shows (falling to 0 as it is cut short). */
export interface InspectState { look: InspectLook; progress: number; share: number }
export const inspectLength = (look: InspectLook, over: number) => look === 'magazine' ? MAGAZINE_LOOK.length : look === 'chamber' ? CHAMBER_LOOK.length : over;
