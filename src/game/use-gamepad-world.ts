import { useEffect, type MutableRefObject } from 'react';
import { PAD, PAD_LOOK_SCALE, padSprint } from './gamepad';
import type { StickVector } from './touch-controls';
import { onGamepadFrame } from '../lib/gamepad-input';

/**
 * A controller in the walk/drive districts: the sticks are the two thumb
 * sticks the touch layer already feeds, the right trigger (or A, driving) is
 * the brake and a click of the left stick runs. The D-pad is left to the menu
 * navigator, so the toolbar under the scene stays reachable.
 */
export function useGamepadWorld(move: MutableRefObject<StickVector | null>, look: MutableRefObject<StickVector | null>, keys: MutableRefObject<Set<string>>, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    let moving = false, looking = false, braking = false, sprinting = false;
    const release = () => {
      if (moving) move.current = null;
      if (looking) look.current = null;
      if (braking) keys.current.delete(' ');
      moving = looking = braking = sprinting = false;
    };
    const remove = onGamepadFrame(({ state, pressed }) => {
      sprinting = padSprint(sprinting, pressed(PAD.l3), state.move.magnitude);
      // Only written while the pad has something to say, so an idle pad never clears a thumb's stick.
      if (state.move.magnitude > 0) { move.current = { ...state.move, sprint: sprinting }; moving = true; }
      else if (moving) { move.current = null; moving = false; }
      if (state.look.magnitude > 0) { look.current = { ...state.look, x: state.look.x * PAD_LOOK_SCALE, y: state.look.y * PAD_LOOK_SCALE }; looking = true; }
      else if (looking) { look.current = null; looking = false; }
      const brake = state.held[PAD.rt];
      if (brake !== braking) { braking = brake; if (brake) keys.current.add(' '); else keys.current.delete(' '); }
      return 'sticks';
    });
    return () => { remove(); release(); };
  }, [move, look, keys, enabled]);
}
