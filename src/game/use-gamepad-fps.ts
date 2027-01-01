import { useEffect, useRef } from 'react';
import type { FpsEngine, FpsHud } from './fps-engine';
import { createTapHold, nextWeapon, PAD, PAD_LOOK_SCALE, padSprint } from './gamepad';
import { lookDelta, type StickVector } from './touch-controls';
import { onGamepadFrame, type PadClaim, type PadFrame } from '../lib/gamepad-input';

/** Buttons that are simply a key held for as long as they are. */
type Mirror = { button: number; code: string };

/**
 * Plays an FPS round from a controller.
 *
 * The sticks and triggers are analog and go straight to the engine. Every other
 * button stands in for the key that already does the job (`engine.pressKey`),
 * so holds, the callout wheel, the pickers and the map behave exactly as they
 * do on a keyboard and there is one set of rules to keep right.
 *
 * Out of a round — the start card, the pause card, the respawn map — the frame
 * is left to the menu navigator; Menu (Start) still starts and pauses.
 */
export function useGamepadFps(engine: FpsEngine | null, hud: FpsHud, arena = false) {
  const live = useRef(hud);
  live.current = hud;
  useEffect(() => {
    if (!engine) return;
    const held = new Set<string>();
    const key = (code: string, down: boolean) => {
      if (down === held.has(code)) return;
      if (down) held.add(code); else held.delete(code);
      engine.pressKey(code, down);
    };
    const tap = (code: string) => { engine.pressKey(code, true); engine.pressKey(code, false); };
    const crouch = createTapHold(.35), use = createTapHold(.28), swap = createTapHold(.28);
    let moving = false, firing = false, aiming = false, sprinting = false, interacting = '';

    const release = () => {
      for (const code of [...held]) key(code, false);
      if (moving) { engine.setMoveAxis(null); moving = false; }
      if (firing) { engine.setInput('fire', false); firing = false; }
      if (aiming) { engine.setAimHeld(false); aiming = false; }
      sprinting = false; interacting = ''; crouch.reset(); use.reset(); swap.reset();
    };

    const handler = (frame: PadFrame): PadClaim => {
      const now = live.current, { state } = frame;
      const down = (button: number) => state.held[button];
      if (now.phase === 'ready' || now.phase === 'paused') {
        release();
        if (frame.pressed(PAD.start)) engine.start();
        return null;
      }
      if (now.phase === 'deploying') {
        if (frame.pressed(PAD.a) || frame.pressed(PAD.start)) tap(frame.pressed(PAD.start) ? 'Escape' : 'Space');
        return 'all';
      }
      // A checkpoint crossing keeps the stick, so a held walk carries through the loading screen.
      if (now.phase === 'loading') {
        const stick: StickVector | null = state.move.magnitude > 0 ? { ...state.move, sprint: sprinting } : null;
        if (stick || moving) { engine.setMoveAxis(stick); moving = !!stick; }
        return null;
      }
      const dead = now.arenaSelf?.alive === false;
      if (now.phase !== 'playing' || dead || now.proxyMenu || now.pilotEnabled) {
        release();
        // The respawn map and the cargo menu are ordinary buttons; Menu still pauses under them.
        if (now.phase === 'playing' && frame.pressed(PAD.start)) engine.pause();
        return null;
      }
      if (frame.pressed(PAD.start)) { release(); tap('Escape'); return 'all'; }
      if (now.mapExpanded) {
        if (frame.pressed(PAD.b) || frame.pressed(PAD.down) || frame.pressed(PAD.back)) tap('KeyM');
      }

      // Left stick. It is only sent while it has something to say, so an idle pad never takes the keys' or a thumb's place.
      sprinting = padSprint(sprinting, frame.pressed(PAD.l3), state.move.magnitude);
      if (state.move.magnitude > 0) { engine.setMoveAxis({ ...state.move, sprint: sprinting }); moving = true; }
      else if (moving) { engine.setMoveAxis(null); moving = false; }

      if (state.look.magnitude > 0) {
        const turn = lookDelta(state.look, frame.dt, PAD_LOOK_SCALE);
        engine.padLook(turn.dx, turn.dy);
      }
      if (now.mapExpanded) return 'all';

      const wheel = !!now.calloutWheel, mounted = now.vehicle !== 'on-foot', flying = now.vehicle === 'helicopter' && now.vehicleSeat === 0;
      if (down(PAD.rt) !== firing) { firing = down(PAD.rt); engine.setInput('fire', firing); }
      if (down(PAD.lt) !== aiming) { aiming = down(PAD.lt); engine.setAimHeld(aiming); }

      const mirrors: Mirror[] = [{ button: PAD.a, code: 'Space' }];
      // With the wheel open the bumpers turn its page instead.
      if (wheel) {
        if (frame.pressed(PAD.lb)) engine.setCalloutPage(now.calloutWheel!.page - 1);
        if (frame.pressed(PAD.rb)) engine.setCalloutPage(now.calloutWheel!.page + 1);
      } else mirrors.push({ button: PAD.lb, code: 'KeyG' }, { button: PAD.rb, code: 'KeyF' });
      if (arena) mirrors.push({ button: PAD.back, code: 'Tab' }); else if (frame.pressed(PAD.back)) tap('KeyM');
      // A helicopter descends on the button that otherwise crouches.
      if (flying) mirrors.push({ button: PAD.b, code: 'ControlLeft' });
      else { key('ControlLeft', false); const press = crouch.step(down(PAD.b), frame.dt); if (press === 'tap') tap('KeyC'); else if (press === 'hold' && !mounted) tap('KeyZ'); }
      // Through a zoomable scope the D-pad is the zoom ring; otherwise up holds the callout wheel and down opens the map.
      const zoom = now.aiming && !!now.scopeZoom && !wheel && !held.has('KeyY');
      if (zoom) {
        if (frame.pressed(PAD.up)) tap('BracketRight');
        if (frame.pressed(PAD.down)) tap('BracketLeft');
      } else {
        mirrors.push({ button: PAD.up, code: 'KeyY' });
        if (frame.pressed(PAD.down)) tap('KeyM');
      }
      for (const { button, code } of mirrors) key(code, down(button));

      // X: a tap reloads, a hold is the contextual key for as long as it is held (a carrier transfer needs the hold).
      const press = use.step(down(PAD.x), frame.dt);
      if (press === 'tap') tap('KeyR');
      else if (press === 'hold') {
        // With nothing at hand to use, it looks at whatever the alert on screen is about, for as long as it is held.
        interacting = !now.interact && !now.lootPrompt && !now.npcPrompt && (now.travelPrompt.startsWith('T · ') || now.canLookAt) ? 'KeyT' : 'KeyE';
        key(interacting, true);
      } else if (press === 'release' && interacting) { key(interacting, false); interacting = ''; }

      // Y: a tap is the next gun, a hold draws the knife, which stays out until a tap puts a gun back.
      const other = swap.step(down(PAD.y), frame.dt);
      if (other === 'tap') engine.switchWeapon(now.knife ? now.weapon : nextWeapon(now.carriedWeapons, now.weapon));
      else if (other === 'hold' && !mounted) key('KeyV', true); else if (other === 'release') key('KeyV', false);
      if (frame.pressed(PAD.r3)) tap('KeyN');
      if (frame.pressed(PAD.left)) { if (now.rail) engine.toggleRail(); else tap('KeyL'); }
      if (frame.pressed(PAD.right)) tap(mounted ? 'KeyV' : now.secondSight ? 'KeyX' : 'KeyU');
      return 'all';
    };
    const remove = onGamepadFrame(handler);
    return () => { remove(); release(); };
  }, [engine, arena]);
}
