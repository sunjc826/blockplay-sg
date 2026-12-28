const damp = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * Math.max(0, dt));
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

export const CAR_CHASE = {
  /** Metres behind, when standing; more at speed; and how far a hard start leaves it behind or hard braking brings it up. */
  distance: 8.5, pace: 1.3, surge: .9,
  /** The view follows the hull's turn at this rate, and is never further behind than `swing` radians. */
  follow: 5, swing: .4,
  /** The line of sight passes this far over the point the camera hangs from, clear of the roof gun. */
  over: 1.4,
  /** Degrees of view added at top speed. */
  widen: 7,
  /** Kerbs and bumps reach the view at this rate; a wall that no longer stands in the way lets it back out at this one. */
  height: 9, release: 3,
} as const;

/** What the camera behind a car does over time. It only says how far and how high; the player's look stays theirs. */
export function createChaseCamera(topSpeed = 20) {
  let pace = 0, height: number | null = null, behind = 0, reach: number | null = null, surge = 0;
  return {
    reset() { pace = behind = surge = 0; height = reach = null; },
    /** How much of the hull's turn the view makes this frame: it comes round after the hull. `rigid` makes all that is owed. */
    turn(hull: number, dt: number, rigid = false) {
      behind += hull;
      const kept = rigid ? 0 : clamp(damp(behind, 0, CAR_CHASE.follow, dt), -CAR_CHASE.swing, CAR_CHASE.swing), made = behind - kept;
      behind = kept; return made;
    },
    /** `still`: a player who asked for less motion keeps one distance and one width of view. */
    follow(v: { y: number; speed: number }, dt: number, still = false) {
      const speed = Math.abs(v.speed); pace = damp(pace, speed, 2.5, dt);
      surge = damp(surge, clamp((speed - pace) * .17, -CAR_CHASE.surge, CAR_CHASE.surge), 8, dt);
      height = still || height === null || Math.abs(v.y - height) > 1 ? v.y : damp(height, v.y, CAR_CHASE.height, dt);
      const share = clamp(pace / topSpeed, 0, 1);
      return still ? { y: height, distance: CAR_CHASE.distance, widen: 0 } : { y: height, distance: CAR_CHASE.distance + CAR_CHASE.pace * share + surge, widen: CAR_CHASE.widen * share * share };
    },
    /** Something solid brings the camera in at once; it eases back out when the way is clear. */
    clear(wanted: number, open: number, dt: number) {
      reach = reach === null || open < reach ? open : Math.min(open, damp(reach, open, CAR_CHASE.release, dt));
      if (open >= wanted && wanted - reach < .02) reach = wanted;
      return reach;
    },
  };
}
