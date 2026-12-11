/** The line the Helix Bridge follows across Marina Bay, in game metres. It bows south over the water: level and
 * straight over the middle, where the stair to the Merlion terrace leaves it, and swinging north to a landing on each
 * quay, further on the museum side than on the city side. Data only: the boat rules and the server read it too. */
const STAIR_RUN = 8 / 3;

export const MARINA_HELIX = {
  deck: 3.6, halfSpan: 55, width: 5, stairX: 52, stairWidth: 4, stairRun: 3.6 * STAIR_RUN,
  /** The centre line's z at the west landing, over the middle of the bay and at the east landing. */
  west: -36, mid: -32, east: -40,
  /** The deck is straight for this far either side of the middle, and again from `landing` out to each end. */
  flat: 12, landing: 46,
};

/** Where the centre line is at an x, and which way it runs there (a unit vector, west to east). */
export function marinaHelixAt(x: number) {
  const h = MARINA_HELIX, end = x < 0 ? h.west : h.east, span = h.landing - h.flat;
  const t = Math.max(0, Math.min(1, (Math.abs(x) - h.flat) / span));
  // An eased swing: it leaves the middle and meets the landing without a kink.
  const z = h.mid + (end - h.mid) * t * t * (3 - 2 * t), slope = Math.sign(x) * (end - h.mid) * 6 * t * (1 - t) / span, length = Math.hypot(1, slope);
  return { x, z, dx: 1 / length, dz: slope / length };
}
export const marinaHelixZ = (x: number) => marinaHelixAt(x).z;
