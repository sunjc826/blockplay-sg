import { createStepRunner, type Steps } from './district-standby';
import { fpsEngineSteps, type FpsEngine, type FpsEngineOptions, type FpsHud } from './fps-engine';
import type { VehicleState } from './vehicle-rules';
import { WORLD_GATEWAYS, type WorldGateway, type WorldZoneId, type ZonePosition } from './world-zones';

/** How near a border, in metres, its far side starts being built, and how far off it is let go again. */
export const STANDBY_FROM = 160, STANDBY_UNTIL = 220;
/** How much nearer, in metres, another border has to be before its district is built in place of the one waiting. */
const NEARER = 40;
/** Milliseconds of each frame given to it: little while there is time, more when the border is close, most when nothing is moving. */
export const standbyBudget = (metres: number, playing: boolean) => !playing ? 14 : metres < 25 ? 9 : 4;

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
  let current: Waiting | null = null;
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
    /** Once a frame, before it is drawn. */
    frame(zone: WorldZoneId, at: ZonePosition, playing: boolean) {
      const near = nearestBorder(zone, at), waited = current && current.gateway.from === zone ? away(current.gateway, at) : Infinity;
      if (current && (!near || waited > STANDBY_UNTIL || current.gateway !== near.gateway && near.metres < waited - NEARER)) drop();
      if (retired.length) { const start = performance.now(); while (retired.length && performance.now() - start < 4) if (retired[0].next().done) retired.shift(); return; }
      if (!near || !current && near.metres > STANDBY_FROM) return;
      if (!current && playing) begin(near.gateway);
      const waiting = current, kit = host.kit();
      if (waiting?.engine?.waiting && waiting.kit !== kit) {
        waiting.kit = kit;
        // Left undone, it is put on at the border.
        waiting.runner.run(host.dress(waiting.engine, kit)).catch(error => console.warn('A waiting district could not take on new equipment.', error));
      }
      current?.runner.tick(standbyBudget(near.metres, playing));
    },
    /** The waiting engine for a crossing, now the caller's, or null when there is none ready. */
    take(zone: WorldZoneId): FpsEngine | null {
      const waiting = current;
      if (waiting?.engine?.waiting && waiting.gateway.to === zone) { current = null; return waiting.engine; }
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
