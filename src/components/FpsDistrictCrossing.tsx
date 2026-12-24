import type { FpsHud } from '../game/fps-engine';
import { getWorldZone } from '../game/world-zones';
import './fps-district-crossing.css';

/** The two districts whose one walkable border is the boardwalk; every other is a road. */
const BOARDWALK = [getWorldZone('harbourfront').name, getWorldZone('sentosa').name];

export default function FpsDistrictCrossing({ name, phase }: { name: string; phase: FpsHud['phase'] }) {
  if (phase !== 'loading' && phase !== 'playing') return null;
  return <div className={`fps-district-crossing${phase === 'playing' ? ' has-arrived' : ''}`} role="status" aria-live="polite">
    <span>{BOARDWALK.includes(name) ? 'SENTOSA BOARDWALK' : 'ENTERING'}</span><strong>{phase === 'loading' ? `Crossing to ${name}…` : name}</strong>
  </div>;
}
