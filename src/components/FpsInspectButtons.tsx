import { Rotate3d } from 'lucide-react';
import type { ReactNode } from 'react';
import type { FpsHud } from '../game/fps-engine';
import { FPS_WEAPONS } from '../game/fps-rules';
import { canInspect, lookFor, type InspectLook } from '../game/weapon-inspect';
import { tapProps } from './touch-tap';

const line = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;
/** A curved magazine with the rounds showing down its back. */
const Magazine = () => <svg {...line}><path d="M7 3h8c0 6 1 11.500 4 17l-8 2C8 16 7 10 7 3Z" /><path d="M11 7.500h.01M11.500 12h.01M13 16.500h.01" strokeWidth={2.8} /></svg>;
/** A round lying in the open port. */
const Chamber = () => <svg {...line}><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M6 9h7c2.500 0 4 1.200 5 3-1 1.800-2.500 3-5 3H6ZM9 9v6" /></svg>;
const LOOKS: readonly { look: InspectLook; label: string; icon: ReactNode }[] = [
  { look: 'over', label: 'Inspect weapon', icon: <Rotate3d size={18} /> },
  { look: 'magazine', label: 'Check magazine', icon: <Magazine /> },
  { look: 'chamber', label: 'Check chamber', icon: <Chamber /> },
];

/** A thumb's K, Shift + K and Alt + K, under the ammunition. A second tap puts the gun back. */
export default function FpsInspectButtons({ hud, disabled, onInspect }: { hud: FpsHud; disabled: boolean; onInspect: (look: InspectLook) => void }) {
  const id = FPS_WEAPONS[hud.weapon].id;
  return <div className="fps-inspect-row" role="group" aria-label="Look at the weapon">
    {LOOKS.filter(({ look }) => canInspect(id, look) && lookFor(id, look) === look).map(({ look, label, icon }) => {
      const on = hud.inspecting && (hud.inspectLook ?? 'over') === look;
      return <button key={look} type="button" className="fps-inspect-button" data-inspect-look={look} aria-label={on ? 'Stop inspecting' : label} title={label} aria-pressed={on}
        disabled={disabled || look === 'magazine' && !!hud.magazineOut} {...tapProps(() => onInspect(look))}>{icon}</button>;
    })}
  </div>;
}
