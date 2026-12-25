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
  /** A look: metres a shoulder goes out past a wall, seconds it is out, and seconds back before the peek that follows. */
  look: { step: .5, out: [.25, .4], back: [.25, .5] },
  /** Metres within which the best take a corner to fight from while they are standing in the open. */
  corner: 4.5,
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
  /** Every cover spot within `radius` of the point, working out cells not looked at before. `feet` is given where floors
   * lie over one another, and says which is meant: each has its own spots. */
  near(x: number, z: number, radius: number, feet?: number): BotCoverSpot[];
  /** Forget everything: the boxes have changed. */
  reset(): void;
}
/**
 * `standable` says whether a body fits at a spot; `ground` its height there.
 * Spots sit on a chequerboard so two bots do not pick neighbouring metres of
 * the same wall.
 */
export function createBotCoverField(obstacles: () => readonly Obstacle[], ground: (x: number, z: number, feet?: number) => number, standable: (x: number, z: number, feet?: number) => boolean): BotCoverField {
  const cells = new Map<string, BotCoverSpot | null>(), size = BOT_COVER.grid;
  return {
    near(x, z, radius, feet) {
      const found: BotCoverSpot[] = [];
      // Only the boxes round here are worth testing, and only if some cell has not been looked at yet.
      let nearby: Obstacle[] | undefined;
      for (let cx = Math.floor((x - radius) / size); cx <= Math.floor((x + radius) / size); cx++)
        for (let cz = Math.floor((z - radius) / size); cz <= Math.floor((z + radius) / size); cz++) {
          if ((cx + cz) & 1) continue;
          const key = feet === undefined ? `${cx},${cz}` : `${cx},${cz},${Math.round(feet)}`;
          let spot = cells.get(key);
          if (spot === undefined) {
            const px = (cx + .5) * size, pz = (cz + .5) * size;
            spot = standable(px, pz, feet) ? coverSpotAt(px, pz, ground(px, pz, feet), nearby ??= around(obstacles(), x, z, radius + size + BOT_COVER.reach)) ?? null : null;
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

/**
 * How a bot shows itself from cover, by what it is. An ordinary bot steps right out and stays out a second or two.
 * A star is out for less the better it is; from an ace up it first puts a shoulder out and back, quicker than a
 * shot can be got off at it, to look and to draw one; from a master up it is back in the moment it is hit; the top
 * two fight from any corner they are standing next to, out for one short burst; and the best never comes out of
 * the same side twice running. A dud stands out in the open longest of all.
 */
export interface BotPeek {
  /** Seconds out firing, and seconds back behind it. */
  out: readonly [number, number]; back: readonly [number, number];
  /** Chance that a peek is led by a look. */
  look: number;
  /** Back behind it the moment it is hit. */
  ducks: boolean;
  /** Takes a corner near at hand to fight from, without having been pressed to. */
  corners: boolean;
  /** Each time out is from the other side. */
  alternates: boolean;
}
const PLAIN_PEEK: BotPeek = { out: BOT_COVER.peek, back: BOT_COVER.hide, look: 0, ducks: false, corners: false, alternates: false };
/** By talent level (bot-talent): a dud, then the five stars. */
export const BOT_PEEKS: readonly BotPeek[] = [
  { ...PLAIN_PEEK, out: [1.8, 3.4] },
  { ...PLAIN_PEEK, out: [.8, 1.6] },
  { ...PLAIN_PEEK, out: [.7, 1.4], look: .5 },
  { ...PLAIN_PEEK, out: [.5, 1.1], back: [.5, 1.1], look: .6, ducks: true },
  { ...PLAIN_PEEK, out: [.3, .6], back: [.4, .9], look: .5, ducks: true, corners: true },
  { ...PLAIN_PEEK, out: [.3, .6], back: [.3, .9], look: .5, ducks: true, corners: true, alternates: true },
];
/** How the bot of this talent level shows itself from cover; with no level, as everybody does. */
export const botPeek = (level?: number): BotPeek => level === undefined ? PLAIN_PEEK : BOT_PEEKS[Math.max(0, Math.min(BOT_PEEKS.length - 1, Math.round(level)))] ?? PLAIN_PEEK;

export interface BotCoverStance {
  /** Out firing, or back behind it. */
  peeking: boolean;
  /** Seconds until it changes. */
  changeIn: number;
  /** Which way along a wall it steps out, -1 or 1. */
  side: number;
  /** Out for a look only, a shoulder's width; and whether the peek now due has had its look. */
  looking?: boolean; looked?: boolean;
}
export const createBotCoverStance = (random: () => number): BotCoverStance =>
  ({ peeking: false, changeIn: .4 + random() * .6, side: random() < .5 ? -1 : 1 });
/** One tick behind cover: out for a while, back for a while; a bot that must stay down stays down. */
export function advanceBotCoverStance(stance: BotCoverStance, dt: number, stayDown: boolean, random: () => number, peek: BotPeek = PLAIN_PEEK) {
  stance.changeIn -= Math.max(0, dt);
  if (stance.changeIn <= 0) {
    const wasLooking = !!stance.looking;
    stance.peeking = !stance.peeking && !stayDown;
    // A look first, some of the time: out a shoulder's width and straight back, and the peek proper follows it.
    stance.looking = stance.peeking && !stance.looked && peek.look > 0 && random() < peek.look;
    stance.looked = stance.looking || !stance.peeking && wasLooking;
    const [low, high] = stance.looking ? BOT_COVER.look.out : stance.peeking ? peek.out : wasLooking ? BOT_COVER.look.back : peek.back;
    stance.changeIn = low + random() * (high - low);
    if (stance.peeking) stance.side = peek.alternates ? -stance.side || 1 : random() < .5 ? -1 : 1;
  }
  if (stayDown) { stance.peeking = false; stance.looking = false; }
}
/**
 * Where a bot stands at its cover and how tall: crouched behind low cover and
 * up to fire over it; tucked behind a wall and a step out along it to fire.
 */
export function botCoverPost(spot: Readonly<BotCoverSpot>, stance: Readonly<BotCoverStance>): { x: number; z: number; crouched: boolean } {
  if (spot.low) return { x: spot.x, z: spot.z, crouched: !stance.peeking };
  const out = stance.peeking ? (stance.looking ? BOT_COVER.look.step : BOT_COVER.step) * stance.side : 0;
  return { x: spot.x - spot.nz * out, z: spot.z + spot.nx * out, crouched: false };
}
/** Hit while out: one who ducks is back behind its cover at once, for as long as it would have stayed back anyway. */
export function duckBotCoverStance(stance: BotCoverStance, random: () => number, peek: BotPeek = PLAIN_PEEK): boolean {
  if (!stance.peeking || !peek.ducks) return false;
  const [low, high] = peek.back;
  stance.peeking = false; stance.looking = false; stance.looked = false; stance.changeIn = low + random() * (high - low);
  return true;
}
