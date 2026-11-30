/**
 * Controller maths, pure so the feel can be tested without a browser.
 *
 * Browsers report a pad through `navigator.getGamepads()`; one that says
 * `mapping: 'standard'` has the Xbox layout whatever is printed on it, so the
 * indices below hold for Xbox, DualShock/DualSense and Switch Pro pads alike.
 * The runtime that polls and routes these lives in `lib/gamepad-input`.
 */
import { NEUTRAL_STICK, type StickVector } from './touch-controls';

/** Standard-mapping button indices, named by position (Xbox letters). */
export const PAD = {
  a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, start: 9, l3: 10, r3: 11,
  up: 12, down: 13, left: 14, right: 15,
} as const;
export const PAD_BUTTONS = 16;

/** Worn sticks rest off centre; below this they read as centred. */
export const PAD_DEAD_ZONE = 0.14;
/** A trigger pulls past the first value and lets go under the second, so a resting finger does not chatter. */
export const TRIGGER_PULL = 0.4, TRIGGER_RELEASE = 0.25;
/** How far a full look deflection outruns the touch sticks' rate: about 220° a second off the sights. */
export const PAD_LOOK_SCALE = 1.85;

/**
 * A stick with a radial dead zone, rescaled so the first movement past it
 * creeps instead of jumping. `y` is forward-positive: the browser's axis grows
 * downwards, so the caller's raw value is flipped here.
 */
export function padStick(rawX: number, rawY: number, deadZone = PAD_DEAD_ZONE): StickVector {
  const x = Number.isFinite(rawX) ? rawX : 0, y = Number.isFinite(rawY) ? -rawY : 0;
  const raw = Math.hypot(x, y);
  if (raw <= deadZone) return NEUTRAL_STICK;
  const magnitude = Math.min(1, (raw - deadZone) / (1 - deadZone));
  return { x: (x / raw) * magnitude, y: (y / raw) * magnitude, magnitude };
}

export interface PadState {
  move: StickVector;
  look: StickVector;
  /** Held buttons by standard index; the triggers are already thresholded. */
  held: boolean[];
}
export const NEUTRAL_PAD: PadState = { move: NEUTRAL_STICK, look: NEUTRAL_STICK, held: Array.from({ length: PAD_BUTTONS }, () => false) };

type RawPad = { axes: readonly number[]; buttons: readonly { pressed: boolean; value: number }[] };

/** One poll of a pad. `before` supplies the trigger hysteresis. */
export function readPad(pad: RawPad, before: PadState = NEUTRAL_PAD): PadState {
  const held = Array.from({ length: PAD_BUTTONS }, (_, index) => {
    const button = pad.buttons[index];
    if (!button) return false;
    if (index !== PAD.lt && index !== PAD.rt) return button.pressed;
    // Some pads report triggers as digital only, with value stuck at 0 or 1.
    const value = Math.max(button.value || 0, button.pressed && !button.value ? 1 : 0);
    return value >= (before.held[index] ? TRIGGER_RELEASE : TRIGGER_PULL);
  });
  return { move: padStick(pad.axes[0] ?? 0, pad.axes[1] ?? 0), look: padStick(pad.axes[2] ?? 0, pad.axes[3] ?? 0), held };
}

/** Whether anything on the pad is being used, which is what makes it the active input. */
export const padBusy = (state: PadState) => state.move.magnitude > 0 || state.look.magnitude > 0 || state.held.some(Boolean);

/**
 * Sprint is a click of the left stick, as on a console, and holds until the
 * stick comes back towards centre. Without it a full push would always run,
 * because the touch stick sprints at its rim.
 */
export function padSprint(sprinting: boolean, clicked: boolean, magnitude: number) {
  if (magnitude < 0.35) return false;
  return clicked ? !sprinting : sprinting;
}

/** A button that does one thing tapped and another held: crouch or prone, reload or interact. */
export function createTapHold(holdSeconds: number) {
  let down = 0, fired = false;
  return {
    /** Returns 'tap' on a short release and 'hold' once, the moment the hold matures. */
    step(held: boolean, dt: number): 'tap' | 'hold' | 'release' | null {
      if (held) {
        down += dt;
        if (!fired && down >= holdSeconds) { fired = true; return 'hold'; }
        return null;
      }
      if (down === 0) return null;
      const result = fired ? 'release' : 'tap';
      down = 0; fired = false;
      return result;
    },
    reset() { down = 0; fired = false; },
  };
}

/** The next carried weapon after the one in hand, wrapping. */
export function nextWeapon(carried: readonly number[], current: number) {
  if (!carried.length) return current;
  return carried[(carried.indexOf(current) + 1) % carried.length];
}

/** What each control does on foot, for the settings legend. */
export const PAD_LEGEND: readonly (readonly [string, string])[] = [
  ['Left stick', 'Move · click to sprint'],
  ['Right stick', 'Look · click for night vision'],
  ['RT', 'Fire'], ['LT', 'Aim'],
  ['A', 'Jump · climb or brake in a vehicle'],
  ['B', 'Crouch · hold for prone'],
  ['X', 'Reload · hold to interact'],
  ['Y', 'Next weapon'],
  ['LB', 'Grenade · hold to choose'], ['RB', 'Recovery · hold to choose'],
  ['D-pad up', 'Callouts (hold) · zoom in on the sights'],
  ['D-pad down', 'Map · zoom out on the sights'],
  ['D-pad left', 'Weapon light or laser'], ['D-pad right', 'Fire mode · switch seat'],
  ['View', 'Scoreboard (hold) or map'], ['Menu', 'Pause'],
];
