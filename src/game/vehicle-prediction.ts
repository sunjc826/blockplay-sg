import type { SharedVehicle, VehicleControls } from './vehicle-seats';

/** What of a hull is eased from where it was drawn to where it belongs, instead of jumping there. */
type Eased = { x: number; y: number; z: number; yaw: number; speed: number; lateralSpeed: number };
export type DriveControls = Pick<VehicleControls, 'forward' | 'steer' | 'brake'>;
interface Move { at: number; dt: number; input: DriveControls | undefined }

const turned = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const KEYS = ['x', 'y', 'z', 'speed', 'lateralSpeed'] as const;
const none = (): Eased => ({ x: 0, y: 0, z: 0, yaw: 0, speed: 0, lateralSpeed: 0 });

export const DRIVE_PREDICTION = {
  /** Longest piece of time driven at once; the host's own is .05. */
  step: .05,
  /** As far back as the driver's own moves are gone over again. A connection slower than this is seen as it answers. */
  memory: .5,
  /** Share of what is left of an error taken out each second (as a rate), and the error past which the hull is simply put right. */
  ease: 9, jump: 6,
} as const;

/**
 * The car as its own driver sees it. The host decides where it is, but answers late; until then the driver's own
 * controls are run through the same driving rules here. Each answer replaces the guess from the moment it speaks of,
 * and what was driven since is driven again on top of it.
 * `drive` gives the hull after `dt` seconds of those controls, or of none, as the host would.
 */
export function createDrivePrediction(drive: (state: SharedVehicle, input: DriveControls | undefined, dt: number) => SharedVehicle) {
  let state: SharedVehicle | null = null, clock = 0, heard = 0, moves: Move[] = [], answer: { state: SharedVehicle; at: number } | null = null;
  let off = none(), drawn: Eased | null = null, eased = 0;
  const pose = (v: SharedVehicle): Eased => ({ x: v.x, y: v.y, z: v.z, yaw: v.yaw, speed: v.speed, lateralSpeed: v.lateralSpeed ?? 0 });
  /** Keeps the hull drawn where it was, now that it is reckoned from somewhere else. */
  function carry(from: Eased, to: Eased) {
    for (const key of KEYS) off[key] += from[key] - to[key];
    off.yaw = turned(0, off.yaw + turned(to.yaw, from.yaw));
    if (Math.hypot(off.x, off.y, off.z) > DRIVE_PREDICTION.jump) off = none();
  }
  const run = (from: SharedVehicle, list: readonly Move[]) => list.reduce((v, move) => drive(v, move.input, move.dt), from);
  return {
    get active() { return state !== null; },
    /** How far the drawn hull is from where it is reckoned to be, in metres. */
    get error() { return Math.hypot(off.x, off.y, off.z); },
    reset() { state = answer = drawn = null; moves = []; off = none(); },
    /** The host's word on the hull, holding every control given before `at`. */
    accept(next: SharedVehicle, at: number) { answer = { state: { ...next }, at }; },
    /** Drives on to `now`. */
    advance(input: DriveControls | undefined, now: number) {
      if (!state) {
        if (!answer) return;
        state = answer.state; clock = Math.min(now, Math.max(answer.at, now - DRIVE_PREDICTION.memory)); heard = now; answer = null; moves = [];
        if (drawn) { off = none(); carry(drawn, pose(state)); }
      }
      if (answer) heard = now;
      // A host gone quiet, paused or cut off, has not moved the car either.
      else if (now - heard > DRIVE_PREDICTION.memory) { clock = now; return; }
      const fresh: Move[] = [];
      for (let left = Math.min(now - clock, DRIVE_PREDICTION.memory), at = now - left; left > 1e-6;) {
        const dt = Math.min(DRIVE_PREDICTION.step, left); fresh.push({ at, dt, input }); at += dt; left -= dt;
      }
      state = run(state, fresh); moves.push(...fresh); clock = now;
      if (!answer) return;
      const since = Math.max(answer.at, now - DRIVE_PREDICTION.memory), before = pose(state);
      moves = moves.flatMap(move => {
        const end = move.at + move.dt; if (end <= since + 1e-6) return [];
        return [move.at >= since ? move : { ...move, at: since, dt: end - since }];
      });
      state = run(answer.state, moves); answer = null; carry(before, pose(state));
    },
    /** Hands the hull back to whatever else places it. */
    release() { if (state) { state = answer = null; moves = []; off = none(); } },
    /** Puts `v` where the hull is to be drawn: the driver's reckoning, or `v` as it is, less what is still being eased out. */
    place(v: SharedVehicle, now: number) {
      const from = state;
      if (from) { for (const key of ['x', 'y', 'z', 'speed', 'yaw', 'climb'] as const) v[key] = from[key]; for (const key of ['lateralSpeed', 'yawSpeed', 'steering'] as const) v[key] = from[key] ?? 0; v.impact = from.impact; }
      const keep = Math.exp(-DRIVE_PREDICTION.ease * Math.max(0, now - eased)); eased = now;
      for (const key of [...KEYS, 'yaw'] as const) off[key] *= keep;
      for (const key of KEYS) v[key] = (v[key] ?? 0) + off[key];
      v.yaw += off.yaw; drawn = pose(v);
    },
    /** `v` is reckoned another way from now on: it is drawn on from where it last was. */
    rebase(v: SharedVehicle) { if (drawn) { off = none(); carry(drawn, pose(v)); } },
  };
}

/** When, on this machine's clock, a state of the host's was true: its soonest arrival stands for all, so late ones do not jolt. */
export function createHostClock() {
  let offset: number | null = null;
  return {
    reset() { offset = null; },
    at(elapsed: number, now: number) {
      const sample = now - elapsed;
      // It may creep later as the clocks drift apart; a real gap (a pause, a new match) starts it again.
      offset = offset === null || Math.abs(sample - offset) > .25 ? sample : Math.min(sample, offset + .001);
      return elapsed + offset;
    },
  };
}
