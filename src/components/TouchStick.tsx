import { useRef } from 'react';
import { ChevronsUp } from 'lucide-react';
import { getHaptics } from '../game/haptics-setting';
import { NEUTRAL_STICK, STICK_RADIUS, stickOffset, stickSprints, stickVector, zoneSprints, type StickVector } from '../game/touch-controls';

/**
 * One floating thumb stick. The base is planted wherever the thumb lands inside
 * the zone, so the stick finds the player rather than the other way round, and
 * the pointer is captured so a thumb that slides out of the zone mid-turn keeps
 * steering instead of dropping the input.
 *
 * The thumb is moved by writing transforms straight onto the node. React state
 * here would re-render the whole control layer on every touchmove — sixty times
 * a second, over a scene that is already asking for every frame it can get.
 *
 * With `sprintZone` the run is not at the rim but in a marked circle above the
 * base (see `SPRINT_ZONE`), and the stick says outright whether it is running.
 */
export default function TouchStick({ kind, label, disabled = false, sprintZone = false, onChange }: {
  kind: 'move' | 'look';
  label: string;
  disabled?: boolean;
  sprintZone?: boolean;
  onChange: (stick: StickVector) => void;
}) {
  const zone = useRef<HTMLDivElement>(null), base = useRef<HTMLDivElement>(null), thumb = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const zoneRun = useRef(false);

  const read = (event: React.PointerEvent<HTMLDivElement>): StickVector => {
    const origin = pointer.current!, stick = stickVector(origin.x, origin.y, event.clientX, event.clientY);
    if (kind !== 'move' || !sprintZone) return stick;
    const ran = zoneRun.current;
    zoneRun.current = stick.magnitude > 0 && zoneSprints(event.clientX - origin.x, origin.y - event.clientY, ran);
    if (zoneRun.current && !ran && getHaptics()) { try { navigator.vibrate?.(8); } catch { /* Not allowed here. */ } }
    return stick.magnitude > 0 ? { ...stick, sprint: zoneRun.current } : stick;
  };

  const draw = (stick: StickVector) => {
    const offset = stickOffset(stick);
    if (thumb.current) thumb.current.style.transform = `translate3d(${offset.x}px, ${offset.y}px, 0)`;
    const running = zone.current?.getAttribute('data-sprint') === 'true';
    zone.current?.setAttribute('data-sprint', String(kind === 'move' && (sprintZone ? stick.sprint === true : stickSprints(stick.magnitude, running))));
  };
  const release = (event: React.PointerEvent<HTMLDivElement>) => {
    if (pointer.current?.id !== event.pointerId) return;
    pointer.current = null; zoneRun.current = false;
    zone.current?.setAttribute('data-active', 'false');
    draw(NEUTRAL_STICK); onChange(NEUTRAL_STICK);
  };
  return <div
    ref={zone}
    className="touch-stick"
    data-touch-stick={kind}
    data-active="false"
    data-sprint="false"
    data-sprint-zone={kind === 'move' && sprintZone || undefined}
    data-disabled={disabled || undefined}
    // The buttons below the scene carry the same commands for assistive tech;
    // a bare drag surface has nothing useful to announce.
    aria-hidden="true"
    onPointerDown={event => {
      if (disabled || pointer.current) return;
      event.preventDefault();
      const rect = event.currentTarget.getBoundingClientRect();
      // Keep the planted base far enough inside the zone for the ring to be drawn whole.
      const inset = (value: number, size: number) => size <= (STICK_RADIUS + 8) * 2 ? size / 2 : Math.max(STICK_RADIUS + 8, Math.min(size - STICK_RADIUS - 8, value));
      const x = inset(event.clientX - rect.left, rect.width), y = inset(event.clientY - rect.top, rect.height);
      event.currentTarget.setPointerCapture(event.pointerId);
      pointer.current = { id: event.pointerId, x: rect.left + x, y: rect.top + y };
      if (base.current) { base.current.style.left = `${x}px`; base.current.style.top = `${y}px`; }
      event.currentTarget.setAttribute('data-active', 'true');
      // A touch that landed outside the clamped base already counts as deflection.
      const stick = read(event);
      draw(stick); onChange(stick);
    }}
    onPointerMove={event => {
      if (pointer.current?.id !== event.pointerId) return;
      const stick = read(event);
      draw(stick); onChange(stick);
    }}
    onPointerUp={release}
    onPointerCancel={release}
    onLostPointerCapture={release}
  >
    <div className="touch-stick-base" ref={base}><i />{kind === 'move' && sprintZone && <b className="touch-stick-sprint"><ChevronsUp size={20} /></b>}<div className="touch-stick-thumb" ref={thumb} /></div>
    <span className="touch-stick-label">{label}</span>
  </div>;
}
