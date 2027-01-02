import { reloadLength } from './fps-rules';
import { WALL_PRESS } from './viewmodel-wall-press';
import { READY_BEATS, READY_SECONDS, smoothStep } from './fps-weapon-motion';
import { chamberBeats, inspectLook, magazineBeats, type InspectLook } from './weapon-inspect';

/**
 * Where a gun is carried when it is neither aimed nor being run with: metres in front of the eye and radians. The
 * running, reload, inspection and wall poses are all added on top.
 */
export interface GunHold { x: number; y: number; z: number; pitch: number; yaw: number; roll: number }
const ARMS_LENGTH: GunHold = { x: .20, y: -.32, z: -.78, pitch: 0, yaw: 0, roll: 0 };
interface OwnHold { carry: GunHold; /** Added while the magazine is changed. */ change: GunHold; /** How much of the way out to arm's length it goes to be racked, after a reload and on spawning. */ rack: number; ready: number; /** In place of the wall pose every other gun takes. */ wall: GunHold }
// A bullpup at arm's length shows the player its butt plate and little else. The SAR 21 is tucked in under the eye instead,
// so the butt runs off the bottom of the picture and the sight and handguard are what is seen. Its magazine is then out of the
// picture too, so the gun comes up and across to have it changed.
const TUCKED_WALL: GunHold = { x: -.05, y: .06, z: -.06, pitch: .42, yaw: .42, roll: -.34 };
const holds: Readonly<Record<string, OwnHold>> = {
  'sar21-inspired': {
    carry: { x: .085, y: -.325, z: -.407, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: .115, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'ultimax-inspired': {
    carry: { x: .098, y: -.345, z: -.50, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: .10, z: -.14, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'g36-inspired': {
    carry: { x: .088, y: -.332, z: -.425, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: .115, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  // Its cocking handle is at the very back of the receiver, so it goes nearly to arm's length to be cocked: any nearer and the hand fills the view.
  'm16-inspired': {
    carry: { x: .088, y: -.286, z: -.455, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: .074, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .85, ready: .85, wall: TUCKED_WALL,
  },
  'mp5-inspired': {
    carry: { x: .088, y: -.318, z: -.43, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: .10, z: -.155, pitch: .04, yaw: .12, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'xm8-inspired': {
    carry: { x: .088, y: -.326, z: -.395, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: .115, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'ff-scar-l': {
    carry: { x: .088, y: -.341, z: -.415, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: .115, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'ff-scar-h': {
    carry: { x: .090, y: -.341, z: -.415, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: .115, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'mg4-inspired': {
    carry: { x: .098, y: -.324, z: -.455, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: .115, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'mag-inspired': {
    carry: { x: .105, y: -.336, z: -.47, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: .115, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'ff-intervention': {
    carry: { x: .100, y: -.362, z: -.42, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: .125, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'ff-longwatch': {
    carry: { x: .092, y: -.347, z: -.415, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: 0.115, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'ff-oicw': {
    carry: { x: .105, y: -.405, z: -.47, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: 0.115, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'ff-oicw-launcher': {
    carry: { x: .105, y: -.405, z: -.47, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: 0.115, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'cc-gatekeeper': {
    carry: { x: .088, y: -.356, z: -.41, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: 0.115, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'cc-network': {
    carry: { x: .088, y: -.345, z: -.415, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: 0.115, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'cc-qts11': {
    carry: { x: .100, y: -.428, z: -.45, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: 0.115, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'cc-qts11-launcher': {
    carry: { x: .100, y: -.428, z: -.45, pitch: .043, yaw: .023, roll: 0 },
    change: { x: .03, y: 0.115, z: -.155, pitch: .05, yaw: .20, roll: -.075 },
    rack: .4, ready: .22, wall: TUCKED_WALL,
  },
  'p30-inspired': {
    carry: { x: .105, y: -.300, z: -.50, pitch: .035, yaw: .030, roll: 0 },
    change: { x: .02, y: .03, z: -.03, pitch: 0, yaw: 0, roll: 0 },
    rack: .3, ready: .22,
    wall: { x: -.04, y: .02, z: .06, pitch: .50, yaw: .20, roll: -.20 },
  },
};
const AXES = ['x', 'y', 'z', 'pitch', 'yaw', 'roll'] as const;
const toward = (from: GunHold, to: GunHold, by: number) => {
  const pose = { ...from };
  for (const axis of AXES) pose[axis] += (to[axis] - from[axis]) * by;
  return pose;
};

/** What the hands are doing with the gun, each null when they are not: a reload's progress, the spawn rack's, an inspection's. `free` falls to 0 as the gun is rested on its legs, where it is changed as it stands. */
export interface HandWork { reload?: number | null; empty?: boolean; ready?: number | null; inspect?: number | null; /** Which look the inspection is. */ look?: InspectLook; /** The gun being looked at, where it is a mode of this one. */ lookedAt?: string; free?: number }
export function gunHold(weaponId: string, { reload = null, empty = false, ready = null, inspect = null, look = 'over', lookedAt = weaponId, free = 1 }: HandWork = {}): GunHold {
  const own = holds[weaponId], shown = inspect !== null && look !== 'over' ? inspectLook(lookedAt, look) : undefined;
  if (shown) return toward(own?.carry ?? ARMS_LENGTH, shown.gun, (look === 'magazine' ? magazineBeats : chamberBeats)(inspect!).turn);
  if (!own) return ARMS_LENGTH;
  // Turned over for a look, the whole gun has to fit in the picture.
  if (inspect !== null) return toward(own.carry, ARMS_LENGTH, smoothStep(inspect / .2) * (1 - smoothStep((inspect - .78) / .22)));
  if (ready !== null) {
    const seconds = ready * READY_SECONDS;
    return toward(own.carry, ARMS_LENGTH, own.ready * (1 - smoothStep((seconds - READY_BEATS.returns) / (READY_SECONDS - READY_BEATS.returns))));
  }
  if (reload === null) return own.carry;
  const time = reload * reloadLength(empty), changed = empty ? .92 : .98;
  const change = free * smoothStep(time / .16) * (1 - smoothStep((time - .74) / (changed - .74)));
  const rack = empty ? free * own.rack * smoothStep((time - .74) / .2) * (1 - smoothStep((time - 1.22) / .26)) : 0;
  const pose = toward(own.carry, ARMS_LENGTH, rack);
  for (const axis of AXES) pose[axis] += own.change[axis] * change;
  return pose;
}

const WALL: GunHold = { x: -WALL_PRESS.across, y: -WALL_PRESS.down, z: WALL_PRESS.back, pitch: WALL_PRESS.pitch, yaw: WALL_PRESS.yaw, roll: WALL_PRESS.roll };
/** What is added to the hold with a wall hard against the muzzle. A gun already at the chest has nowhere further back to go. */
export const wallHold = (weaponId: string) => holds[weaponId]?.wall ?? WALL;
