import { useEffect, useState } from 'react';
import { Gamepad2, Vibrate } from 'lucide-react';
import { MenuButton } from './MenuControls';
import { PAD_LEGEND } from '../game/gamepad';
import { setHaptics, useHaptics } from '../game/haptics-setting';
import { gamepadConnected, haptic } from '../lib/gamepad-input';

/** Controller status, the vibration switch and what each button does. */
export default function ControllerSettings() {
  const vibration = useHaptics();
  const [connected, setConnected] = useState(gamepadConnected);
  useEffect(() => {
    const update = () => setConnected(gamepadConnected());
    window.addEventListener('gamepadconnected', update); window.addEventListener('gamepaddisconnected', update);
    return () => { window.removeEventListener('gamepadconnected', update); window.removeEventListener('gamepaddisconnected', update); };
  }, []);
  const toggle = () => {
    setHaptics(!vibration);
    // Turning it on answers with the thing itself, on whichever device is in the hand.
    if (!vibration) haptic('damage', .5, true);
  };
  return <div className="armory-settings-group controller-settings">
    <h2>Controller and vibration</h2>
    <p>Xbox, PlayStation and Switch Pro pads work in every mode and in the menus. Vibration is the weapon kicking, hits taken, blasts and hard landings; a phone only buzzes for hits, blasts and heavy single shots.</p>
    <p className="controller-status" data-connected={connected || undefined}><Gamepad2 size={14} aria-hidden /> {connected ? 'Controller connected' : 'No controller detected · press any button on it'}</p>
    <MenuButton type="button" className="session-button fps-hints-toggle" aria-pressed={vibration} data-haptics={vibration ? 'on' : 'off'} onClick={toggle}
      title="Controller rumble and phone vibration. Needs a pad with motors, or a phone browser that can vibrate."><Vibrate size={14} /> Vibration {vibration ? 'on' : 'off'}</MenuButton>
    <dl className="controller-legend">{PAD_LEGEND.map(([control, action]) => <div key={control}><dt>{control}</dt><dd>{action}</dd></div>)}</dl>
  </div>;
}
