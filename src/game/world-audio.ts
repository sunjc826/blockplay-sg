import { effectsOutput } from '../lib/effects-volume';
import worldManifest from '../audio/world/manifest.json';
import { isDragonBoat } from './marina-water';
import type { SfxBank, SfxGroup } from './sfx-bank';
import type { VehicleKind } from './vehicle-rules';

export const LOOP_PAD = worldManifest.loopPadSeconds;
export type WorldLoop = 'vehicle' | 'transport' | 'rain' | 'wind' | 'bed' | 'merlion' | 'lift' | 'chute' | 'hydrant' | 'near-car' | 'near-heli';
/** `cutoff`: how open it sounds, in Hz. `glide`: seconds the pitch takes to follow, where it must be quicker than usual. */
export interface LoopTarget { group: SfxGroup; level: number; rate?: number; pan?: number; cutoff?: number; glide?: number }
const VEHICLE_LOOP: Partial<Record<VehicleKind, SfxGroup>> = { car: 'world-car-loop', helicopter: 'world-heli-loop' };

export interface WorldSoundState {
  playing: boolean; deafened: boolean;
  /** The vehicle you are in, and its speed in m/s. */
  vehicle: VehicleKind | null; speed: number;
  /** What the car's engine is doing (vehicle-engine.ts), whoever drives it; without it, it goes by speed alone. */
  engine?: { rate: number; level: number; cutoff: number };
  /** Vehicles somebody else has the controls of: how near, from 0 to 1, and where between the ears. */
  others?: readonly { kind: VehicleKind; near: number; pan: number }[];
  /** From the atmosphere: rain 0 to about .85, wind in its own units up to about 3. */
  rain: number; wind: number; sheltered: boolean;
  /** Down in a station: the weather is a floor away, and the city only a hum. */
  underground?: boolean;
  /** Districts on the water hear the sea under everything, the rest the city. */
  coastal: boolean;
  merlionFiring: boolean; inMovingLift: boolean; parachuting: boolean;
  /** The nearest working transport you are not in: how far, what kind and how hard it is working. */
  transport: { mode: 'land' | 'air' | 'sea'; gain: number; effort: number } | null;
  /** The nearest broken hydrant still running: how near, from 0 to 1, and where between the ears. */
  hydrant?: { near: number; pan: number } | null;
}
/**
 * Everything continuous, by rule: none of it while paused or dead, and a deafened player only gets a trace of it.
 * The bed sits under footsteps on purpose: a step at mid range peaks around .1, and these must not mask it.
 */
export function worldLoopTargets(state: WorldSoundState): Partial<Record<WorldLoop, LoopTarget>> {
  if (!state.playing) return {};
  const ears = state.deafened ? .2 : 1, targets: Partial<Record<WorldLoop, LoopTarget>> = {};
  const group = state.vehicle ? VEHICLE_LOOP[state.vehicle] : undefined;
  if (group) targets.vehicle = state.vehicle === 'car'
    ? state.engine ? { group, level: state.engine.level * ears, rate: state.engine.rate, cutoff: state.engine.cutoff, glide: .05 }
      : { group, level: .55 * ears, rate: .78 + Math.min(1, Math.abs(state.speed) / 30) * .62 }
    : { group, level: .6 * ears, rate: .96 + Math.min(1, Math.abs(state.speed) / 60) * .1 };
  if (state.transport) targets.transport = {
    group: state.transport.mode === 'air' ? 'world-heli-loop' : state.transport.mode === 'sea' ? 'world-boat-loop' : 'world-car-loop',
    level: state.transport.gain * .7 * ears, rate: .85 + state.transport.effort * .3,
  };
  for (const { kind, near, pan } of state.others ?? []) {
    if (near <= .01 || kind === state.vehicle) continue;
    // Air takes the top off a far engine first.
    if (kind === 'car') { const e = state.engine ?? { rate: 1, level: .5, cutoff: 4000 }; targets['near-car'] = { group: 'world-car-loop', level: e.level * 1.15 * near * ears, rate: e.rate, cutoff: e.cutoff * (.3 + .7 * near), pan, glide: .05 }; }
    else if (kind === 'helicopter') targets['near-heli'] = { group: 'world-heli-loop', level: .8 * near * ears, rate: 1, pan };
  }
  const enclosed = state.vehicle === 'car' || state.vehicle === 'helicopter';
  if (state.rain > .02 && !state.underground) targets.rain = { group: 'world-rain-loop', level: Math.min(1, state.rain * .8) * (state.sheltered ? .35 : enclosed ? .5 : 1) * ears };
  if (state.wind > .1 && !state.underground) targets.wind = { group: 'world-wind-loop', level: Math.min(1, state.wind / 3) * (enclosed || state.sheltered ? .2 : .6) * ears };
  targets.bed = { group: state.coastal && !state.underground ? 'world-coast-loop' : 'world-city-loop', level: (state.underground ? .1 : enclosed ? .2 : .45) * ears };
  if (state.merlionFiring) targets.merlion = { group: 'world-merlion-jet', level: .85 * ears };
  if (state.hydrant) targets.hydrant = { group: 'world-merlion-jet', level: state.hydrant.near ** 2 * .75 * ears, rate: 1.25, pan: state.hydrant.pan };
  if (state.inMovingLift) targets.lift = { group: 'world-lift-motor', level: .8 * ears };
  if (state.parachuting) targets.chute = { group: 'world-chute-wind', level: .85 * ears };
  return targets;
}

/** How often a dragon boat's drum and paddles sound, in seconds, or null when it is not moving. */
export function dragonBoatStroke(kind: VehicleKind | null, speed: number) {
  if (!kind || !isDragonBoat(kind) || Math.abs(speed) < .5) return null;
  return Math.max(.42, 1.05 - Math.abs(speed) * .07);
}
/** A sudden loss of this much speed in a frame is a crash, whichever way the vehicle's rules recorded it. */
export const CRASH_SPEED_LOSS = 5;
/** The lightning cycle (`lightning.ts`): a strike when `time % 23` passes 1. Thunder follows after the distance's delay. */
export const crossedLightning = (from: number, to: number) => to > from && Math.floor((from + 22) / 23) !== Math.floor((to + 22) / 23);

/** One looping voice per name, faded to its target every frame. Silent until its recording has loaded; stops after fading out. */
export function createWorldLoops(getContext: () => AudioContext | null, samples: Pick<SfxBank, 'get'>) {
  interface Voice { context: AudioContext; group: SfxGroup; source: AudioBufferSourceNode; gain: GainNode; panner: StereoPannerNode; filter: BiquadFilterNode | null; silentSince: number | null }
  const voices = new Map<WorldLoop, Voice>();
  function stop(name: WorldLoop) {
    const voice = voices.get(name); if (!voice) return;
    voices.delete(name); voice.source.stop(); voice.source.disconnect(); voice.gain.disconnect(); voice.panner.disconnect(); voice.filter?.disconnect();
  }
  return {
    /** True when this voice is actually sounding, so a synthesised fallback can step aside. */
    playing: (name: WorldLoop) => voices.has(name),
    update(targets: Partial<Record<WorldLoop, LoopTarget>>, muted: boolean) {
      const context = getContext(); if (!context) return;
      for (const name of voices.keys()) if (voices.get(name)!.context !== context) stop(name);
      const live = !muted && context.state === 'running', now = context.currentTime;
      for (const name of Object.keys(targets) as WorldLoop[]) {
        const target = targets[name]!; let voice = voices.get(name);
        if (voice && voice.group !== target.group) { stop(name); voice = undefined; }
        if (!voice && live && target.level > 0) {
          const buffer = samples.get(target.group); if (!buffer) continue;
          const source = context.createBufferSource(), gain = context.createGain(), panner = context.createStereoPanner();
          source.buffer = buffer; source.loop = true; source.loopStart = LOOP_PAD; source.loopEnd = Math.max(LOOP_PAD + .1, buffer.duration - LOOP_PAD);
          gain.gain.value = 0;
          const filter = target.cutoff === undefined ? null : context.createBiquadFilter(); if (filter) { filter.type = 'lowpass'; filter.Q.value = .5; filter.frequency.value = target.cutoff!; }
          (filter ? source.connect(filter) : source).connect(gain).connect(panner).connect(effectsOutput(context)); source.start(0, LOOP_PAD);
          voice = { context, group: target.group, source, gain, panner, filter, silentSince: null }; voices.set(name, voice);
        }
        if (!voice) continue;
        voice.silentSince = null;
        voice.gain.gain.setTargetAtTime(live ? target.level : 0, now, .18);
        voice.source.playbackRate.setTargetAtTime(target.rate ?? 1, now, target.glide ?? .25);
        if (target.cutoff !== undefined) voice.filter?.frequency.setTargetAtTime(target.cutoff, now, .06);
        voice.panner.pan.setTargetAtTime(target.pan ?? 0, now, .1);
      }
      for (const [name, voice] of voices) {
        if (targets[name]) continue;
        voice.silentSince ??= now;
        voice.gain.gain.setTargetAtTime(0, now, .18);
        if (now - voice.silentSince > 1.2) stop(name);
      }
    },
    dispose() { for (const name of [...voices.keys()]) stop(name); },
  };
}
