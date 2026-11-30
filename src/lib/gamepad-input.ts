/**
 * The one place that polls controllers.
 *
 * A browser has no button events for a pad, only `navigator.getGamepads()`, so
 * something has to ask every frame. This asks only while a pad is connected,
 * hands each frame to whichever game is on screen (see `use-gamepad-fps`), and
 * gives what the game does not take to the menu navigator, so the same pad
 * walks the menus and plays the round.
 *
 * It also owns the rumble motors, because they belong to the pad that was read.
 */
import { NEUTRAL_PAD, padBusy, readPad, type PadState } from '../game/gamepad';
import { buzzFor, rumbleFor, type HapticKind } from '../game/haptics';
import { getHaptics } from '../game/haptics-setting';

export interface PadFrame {
  state: PadState;
  /** Seconds since the previous poll, capped. */
  dt: number;
  /** Went down this frame. */
  pressed(button: number): boolean;
  /** Came up this frame. */
  released(button: number): boolean;
}
/** What a game took from the frame: everything, only the sticks, or nothing. */
export type PadClaim = 'all' | 'sticks' | null | undefined | void;
type Handler = (frame: PadFrame) => PadClaim;

const handlers: Handler[] = [];
let fallback: ((frame: PadFrame, claim: PadClaim) => void) | null = null;
const activeListeners = new Set<() => void>();
let state = NEUTRAL_PAD, activeIndex: number | null = null, gamepadActive = false, frame = 0, last = 0, started = false;
let rumbleUntil = 0, rumbleLevel = 0, lastBuzz = 0;

const pads = () => {
  try { return [...(navigator.getGamepads?.() ?? [])].filter((pad): pad is Gamepad => !!pad && pad.connected); }
  catch { return []; }
};

function setActive(active: boolean) {
  if (gamepadActive === active) return;
  gamepadActive = active;
  if (typeof document !== 'undefined') {
    if (active) document.documentElement.dataset.input = 'gamepad'; else delete document.documentElement.dataset.input;
  }
  activeListeners.forEach(listener => listener());
}

/** Whether the controller is what the player last used, rather than a mouse, a key or a finger. */
export const isGamepadActive = () => gamepadActive;
export function subscribeGamepadActive(listener: () => void) {
  activeListeners.add(listener);
  return () => { activeListeners.delete(listener); };
}
/** Whether any controller is connected at all. */
export const gamepadConnected = () => pads().length > 0;

/** The newest handler is asked first: the game on screen, over anything under it. */
export function onGamepadFrame(handler: Handler) {
  handlers.unshift(handler);
  return () => { const index = handlers.indexOf(handler); if (index >= 0) handlers.splice(index, 1); };
}
/** Whatever no game claimed: the menu navigator. */
export function setGamepadFallback(handler: typeof fallback) { fallback = handler; }

function poll(now: number) {
  frame = 0;
  const connected = pads();
  if (!connected.length) { state = NEUTRAL_PAD; activeIndex = null; return; }
  const dt = Math.min(Math.max((now - last) / 1000, 0), .1); last = now;
  // The pad in use is the one being touched; with two connected, the idle one never fights it.
  const current = connected.find(pad => pad.index === activeIndex);
  const busy = connected.find(pad => pad.index !== activeIndex && padBusy(readPad(pad)));
  const pad = current && (padBusy(readPad(current, state)) || !busy) ? current : busy ?? connected[0];
  const before = pad.index === activeIndex ? state : NEUTRAL_PAD;
  activeIndex = pad.index;
  state = readPad(pad, before);
  if (padBusy(state)) setActive(true);
  const result: PadFrame = {
    state, dt,
    pressed: button => state.held[button] && !before.held[button],
    released: button => !state.held[button] && before.held[button],
  };
  let claim: PadClaim = null;
  for (const handler of [...handlers]) { claim = handler(result); if (claim) break; }
  if (claim !== 'all') fallback?.(result, claim);
  frame = requestAnimationFrame(poll);
}
const wake = () => { if (!frame && typeof requestAnimationFrame === 'function') { last = performance.now(); frame = requestAnimationFrame(poll); } };

/** Installs the listeners once; the polling itself waits for a pad. */
export function startGamepadInput() {
  if (started || typeof window === 'undefined') return;
  started = true;
  window.addEventListener('gamepadconnected', wake);
  // A real key, click or touch hands the session back. Synthetic keys are the pad's own (see `use-gamepad-fps`).
  const other = (event: Event) => { if (event.isTrusted) setActive(false); };
  window.addEventListener('keydown', other, true);
  window.addEventListener('mousedown', other, true);
  window.addEventListener('touchstart', other, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  if (pads().length) wake();
}

/** For tests and smokes: one poll at a given time, without the frame loop. */
export function pollGamepadsOnce(now = performance.now()) { poll(now); if (frame) { cancelAnimationFrame(frame); frame = 0; } }

type Actuator = { effects?: string[]; type?: string; playEffect?: (type: string, params: Record<string, number>) => Promise<unknown>; reset?: () => Promise<unknown> };

/**
 * Makes an event felt on whatever the player is holding: the active controller,
 * or — with `touch`, for a round being played on the glass — the phone itself.
 * Silently does nothing where the browser or the hardware cannot.
 */
export function haptic(kind: HapticKind, strength = 1, touch = false) {
  if (!getHaptics() || typeof navigator === 'undefined') return;
  const now = performance.now();
  if (gamepadActive && activeIndex !== null) {
    const effect = rumbleFor(kind, strength);
    const pad = effect && pads().find(candidate => candidate.index === activeIndex);
    if (!effect || !pad) return;
    if (now < rumbleUntil && effect.level < rumbleLevel) return;
    rumbleUntil = now + effect.duration; rumbleLevel = effect.level;
    const actuator = (pad as unknown as { vibrationActuator?: Actuator }).vibrationActuator;
    const params = { startDelay: 0, duration: effect.duration, weakMagnitude: effect.weak, strongMagnitude: effect.strong };
    try {
      if (actuator?.playEffect) {
        const triggers = effect.trigger > 0 && actuator.effects?.includes('trigger-rumble');
        void actuator.playEffect(triggers ? 'trigger-rumble' : 'dual-rumble', triggers ? { ...params, leftTrigger: 0, rightTrigger: effect.trigger } : params).catch(() => {});
      } else {
        // Firefox's older interface: one motor, one magnitude.
        const legacy = (pad as unknown as { hapticActuators?: { pulse?: (value: number, duration: number) => Promise<unknown> }[] }).hapticActuators?.[0];
        void legacy?.pulse?.(Math.max(effect.weak, effect.strong), effect.duration)?.catch(() => {});
      }
    } catch { /* A pad without motors. */ }
    return;
  }
  if (!touch) return;
  const pattern = buzzFor(kind, strength);
  // Android's motor needs a breath between pulses or they run together into one drone.
  if (pattern === null || now - lastBuzz < 90) return;
  lastBuzz = now;
  try { navigator.vibrate?.(pattern); } catch { /* Not allowed here. */ }
}

/** Stops a rumble in progress, for a pause or a round that ended mid-effect. */
export function stopHaptics() {
  rumbleUntil = 0; rumbleLevel = 0;
  const pad = pads().find(candidate => candidate.index === activeIndex);
  try { void (pad as unknown as { vibrationActuator?: Actuator } | undefined)?.vibrationActuator?.reset?.()?.catch(() => {}); } catch { /* Nothing to stop. */ }
}
