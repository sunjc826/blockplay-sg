/**
 * Held, the view swings round to whatever the alert at the top of the screen is about, and stays on it; let go, it
 * comes back to where it was. The player's own look is set aside while it is held, and takes over at once on the way back.
 */
export interface ViewAngles { yaw: number; pitch: number }
/** Somewhere an alert is about: `y` where that is known, or else so far `up` from the ground there. */
export interface LookPoint { x: number; z: number; y?: number; up?: number }
export const LOOK_AT = {
  /** How fast it swings there and back, as a rate, and when it counts as back. */
  there: 7, back: 9, near: .012,
  /** Too close to be worth turning to: the player is standing in it. */
  closest: 4,
  /** How much nearer it is brought, as a share of the view's width, and how fast. */
  zoom: .34, ease: 6,
} as const;
const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
/** Which way to face from an eye to see a point. */
export function bearingTo(eye: { x: number; y: number; z: number }, at: { x: number; y: number; z: number }): ViewAngles {
  const dx = at.x - eye.x, dz = at.z - eye.z;
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.max(-1.35, Math.min(1.35, Math.atan2(at.y - eye.y, Math.hypot(dx, dz)))) };
}
export function createLookAt() {
  let home: ViewAngles | null = null, held = false, near = 0;
  return {
    /** Whether the view is its to turn just now, so that nothing else does. */
    get holding() { return held && home !== null; },
    get active() { return home !== null; },
    /** How far in the look is, 0 to 1: what the lens closes by, and the gun is lowered by. */
    get closeness() { return near; },
    /** Every frame, looking or not, since the lens is still opening after the view is back. */
    settle(dt: number, looking: boolean) { const to = looking && held && home ? 1 : 0; near += (to - near) * (1 - Math.exp(-dt * LOOK_AT.ease)); if (Math.abs(to - near) < .002) near = to; },
    press(view: ViewAngles) { if (held) return; held = true; home ??= { ...view }; },
    release() { held = false; },
    /** The player has turned their own head on the way back: that is where they want to look. */
    turned() { if (!held) home = null; },
    clear() { held = false; home = null; near = 0; },
    /** This frame's view, or null when it is none of its business. `target` is null once there is nothing left to look at. */
    step(dt: number, view: ViewAngles, target: ViewAngles | null): ViewAngles | null {
      if (!home) return null;
      const looking = held && target, to = looking ? target : home, share = 1 - Math.exp(-dt * (looking ? LOOK_AT.there : LOOK_AT.back));
      const dYaw = turnTo(view.yaw, to.yaw), dPitch = to.pitch - view.pitch;
      if (!looking && Math.hypot(dYaw, dPitch) < LOOK_AT.near) { const back = { yaw: view.yaw + dYaw, pitch: to.pitch }; if (!held) home = null; return back; }
      return { yaw: view.yaw + dYaw * share, pitch: view.pitch + dPitch * share };
    },
  };
}
