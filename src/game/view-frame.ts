import type { ObjectiveHint } from './objective-beacons';

/**
 * The HUD is sent ten times a second, which is right for words and numbers and far too seldom for anything that has to
 * stay with the view: a sign over a place in the world steps along behind the picture, and it makes people feel sick.
 * So the engine also hands out where the view is on every frame it draws, and whatever follows the view moves its own
 * elements by that. The HUD still says what there is to show; only the place comes from here.
 */
export interface ViewFrame {
  /** Seconds since the last one. */
  dt: number;
  /** The picture's size in CSS pixels. */
  width: number; height: number;
  yaw: number;
  /** Where a place in the world falls on the screen now, `above` metres over it. */
  sign(at: { x: number; y: number; z: number }, above: number): Omit<ObjectiveHint, 'id' | 'name'>;
  /** How far the crosshair is open, and how far the gun is up to the eye. */
  spread: number; aim: number;
  /** Where the vehicle's gun would hit, in percent of the screen. */
  vehicleAim: { x: number; y: number; visible: boolean };
  /** Radians, as the helicopter's instruments read them. */
  flight: { heading: number; pitch: number };
  grenades: readonly { serial: number; angle: number }[];
}
export interface ViewFeed { last(): ViewFrame | null; subscribe(listener: (frame: ViewFrame) => void): () => void }

export function createViewFeed() {
  const listeners = new Set<(frame: ViewFrame) => void>(); let last: ViewFrame | null = null;
  return {
    last: () => last,
    subscribe(listener: (frame: ViewFrame) => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    /** Nobody listening costs nothing: the frame is only made for somebody. */
    send(make: () => ViewFrame) { if (!listeners.size) { last = null; return; } last = make(); for (const listener of listeners) listener(last); },
  };
}

/** Seconds a sign takes to cover most of a jump, and the distance in metres beyond which a thing has moved house rather than walked. */
export const SIGN_EASE = { jump: .07, shift: .09, travel: .1, far: 6 } as const;
const share = (dt: number, over: number) => 1 - Math.exp(-Math.max(0, dt) / over);

interface Moving { at: { x: number; y: number; z: number }; edge: boolean; x: number; y: number; offX: number; offY: number; shift: number }
/**
 * Keeps signs exactly on their places as the view turns, and eases only what would otherwise jump: a sign going to or
 * coming from the edge of the screen, one moved down out of another's way, and a thing somebody is carrying, whose place
 * arrives a few times a second.
 */
export function createSignMotion() {
  const moving = new Map<string, Moving>();
  return {
    /** Where the thing itself is taken to be. */
    follow(id: string, at: { x: number; y: number; z: number }, dt: number) {
      const m = moving.get(id); if (!m) return at;
      const k = Math.hypot(at.x - m.at.x, at.y - m.at.y, at.z - m.at.z) > SIGN_EASE.far ? 1 : share(dt, SIGN_EASE.travel);
      return m.at = { x: m.at.x + (at.x - m.at.x) * k, y: m.at.y + (at.y - m.at.y) * k, z: m.at.z + (at.z - m.at.z) * k };
    },
    /** Where its sign goes: `raw` is its own place on the screen, `shift` how far down it has been moved to be read. */
    place(id: string, at: { x: number; y: number; z: number }, raw: { x: number; y: number; edge: boolean }, shift: number, dt: number) {
      let m = moving.get(id);
      if (!m) moving.set(id, m = { at, edge: raw.edge, x: raw.x, y: raw.y + shift, offX: 0, offY: 0, shift });
      if (m.edge !== raw.edge) { m.offX = m.x - raw.x; m.offY = m.y - m.shift - raw.y; m.edge = raw.edge; }
      const left = 1 - share(dt, SIGN_EASE.jump);
      m.offX *= left; m.offY *= left; m.shift += (shift - m.shift) * share(dt, SIGN_EASE.shift);
      m.x = raw.x + m.offX; m.y = raw.y + m.offY + m.shift;
      return { x: m.x, y: m.y };
    },
    keep(ids: ReadonlySet<string>) { for (const id of moving.keys()) if (!ids.has(id)) moving.delete(id); },
  };
}
