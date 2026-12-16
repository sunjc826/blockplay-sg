import { insideFootprint, type Obstacle } from './region-collision';

/**
 * Places a bot can fight from: a spot beside something solid, with which way
 * the solid thing is and whether it is low enough to fire over. Worked out
 * from the collision boxes a cell at a time, the first time a bot looks there,
 * and kept. Pure: the arena supplies the boxes and the ground and checks the
 * line of fire itself. See docs/BOT-AI-PLAN.md, step 2.
 */
export const BOT_COVER = {
  /**
   * Metres between the places looked at, on a chequerboard; how far to the side of one something solid may be;
   * and how far from its face the spot is then put.
   */
  grid: 1, reach: 1.3, stand: .6,
  /** Lowest thing worth getting behind, and the height above which it cannot be fired over. */
  lowest: .85, tallest: 1.45,
  /** Eye height crouched behind low cover, and the chest height a threat must not see there. */
  crouchEye: 1.15, hidden: .75,
  /** Metres a bot steps out along a wall to fire round it. */
  step: 1.15,
  /** Metres searched for cover when pressed and when choosing a better place to fight from. */
  pressed: 15, chosen: 8,
  /** Cover nearer than this to the threat is no cover, and it must face the threat at least this squarely. */
  tooNear: 6, facing: .4,
  /** A friend this near a spot crowds it. */
  crowd: 2.5,
  /** Seconds out firing and seconds back behind it, each drawn between two bounds. */
  peek: [1.1, 2.6], hide: [.6, 1.5],
  /** Below this share of health, or above this much suppression, a bot stays down. */
  stayDown: { health: .45, suppression: .75 },
  /** How many of the best-scoring spots the arena is asked to check with rays. */
  shortlist: 6,
} as const;

export interface BotCoverSpot {
  x: number; z: number;
  /** Ground height here. */
  y: number;
  /** Unit direction from the spot to what it is beside. */
  nx: number; nz: number;
  /** Low enough to fire over standing, and to hide behind crouched. */
  low: boolean;
  /** The bot that has claimed it, if any. */
  owner?: string;
}

const DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const within = (o: Obstacle, x: number, z: number) => x >= o.minX && x <= o.maxX && z >= o.minZ && z <= o.maxZ && (!o.footprint || insideFootprint(o.footprint, x, z));

/**
 * The cover to be had from a place at `x`,`z`, or nothing: the nearest side with something solid of a useful
 * height within reach. The spot is moved up to stand BOT_COVER.stand from its face.
 */
export function coverSpotAt(x: number, z: number, ground: number, obstacles: readonly Obstacle[]): BotCoverSpot | undefined {
  let best: BotCoverSpot | undefined, nearest = Infinity;
  for (const [nx, nz] of DIRECTIONS) {
    let face = Infinity, top = -Infinity;
    for (const o of obstacles) {
      if (o.water || (o.minY ?? -Infinity) > ground + .5) continue;
      // How far along this side the box's near face is, if the place looks squarely at it.
      const across = nx ? z >= o.minZ && z <= o.maxZ : x >= o.minX && x <= o.maxX;
      if (!across) continue;
      const away = nx > 0 ? o.minX - x : nx < 0 ? x - o.maxX : nz > 0 ? o.minZ - z : z - o.maxZ;
      if (away < .2 || away > BOT_COVER.reach) continue;
      if (o.footprint && !within(o, x + nx * (away + .1), z + nz * (away + .1))) continue;
      if (away < face - .05) { face = away; top = o.maxY ?? Infinity; } else if (away < face + .05) top = Math.max(top, o.maxY ?? Infinity);
    }
    if (face >= nearest || top - ground < BOT_COVER.lowest) continue;
    const up = Math.max(0, face - BOT_COVER.stand);
    nearest = face; best = { x: x + nx * up, y: ground, z: z + nz * up, nx, nz, low: top - ground < BOT_COVER.tallest };
  }
  return best;
}

const around = (obstacles: readonly Obstacle[], x: number, z: number, radius: number) =>
  obstacles.filter(o => o.maxX >= x - radius && o.minX <= x + radius && o.maxZ >= z - radius && o.minZ <= z + radius);

export interface BotCoverField {
  /** Every cover spot within `radius` of the point, working out cells not looked at before. */
  near(x: number, z: number, radius: number): BotCoverSpot[];
  /** Forget everything: the boxes have changed. */
  reset(): void;
}
/**
 * `standable` says whether a body fits at a spot; `ground` its height there.
 * Spots sit on a chequerboard so two bots do not pick neighbouring metres of
 * the same wall.
 */
export function createBotCoverField(obstacles: () => readonly Obstacle[], ground: (x: number, z: number) => number, standable: (x: number, z: number) => boolean): BotCoverField {
  const cells = new Map<string, BotCoverSpot | null>(), size = BOT_COVER.grid;
  return {
    near(x, z, radius) {
      const found: BotCoverSpot[] = [];
      // Only the boxes round here are worth testing, and only if some cell has not been looked at yet.
      let nearby: Obstacle[] | undefined;
      for (let cx = Math.floor((x - radius) / size); cx <= Math.floor((x + radius) / size); cx++)
        for (let cz = Math.floor((z - radius) / size); cz <= Math.floor((z + radius) / size); cz++) {
          if ((cx + cz) & 1) continue;
          const key = `${cx},${cz}`;
          let spot = cells.get(key);
          if (spot === undefined) {
            const px = (cx + .5) * size, pz = (cz + .5) * size;
            spot = standable(px, pz) ? coverSpotAt(px, pz, ground(px, pz), nearby ??= around(obstacles(), x, z, radius + size + BOT_COVER.reach)) ?? null : null;
            cells.set(key, spot);
          }
          if (spot && Math.hypot(spot.x - x, spot.z - z) <= radius) found.push(spot);
        }
      return found;
    },
    reset() { cells.clear(); },
  };
}

export interface BotCoverSeeker {
  id: string; x: number; z: number;
  /** Feet height. */
  y: number;
  /** Prefers cover far from the threat (a marksman) or near it (a close-range weapon); neither by default. */
  prefers?: 'far' | 'near';
}
/**
 * The best few spots for `seeker` against a threat at `threat`, best first:
 * near, squarely between it and the threat, not taken, not crowded. The arena
 * still has to check that the threat cannot see a body there and that the bot
 * can get to it.
 */
export function rankBotCover(spots: readonly BotCoverSpot[], seeker: Readonly<BotCoverSeeker>, threat: { x: number; z: number }, friends: readonly { x: number; z: number }[], reach: number, random: () => number): BotCoverSpot[] {
  const scored: [number, BotCoverSpot][] = [];
  for (const spot of spots) {
    if (spot.owner && spot.owner !== seeker.id) continue;
    if (Math.abs(spot.y - seeker.y) > .6) continue;
    const walk = Math.hypot(spot.x - seeker.x, spot.z - seeker.z);
    if (walk > reach) continue;
    const tx = threat.x - spot.x, tz = threat.z - spot.z, away = Math.hypot(tx, tz);
    if (away < BOT_COVER.tooNear) continue;
    const facing = (spot.nx * tx + spot.nz * tz) / away;
    if (facing < BOT_COVER.facing) continue;
    const crowd = friends.filter(f => Math.hypot(f.x - spot.x, f.z - spot.z) < BOT_COVER.crowd).length;
    const taste = seeker.prefers === 'far' ? (away < 25 ? 8 : 0) : seeker.prefers === 'near' ? (away > 16 ? 6 : 0) : (away > 45 ? 4 : 0);
    scored.push([walk * .9 - facing * 4 + (spot.low ? -1 : 1) + crowd * 6 + taste + random() * 2, spot]);
  }
  return scored.sort((a, b) => a[0] - b[0]).slice(0, BOT_COVER.shortlist).map(entry => entry[1]);
}

export interface BotCoverStance {
  /** Out firing, or back behind it. */
  peeking: boolean;
  /** Seconds until it changes. */
  changeIn: number;
  /** Which way along a wall it steps out, -1 or 1. */
  side: number;
}
export const createBotCoverStance = (random: () => number): BotCoverStance =>
  ({ peeking: false, changeIn: .4 + random() * .6, side: random() < .5 ? -1 : 1 });
/** One tick behind cover: out for a while, back for a while; a bot that must stay down stays down. */
export function advanceBotCoverStance(stance: BotCoverStance, dt: number, stayDown: boolean, random: () => number) {
  stance.changeIn -= Math.max(0, dt);
  if (stance.changeIn <= 0) {
    stance.peeking = !stance.peeking && !stayDown;
    const [low, high] = stance.peeking ? BOT_COVER.peek : BOT_COVER.hide;
    stance.changeIn = low + random() * (high - low);
    if (stance.peeking) stance.side = random() < .5 ? -1 : 1;
  }
  if (stayDown) stance.peeking = false;
}
/**
 * Where a bot stands at its cover and how tall: crouched behind low cover and
 * up to fire over it; tucked behind a wall and a step out along it to fire.
 */
export function botCoverPost(spot: Readonly<BotCoverSpot>, stance: Readonly<BotCoverStance>): { x: number; z: number; crouched: boolean } {
  if (spot.low) return { x: spot.x, z: spot.z, crouched: !stance.peeking };
  const out = stance.peeking ? BOT_COVER.step * stance.side : 0;
  return { x: spot.x - spot.nz * out, z: spot.z + spot.nx * out, crouched: false };
}
