import { useRef } from 'react';
import type { FpsHud } from '../game/fps-engine';
import { useViewFrame } from './view-frame';

/** Where the vehicle's gun would hit. The aim is worked out twenty times a second; the mark glides between. */
export default function FpsVehicleReticle({ hud }: { hud: FpsHud }) {
  const mark = useRef<HTMLDivElement>(null), at = useRef<{ x: number; y: number } | null>(null);
  useViewFrame(hud.view, ({ dt, vehicleAim }) => {
    if (!mark.current) return;
    const k = 1 - Math.exp(-dt / .04), from = at.current ?? vehicleAim;
    at.current = { x: from.x + (vehicleAim.x - from.x) * k, y: from.y + (vehicleAim.y - from.y) * k };
    mark.current.style.left = `${at.current.x.toFixed(3)}%`; mark.current.style.top = `${at.current.y.toFixed(3)}%`;
  });
  return <div ref={mark} className="fps-vehicle-reticle" aria-label="Vehicle gun impact point" style={hud.view ? undefined : { left: `${hud.vehicleAimX}%`, top: `${hud.vehicleAimY}%` }}>⊕</div>;
}
