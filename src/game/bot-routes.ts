/**
 * Which way a bot goes when there is more than one. The planner (vertical-navigation) finds the shortest route, and
 * the shortest route is the same for everybody who starts in the same place: a team walked off down one lane in a
 * file. Two things spread it, and neither closes a way or makes one up.
 *
 * A leaning. In a match each bot, for one life, finds some stretches of ground heavier going than others: a smooth field of
 * extra cost laid over the map from a seed of its own. Where two ways are much of a length the leaning decides, and
 * another bot's leaning decides otherwise; a way that is far longer stays the way nobody takes. The field is wide
 * (a lane's width and more), because a cost that changed every few metres would average out along any route.
 *
 * Company. The routes its own side is already walking cost a little more, so the second and third soldier out of a
 * start look at the next lane over.
 */
export const BOT_ROUTES = {
  /** Metres across one patch of the leaning. */
  patch: 30, lane: 12, narrow: .5,
  /** The most a patch adds to the cost of crossing it, as a share of its length. A route is refused when another is this much shorter. */
  lean: .7,
  /** Cost in metres of a point within `near` metres of a route a soldier of the same side is walking. */
  company: 5, near: 8,
} as const;

const hash = (seed: number, x: number, z: number) => {
  let h = (seed ^ Math.imul(x, 374761393) ^ Math.imul(z, 668265263)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const smooth = (t: number) => t * t * (3 - 2 * t);

/** The share of extra cost, 0 to `BOT_ROUTES.lean`, a bot with this seed puts on the ground at a point. */
export function routeLeaning(seed: number): (point: { x: number; z: number }) => number {
  const field = (salt: number, patch: number) => {
    // Each bot's patches are laid from a corner of their own, so no two bots agree where one patch ends.
    const from = (seed ^ salt) >>> 0, offsetX = hash(from, 1, 0) * patch, offsetZ = hash(from, 0, 1) * patch;
    return (point: { x: number; z: number }) => {
      const x = (point.x + offsetX) / patch, z = (point.z + offsetZ) / patch, cx = Math.floor(x), cz = Math.floor(z), tx = smooth(x - cx), tz = smooth(z - cz);
      const near = hash(from, cx, cz) * (1 - tx) + hash(from, cx + 1, cz) * tx, far = hash(from, cx, cz + 1) * (1 - tx) + hash(from, cx + 1, cz + 1) * tx;
      return near * (1 - tz) + far * tz;
    };
  };
  const wide = field(0, BOT_ROUTES.patch), narrow = field(0x51ed270b, BOT_ROUTES.lane);
  return point => (wide(point) * (1 - BOT_ROUTES.narrow) + narrow(point) * BOT_ROUTES.narrow) * BOT_ROUTES.lean;
}
