import { effectsOutput } from '../lib/effects-volume';
import type { TyreGround } from './vehicle-dust';

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const damp = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * Math.max(0, dt));

export const CAR_ENGINE = {
  /** The road speed at which each gear runs out, m/s, and the one it drops back a gear at. */
  up: [6.5, 13, 21], down: [0, 4.5, 9.5], reverse: 8,
  /** Turning over, as a share of full revs; and how far the driver's foot alone takes it before the wheels have caught up. */
  idle: .2, foot: .5,
  /** Seconds the power is off while a gear goes in. */
  change: .14,
} as const;

/** What a car's engine is doing, from how the car is seen to move and what its driver's foot is asking, where that is known. */
export function createCarEngine() {
  let gear = 0, revs: number = CAR_ENGINE.idle, load = 0, changing = 0, speed: number | null = null;
  return {
    reset() { gear = load = changing = 0; revs = CAR_ENGINE.idle; speed = null; },
    /** `throttle`: 0 to 1, or undefined for somebody else's car, whose driver is judged by how it gathers speed. */
    advance(v: { speed: number }, dt: number, throttle?: number) {
      const surge = speed === null || dt <= 0 ? 0 : (Math.abs(v.speed) - Math.abs(speed)) / dt; speed = v.speed;
      const pace = Math.abs(v.speed), foot = clamp(throttle ?? (surge > 1 ? 1 : pace > 2 && surge > -1 ? .35 : 0), 0, 1);
      changing = Math.max(0, changing - dt);
      if (v.speed < -.3) gear = 0;
      else if (gear < CAR_ENGINE.up.length - 1 && pace > CAR_ENGINE.up[gear]) { gear++; changing = CAR_ENGINE.change; }
      else while (gear > 0 && pace < CAR_ENGINE.down[gear]) gear--;
      const wheels = pace / (v.speed < -.3 ? CAR_ENGINE.reverse : CAR_ENGINE.up[gear]);
      const wanted = clamp(Math.max(CAR_ENGINE.idle + foot * (CAR_ENGINE.foot - CAR_ENGINE.idle), wheels), CAR_ENGINE.idle, 1);
      revs = damp(revs, wanted, wanted > revs ? 9 : 7, dt);
      load = damp(load, changing > 0 ? .1 : foot, 12, dt);
      return this.sound;
    },
    get gear() { return gear; }, get revs() { return revs; },
    /** Pitch, loudness and how open it sounds: a foot down is louder and brighter, not only higher. */
    get sound() { return { rate: .66 + revs * .72, level: .3 + revs * .12 + load * .26, cutoff: 520 + revs * 1500 + load * 4200 }; },
  };
}

/** How hard the tyres are being dragged across the ground, 0 to 1. */
export function tyreSlip(v: { speed: number; lateralSpeed?: number }, handbrake = false) {
  const side = Math.abs(v.lateralSpeed ?? 0), locked = handbrake ? clamp((Math.hypot(v.speed, side) - 1) / 14, 0, .8) : 0;
  return clamp(Math.max((side - 1.6) / 5.5, locked), 0, 1);
}

export const TYRE_LEVEL = .18;
/** Tyres sliding: a squeal over a scrub on hard dry ground, only the scrub on grass, earth or a wet road. Nothing runs between slides. */
export function createTyreSound(getContext: () => AudioContext | null) {
  let voice: { context: AudioContext; source: AudioBufferSourceNode; nodes: AudioNode[]; scrub: BiquadFilterNode; squeal: BiquadFilterNode; cry: GainNode; gain: GainNode; pan: StereoPannerNode } | null = null, wander = 0;
  const release = (fade: number) => {
    if (!voice) return;
    const { context, source, nodes, gain } = voice; voice = null;
    gain.gain.setTargetAtTime(0, context.currentTime, fade);
    source.onended = () => { source.disconnect(); nodes.forEach(n => n.disconnect()); };
    source.stop(context.currentTime + fade * 5);
  };
  return {
    get playing() { return voice !== null; },
    update(slip: number, surface: TyreGround, wet: boolean, near = 1, pan = 0) {
      const context = getContext(); if (!context) return;
      if (voice && voice.context !== context) release(.01);
      if (slip <= .02 || near <= .01 || context.state !== 'running') { release(.06); return; }
      const now = context.currentTime, soft = surface !== 'hard';
      if (!voice) {
        const noise = context.createBuffer(1, context.sampleRate, context.sampleRate), data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const source = context.createBufferSource(), scrub = context.createBiquadFilter(), squeal = context.createBiquadFilter(), cry = context.createGain(), gain = context.createGain(), side = context.createStereoPanner();
        source.buffer = noise; source.loop = true;
        scrub.type = squeal.type = 'bandpass'; scrub.Q.value = .6; squeal.Q.value = 16; cry.gain.value = 0; gain.gain.value = 0;
        source.connect(scrub).connect(gain); source.connect(squeal).connect(cry).connect(gain); gain.connect(side).connect(effectsOutput(context)); source.start();
        voice = { context, source, nodes: [scrub, squeal, cry, gain, side], scrub, squeal, cry, gain, pan: side };
      }
      wander += .37;
      voice.scrub.frequency.setTargetAtTime(soft ? 420 + slip * 260 : wet ? 1900 : 780, now, .05);
      voice.squeal.frequency.setTargetAtTime(880 + slip * 240 + Math.sin(wander) * 35, now, .04);
      voice.cry.gain.setTargetAtTime(soft || wet ? 0 : 2.6 * slip, now, .04);
      voice.gain.gain.setTargetAtTime(TYRE_LEVEL * Math.sqrt(slip) * near, now, .03); voice.pan.pan.setTargetAtTime(pan, now, .05);
    },
    dispose() { release(.01); },
  };
}
