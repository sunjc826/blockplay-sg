/**
 * Spaces out a mounted gun's shots as they are heard and seen. The host counts them on its own clock, and its news of
 * them comes in lumps; played as they arrive, a steady gun limps. Each is held back until its turn, which is never long.
 */
export function createShotPacer(interval: number, most = 3) {
  let waiting = 0, next = -Infinity;
  return {
    reset() { waiting = 0; next = -Infinity; },
    add(shots: number) { if (shots > 0) waiting = Math.min(most, waiting + shots); },
    /** True when a shot goes now; ask once a frame. */
    due(now: number) {
      if (!waiting || now < next - 1e-6) return false;
      waiting--;
      // Behind by more than a round, the count starts again from here.
      next = (now - next > interval ? now : next) + interval;
      return true;
    },
  };
}
