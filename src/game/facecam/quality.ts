export const WEBCAM_QUALITIES = ['Budget', 'Standard', 'Studio'] as const;
export type WebcamQuality = typeof WEBCAM_QUALITIES[number];
export const DEFAULT_WEBCAM: WebcamQuality = 'Studio';

export function readWebcamQuality(value: unknown): WebcamQuality {
  return WEBCAM_QUALITIES.find(quality => quality === value) ?? DEFAULT_WEBCAM;
}

// The director and desk physics still tick between presented images.
export function webcamCadence() {
  let previous: WebcamQuality | undefined;
  let elapsed = 0;
  return (dt: number, quality: WebcamQuality) => {
    if (quality !== previous) {
      previous = quality;
      elapsed = 0;
      return true;
    }
    if (quality === 'Studio') return true;
    const interval = 1 / (quality === 'Budget' ? 10 : 18);
    elapsed += dt;
    if (elapsed + 1e-8 < interval) return false;
    elapsed = Math.max(0, elapsed - interval * Math.floor((elapsed + 1e-8) / interval));
    return true;
  };
}
