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

export function streamerMic(context: BaseAudioContext, quality: MicQuality) {
  const low = context.createBiquadFilter(), high = context.createBiquadFilter();
  low.type = 'lowshelf';
  high.type = 'highshelf';
  low.connect(high);
  function tune(value: MicQuality, immediate: boolean) {
    const [lowHz, lowDb, highHz, highDb] = profiles[value];
    function set(param: AudioParam, target: number) {
      if (immediate) param.value = target;
      else param.setTargetAtTime(target, context.currentTime, 0.025);
    }
    set(low.frequency, lowHz);
    set(low.gain, lowDb);
    set(high.frequency, highHz);
    set(high.gain, highDb);
  }
  tune(quality, true);
  return {
    input: low, output: high,
    set: (value: MicQuality) => tune(value, false),
    disconnect() { low.disconnect(); high.disconnect(); },
  };
}
