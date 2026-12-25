import { useRef } from 'react';
import { compassBearing, compassTicks } from '../game/compass';
import type { ViewFeed } from '../game/view-frame';
import { useViewFrame } from './view-frame';
import './fps-heading.css';

const SPAN = 60, WIDTH = 240;

/** A strip of the horizon's bearings under the top bar, read at its centre mark. It replaces the fixed setting line. The ticks are laid out for the HUD's bearing and slid to the view's on every frame. */
export default function FpsHeading({ yaw, view }: { yaw: number; view?: ViewFeed | null }) {
  const bearing = compassBearing(yaw), ticks = useRef<HTMLDivElement>(null);
  useViewFrame(view, frame => {
    if (!ticks.current) return;
    const turned = ((-frame.yaw * 180 / Math.PI - bearing) % 360 + 540) % 360 - 180;
    ticks.current.style.transform = `translateX(${(-turned / SPAN / 2 * WIDTH).toFixed(2)}px)`;
  });
  return <div className="fps-compass fps-heading" role="img" aria-label={`Heading ${bearing} degrees`} data-bearing={bearing}>
    <div className="fps-heading-strip" aria-hidden="true"><div ref={ticks}>
      {compassTicks(bearing, SPAN).map(tick => <span key={tick.bearing} data-point={tick.label || undefined}
        style={{ left: `${(tick.offset / SPAN / 2 + .5) * WIDTH}px`, opacity: Math.max(0, 1 - (Math.abs(tick.offset) / SPAN) ** 2) }}>{tick.label}</span>)}
    </div></div>
    <b aria-hidden="true">{String(bearing).padStart(3, '0')}°</b>
  </div>;
}
