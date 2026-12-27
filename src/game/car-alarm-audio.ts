import { effectsOutput } from '../lib/effects-volume';

/** An alarm heard from here: which car's, how loud from 0 to 1, and where between the ears. */
export interface AlarmHeard { key: string; style: number; level: number; pan: number }
/** How the pitch goes round: the shape, how often a second, the pitch it turns about and how far it goes either side. Three makers' alarms. */
const STYLES = [
  { shape: 'square', rate: 2.1, pitch: 1010, swing: 230, gate: 0 }, { shape: 'sawtooth', rate: 1.3, pitch: 1050, swing: 420, gate: 0 }, { shape: 'sine', rate: .01, pitch: 455, swing: 0, gate: 1.7 },
] as const satisfies readonly { shape: OscillatorType; rate: number; pitch: number; swing: number; gate: number }[];
/** At most this many at once; the rest are no louder for being there. */
const VOICES = 3;

/** Real car alarms are made by a circuit, and so are these: a harsh tone whose pitch goes round, one voice for each car ringing in earshot. */
export function createCarAlarmAudio(getContext: () => AudioContext | null) {
  interface Voice { context: AudioContext; gain: GainNode; pan: StereoPannerNode; filter: BiquadFilterNode; stop(): void }
  const voices = new Map<string, Voice>();
  function start(context: AudioContext, style: (typeof STYLES)[number]): Voice {
    const gain = context.createGain(), pan = context.createStereoPanner(), filter = context.createBiquadFilter(), gate = context.createGain(), sources: OscillatorNode[] = [];
    const run = (type: OscillatorType, frequency: number) => { const o = context.createOscillator(); o.type = type; o.frequency.value = frequency; o.start(); sources.push(o); return o; };
    gain.gain.value = 0; filter.type = 'lowpass'; filter.Q.value = .7; filter.frequency.value = 5200;
    // A horn's two notes beat against each other; a siren is one note going up and down.
    for (const ratio of style.gate ? [1, 1.26] : [1]) {
      const tone = run('square', style.pitch * ratio); tone.connect(gate);
      if (style.swing) { const turn = run(style.shape, style.rate), depth = context.createGain(); depth.gain.value = style.swing; turn.connect(depth).connect(tone.frequency); }
    }
    if (style.gate) { gate.gain.value = .5; const on = run('square', style.gate), depth = context.createGain(); depth.gain.value = .5; on.connect(depth).connect(gate.gain); }
    gate.connect(filter).connect(gain).connect(pan).connect(effectsOutput(context));
    return { context, gain, pan, filter, stop() { for (const s of sources) s.stop(); pan.disconnect(); } };
  }
  return {
    update(heard: readonly AlarmHeard[], muted: boolean) {
      const context = getContext(); if (!context) return;
      const wanted = muted || context.state !== 'running' ? [] : [...heard].filter(h => h.level > .01).sort((a, b) => b.level - a.level).slice(0, VOICES), keys = new Set(wanted.map(h => h.key));
      for (const [key, v] of voices) if (!keys.has(key) || v.context !== context) { v.stop(); voices.delete(key); }
      for (const h of wanted) {
        let v = voices.get(h.key); if (!v) voices.set(h.key, v = start(context, STYLES[Math.abs(h.style) % STYLES.length]));
        const now = context.currentTime; v.gain.gain.setTargetAtTime(h.level * h.level * .085, now, .04); v.pan.pan.setTargetAtTime(h.pan, now, .08); v.filter.frequency.setTargetAtTime(900 + 4600 * h.level, now, .08);
      }
    },
    dispose() { for (const v of voices.values()) v.stop(); voices.clear(); },
  };
}
