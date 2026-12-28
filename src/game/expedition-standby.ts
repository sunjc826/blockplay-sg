import { createStepRunner, type Steps } from './district-standby';
import { fpsEngineSteps, type FpsEngine, type FpsEngineOptions, type FpsHud } from './fps-engine';
import type { VehicleState } from './vehicle-rules';
import { WORLD_GATEWAYS, type WorldGateway, type WorldZoneId, type ZonePosition } from './world-zones';

/**
 * How near a border, in metres, its far side starts being built, and how far off it is let go again. Far enough that a
 * player who sprints or drives for it from the start of a range (218 to 281 m off, but for Toa Payoh's) does not get there
 * first: from 160 m they did.
 */
export const STANDBY_FROM = 320, STANDBY_UNTIL = 380;
/** How much nearer, in metres, another border has to be before its district is built in place of the one waiting. */
const NEARER = 40;
/** Seconds after a crossing before the way back is built: the player has just arrived, and most walk on. */
const SETTLE = 3;
/** Seconds from the border, at the pace the player is closing on it, by which it must have been begun. */
const HEAD_START = 15;
/**
 * Milliseconds of each frame given to it: a fifth of the frame, whatever the screen's rate, while there is time; half
 * of it when the player is `seconds` from the border and coming; most when nothing is moving. `frame` is how long a
 * frame lasts, in milliseconds.
 */
export const standbyBudget = (seconds: number, playing: boolean, frame = 1000 / 60) => !playing ? 14
  : seconds < 4 ? Math.min(9, Math.max(3, frame * .54)) : seconds < 12 ? Math.min(4, Math.max(2, frame * .24)) : Math.min(3.5, Math.max(1.2, frame * .2));

/** Milliseconds of work at a time when nothing but the loading screen is to be drawn. */
const FINISHING = 40;

/** How long until a player reaches the border at the pace they are closing on it; Infinity when they are not. */
export function createApproach() {
  let seen: { metres: number; at: number; gateway: WorldGateway } | null = null, seconds = Infinity;
  return (gateway: WorldGateway, metres: number, now: number) => {
    if (!seen || seen.gateway !== gateway) { seen = { metres, at: now, gateway }; seconds = Infinity; }
    else if (now - seen.at >= 400) { const speed = (seen.metres - metres) / (now - seen.at) * 1000; seconds = speed > .5 ? metres / speed : Infinity; seen = { metres, at: now, gateway }; }
    return seconds;
  };
}
/** How long this screen's frames last: the shortest of the last while, so that a slow frame does not earn more work. */
export function createFramePace() {
  const recent: number[] = []; let last = -Infinity;
  return (now: number) => {
    const took = now - last; last = now;
    if (took > 2 && took < 200) { recent.push(took); if (recent.length > 30) recent.shift(); }
    return recent.length ? [...recent].sort((a, b) => a - b)[recent.length >> 2] : 1000 / 60;
  };
}

/**
 * Whether this device is asked to hold two districts at once. A phone or tablet is not: its browser closes a page
 * that takes too much memory, which is worse than a wait at the border.
 */
export function standbySuits(device: { coarse: boolean; memory?: number } = {
  coarse: globalThis.matchMedia?.('(pointer: coarse)').matches ?? false, memory: (globalThis.navigator as { deviceMemory?: number } | undefined)?.deviceMemory,
}) { return !device.coarse && (device.memory ?? 8) >= 8; }

const away = (gateway: WorldGateway, at: ZonePosition) => Math.hypot(gateway.position.x - at.x, gateway.position.z - at.z);
/** The border that can be walked through, nearest to a player in a district. */
export function nearestBorder(zone: WorldZoneId, at: ZonePosition) {
  let nearest: { gateway: WorldGateway; metres: number } | null = null;
  for (const gateway of WORLD_GATEWAYS) if (gateway.from === zone && gateway.border) { const metres = away(gateway, at); if (!nearest || metres < nearest.metres) nearest = { gateway, metres }; }
  return nearest;
}
export interface StandbyHost<Kit> {
  /** What the player wears now: another object once it has changed. */
  kit(): Kit;
  /** The steps that put it on a waiting engine built with something else. */
  dress(engine: FpsEngine, kit: Kit): Steps;
  /** The engine to build for a district, as it would be entered there. */
  options(gateway: WorldGateway): { host: HTMLDivElement; onHud: (hud: FpsHud) => void; options: FpsEngineOptions };
}
/** Keeps the district beyond the nearest border built and waiting while its border is near, in the open world and in training. */
export function createExpeditionStandby<Kit>(host: StandbyHost<Kit>) {
  type Waiting = { gateway: WorldGateway; runner: ReturnType<typeof createStepRunner>; engine: FpsEngine | null; kit: Kit; dropped: boolean; failed: boolean };
  let current: Waiting | null = null, resting = 0, crossedAt = -Infinity;
  const approach = createApproach(), pace = createFramePace();
  /** Districts no longer waited for, being put away a little at a time. */
  const retired: Steps[] = [];
  function drop() {
    const old = current; current = null; if (!old) return;
    old.dropped = true; old.runner.stop(); if (old.engine) retired.push(old.engine.putAway());
  }
  function begin(gateway: WorldGateway) {
    const runner = createStepRunner(), waiting: Waiting = { gateway, runner, engine: null, kit: host.kit(), dropped: false, failed: false }, made = host.options(gateway);
    current = waiting;
    performance.mark('blockplay-standby:start');
    runner.run(fpsEngineSteps(made.host, made.onHud, made.options, { run: steps => runner.run(steps), onReady: () => performance.mark('blockplay-standby:ready') }))
      .then(engine => { if (waiting.dropped) retired.push(engine.putAway()); else waiting.engine = engine; })
      // The border then loads as it always did.
      .catch(error => { console.warn('The next district could not be built ahead.', error); waiting.failed = true; });
  }
  return {
    /**
     * Once a frame, before it is drawn. `loaded`: the district being played in is up, whether or not it has been set off into.
     * `arriving`: the view is coming down to the player. Everything on the screen moves then, so nothing is built until it lands.
     */
    frame(zone: WorldZoneId, at: ZonePosition, playing: boolean, loaded = playing, arriving = false) {
      const now = performance.now(), interval = pace(now), near = nearestBorder(zone, at), waited = current && current.gateway.from === zone ? away(current.gateway, at) : Infinity;
      if (current && (!near || waited > STANDBY_UNTIL || current.gateway !== near.gateway && near.metres < waited - NEARER)) drop();
      if (retired.length) { const start = performance.now(); while (retired.length && performance.now() - start < 4) if (retired[0].next().done) retired.shift(); return; }
      if (!near) return;
      const seconds = approach(near.gateway, near.metres, now);
      // A vehicle covers the last stretch faster than a district is built, so it is begun from further off.
      if (!current && near.metres > STANDBY_FROM && !(seconds < HEAD_START && near.metres < STANDBY_UNTIL)) return;
      if (!current && loaded && (now - crossedAt > SETTLE * 1000 || seconds < HEAD_START)) begin(near.gateway);
      const waiting = current, kit = host.kit();
      if (waiting?.engine?.waiting && waiting.kit !== kit) {
        waiting.kit = kit;
        // Left undone, it is put on at the border.
        waiting.runner.run(host.dress(waiting.engine, kit)).catch(error => console.warn('A waiting district could not take on new equipment.', error));
      }
      if (!current || arriving) return;
      const budget = standbyBudget(seconds, playing, interval);
      // A step that could not be cut short held up the last frame: the next two are the player's own.
      if (resting > 0 && playing && seconds > 4) { resting--; return; }
      // Never hurried here, not even behind a still screen. More time is given there, but the driver is waited for all the same:
      // what is sent to it faster than it works is still waiting when the player sets off, and their first frames wait behind it.
      // What is not done by the border is done there, behind the loading screen.
      current.runner.tick(budget);
      if (performance.now() - now > budget + 8) resting = 2;
    },
    /**
     * For a player at the border before the district beyond it is ready: does what is left of it at once, behind the
     * loading screen, in place of beginning again. Settles when there is an engine to `take`, or none to be had; null when
     * nothing was under way.
     */
    finish(zone: WorldZoneId): Promise<void> | null {
      const waiting = current; if (!waiting || waiting.gateway.to !== zone || waiting.failed || waiting.engine?.waiting) return null;
      return new Promise(resolve => {
        const go = () => {
          if (current !== waiting || waiting.failed || waiting.engine?.waiting) { resolve(); return; }
          waiting.runner.tick(FINISHING, true); setTimeout(go);
        };
        // One frame first, for the loading screen to be seen.
        setTimeout(go, 30);
      });
    },
    /** The waiting engine for a crossing, now the caller's, or null when there is none ready. */
    take(zone: WorldZoneId): FpsEngine | null {
      const waiting = current;
      if (waiting?.engine?.waiting && waiting.gateway.to === zone) { current = null; crossedAt = performance.now(); return waiting.engine; }
      drop(); return null;
    },
    ready: (zone: WorldZoneId) => !!current?.engine?.waiting && current.gateway.to === zone,
    /** Whether a vehicle would arrive clear in the district waiting there, or undefined when none is. */
    arrivalClear: (zone: WorldZoneId, state: VehicleState) => current?.engine?.waiting && current.gateway.to === zone ? current.engine.arrivalClear(state) : undefined,
    longest: () => current?.runner.longest ?? [],
    drop,
    /** The game is being left: everything goes now. */
    dispose() { drop(); for (const steps of retired.splice(0)) while (!steps.next().done); },
  };
}
export type ExpeditionStandby<Kit> = ReturnType<typeof createExpeditionStandby<Kit>>;
