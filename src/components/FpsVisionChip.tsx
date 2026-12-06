import type { FpsHud } from '../game/fps-engine';
import { PALETTE_LABELS } from '../game/vision-devices';
import './fps-vision.css';

/** The device on the HUD: its kind and generation, and IFF where it reads friend from foe. */
export function visionTitle(vision: NonNullable<FpsHud['vision']>) {
  if (vision.kind === 'iff') return `IFF-${vision.generation}`;
  return `${vision.kind === 'nvg' ? `NVG GEN ${vision.generation}` : `THERMAL T${vision.generation}`}${vision.iff ? ' + IFF' : ''}`;
}
/** What the touch button says it does. */
export const visionAction = (vision: NonNullable<FpsHud['vision']>) =>
  vision.kind === 'iff' ? 'IFF goggles' : vision.kind === 'nvg' ? vision.iff ? 'Night vision with IFF' : 'Night vision' : 'Thermal';
/** What the device is doing, in a few characters: warming, recalibrating, overloaded, its palette, or on; off, or switched off by too much light. */
export function visionStatus(vision: NonNullable<FpsHud['vision']>, short = false) {
  if (!vision.on) return vision.tripped ? short ? 'AUTO' : 'AUTO-OFF · TOO BRIGHT' : 'OFF';
  if (vision.overload) return short ? 'BRT' : 'TOO BRIGHT';
  if (vision.calibrating) return short ? 'NUC' : 'NUC · CALIBRATING';
  if (vision.warm < 1) return `${short ? '' : vision.kind === 'nvg' ? 'TUBE ' : vision.kind === 'iff' ? 'IFF ' : 'CORE '}${Math.round(vision.warm * 100)}%`;
  if (vision.iffOnly) return short ? 'IFF' : 'IFF ONLY';
  return vision.palette ? PALETTE_LABELS[vision.palette] : 'ON';
}
/**
 * The worn night-vision, thermal or IFF device: what it is, and what it is doing.
 * On a touchscreen the eye button carries this instead (TouchControls), since
 * a phone's top corners are already full.
 */
export default function FpsVisionChip({ hud, touch }: { hud: FpsHud; touch: boolean }) {
  const vision = hud.vision;
  if (!vision || touch) return null;
  const kind = visionTitle(vision);
  const state = visionStatus(vision);
  const keys = vision.on && vision.palettes > 1 ? 'N · J' : 'N';
  return <div className="fps-vision-chip" data-vision={vision.kind} data-iff={vision.iff || undefined} data-on={vision.on || undefined} data-alarm={vision.overload || vision.tripped || undefined} role="status" aria-label={`${vision.name}, ${vision.on ? vision.overload ? 'on, too bright' : 'on' : vision.tripped ? 'switched itself off, too bright' : 'off'}`}>
    <i aria-hidden="true" /><span>{kind}</span><b>{state}</b>{keys && <kbd>{keys}</kbd>}
  </div>;
}
