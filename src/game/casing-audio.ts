import { effectsOutput } from '../lib/effects-volume';
import { soundDelay } from './combat-event-audio';
import { caseHeft, SERVICE_CASE, type CaseSize } from './fps-casings';
import type { SurfaceKind } from './fps-surfaces';

export const MAX_CASING_VOICES = 8;
/** Brass is a close sound: past this it is under everything else. */
export const CASING_SOUND_RANGE = 14;
/** A landing slower than this is a case settling, not striking. */
export const CASING_QUIET_SPEED = .35;
/** Ring of a 5.56 mm case, in Hz, with the partials of a short open tube above it. */
const RING = 5200, PARTIALS = [[1, 1], [1.59, .55], [2.31, .3]] as const, DECAY = .05;

/**
 * What the floor does to the strike: how loud it is, and the highest pitch it
 * lets through. A hard floor leaves the case's ring; soft ground swallows it
 * and keeps only a dull pat.
 */
export const CASING_FLOORS: Readonly<Record<SurfaceKind, { level: number; cutoff: number }>> = {
  concrete: { level: 1, cutoff: 18000 },
  metal: { level: 1.2, cutoff: 20000 },
  glass: { level: .95, cutoff: 20000 },
  wood: { level: .75, cutoff: 5200 },
  dirt: { level: .34, cutoff: 1700 },
  foliage: { level: .26, cutoff: 1200 },
  flesh: { level: .3, cutoff: 1400 },
};

/**
 * How one case sounds as it strikes the floor. A longer case rings lower and
 * for longer, a heavier one lands louder, and each bounce is quieter than the
 * last because it arrives slower.
 */
export function casingTone(size: CaseSize = SERVICE_CASE, speed = 3, distance = 0, surface: SurfaceKind = 'concrete') {
  const floor = CASING_FLOORS[surface] ?? CASING_FLOORS.concrete;
  const d = Number.isFinite(distance) ? Math.max(0, distance) : CASING_SOUND_RANGE;
  const hit = Number.isFinite(speed) ? Math.max(0, speed) : 0;
  const length = size.length > 0 ? size.length : SERVICE_CASE.length;
  // Pitch falls with length; the clamp keeps a pistol stub off the top of hearing.
  const rate = Math.min(1.3, Math.max(.45, (SERVICE_CASE.length / length) ** .8));
  const edge = Math.min(1, d / CASING_SOUND_RANGE), fade = 1 - edge * edge;
  const audible = hit < CASING_QUIET_SPEED ? 0 : Math.min(1, hit / 4) ** .7;
  return {
    rate, pitch: RING * rate,
    level: Math.min(.5, .2 * floor.level * caseHeft(size) ** .9 * audible / Math.max(1, d) * fade),
    // The same air that dulls a far impact, under whatever the floor already took.
    cutoff: floor.cutoff * .6 ** edge,
    delay: soundDelay(d),
  };
}

/** A struck brass tube: a click, then a few inharmonic partials dying away. */
function synthesize(context: AudioContext) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * DECAY * 6), context.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const t = i / context.sampleRate;
    let ring = 0;
    for (const [ratio, level] of PARTIALS) ring += Math.sin(2 * Math.PI * RING * ratio * t) * level * Math.exp(-t / (DECAY / ratio));
    const click = (Math.random() * 2 - 1) * Math.exp(-t / .0015);
    data[i] = (ring * .5 + click * .45) * Math.min(1, t / .0004);
  }
  return buffer;
}

/** One engine's brass: every landing reported by the effects is one short voice. */
export function createCasingAudio(getContext: () => AudioContext | null, muted: () => boolean, destination?: (context: BaseAudioContext) => AudioNode) {
  const active = new Set<() => void>();
  let owner: AudioContext | null = null, ringBuffer: AudioBuffer | null = null;
  function clear() { for (const stop of [...active]) stop(); }
  return {
    land(size: CaseSize, speed: number, distance: number, pan = 0, surface: SurfaceKind = 'concrete') {
      const context = getContext();
      if (!context || context.state !== 'running' || muted()) return;
      if (owner !== context) { clear(); ringBuffer = null; owner = context; }
      const tone = casingTone(size, speed, distance, surface);
      if (tone.level < .004 || active.size >= MAX_CASING_VOICES) return;
      ringBuffer ??= synthesize(context);
      const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain(), panner = context.createStereoPanner();
      source.buffer = ringBuffer; source.playbackRate.value = tone.rate * (.94 + Math.random() * .12);
      filter.type = 'lowpass'; filter.frequency.value = tone.cutoff; filter.Q.value = .5;
      gain.gain.value = tone.level; panner.pan.value = Number.isFinite(pan) ? Math.max(-1, Math.min(1, pan)) : 0;
      source.connect(filter).connect(gain).connect(panner).connect(destination?.(context) ?? effectsOutput(context));
      const release = () => { active.delete(stop); source.onended = null; [source, filter, gain, panner].forEach(node => node.disconnect()); };
      const stop = () => { source.stop(); release(); };
      active.add(stop); source.onended = release;
      source.start(context.currentTime + tone.delay);
    },
    update() { if (muted() || getContext()?.state !== 'running') clear(); },
    clear,
    dispose() { clear(); ringBuffer = null; owner = null; },
  };
}
