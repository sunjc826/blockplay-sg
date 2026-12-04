/**
 * Aim assist for the thumb, and only for the thumb.
 *
 * A drag across glass cannot make the half-degree corrections a mouse can, so a
 * phone shooter without help loses most fights to the input rather than to the
 * other player. The help here is firm enough to feel, and it has one rule that
 * keeps recoil meaningful: **it only bends the thumb's own movement.** With the
 * thumb still, the assist does nothing at all, so a burst climbs off a target
 * exactly as far as it would without it and still has to be pulled back down.
 *
 * Inside a small cone around a visible target the thumb's travel is reshaped:
 *
 * - **Slowdown.** Movement carrying the sights *away* from the target, or
 *   across it, is damped. A thumb that overshoots, or wobbles while holding a
 *   torso, stays nearer to it. This is also the only part that touches a burst:
 *   pulling down *past* the target is resisted a little, which is the
 *   over-correction a thumb makes, not the climb itself.
 * - **Pull.** Movement *towards* the target is lengthened slightly, never past
 *   the target, so a flick lands closer. It is switched off while the trigger is
 *   held: dragging the sights back down against a climb is entirely the
 *   player's work, which is what the recoil model is asking of them.
 *
 * - **Tracking.** While a thumb is on the look surface or the fire button, the
 *   sights follow part of the target's own movement across the screen — its
 *   strafing, or the player's. It follows the target's *bearing*, which the
 *   player's own aim does not change, so recoil climb is never cancelled: the
 *   sights still rise off a strafing target and have to be pulled down onto it.
 *   This is the part a thumb actually feels; the other two only reshape a drag.
 *
 * All three are at full strength anywhere on the figure itself and fade to
 * nothing at the cone's edge, so there is no ledge to feel, and the cone scales
 * with the target's size on screen — a distant figure gets a narrow cone rather
 * than a free hit.
 *
 * All angles are radians in screen space: x is right, y is up.
 */
export interface AssistContact {
  /** Angle from the aim to the target, positive left (the engine's yaw sense). */
  yawError: number;
  /** Angle from the aim to the target, positive up. */
  pitchError: number;
  /** Half-width the target subtends, so near figures get a wider cone. */
  angularRadius: number;
  /**
   * Which way the figure runs past this place, as a unit step of (yawError,
   * pitchError), where the place is part-way along its line rather than at an
   * end. Travel along it is the thumb's own; see `nearestOnFigure`.
   */
  axis?: { yaw: number; pitch: number };
}

/** How many of the target's own radii the cone reaches out to. */
export const ASSIST_CONE_RADII = 4;
/** The cone never shrinks below this, so a distant figure is still helped a little. */
export const ASSIST_CONE_MIN = 0.04; // ~2.3°
/** Nor grows past this, so a figure at arm's length does not grab the whole screen. */
export const ASSIST_CONE_MAX = 0.15; // ~8.6°
/** Share of away-and-across travel removed at the centre of the cone. */
export const ASSIST_SLOWDOWN = 0.6;
/** Share of towards travel added at the centre of the cone, off the trigger only. */
export const ASSIST_PULL = 0.5;
/** Share of the target's bearing change the sights follow at the centre of the cone. */
export const ASSIST_TRACK = 0.85;
/**
 * A bearing turning faster than this (radians a second) is a respawn, a teleport
 * or a new aim point, not movement. A rate, not a per-frame step: a phone at
 * 30 fps sees twice the step of one at 60 from the same strafe.
 */
export const ASSIST_TRACK_RATE = 2.4;
/** Past this the assist ignores a target outright. */
export const ASSIST_RANGE = 90;

/**
 * A figure is a line, not a point: given where its aim points sit relative to
 * the sights, in order along the body (head, chest, hips), this is the nearest
 * place on the line through them. Moving the sights up or down the body then
 * leads neither towards nor away from the target, so a thumb that walks from
 * the chest to the head is not slowed on the way, and nothing draws a head shot
 * back to the chest. Only drifting off the figure sideways is resisted.
 */
export function nearestOnFigure<T extends AssistContact>(points: readonly T[]): T | null {
  if (!points.length) return null;
  let best = points[0], bestError = Math.hypot(best.yawError, best.pitchError);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b.yawError - a.yawError, dy = b.pitchError - a.pitchError, length = dx * dx + dy * dy;
    const t = length > 1e-12 ? Math.max(0, Math.min(1, -(a.yawError * dx + a.pitchError * dy) / length)) : 1;
    const yawError = a.yawError + dx * t, pitchError = a.pitchError + dy * t, error = Math.hypot(yawError, pitchError);
    if (error < bestError) {
      const span = Math.sqrt(length), axis = t > 0 && t < 1 ? { yaw: dx / span, pitch: dy / span } : undefined;
      bestError = error; best = { ...(t < .5 ? a : b), yawError, pitchError, angularRadius: a.angularRadius + (b.angularRadius - a.angularRadius) * t, axis };
    }
  }
  return best;
}

export const assistCone = (angularRadius: number) =>
  Math.max(ASSIST_CONE_MIN, Math.min(ASSIST_CONE_MAX, (Number.isFinite(angularRadius) ? angularRadius : 0) * ASSIST_CONE_RADII));

/** 1 anywhere on the target itself, 0 at the cone's edge and beyond, eased so the edge has no step. */
export function assistStrength(contact: AssistContact | null | undefined) {
  if (!contact) return 0;
  const error = Math.hypot(contact.yawError, contact.pitchError);
  if (!Number.isFinite(error)) return 0;
  const cone = assistCone(contact.angularRadius);
  const body = Math.min(Number.isFinite(contact.angularRadius) ? Math.max(0, contact.angularRadius) : 0, cone / 2);
  const t = Math.max(0, Math.min(1, (cone - error) / (cone - body)));
  return t * t * (3 - 2 * t);
}

/**
 * The thumb's look travel after the assist, both in the engine's yaw/pitch
 * radians. `pitch` is the current pitch, because a step of yaw sweeps less of
 * the screen the further the sights are tilted from the horizon.
 */
export function assistLook(dYaw: number, dPitch: number, pitch: number, contact: AssistContact | null | undefined, firing: boolean) {
  const strength = assistStrength(contact);
  if (!contact || strength === 0 || !Number.isFinite(dYaw) || !Number.isFinite(dPitch)) return { yaw: dYaw, pitch: dPitch };
  // Into screen space. The look limit stops short of the poles, so this cosine never reaches zero.
  const cos = Math.max(0.2, Math.cos(pitch));
  let x = -dYaw * cos, y = dPitch;
  // Travel along the body is set aside and handed back untouched.
  const ax = contact.axis ? -contact.axis.yaw : 0, ay = contact.axis ? contact.axis.pitch : 0, axial = x * ax + y * ay;
  x -= axial * ax; y -= axial * ay;
  const ex = -contact.yawError, ey = contact.pitchError, error = Math.hypot(ex, ey);
  let nx: number, ny: number;
  if (error < 1e-6) {
    // Dead on: every direction leads off the target.
    nx = x * (1 - ASSIST_SLOWDOWN * strength); ny = y * (1 - ASSIST_SLOWDOWN * strength);
  } else {
    const ux = ex / error, uy = ey / error;
    const along = x * ux + y * uy, acrossX = x - along * ux, acrossY = y - along * uy;
    const damp = 1 - ASSIST_SLOWDOWN * strength;
    // Never carry the sights past the target on the assist's account.
    const toward = along > 0
      ? along + (firing ? 0 : Math.min(along * ASSIST_PULL * strength, Math.max(0, error - along)))
      : along * damp;
    nx = ux * toward + acrossX * damp; ny = uy * toward + acrossY * damp;
  }
  return { yaw: -nx / cos - axial * ax / cos, pitch: ny + axial * ay };
}

/** Yaw difference wrapped into (-π, π]. */
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/**
 * How far to turn the sights after the target's bearing moved from `before` to
 * `after` (world yaw/pitch from the eye to the target, so the player's own aim
 * and recoil play no part). `contact` is where the target sits relative to the
 * aim now, which sets the strength, and `dt` the seconds between the two bearings.
 */
export function assistTrack(before: { yaw: number; pitch: number }, after: { yaw: number; pitch: number }, contact: AssistContact | null | undefined, dt = 1 / 60) {
  const strength = assistStrength(contact);
  const dYaw = wrap(after.yaw - before.yaw), dPitch = after.pitch - before.pitch;
  if (strength === 0 || !Number.isFinite(dYaw) || !Number.isFinite(dPitch) || Math.hypot(dYaw, dPitch) > ASSIST_TRACK_RATE * Math.max(1 / 240, Math.min(.1, Number.isFinite(dt) ? dt : 0))) return { yaw: 0, pitch: 0 };
  return { yaw: dYaw * ASSIST_TRACK * strength, pitch: dPitch * ASSIST_TRACK * strength };
}
