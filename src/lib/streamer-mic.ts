export const MIC_QUALITIES = ['Budget headset', 'USB mic', 'Studio'] as const;
export type MicQuality = typeof MIC_QUALITIES[number];
export const DEFAULT_MIC: MicQuality = 'Studio';

export function readMicQuality(value: unknown): MicQuality {
  return MIC_QUALITIES.find(quality => quality === value) ?? DEFAULT_MIC;
}

// Shelves retain consonants even at the lowest setting. Zero gain at Studio is unity.
const profiles: Record<MicQuality, readonly [number, number, number, number]> = {
  'Budget headset': [480, -15, 2300, -23],
  'USB mic': [160, -6, 5800, -8],
  Studio: [160, 0, 5800, 0],
};

// A scuffed headset cable makes short clusters of pops over a quieter noise floor.
const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();
function cableNoise(context: BaseAudioContext) {
  const cached = noiseBuffers.get(context);
  if (cached) return cached;
  const rate = 16000;
  const buffer = context.createBuffer(1, rate * 5, rate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * 0.15;
  for (let start = 0; start < samples.length; start += Math.round(rate * (0.21 + Math.random() * 0.48))) {
    const pops = 2 + Math.floor(Math.random() * 5);
    let offset = start;
    for (let pop = 0; pop < pops; pop++) {
      const length = Math.round(rate * (0.002 + Math.random() * 0.013));
      const strength = 0.55 + Math.random() * 0.8;
      for (let i = 0; i < length && offset + i < samples.length; i++) {
        const decay = 1 - i / length;
        samples[offset + i] += strength * decay * decay * (2 * Math.random() - 1);
      }
      offset += length + Math.round(rate * Math.random() * 0.012);
    }
  }
  noiseBuffers.set(context, buffer);
  return buffer;
}

// Add the clipping difference to the clean path so the live slider can fade it in and out.
const overload = Float32Array.from({length: 1025}, (_, i) => {
  const sample = i / 512 - 1;
  return Math.max(-0.19, Math.min(0.23, sample * 1.25)) - sample;
});

export function streamerMic(context: BaseAudioContext, quality: MicQuality) {
  const low = context.createBiquadFilter(), high = context.createBiquadFilter();
  low.type = 'lowshelf';
  high.type = 'highshelf';
  const output = context.createGain();
  low.connect(high).connect(output);
  let cable: ReturnType<typeof connectCable> | undefined;
  function connectCable() {
    const source = context.createBufferSource();
    const modulation = context.createGain(), floor = context.createGain(), mix = context.createGain();
    const peaks = context.createWaveShaper();
    peaks.curve = overload;
    high.connect(peaks).connect(mix);
    floor.gain.value = 0.024;
    source.connect(floor).connect(mix);
    modulation.gain.value = mix.gain.value = 0;
    source.buffer = cableNoise(context);
    source.loop = true;
    source.connect(modulation.gain);
    // A faint open-mic floor sits underneath stronger, speech-driven bursts.
    low.connect(modulation).connect(mix).connect(output);
    source.start(0, Math.random() * source.buffer.duration);
    return { source, modulation, mix, floor, peaks };
  }
  function tune(value: MicQuality, immediate: boolean) {
    const [lowHz, lowDb, highHz, highDb] = profiles[value];
    function set(param: AudioParam, target: number) {
      if (immediate) param.value = target;
      else param.setTargetAtTime(target, context.currentTime, 0.025);
    }
    if (value === 'Budget headset') cable ??= connectCable();
    if (cable) set(cable.mix.gain, value === 'Budget headset' ? 0.85 : 0);
    set(low.frequency, lowHz);
    set(low.gain, lowDb);
    set(high.frequency, highHz);
    set(high.gain, highDb);
  }
  tune(quality, true);
  return {
    input: low, output,
    set: (value: MicQuality) => tune(value, false),
    disconnect() {
      if (cable) {
        cable.source.stop(); cable.source.disconnect();
        cable.modulation.disconnect(); cable.floor.disconnect();
        cable.peaks.disconnect(); cable.mix.disconnect();
        cable = undefined;
      }
      low.disconnect(); high.disconnect(); output.disconnect();
    },
  };
}
