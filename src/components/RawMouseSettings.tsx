import { MenuButton } from './MenuControls';
import { setRawMouse, useRawMouse } from '../game/raw-mouse-setting';

const CHOICES = [
  { on: false, name: 'Off · Default', description: 'The mouse follows your system’s pointer speed and acceleration' },
  { on: true, name: 'On', description: 'The mouse’s own movement, skipping both' },
] as const;

/** Settings › Advanced: takes the mouse's own movement, which the browser never has to re-centre. */
export default function RawMouseSettings() {
  const raw = useRawMouse();
  return <div className="armory-settings-group raw-mouse-settings">
    <h2>Raw mouse input</h2>
    <p>Try this if your view sometimes turns suddenly by itself, which can happen in Chrome on Windows. Aim may feel faster or slower than before. Applies the next time you enter or resume play. A browser without it plays as usual. Saved on this device.</p>
    <div role="group" aria-label="Raw mouse input">{CHOICES.map(choice =>
      <MenuButton variant="choice" key={choice.name} data-raw-mouse={choice.on ? 'on' : 'off'} aria-pressed={raw === choice.on} onClick={() => setRawMouse(choice.on)}><span><strong>{choice.name}</strong><small>{choice.description}</small></span></MenuButton>)}
    </div>
  </div>;
}
