/**
 * Movement keyed by hand for the figure: a pose struck and held, the way a
 * player stands for a card. Where a recording (motion-clip) is a performance
 * cut to length, these are a handful of poses with the time to move between
 * them, baked into the same kind of clip when first asked for, so the rig
 * plays either without knowing which.
 *
 * A pose is written in the terms a person would describe it in. Angles are
 * degrees: `lean` back, `turn` to the figure's left, `tilt` to its right. A
 * wrist is a place in the chest's frame, from the chest joint: x to the
 * figure's right, y up, -z ahead; shoulders are at about ±.17, .24 and the
 * mouth at about 0, .4, -.11. A foot is its ankle over the ground in the
 * body's frame.
 */
import * as THREE from 'three';
import { CLIP, type MotionClip } from './motion-clip';

type Turn = { lean?: number; turn?: number; tilt?: number };
type Vec = readonly [number, number, number];
interface Hand { at: Vec; /** The way the elbow sticks out. */ elbow: Vec; /** The way the fingers point, and the way the palm faces. */ fingers: Vec; palm: Vec }
interface Foot { at: Vec; knee?: Vec; /** Degrees the toes are turned out to the figure's right. */ out?: number }
export interface KeyedPose {
  /** The hips from where they stand: metres to the right, up and back. */
  shift?: Vec;
  hips?: Turn; spine?: Turn; chest?: Turn; neck?: Turn; head?: Turn;
  handL?: Hand; handR?: Hand; footL?: Foot; footR?: Foot;
}
/** `ease` is how the figure arrives at this key: `settle` overshoots a little and comes back. */
export interface PoseKey { at: number; pose: KeyedPose; ease?: 'smooth' | 'settle' | 'snap' }
export interface KeyedMotion { seconds: number; keys: readonly PoseKey[]; /** How much the held figure breathes and shifts: 1 is the usual. */ life?: number }

/** The figure's own measurements that poses are written against (character-rig). */
const SHOULDER: Vec = [.172, .235, 0], STANDING_HIPS = .935, ANKLE = .085;
const STAND: Required<KeyedPose> = {
  shift: [0, 0, 0], hips: {}, spine: {}, chest: {}, neck: {}, head: {},
  handL: { at: [-.25, -.31, -.03], elbow: [-.3, 0, 1], fingers: [0, -1, 0], palm: [1, 0, 0] },
  handR: { at: [.25, -.31, -.03], elbow: [.3, 0, 1], fingers: [0, -1, 0], palm: [-1, 0, 0] },
  footL: { at: [-.11, ANKLE, 0], knee: [-.15, 0, -1], out: -8 }, footR: { at: [.11, ANKLE, 0], knee: [.15, 0, -1], out: 8 },
};

const POSES: Readonly<Record<string, KeyedPose>> = {
  // Arms folded, weight back on the heels, looking down the nose.
  folded: {
    shift: [.015, -.005, .01], hips: { lean: 3, turn: -6 }, chest: { lean: 5, turn: -4 }, head: { lean: 7, turn: 10, tilt: -3 },
    handR: { at: [-.13, .0, -.2], elbow: [.7, -.7, -.1], fingers: [-.95, .3, 0], palm: [0, .1, 1] },
    handL: { at: [.14, .05, -.215], elbow: [-.7, -.7, -.1], fingers: [.95, .3, 0], palm: [0, .1, 1] },
    footL: { at: [-.16, ANKLE, .02], out: -14 }, footR: { at: [.15, ANKLE, -.03], out: 16 },
  },
  // A fist under the chin, the other arm across to prop the elbow.
  thinking: {
    shift: [-.02, -.005, 0], hips: { turn: 8, tilt: -3 }, chest: { lean: -3, turn: 6 }, head: { lean: -6, turn: -12, tilt: 6 },
    handR: { at: [.04, .255, -.2], elbow: [.25, -1, -.25], fingers: [-.3, .9, .2], palm: [-.2, -.2, 1] },
    handL: { at: [.15, .0, -.19], elbow: [-.6, -.8, -.1], fingers: [.95, .2, 0], palm: [0, .2, 1] },
    footL: { at: [-.13, ANKLE, .03], out: -12 }, footR: { at: [.12, ANKLE, -.04], out: 14 },
  },
  // A finger to the lips.
  hush: {
    shift: [0, -.01, -.01], hips: { lean: -2, turn: -10 }, spine: { lean: -2 }, chest: { lean: -3, turn: -8 }, head: { lean: -3, turn: 14, tilt: -4 },
    handR: { at: [.015, .335, -.21], elbow: [.35, -1, -.2], fingers: [0, 1, 0], palm: [-1, 0, .1] },
    handL: { at: [-.25, -.29, .0], elbow: [-.3, 0, 1], fingers: [0, -1, 0], palm: [1, 0, 0] },
    footL: { at: [-.13, ANKLE, .05], out: -10 }, footR: { at: [.13, ANKLE, -.07], out: 12 },
  },
  // Both arms up and bent: look at these.
  flex: {
    shift: [0, .0, 0], hips: { lean: 2 }, chest: { lean: 7 }, head: { lean: 4, turn: 16, tilt: -5 },
    handR: { at: [.36, .5, -.03], elbow: [1, -.45, .1], fingers: [-.75, .65, 0], palm: [-.2, -.2, 1] },
    handL: { at: [-.36, .5, -.03], elbow: [-1, -.45, .1], fingers: [.75, .65, 0], palm: [.2, -.2, 1] },
    footL: { at: [-.2, ANKLE, .0], out: -18 }, footR: { at: [.2, ANKLE, -.02], out: 18 },
  },
  // Both arms to the sky, for the crowd.
  crowd: {
    shift: [0, .0, .01], hips: { lean: 3 }, chest: { lean: 9 }, head: { lean: 12 },
    handR: { at: [.4, .7, -.06], elbow: [1, -.4, .3], fingers: [.25, .95, 0], palm: [0, 0, -1] },
    handL: { at: [-.4, .7, -.06], elbow: [-1, -.4, .3], fingers: [-.25, .95, 0], palm: [0, 0, -1] },
    footL: { at: [-.17, ANKLE, 0], out: -14 }, footR: { at: [.17, ANKLE, 0], out: 14 },
  },
  // A fist ground into the other palm.
  knuckles: {
    shift: [0, -.03, -.01], hips: { lean: -5 }, spine: { lean: -4 }, chest: { lean: -6, turn: 4 }, head: { lean: 5, turn: -4, tilt: 3 },
    handR: { at: [.035, .12, -.27], elbow: [.85, -.4, .1], fingers: [-.9, .1, -.3], palm: [.1, -.9, .2] },
    handL: { at: [-.075, .11, -.27], elbow: [-.85, -.4, .1], fingers: [.5, .8, -.2], palm: [.85, -.4, 0] },
    footL: { at: [-.18, ANKLE, .03], out: -16 }, footR: { at: [.18, ANKLE, -.05], out: 16 },
  },
  // Both hands levelled at the lens.
  guns: {
    shift: [.01, -.01, .03], hips: { lean: 5, turn: 6 }, chest: { lean: 6, turn: 4 }, head: { lean: -2, turn: -6, tilt: 7 },
    handR: { at: [.14, .2, -.5], elbow: [.6, -.8, 0], fingers: [-.05, .05, -1], palm: [-1, 0, 0] },
    handL: { at: [-.1, .14, -.46], elbow: [-.6, -.8, 0], fingers: [.05, .05, -1], palm: [1, 0, 0] },
    footL: { at: [-.14, ANKLE, .08], out: -12 }, footR: { at: [.14, ANKLE, -.08], out: 14 },
  },
  // Two fingers off the brow.
  salute: {
    shift: [0, 0, 0], hips: { turn: -5 }, chest: { lean: 3, turn: -4 }, head: { lean: 3, turn: 8, tilt: 4 },
    handR: { at: [.2, .5, -.14], elbow: [1, -.5, .2], fingers: [-.75, .6, -.25], palm: [-.1, -.5, -.85] },
    handL: { at: [-.2, -.26, .06], elbow: [-.5, 0, 1], fingers: [0, -1, 0], palm: [1, 0, 0] },
    footL: { at: [-.12, ANKLE, .02], out: -10 }, footR: { at: [.12, ANKLE, -.03], out: 12 },
  },
  // The same hand flicked out from the brow towards the lens.
  saluteOut: {
    shift: [0, 0, 0], hips: { turn: -5 }, chest: { lean: 4, turn: -6 }, head: { lean: 5, turn: 8, tilt: 5 },
    handR: { at: [.34, .52, -.33], elbow: [.9, -.6, .2], fingers: [.3, .6, -.75], palm: [-.6, -.4, -.7] },
    handL: { at: [-.2, -.26, .06], elbow: [-.5, 0, 1], fingers: [0, -1, 0], palm: [1, 0, 0] },
    footL: { at: [-.12, ANKLE, .02], out: -10 }, footR: { at: [.12, ANKLE, -.03], out: 12 },
  },
  // A hand to the back of the head, the other turned up: no idea.
  puzzled: {
    shift: [-.02, -.01, 0], hips: { tilt: -4 }, chest: { lean: -2, tilt: 5 }, head: { lean: -4, turn: -8, tilt: 12 },
    handR: { at: [.1, .5, .1], elbow: [1, .15, -.45], fingers: [-.8, .3, .5], palm: [-.3, -.5, -.8] },
    handL: { at: [-.3, -.03, -.2], elbow: [-.4, -.6, .7], fingers: [-.6, .1, -.8], palm: [0, 1, 0] },
    footL: { at: [-.13, ANKLE, .0], out: -6 }, footR: { at: [.15, ANKLE, .02], out: 20 },
  },
  // Palms up, shoulders with them: not my fault.
  whatever: {
    shift: [0, .012, .01], hips: { lean: 2 }, chest: { lean: 5 }, head: { lean: -2, turn: 6, tilt: -9 },
    handR: { at: [.36, .02, -.2], elbow: [.3, -.9, .4], fingers: [.65, .1, -.75], palm: [0, 1, 0] },
    handL: { at: [-.36, .02, -.2], elbow: [-.3, -.9, .4], fingers: [-.65, .1, -.75], palm: [0, 1, 0] },
    footL: { at: [-.15, ANKLE, 0], out: -14 }, footR: { at: [.15, ANKLE, 0], out: 14 },
  },
  // A hand on the heart and the head bowed.
  heart: {
    shift: [0, -.015, -.02], hips: { lean: -6 }, spine: { lean: -5 }, chest: { lean: -8 }, neck: { lean: -5 }, head: { lean: -8 },
    handR: { at: [-.04, .13, -.235], elbow: [.7, -.7, 0], fingers: [-.85, .5, 0], palm: [0, 0, 1] },
    handL: { at: [-.24, -.29, .0], elbow: [-.3, 0, 1], fingers: [0, -1, 0], palm: [1, 0, 0] },
    footL: { at: [-.09, ANKLE, 0], out: -6 }, footR: { at: [.09, ANKLE, 0], out: 6 },
  },
};

/** How long a struck pose is held: longer than any intro stays on one. */
const HOLD = 13;
/** How high the hips are on the interview's stool, below where they stand, and where the feet rest on its ring. */
const SEAT = -.215, PERCH = { footL: { at: [-.13, .3, -.2], knee: [-.2, 0, -1], out: -6 }, footR: { at: [.13, .3, -.2], knee: [.2, 0, -1], out: 6 } } as const satisfies Pick<KeyedPose, 'footL' | 'footR'>;
/** Sat on the stool with the hands on the thighs: what every seated pose is a change to. */
const SAT: KeyedPose = {
  shift: [0, SEAT, .02], hips: { lean: -3 }, spine: { lean: -5 }, chest: { lean: -4 }, head: { lean: 4 }, ...PERCH,
  handR: { at: [.14, -.25, -.27], elbow: [.6, .1, .8], fingers: [-.2, -.3, -.9], palm: [0, -1, .1] },
  handL: { at: [-.14, -.25, -.27], elbow: [-.6, .1, .8], fingers: [.2, -.3, -.9], palm: [0, -1, .1] },
};
const sat = (pose: KeyedPose): KeyedPose => ({ ...SAT, ...pose });
/** Moments of somebody talking to an interviewer beside the camera: a hand opens, both turn up, one makes the point. */
const TALK = {
  open: sat({ chest: { lean: -6, turn: 5 }, head: { lean: 2, turn: -8, tilt: 3 }, handR: { at: [.3, -.02, -.36], elbow: [.6, -.7, .3], fingers: [.3, .1, -.95], palm: [-.2, 1, 0] } }),
  both: sat({ chest: { lean: -2 }, head: { lean: 5, turn: 4, tilt: -4 },
    handR: { at: [.3, .0, -.33], elbow: [.5, -.8, .3], fingers: [.5, .1, -.85], palm: [0, 1, 0] }, handL: { at: [-.3, -.03, -.33], elbow: [-.5, -.8, .3], fingers: [-.5, .1, -.85], palm: [0, 1, 0] } }),
  point: sat({ chest: { lean: -8, turn: -4 }, head: { lean: -2, turn: 6 }, handR: { at: [.16, .1, -.45], elbow: [.7, -.7, .1], fingers: [-.1, .25, -.95], palm: [-1, 0, 0] } }),
  nod: sat({ head: { lean: -7, turn: -3 }, chest: { lean: -5 } }),
};
/** Sat forward with the forearms on the knees, hands together: somebody who would rather be playing. */
const FORWARD: KeyedPose = sat({
  shift: [0, SEAT, -.02], hips: { lean: -10 }, spine: { lean: -12 }, chest: { lean: -12 }, neck: { lean: 8 }, head: { lean: 14 },
  handR: { at: [.03, -.2, -.36], elbow: [.9, -.1, .4], fingers: [-.8, -.2, -.55], palm: [-.4, -.2, .9] },
  handL: { at: [-.04, -.21, -.37], elbow: [-.9, -.1, .4], fingers: [.8, -.2, -.55], palm: [.4, -.2, .9] },
});
/** Sat back with the arms folded: the answers will be short. */
const CLOSED: KeyedPose = sat({
  shift: [0, SEAT, .04], hips: { lean: 4 }, spine: { lean: 2 }, chest: { lean: 4 }, head: { lean: 3, turn: 6 },
  handR: POSES.folded.handR, handL: POSES.folded.handL,
});

/** At work (bot-sets builds the place, and the things in these hands). */
const WORK: Readonly<Record<string, KeyedPose>> = {
  // A box held against the chest, leaning back to balance it.
  carry: { shift: [0, -.02, .03], hips: { lean: 5 }, chest: { lean: 6 }, head: { lean: -4, turn: 8 },
    handR: { at: [.335, -.1, -.4], elbow: [.6, -.7, .4], fingers: [-.2, -.2, -.95], palm: [-1, 0, 0] }, handL: { at: [-.335, -.1, -.4], elbow: [-.6, -.7, .4], fingers: [.2, -.2, -.95], palm: [1, 0, 0] },
    footL: { at: [-.17, ANKLE, .04], out: -14 }, footR: { at: [.17, ANKLE, -.06], out: 14 } },
  // An arm out at the blackboard beside him, the other hand on the hip, looking at whoever was talking.
  teach: { shift: [-.02, 0, 0], hips: { turn: -10 }, chest: { turn: -14, lean: 2 }, head: { turn: 22, lean: -3, tilt: -3 },
    handR: { at: [.56, .26, .1], elbow: [.2, -1, .2], fingers: [.95, .1, .3], palm: [0, 0, -1] }, handL: { at: [-.2, -.25, .04], elbow: [-1, 0, .4], fingers: [.4, -.8, -.3], palm: [.3, 0, 1] },
    footL: { at: [-.13, ANKLE, .02], out: -16 }, footR: { at: [.14, ANKLE, 0], out: 22 } },
  // A hand on the hip and the other pointing down the court: again, from the top.
  coach: { shift: [.02, 0, 0], hips: { tilt: 4 }, chest: { lean: -3, turn: -10 }, head: { lean: -2, turn: -24 },
    handR: { at: [.6, .2, -.22], elbow: [.2, -1, .3], fingers: [.95, -.05, -.3], palm: [0, -1, 0] }, handL: { at: [-.2, -.25, .04], elbow: [-1, 0, .4], fingers: [.4, -.8, -.3], palm: [.3, 0, 1] },
    footL: { at: [-.16, ANKLE, 0], out: -14 }, footR: { at: [.15, ANKLE, -.05], out: 12 } },
  // The microphone at his mouth, the other arm out to the room.
  emcee: { shift: [.01, 0, .02], hips: { lean: 4, turn: 8 }, chest: { lean: 7, turn: 6 }, head: { lean: 5, turn: -10, tilt: 4 },
    handR: { at: [.02, .27, -.22], elbow: [.45, -1, -.1], fingers: [-.1, .95, -.2], palm: [-.9, 0, .4] }, handL: { at: [-.5, .16, -.16], elbow: [-.3, -1, .3], fingers: [-.9, .25, -.3], palm: [0, 1, -.2] },
    footL: { at: [-.16, ANKLE, .06], out: -18 }, footR: { at: [.13, ANKLE, -.06], out: 10 } },
  // Stood by the bike with the phone up, finding the next block.
  phone: { shift: [-.02, 0, 0], hips: { tilt: -4, turn: 6 }, chest: { lean: -5 }, neck: { lean: -8 }, head: { lean: -12, turn: -4 },
    handR: { at: [.06, .08, -.3], elbow: [.6, -.8, .1], fingers: [-.2, .8, -.55], palm: [-.3, .4, .85] }, handL: { at: [-.22, -.27, .03], elbow: [-.9, 0, .5], fingers: [0, -1, 0], palm: [1, 0, 0] },
    footL: { at: [-.11, ANKLE, 0], out: -6 }, footR: { at: [.15, ANKLE, -.08], out: 22 } },
};
/** Somebody at work is already in the middle of it; they shift, look up, and go back to it. */
const working = (pose: KeyedPose, glance: Turn, life = 1): KeyedMotion => ({ seconds: HOLD, life, keys: [
  { at: 0, pose }, { at: .7, pose }, { at: 1.15, pose: { ...pose, head: glance }, ease: 'settle' }, { at: 1.9, pose: { ...pose, head: glance } }, { at: 2.4, pose }, { at: HOLD, pose },
] });

/** Over a pose, a little of the opposite: the wind-up before it is struck. */
const windUp = (pose: KeyedPose): KeyedPose => ({ shift: [0, -.025, 0], chest: { lean: -(pose.chest?.lean ?? 0) * .5 - 2 }, head: { lean: -3 } });
/** Strike `pose` from standing and hold it: a beat of wind-up, the move, and the rest of the time in it. */
const strike = (pose: string, over = .42, seconds = HOLD, life = 1): KeyedMotion => ({ seconds, life, keys: [
  { at: 0, pose: {} }, { at: .14, pose: windUp(POSES[pose]) }, { at: .14 + over, pose: POSES[pose], ease: 'settle' }, { at: seconds, pose: POSES[pose] },
] });

/** The keyed clips, by name. Each starts standing, so it follows a walk on or anything else that ends on its feet. */
export const KEYED_MOTIONS: Readonly<Record<string, KeyedMotion>> = {
  'pose-folded': strike('folded', .5),
  'pose-thinking': strike('thinking', .5),
  'pose-hush': strike('hush', .45, HOLD, .5),
  'pose-flex': strike('flex', .36),
  'pose-crowd': strike('crowd', .4),
  'pose-knuckles': { seconds: HOLD, keys: [
    { at: 0, pose: {} }, { at: .14, pose: windUp(POSES.knuckles) },
    // The fist comes in from wide of the palm and lands on it.
    { at: .4, pose: { ...POSES.knuckles, handR: { ...POSES.knuckles.handR!, at: [.3, .18, -.24] } } },
    { at: .52, pose: POSES.knuckles, ease: 'snap' }, { at: HOLD, pose: POSES.knuckles },
  ] },
  'pose-guns': strike('guns', .38),
  'pose-salute': { seconds: HOLD, keys: [
    { at: 0, pose: {} }, { at: .14, pose: windUp(POSES.salute) }, { at: .5, pose: POSES.salute, ease: 'settle' }, { at: .95, pose: POSES.salute },
    { at: 1.13, pose: POSES.saluteOut, ease: 'snap' }, { at: HOLD, pose: POSES.saluteOut },
  ] },
  'pose-puzzled': strike('puzzled', .6, HOLD, 1.6),
  'pose-whatever': strike('whatever', .4),
  'pose-heart': strike('heart', .7, HOLD, .6),
  // At work, by day.
  'job-carry': working(WORK.carry, { lean: 2, turn: -14 }, 1.4),
  'job-teach': working(WORK.teach, { lean: -6, turn: 4 }),
  'job-coach': working(WORK.coach, { lean: 3, turn: 14 }, 1.2),
  'job-emcee': working(WORK.emcee, { lean: 8, turn: 12, tilt: -4 }, 1.4),
  'job-phone': working(WORK.phone, { lean: 4, turn: 18 }),
  // The interview. Each starts already sat: the cut finds them there.
  'sit-talk': { seconds: HOLD, life: 1.2, keys: [
    { at: 0, pose: SAT }, { at: .35, pose: TALK.open, ease: 'settle' }, { at: .9, pose: TALK.open }, { at: 1.3, pose: TALK.both, ease: 'settle' }, { at: 1.75, pose: TALK.both },
    { at: 2.1, pose: TALK.nod }, { at: 2.5, pose: TALK.point, ease: 'settle' }, { at: 3.05, pose: TALK.point }, { at: 3.5, pose: TALK.open }, { at: 4, pose: SAT }, { at: HOLD, pose: SAT },
  ] },
  'sit-forward': { seconds: HOLD, life: .8, keys: [
    { at: 0, pose: FORWARD }, { at: .9, pose: FORWARD }, { at: 1.3, pose: { ...FORWARD, head: { lean: 4, turn: -6 } } }, { at: 2.2, pose: { ...FORWARD, head: { lean: 16, turn: 5 } } },
    { at: 3, pose: FORWARD }, { at: HOLD, pose: FORWARD },
  ] },
  'sit-closed': { seconds: HOLD, life: .6, keys: [
    { at: 0, pose: CLOSED }, { at: 1.2, pose: CLOSED }, { at: 1.6, pose: { ...CLOSED, head: { lean: -2, turn: -10 } } }, { at: 2.6, pose: { ...CLOSED, head: { lean: 5, turn: 8 } } }, { at: HOLD, pose: CLOSED },
  ] },
};

const FPS = 30;
const ease = (kind: PoseKey['ease'], t: number) => {
  if (kind === 'snap') return 1 - (1 - t) ** 3;
  // Past the pose by about a tenth, and back.
  if (kind === 'settle') { const c = 1.9, u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; }
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixVec = (a: Vec, b: Vec, k: number): Vec => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const mixTurn = (a: Turn, b: Turn, k: number): Turn => ({ lean: mix(a.lean ?? 0, b.lean ?? 0, k), turn: mix(a.turn ?? 0, b.turn ?? 0, k), tilt: mix(a.tilt ?? 0, b.tilt ?? 0, k) });
const full = (pose: KeyedPose): Required<KeyedPose> => ({ ...STAND, ...pose, footL: { ...STAND.footL, ...pose.footL }, footR: { ...STAND.footR, ...pose.footR } });
function between(a: Required<KeyedPose>, b: Required<KeyedPose>, k: number): Required<KeyedPose> {
  const hand = (x: Hand, y: Hand): Hand => ({ at: mixVec(x.at, y.at, k), elbow: mixVec(x.elbow, y.elbow, k), fingers: mixVec(x.fingers, y.fingers, k), palm: mixVec(x.palm, y.palm, k) });
  // Feet do not overshoot: a planted foot that wobbled would be sliding.
  const steady = Math.max(0, Math.min(1, k)), foot = (x: Foot, y: Foot): Foot => ({ at: mixVec(x.at, y.at, steady), knee: mixVec(x.knee!, y.knee!, steady), out: mix(x.out ?? 0, y.out ?? 0, steady) });
  return {
    shift: mixVec(a.shift, b.shift, k), hips: mixTurn(a.hips, b.hips, k), spine: mixTurn(a.spine, b.spine, k), chest: mixTurn(a.chest, b.chest, k), neck: mixTurn(a.neck, b.neck, k), head: mixTurn(a.head, b.head, k),
    handL: hand(a.handL, b.handL), handR: hand(a.handR, b.handR), footL: foot(a.footL, b.footL), footR: foot(a.footR, b.footR),
  };
}

const RAD = Math.PI / 180, euler = new THREE.Euler(), quat = new THREE.Quaternion(), basis = new THREE.Matrix4();
const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3();
/** The figure faces -z with +x to its right: leaning back tips the top towards +z, a turn to its left is about +y. */
const turnOf = (turn: Turn, out: Float32Array, at: number) => quat.setFromEuler(euler.set((turn.lean ?? 0) * RAD, (turn.turn ?? 0) * RAD, -(turn.tilt ?? 0) * RAD, 'YXZ')).toArray(out, at);
function unit(v: Vec, out: Float32Array, at: number) { const l = Math.hypot(v[0], v[1], v[2]) || 1; out[at] = v[0] / l; out[at + 1] = v[1] / l; out[at + 2] = v[2] / l; }
/** A hand's turn in the chest's frame: its fingers run down its own -y and its palm faces its own +z. */
function handTurn(hand: Hand, out: Float32Array, at: number) {
  y.set(-hand.fingers[0], -hand.fingers[1], -hand.fingers[2]).normalize();
  z.set(hand.palm[0], hand.palm[1], hand.palm[2]); z.addScaledVector(y, -z.dot(y)).normalize();
  x.crossVectors(y, z);
  quat.setFromRotationMatrix(basis.makeBasis(x, y, z)).toArray(out, at);
}

/** Bakes a keyed motion into a clip the rig plays. */
export function bakeKeyedMotion(name: string, motion: KeyedMotion): MotionClip {
  const frames = Math.round(motion.seconds * FPS) + 1, data = new Float32Array(frames * CLIP.stride), keys = motion.keys.map(key => ({ ...key, pose: full(key.pose) }));
  const life = motion.life ?? 1, row = new Float32Array(CLIP.stride);
  for (let frame = 0; frame < frames; frame++) {
    const time = frame / FPS;
    let next = keys.findIndex(key => key.at >= time); if (next < 0) next = keys.length - 1;
    const a = keys[Math.max(0, next - 1)], b = keys[next], span = b.at - a.at;
    const pose = between(a.pose, b.pose, span > 0 ? ease(b.ease, Math.max(0, Math.min(1, (time - a.at) / span))) : 1);
    // Nobody holds a pose dead still: breath lifts the chest and the hands with it, and the weight drifts.
    const breath = Math.sin(time * 1.9) * life, drift = Math.sin(time * .83 + 1) * life;
    row[CLIP.hips] = pose.shift[0] + drift * .004; row[CLIP.hips + 1] = STANDING_HIPS + pose.shift[1]; row[CLIP.hips + 2] = pose.shift[2];
    turnOf({ ...pose.hips, tilt: (pose.hips.tilt ?? 0) + drift * .5 }, row, CLIP.hipsTurn); turnOf(pose.spine, row, CLIP.spine);
    turnOf({ ...pose.chest, lean: (pose.chest.lean ?? 0) + breath * .7 }, row, CLIP.chest); turnOf(pose.neck, row, CLIP.neck);
    turnOf({ lean: (pose.head.lean ?? 0) - breath * .5, turn: (pose.head.turn ?? 0) + drift * 1.2, tilt: pose.head.tilt }, row, CLIP.head);
    for (const [hand, at, elbow, turn, side] of [[pose.handL, CLIP.handL, CLIP.elbowL, CLIP.handTurnL, -1], [pose.handR, CLIP.handR, CLIP.elbowR, CLIP.handTurnR, 1]] as const) {
      row[at] = hand.at[0] - side * SHOULDER[0]; row[at + 1] = hand.at[1] - SHOULDER[1] + breath * .003; row[at + 2] = hand.at[2] - SHOULDER[2];
      unit(hand.elbow, row, elbow); handTurn(hand, row, turn);
    }
    for (const [foot, at, knee, turn] of [[pose.footL, CLIP.footL, CLIP.kneeL, CLIP.footTurnL], [pose.footR, CLIP.footR, CLIP.kneeR, CLIP.footTurnR]] as const) {
      row[at] = foot.at[0]; row[at + 1] = foot.at[1]; row[at + 2] = foot.at[2];
      unit(foot.knee!, row, knee); quat.setFromEuler(euler.set(0, -(foot.out ?? 0) * RAD, 0)).toArray(row, turn);
    }
    data.set(row, frame * CLIP.stride);
  }
  return { name, fps: FPS, frames, seconds: (frames - 1) / FPS, data };
}
