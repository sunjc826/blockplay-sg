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
interface MagazineLook extends GunLook { /** Where the magazine is held up, in the gun's own frame; without it, it stays where it hangs and only the gun is turned. */ held?: THREE.Vector3; turn: THREE.Quaternion }
interface ChamberLook extends GunLook {
  /** How far back the bolt or slide is drawn, in metres. */
  draw: number;
  /** Where the knob of a bolt the firing hand works is from its pivot, with the bolt turned down. */
  knob?: readonly [number, number];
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
/** How far a feed cover is lifted, in radians. */
export const COVER_LIFT = 1.25;
/** The gun turned so, with the point `of` it at `to` in front of the eye. */
function showing(of: Triple, to: Triple, [pitch, yaw, roll]: Triple): GunHold {
  const at = new THREE.Vector3(...to).sub(new THREE.Vector3(...of).applyEuler(new THREE.Euler(pitch, yaw, roll)));
  return { x: at.x, y: at.y, z: at.z, pitch, yaw, roll };
}
/** `at` and `turn` are where the magazine is held in front of the eye; it is kept as a place beside the gun, so the two move together. `of` is the point of it that goes there. */
function magazineLook(gun: GunHold, to: Triple, turn: Triple, hand: HandPose, of: Triple = [0, 0, 0]): MagazineLook {
  const at = new THREE.Vector3(...to).sub(new THREE.Vector3(...of).applyQuaternion(turned(...turn)));
  const inverse = new THREE.Matrix4().compose(new THREE.Vector3(gun.x, gun.y, gun.z), turned(gun.pitch, gun.yaw, gun.roll), new THREE.Vector3(1, 1, 1)).invert();
  const held = new THREE.Vector3(), rotation = new THREE.Quaternion();
  inverse.multiply(new THREE.Matrix4().compose(at, turned(...turn), new THREE.Vector3(1, 1, 1))).decompose(held, rotation, new THREE.Vector3());
  return { gun, hand, held, turn: rotation };
}

// Held by its foot from the left, its back to the eye and its mouth tipped towards it.
const RIFLE_FOOT = { turn: facing([.25, .35, -.9], [.9, .25, .2]), curl: [.35, .4, .5, .6], thumb: -.75 };
const rifleMagazine = (foot: Triple, lips = 0, of?: Triple) => magazineLook(showing([0, .15, .02], [.16, -.15, -.50], [.25, .12, -.2]), [-.05, .030 - lips, -.28], [.5, .15, .08], { at: new THREE.Vector3(...foot), ...RIFLE_FOOT }, of);
const PORT_TURN: Triple = [.15, -.62, .55];
const SIDE_HANDLE: HandPose = { at: new THREE.Vector3(-.036, -.012, .010), turn: turned(-.15, -1.4, .02), curl: [.9, .9, .9, .9], thumb: -.8 };
/** On a lever along the top: across the side that is turned to the eye, the fingers over it. */
const TOP_HANDLE: HandPose = { at: new THREE.Vector3(.050, -.022, -.004), turn: facing([-.45, .75, -.45], [-.85, -.45, 0]), curl: [.7, .7, .75, .8], thumb: -.4 };
/** On a handle out to the right: from under the gun, the fingers up its far side. */
const RIGHT_HANDLE: HandPose = { at: new THREE.Vector3(-.004, -.060, -.012), turn: facing([.55, .55, -.35], [-.35, .75, .2]), curl: [.6, .6, .6, .6], thumb: -.3 };
/** The same, lower and from further ahead, where the handle runs right under the port. */
const LOW_HANDLE: HandPose = { ...RIGHT_HANDLE, at: new THREE.Vector3(.004, -.070, -.040) };
/** The firing hand on a bolt's knob, its back to the eye. */
const KNOB_HAND: HandPose = { at: new THREE.Vector3(.026, -.014, .022), turn: facing([-.15, .60, -.75], [-.90, -.10, -.30]), curl: [.8, .8, .8, .8], thumb: -.5 };
const rifleChamber = (port: Triple, hand = SIDE_HANDLE, draw = .034, to: Triple = [.03, -.045, -.25], rise = .006, ahead = .016 + draw): ChamberLook => ({ gun: showing(port, to, PORT_TURN), hand, draw, round: [.002, rise, -ahead] });
/** A belt gun's box, seen from its own side with a hand under it, and its tray, seen from above with the cover lifted: `hand` is from the cover's catch. */
const BOX_FOOT = { turn: facing([.9, .1, -.4], [.1, .95, 0]), curl: [.35, .4, .45, .5], thumb: -.3 };
/** `foot` is from the middle of the underside of whatever box this version has. */
const beltBox = (box: Triple, foot: Triple, to: Triple = [-.02, -.06, -.38]): MagazineLook => ({ gun: showing(box, to, [.12, .85, .10]), hand: { at: new THREE.Vector3(...foot), ...BOX_FOOT }, turn: new THREE.Quaternion() });
const COVER_HAND: HandPose = { at: new THREE.Vector3(-.035, .012, .030), turn: facing([.75, .25, -.6], [.25, -.9, -.3]), curl: [.5, .5, .55, .6], thumb: -.5 };
/** `rise` is how far the rounds in the tray stand above the belt beside it, where the gun's own top is higher. */
const beltTray = (tray: Triple, to: Triple = [.02, -.10, -.36], rise = 0): ChamberLook => ({ gun: showing(tray, to, [.55, -.28, 0]), hand: COVER_HAND, draw: COVER_LIFT, round: [0, rise, 0] });

/** An Ultimax with a box magazine where its drum goes. */
export const BOXED = 'ultimax-inspired:boxed';
const LOOKS: Readonly<Record<string, { magazine?: MagazineLook; chamber: ChamberLook }>> = {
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
  'sar21-inspired': { magazine: rifleMagazine([-.027, .030, .165], .004, [0, .150, .175]), chamber: rifleChamber([.025, .2005, .236], TOP_HANDLE, .030, [.02, -.055, -.29], .008, .030) },
  'ultimax-inspired': { magazine: rifleMagazine([-.060, .075, .030], .010, [0, .194, .027]), chamber: rifleChamber([.021, .204, .030], undefined, undefined, [.03, -.05, -.29]) },
  // Kongsi's rifle magazine, in the drum's place.
  [BOXED]: { magazine: rifleMagazine([-.027, .030, .040], .004, [0, .188, .034]), chamber: rifleChamber([.021, .204, .030]) },
  'ff-oicw': { magazine: rifleMagazine([-.026, -.140, -.015]), chamber: rifleChamber([.022, .207, -.141], RIGHT_HANDLE, .034, [.02, -.055, -.36], .006, .038) },
  'ff-oicw-launcher': { magazine: rifleMagazine([-.036, -.080, 0]), chamber: rifleChamber([.027, .280, .205], RIGHT_HANDLE, .050, [.02, -.06, -.32], .012, .074) },
  // The firing hand works the bolt of these two: lifted, then drawn.
  'ff-intervention': { magazine: rifleMagazine([-.030, -.085, 0]), chamber: { ...rifleChamber([.0244, .221, -.108], KNOB_HAND, .055, [.05, -.055, -.38], .011, .094), knob: [.066, -.030] } },
  // One grenade lies under its bolt and there is no magazine, so Shift shows the same thing.
  'cc-qts11-launcher': { chamber: { ...rifleChamber([.012, .275, .050], KNOB_HAND, .078, [.03, -.06, -.34]), knob: [.030, -.066], round: [.0130, .2745, .040] } },
  'cc-gatekeeper': { magazine: rifleMagazine([-.027, -.105, -.040], -.01), chamber: rifleChamber([.0246, .240, .144], TOP_HANDLE, .030, [.02, -.055, -.29], .008, .048) },
  'cc-network': { magazine: rifleMagazine([-.027, -.150, -.055], -.01), chamber: rifleChamber([.020, .2375, -.102], RIGHT_HANDLE, .034, [.03, -.05, -.28], .009, .053) },
  'cc-qts11': { magazine: rifleMagazine([-.027, -.120, -.040], -.01), chamber: rifleChamber([.0248, .248, -.145], LOW_HANDLE, .038, [.02, -.055, -.34], .011, .056) },
  'mag-inspired': { magazine: beltBox([-.088, .12, -.079], [-.010, -.020, 0], [-.03, -.04, -.48]), chamber: beltTray([-.02, .24, -.078]) },
  'mg4-inspired': { magazine: beltBox([-.052, .11, -.097], [-.010, -.020, 0], [-.03, -.05, -.42]), chamber: beltTray([-.01, .24, -.10], undefined, .0095) },
  'cis50-inspired': { magazine: beltBox([-.196, .10, .046], [-.010, -.018, 0], [-.02, -.05, -.50]), chamber: beltTray([-.05, .27, .046], [.02, -.12, -.50]) },
};
const BELTS = new Set(['mag-inspired', 'mg4-inspired', 'cis50-inspired']);
/** Whether this gun can be looked at so. Every gun can be looked over. */
export const canInspect = (weaponId: string, look: InspectLook) => look === 'over' || !!LOOKS[weaponId]?.[look];
/** What a look asked for comes to on this gun: with no magazine to take out, its chamber. */
export const lookFor = (weaponId: string, look: InspectLook): InspectLook => look === 'magazine' && LOOKS[weaponId] && !LOOKS[weaponId].magazine ? 'chamber' : look;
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
/** What is heard and when, in seconds. A gun that already stands open has nothing drawn, and a belt's box stays on. */
export function inspectCues(weaponId: string, look: InspectLook, standsOpen: boolean): readonly (readonly [number, 'MAG OUT' | 'MAG IN' | 'SEAT MAG' | 'BOLT BACK' | 'CHAMBER'])[] {
  if (BELTS.has(weaponId)) return look === 'chamber' ? [[CHAMBER_LOOK.release + .10, 'SEAT MAG']] : [];
  if (look === 'magazine') return [[MAGAZINE_LOOK.out, 'MAG OUT'], [MAGAZINE_LOOK.in, 'MAG IN']];
  return look === 'chamber' && !standsOpen ? [[CHAMBER_LOOK.back, 'BOLT BACK'], [CHAMBER_LOOK.release, 'CHAMBER']] : [];
}
/** The same of a chamber check. Locked open there is nothing to draw, and the hand stays where it is. */
export function chamberBeats(progress: number, lockedOpen = false) {
  const t = progress * CHAMBER_LOOK.length, hand = lockedOpen ? 0 : 1;
  return {
    turn: ramp(t, 0, .70) * (1 - ramp(t, 2.50, .80)),
    reach: hand * ramp(t, .20, .50) * (1 - ramp(t, 2.36, .55)),
    draw: hand * ramp(t, .80, .28) * (1 - ramp(t, 2.04, .18)),
    /** The hand on a feed cover or a bolt that is not sprung: it stays open by itself, so the hand leaves it there and comes back to shut it. */
    leave: hand * ramp(t, .20, .50) * (1 - ramp(t, 1.16, .34)) + hand * ramp(t, 1.70, .32) * (1 - ramp(t, 2.36, .55)),
    /** A bolt handle, turned up before it is drawn and down after. */
    lift: hand * ramp(t, .62, .17) * (1 - ramp(t, 2.23, .15)),
  };
}
/** What the view model is told: which look, how far through, how much of it shows (falling to 0 as it is cut short). */
export interface InspectState { look: InspectLook; progress: number; share: number }
export const inspectLength = (look: InspectLook, over: number) => look === 'magazine' ? MAGAZINE_LOOK.length : look === 'chamber' ? CHAMBER_LOOK.length : over;
