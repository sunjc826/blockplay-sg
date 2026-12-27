/**
 * Props a round does something to, the same thing on every screen: a gas cylinder that hisses and then goes off, a water
 * drum that runs dry and rolls over, an extinguisher and sacks that burst into a cloud, a hydrant whose water pushes
 * people along, a parked car whose alarm goes off, a drinks machine that drops its cans, a stall whose durians come
 * down on whoever is in front, and a roller shutter anybody can pull down or lift. The host owns them. Blasts
 * and clouds themselves are grenade events (`PROP_BURSTS`), so walls, smoke, bots and the kill feed treat them like any other.
 * No rendering here; see live-prop-models and live-prop-visuals.
 */
import type { Body } from './body-blocking';
import type { Obstacle } from './region-collision';
export type LivePropKind = 'gas' | 'drum' | 'extinguisher' | 'rice' | 'flour' | 'cement' | 'turmeric' | 'chilli' | 'hydrant' | 'car' | 'vending' | 'durian' | 'shutter';
/** A box of a prop's own: `w` across its front, `d` front to back, its middle `z` ahead of the prop's. */
export interface PropBox { w: number; d: number; z: number; low: number; high: number;
  /** Stops rounds only until the prop is spent, and is never cover. */
  loose?: boolean }
export interface LivePropSpec {
  name: string;
  /** What a round has to pass through: an upright cylinder `base` metres off the floor. */
  radius: number; height: number; base: number;
  /** Or these boxes, turned with the prop. They are cover as well: they stop sight, blasts and feet (district-live-props). */
  boxes?: readonly PropBox[];
  /** Still stops a round once it is spent. */
  lasting?: boolean;
  /** Stands in the way while whole; `stays` still does once it is spent. */
  solid?: boolean; stays?: boolean;
  /** The grenade event it bursts into, if any. */
  burst?: string;
}
export const LIVE_PROPS: Record<LivePropKind, LivePropSpec> = {
  gas: { name: 'Gas cylinder', radius: .165, height: .58, base: 0, solid: true, burst: 'grenade-prop-gas' },
  drum: { name: 'Water drum', radius: .295, height: .95, base: 0, solid: true },
  extinguisher: { name: 'Fire extinguisher', radius: .1, height: .5, base: .85, burst: 'grenade-prop-powder' },
  rice: { name: 'Rice sacks', radius: .4, height: .62, base: 0, solid: true, stays: true },
  flour: { name: 'Flour sacks', radius: .36, height: .33, base: 0, solid: true, stays: true, burst: 'grenade-prop-flour' },
  cement: { name: 'Cement bags', radius: .42, height: .62, base: 0, solid: true, stays: true, burst: 'grenade-prop-cement' },
  turmeric: { name: 'Sack of turmeric', radius: .24, height: .54, base: 0, solid: true, burst: 'grenade-prop-turmeric' },
  chilli: { name: 'Sack of chilli powder', radius: .24, height: .54, base: 0, solid: true, burst: 'grenade-prop-chilli' },
  hydrant: { name: 'Fire hydrant', radius: .15, height: .95, base: 0, lasting: true },
  // The bonnet is at -z.
  car: { name: 'Parked car', radius: 2.4, height: 1.47, base: 0, lasting: true, boxes: [{ w: 1.77, d: 4.52, z: 0, low: .2, high: .96 }, { w: 1.5, d: 2.3, z: .3, low: .96, high: 1.47 }] },
  durian: { name: 'Durian stall', radius: 1.2, height: 1.9, base: 0, lasting: true, boxes: [{ w: 2.3, d: .72, z: .28, low: 0, high: .78 }, { w: 2.3, d: .8, z: .02, low: .78, high: 1.85, loose: true }] },
  // Its own size is its doorway's: see `curtainDistance`.
  shutter: { name: 'Roller shutter', radius: 2, height: 3, base: 0 },
  vending: { name: 'Drinks machine', radius: .65, height: 1.83, base: 0, lasting: true, boxes: [{ w: 1.02, d: .74, z: 0, low: 0, high: 1.83 }] },
};
export const LIVE_PROP = {
  /** Seconds between the first hiss and the bang, and how soon after it a second round sets it off at once (a shotgun's own pellets do not). */
  fuse: 3, second: .3,
  /** Hit this high up, on the valve, it takes off: how far, at most. */
  valve: .42, skid: 9,
  /** Bots keep this far from a hissing one. */
  danger: 7,
  /** Metres of water, what one hole lets out in a second, and how little is left when it is light enough to go over. */
  water: .8, drain: .06, light: .3, holes: 5, roll: 1.6,
  /** Water this close puts out somebody on fire. */
  douse: 1.8,
  /** A hydrant: seconds it runs, how far out and how wide the water is felt, and how fast it carries somebody standing right by it. */
  flow: 22, jet: 3.4, jetWidth: .8, push: 5,
  /** A car: seconds its alarm sounds, how far off a blast sets it off, how far away bots hear it, and within what of it they hear no footsteps. */
  alarm: 18, jolt: 13, heard: 45, drowns: 16,
  /** A drinks machine: cans in it, how many each hit lets out, how soon the next can, what one is worth, and how close you must be to pick it up. */
  cans: 6, drop: 2, again: .15, drink: 10, grab: .8,
  /** A durian stall: seconds the rack takes to give way, how far in front and to either side of the middle the fruit comes down, and what it takes off somebody's health. It never kills. */
  give: .4, spill: 2.3, wide: 1.4, spikes: 35,
  /** A roller shutter: seconds to come down and to go up, how close somebody must be to work it, how low its edge must be to stop them,
   * how many holes this close together wear one through, how big that is, and how many are kept. */
  fall: .7, lift: 1.5, reach: 1.7, stoop: 1.8, worn: 8, cluster: .55, tear: .5, scars: 12,
  /** Spent props are put back after this long, once nobody is near. */
  back: 90, clear: 18,
} as const;
/** Bots and shutters: seconds they remember who they are getting away from, how near that somebody must be, the share of their health below which they want something between them, seconds before they lift one they pulled down, and how many metres' detour they would rather take than stop to lift one. */
export const BOT_SHUTTER = { memory: 8, far: 45, hurt: .7, stays: 7, toll: 9 } as const;
export interface LivePropSite { kind: LivePropKind; x: number; y: number; z: number; yaw: number;
  /** A shutter's doorway: how wide and high it is, and half the thickness of the wall it is in. */
  wide?: number; tall?: number; wall?: number }
/** A hole: its bearing round the prop, its height above the floor, and when it was made. */
export type PropHole = readonly [angle: number, height: number, at: number];
export interface LivePropState {
  /** Which site. */
  i: number; phase: 'leak' | 'gone';
  /** When this phase began, and for a hissing cylinder when it goes off. */
  at: number; until?: number;
  holes?: PropHole[];
  /** Drinks machine: which of its cans are lying there, a bit for each. */
  cans?: number;
  /** Shutter: whether it was last pulled down or lifted, at `at`; and the middle of the hole worn through it, across from its middle and up from the floor.
   * Its `holes` have how far across they are in place of a bearing. */
  shut?: boolean; tear?: readonly [across: number, height: number];
  /** Where it slides or rolls to, and the way it was pushed; for a hydrant, the way its water goes. */
  to?: readonly [x: number, z: number]; heading?: number;
}
type Point = { x: number; y: number; z: number };
export const MAX_LIVE_PROPS = 160;
/** Somewhere in a prop's own frame: across its front, and ahead of it. */
const own = (site: LivePropSite, p: { x: number; z: number }) => { const dx = p.x - site.x, dz = p.z - site.z, c = Math.cos(site.yaw), s = Math.sin(site.yaw); return { x: dx * c - dz * s, z: dx * s + dz * c }; };
/** How far down a shutter is, 0 to 1. */
export function shutterClosed(state: LivePropState | undefined, now: number) {
  if (!state || state.phase === 'gone') return 0;
  const t = Math.max(0, now - state.at); return state.shut ? Math.min(1, t / LIVE_PROP.fall) : Math.max(0, 1 - t / LIVE_PROP.lift);
}
/** How high its bottom edge is off the floor. */
const shutterEdge = (site: LivePropSite, state: LivePropState | undefined, now: number) => (site.tall ?? 3) * (1 - shutterClosed(state, now));
/** How far along a ray it meets a shutter, or Infinity: under it, or through the hole in it, there is nothing. */
export function curtainDistance(from: Point, ray: Point, site: LivePropSite, state: LivePropState | undefined, now: number) {
  const low = shutterEdge(site, state, now), tall = site.tall ?? 3; if (low > tall - .05) return Infinity;
  const d = boxDistance(from, ray, site, { w: site.wide ?? 3, d: .08, z: 0, low, high: tall }); if (d === Infinity || !state?.tear) return d;
  const at = own(site, { x: from.x + ray.x * d, z: from.z + ray.z * d }), y = from.y + ray.y * d - site.y - low;
  return Math.hypot(at.x - state.tear[0], y - state.tear[1]) < LIVE_PROP.tear ? Infinity : d;
}
/** Its curtain as something to walk into, once it is low enough to be. */
export function shutterSolid(site: LivePropSite, state: LivePropState | undefined, now: number): Obstacle | undefined {
  if (site.kind !== 'shutter' || !state || state.phase === 'gone' || shutterEdge(site, state, now) >= LIVE_PROP.stoop) return undefined;
  const c = Math.abs(Math.cos(site.yaw)), s = Math.abs(Math.sin(site.yaw)), w = site.wide ?? 3, x = (w * c + .1 * s) / 2, z = (w * s + .1 * c) / 2;
  return { minX: site.x - x, maxX: site.x + x, minZ: site.z - z, maxZ: site.z + z, minY: site.y, maxY: site.y + (site.tall ?? 3) };
}
/** The shutters in the way of somebody `radius` round. One that came down on them lets them step out from under it. */
export function shutterSolids(sites: readonly LivePropSite[], states: ReadonlyMap<number, LivePropState>, now: number, p: { x: number; z: number }, radius = .4): Obstacle[] {
  const list: Obstacle[] = [];
  for (const s of states.values()) {
    const site = sites[s.i]; if (site?.kind !== 'shutter' || Math.abs(site.x - p.x) > 8 || Math.abs(site.z - p.z) > 8) continue;
    const o = shutterSolid(site, s, now); if (o && !(p.x > o.minX - radius && p.x < o.maxX + radius && p.z > o.minZ - radius && p.z < o.maxZ + radius)) list.push(o);
  }
  return list;
}
/** Whether somebody with their eyes at `p` can reach a shutter, and whether they are standing under it. */
export function atShutter(site: LivePropSite, p: Point, slack = 0) {
  if (site.kind !== 'shutter' || p.y < site.y || p.y - site.y > 2.6) return undefined;
  const at = own(site, p), over = Math.abs(at.x) - (site.wide ?? 3) / 2; if (over > .5 + slack || Math.abs(at.z) > LIVE_PROP.reach + slack) return undefined;
  return { side: at.z >= 0 ? 1 : -1, off: Math.hypot(at.z, Math.max(0, over)), under: Math.abs(at.z) < .5 && over < .35 };
}
/** Whether walking from `a` to `b` goes through a shutter's doorway. */
export function throughShutter(site: LivePropSite, a: Point, b: Point) {
  const p = own(site, a), q = own(site, b); if (p.z * q.z > 0 || p.z === q.z) return false;
  const t = p.z / (p.z - q.z), y = a.y + (b.y - a.y) * t; return Math.abs(p.x + (q.x - p.x) * t) < (site.wide ?? 3) / 2 && y > site.y - .8 && y < site.y + 2.4;
}
/** Whether somebody with their eyes at `p` is under a durian stall's rack when it comes down. */
export function underRack(site: LivePropSite, p: Point) {
  const { x, z } = own(site, p);
  return Math.abs(x) < LIVE_PROP.wide && z > 0 && z < LIVE_PROP.spill && p.y > site.y && p.y - site.y < 2.4;
}
/** How long the first phase of each may last. */
const LONGEST: Partial<Record<LivePropKind, number>> = { hydrant: LIVE_PROP.flow, car: LIVE_PROP.alarm, durian: LIVE_PROP.give };
const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
export function validLiveProps(value: unknown, sites: readonly LivePropSite[], now: number): value is LivePropState[] {
  return Array.isArray(value) && value.length <= sites.length && new Set(value.map(s => s?.i)).size === value.length && value.every((s: LivePropState) => !!s && typeof s === 'object' &&
    Number.isInteger(s.i) && !!sites[s.i] && (s.phase === 'leak' || s.phase === 'gone') && finite(s.at) && s.at >= 0 && s.at <= now + .01 &&
    (s.until === undefined || finite(s.until) && s.until >= s.at && s.until - s.at <= (LONGEST[sites[s.i].kind] ?? LIVE_PROP.fuse) + .01) && (s.heading === undefined || finite(s.heading)) &&
    (s.to === undefined || Array.isArray(s.to) && s.to.length === 2 && s.to.every(finite) && Math.hypot(s.to[0] - sites[s.i].x, s.to[1] - sites[s.i].z) <= LIVE_PROP.skid + 1) &&
    (s.holes === undefined || Array.isArray(s.holes) && s.holes.length <= (sites[s.i].kind === 'shutter' ? LIVE_PROP.scars : LIVE_PROP.holes) && s.holes.every(h => Array.isArray(h) && h.length === 3 && h.every(finite) && h[1] >= -.1 && h[1] <= (sites[s.i].tall ?? 1.9) && h[2] <= now + .01)) &&
    (s.shut === undefined || sites[s.i].kind === 'shutter' && typeof s.shut === 'boolean') && (s.tear === undefined || sites[s.i].kind === 'shutter' && Array.isArray(s.tear) && s.tear.length === 2 && s.tear.every(finite)) &&
    (s.cans === undefined || sites[s.i].kind === 'vending' && Number.isInteger(s.cans) && s.cans >= 0 && s.cans < 1 << LIVE_PROP.cans));
}
/** Where a prop is now: sliding ones slow down as they go. */
export function livePropPoint(site: LivePropSite, state: LivePropState | undefined, now: number): Point {
  if (!state?.to) return { x: site.x, y: site.y, z: site.z };
  const span = site.kind === 'gas' ? LIVE_PROP.fuse * .6 : 1.4, t = Math.max(0, Math.min(1, (now - state.at) / span)), k = state.phase === 'gone' && site.kind === 'gas' ? 1 : 1 - (1 - t) ** 2;
  return { x: site.x + (state.to[0] - site.x) * k, y: site.y, z: site.z + (state.to[1] - site.z) * k };
}
/** How high the water still stands: every hole under it lets some out, and it stops at the lowest. */
export function drumLevel(holes: readonly PropHole[] | undefined, now: number) {
  let level: number = LIVE_PROP.water, t = -Infinity;
  const made = [...holes ?? []].sort((a, b) => a[2] - b[2]);
  for (let n = 0; n < made.length; n++) {
    t = made[n][2]; const end = Math.min(now, made[n + 1]?.[2] ?? Infinity);
    while (t < end) {
      const under = made.slice(0, n + 1).map(h => h[1]).filter(h => h < level - 1e-6);
      if (!under.length) break;
      const rate = under.length * LIVE_PROP.drain, next = Math.max(...under), spent = Math.min(end - t, (level - next) / rate);
      level -= spent * rate; t += Math.max(spent, 1e-6);
    }
  }
  return level;
}
/** Whether this prop is in anybody's way, as body-blocking wants it. */
export function livePropBody(site: LivePropSite, state: LivePropState | undefined): (Pick<Body, 'x' | 'y' | 'z'> & { gap: number; top: number }) | undefined {
  const spec = LIVE_PROPS[site.kind];
  if (!spec.solid || state?.to || state?.phase === 'gone' && !spec.stays) return undefined;
  return { x: site.x, y: site.y + 1.75, z: site.z, gap: spec.radius + .32, top: site.y + spec.height };
}
/** How far along a ray it meets an upright cylinder, or Infinity. */
export function cylinderDistance(from: Point, ray: Point, at: Point, radius: number, low: number, high: number) {
  const ox = from.x - at.x, oz = from.z - at.z, a = ray.x * ray.x + ray.z * ray.z, b = ox * ray.x + oz * ray.z, c = ox * ox + oz * oz - radius * radius;
  let best = Infinity; const inside = (y: number) => y >= low && y <= high;
  if (a > 1e-12) { const root = b * b - a * c; if (root >= 0) { const t = (-b - Math.sqrt(root)) / a; if (t >= 0 && inside(from.y + ray.y * t)) best = t; } }
  if (Math.abs(ray.y) > 1e-9) { const t = (high - from.y) / ray.y; if (t >= 0 && t < best && ray.y < 0 && Math.hypot(ox + ray.x * t, oz + ray.z * t) <= radius) best = t; }
  return best;
}
/** A box of a prop's own, in the street: its middle, and the half sizes along its own axes. */
function boxDistance(from: Point, ray: Point, site: LivePropSite, box: PropBox) {
  const c = Math.cos(site.yaw), s = Math.sin(site.yaw), dx = from.x - site.x, dz = from.z - site.z;
  let near = 0, far = Infinity;
  // Turned into the prop's own frame, where its box lies along the axes.
  for (const [o, v, low, high] of [[dx * c - dz * s, ray.x * c - ray.z * s, -box.w / 2, box.w / 2], [from.y - site.y, ray.y, box.low, box.high], [dx * s + dz * c, ray.x * s + ray.z * c, box.z - box.d / 2, box.z + box.d / 2]] as const) {
    if (Math.abs(v) < 1e-9) { if (o < low || o > high) return Infinity; continue; }
    const a = (low - o) / v, b = (high - o) / v; near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b));
  }
  // From inside one there is nothing to meet.
  return near > 0 && near <= far ? near : Infinity;
}
/** How far along a ray it meets a prop standing where it was put, or Infinity. */
const standingDistance = (from: Point, ray: Point, site: LivePropSite, spec: LivePropSpec, spent: boolean) => Math.min(...spec.boxes!.map(b => b.loose && spent ? Infinity : boxDistance(from, ray, site, b)));
/** Where on the outside of a boxed prop's footprint a bearing from its middle comes out, in the prop's own frame. */
export function boxEdge(box: PropBox, bearing: number) {
  const x = Math.sin(bearing), z = Math.cos(bearing), t = Math.min(box.w / 2 / Math.max(1e-6, Math.abs(x)), box.d / 2 / Math.max(1e-6, Math.abs(z)));
  return { x: x * t, z: z * t, side: box.w / 2 / Math.max(1e-6, Math.abs(x)) < box.d / 2 / Math.max(1e-6, Math.abs(z)) };
}
/** Where a drinks machine's can `n` ends up, in front of it. */
export function canPoint(site: LivePropSite, n: number): Point {
  const k = (m: number) => { const v = Math.sin((site.x + n * 3.7) * 12.9898 + (site.z + m) * 78.233) * 43758.5453; return v - Math.floor(v); };
  const x = -.42 + (n + .5) / LIVE_PROP.cans * .84 + (k(1) - .5) * .16, z = .62 + k(2) * .6;
  return { x: site.x + x * Math.cos(site.yaw) + z * Math.sin(site.yaw), y: site.y, z: site.z - x * Math.sin(site.yaw) + z * Math.cos(site.yaw) };
}
const ringing = (s: LivePropState, kind: LivePropKind, now: number) => kind === 'car' && s.until !== undefined && now < s.until;
/** The way and how fast running water carries whoever has their eyes at `p`, or nothing. The host moves bots by it, each player's own game moves them. */
export function waterPush(sites: readonly LivePropSite[], states: ReadonlyMap<number, LivePropState>, now: number, p: Point): { x: number; z: number } | undefined {
  let x = 0, z = 0;
  for (const s of states.values()) {
    const site = sites[s.i]; if (site?.kind !== 'hydrant' || s.phase !== 'leak' || s.heading === undefined || now >= s.until!) continue;
    const dx = p.x - site.x, dz = p.z - site.z, hx = Math.sin(s.heading), hz = Math.cos(s.heading), along = dx * hx + dz * hz, across = Math.abs(dx * hz - dz * hx);
    if (along < 0 || along > LIVE_PROP.jet || across > LIVE_PROP.jetWidth || p.y - site.y > 3.4 || p.y < site.y) continue;
    const fast = LIVE_PROP.push * (1 - along / LIVE_PROP.jet * .6); x += hx * fast; z += hz * fast;
  }
  return x || z ? { x, z } : undefined;
}
/** The first standing prop along a ray. Shared by the host, which acts on it, and by each screen, which stops its own copy of the round there. */
export function meetLiveProp(sites: readonly LivePropSite[], states: ReadonlyMap<number, LivePropState>, now: number, from: Point, ray: Point, reach: number) {
  let hit: { i: number; distance: number } | undefined;
  for (let i = 0; i < sites.length; i++) {
    const site = sites[i]; if (Math.abs(site.x - from.x) > reach + 12 || Math.abs(site.z - from.z) > reach + 12) continue;
    const state = states.get(i), spec = LIVE_PROPS[site.kind];
    if (state?.phase === 'gone' && !spec.lasting) continue;
    const at = livePropPoint(site, state, now), d = site.kind === 'shutter' ? curtainDistance(from, ray, site, state, now) : spec.boxes ? standingDistance(from, ray, site, spec, state?.phase === 'gone') : cylinderDistance(from, ray, at, spec.radius, at.y + spec.base, at.y + spec.base + spec.height);
    if (d <= reach && d < (hit?.distance ?? Infinity)) hit = { i, distance: d };
  }
  return hit;
}
export interface LivePropHost {
  /** A burst at a point, credited to whoever set it off ('' for nobody). */
  burst(id: string, by: string, point: Point, heading: number): void;
  /** How far a thing `radius` round can slide from a point along a level heading. */
  slide(from: Point, heading: number, far: number, radius: number): number;
  clear(from: Point, to: Point): boolean;
  /** A stall's durians come down on whoever is in front of it. */
  spill?(site: LivePropSite, by: string): void;
  /** Whether somebody or something stands in a shutter's doorway, and whether a vehicle has gone into one that is down. */
  under?(site: LivePropSite): boolean; rammed?(site: LivePropSite): boolean;
  /** Whether anybody alive is within `far` of a point. */
  near(point: Point, far: number): boolean;
}
export function createLiveProps(sites: readonly LivePropSite[], host: LivePropHost) {
  const states = new Map<number, LivePropState>(), blame = new Map<number, string>();
  const middle = (i: number, now: number): Point => { const p = livePropPoint(sites[i], states.get(i), now), s = LIVE_PROPS[sites[i].kind]; return { x: p.x, y: p.y + s.base + s.height / 2, z: p.z }; };
  const away = (i: number, now: number, heading: number, far: number): [number, number] => {
    const p = livePropPoint(sites[i], states.get(i), now), d = host.slide(p, heading, far, LIVE_PROPS[sites[i].kind].radius);
    return [p.x + Math.sin(heading) * d, p.z + Math.cos(heading) * d];
  };
  function spend(i: number, now: number, heading: number) {
    const site = sites[i], spec = LIVE_PROPS[site.kind], old = states.get(i), point = middle(i, now);
    states.set(i, { i, phase: 'gone', at: now, heading, ...(old?.holes ? { holes: old.holes } : {}), ...(site.kind === 'gas' && old?.to ? { to: old.to } : site.kind === 'drum' ? { to: away(i, now, heading, LIVE_PROP.roll) } : {}) });
    if (site.kind === 'gas' && old?.to) { const at = livePropPoint(site, old, now); states.get(i)!.to = [at.x, at.z]; }
    if (site.kind === 'durian') host.spill?.(site, blame.get(i) ?? '');
    if (spec.burst) host.burst(spec.burst, blame.get(i) ?? '', point, heading);
  }
  function hit(i: number, point: Point, ray: Point, by: string, now: number) {
    const site = sites[i], old = states.get(i); if (!site || old?.phase === 'gone') return;
    blame.set(i, by);
    const at = livePropPoint(site, old, now), heading = Math.atan2(ray.x, ray.z), height = point.y - at.y, angle = Math.atan2(point.x - at.x, point.z - at.z);
    if (site.kind === 'gas') {
      if (old) { if (now - old.at >= LIVE_PROP.second) spend(i, now, heading); return; }
      states.set(i, { i, phase: 'leak', at: now, until: now + LIVE_PROP.fuse, heading, holes: [[angle, height, now]], ...(height > LIVE_PROP.valve ? { to: away(i, now, heading, LIVE_PROP.skid) } : {}) });
    } else if (site.kind === 'drum') {
      if (old && drumLevel(old.holes, now) <= LIVE_PROP.light) return spend(i, now, heading);
      if ((old?.holes?.length ?? 0) >= LIVE_PROP.holes) return;
      states.set(i, { i, phase: 'leak', at: old?.at ?? now, heading, holes: [...old?.holes ?? [], [angle, Math.max(.06, Math.min(.9, height)), now]] });
    } else if (site.kind === 'shutter') scar(i, now, point);
    else if (site.kind === 'durian') tip(i, now, angle, height);
    else if (site.kind === 'hydrant') open(i, now, point);
    else if (site.kind === 'car') alarm(i, now, [angle, height, now]);
    else if (site.kind === 'vending') jolt(i, now, [[angle, height, now]]);
    else spend(i, now, heading);
  }
  const cents = (v: number) => Math.round(v * 100) / 100;
  /** A hole in a shutter; enough of them close together and the middle of them falls out. */
  function scar(i: number, now: number, point: Point) {
    const site = sites[i], old = states.get(i); if (!old) return;
    const x = cents(own(site, point).x), y = cents(Math.max(.05, Math.min((site.tall ?? 3) - .05, point.y - site.y - shutterEdge(site, old, now)))), holes = [...old.holes ?? [], [x, y, now] as const].slice(-LIVE_PROP.scars);
    const close = holes.filter(h => Math.hypot(h[0] - x, h[1] - y) < LIVE_PROP.cluster), middle = (k: 0 | 1) => close.reduce((sum, h) => sum + h[k], 0) / close.length;
    states.set(i, { ...old, holes, ...(!old.tear && close.length >= LIVE_PROP.worn ? { tear: torn(site, middle(0), middle(1)) } : {}) });
  }
  /** Kept clear of the guides and the floor, so what is left still hangs. */
  const torn = (site: LivePropSite, x: number, y: number): [number, number] => { const side = (site.wide ?? 3) / 2 - LIVE_PROP.tear - .1; return [cents(Math.max(-side, Math.min(side, x))), cents(Math.max(LIVE_PROP.tear + .1, Math.min((site.tall ?? 3) - LIVE_PROP.tear - .5, y)))]; };
  /** Pulls a shutter down or lifts it. Not while it is still moving, nor down on anybody. */
  function pull(i: number, now: number) {
    const site = sites[i], old = states.get(i); if (site?.kind !== 'shutter' || old?.phase === 'gone' || old && now - old.at < (old.shut ? LIVE_PROP.fall : LIVE_PROP.lift)) return false;
    const shut = !old?.shut; if (shut && host.under?.(site)) return false;
    states.set(i, { i, phase: 'leak', at: now, shut, ...(old?.holes ? { holes: old.holes } : {}), ...(old?.tear ? { tear: old.tear } : {}) }); return true;
  }
  /** The rack starts to go. Another hit makes no difference. */
  function tip(i: number, now: number, angle: number, height: number) { if (!states.has(i)) states.set(i, { i, phase: 'leak', at: now, until: now + LIVE_PROP.give, heading: sites[i].yaw, holes: [[angle, Math.max(0, Math.min(1.85, height)), now]] }); }
  /** An outlet breaks off on the side that was hit, if the water has room to go that way. */
  function open(i: number, now: number, from: Point) {
    const site = sites[i]; if (states.has(i)) return;
    const left = site.yaw - Math.PI / 2, right = site.yaw + Math.PI / 2, near = Math.sin(right) * (from.x - site.x) + Math.cos(right) * (from.z - site.z) >= 0 ? [right, left] : [left, right];
    const rooms = near.map(h => host.slide(site, h, LIVE_PROP.jet, .15)), heading = rooms[0] >= 2.4 || rooms[0] >= rooms[1] ? near[0] : near[1];
    states.set(i, { i, phase: 'leak', at: now, until: now + LIVE_PROP.flow, heading, holes: [[heading, .66, now]] });
    host.burst('grenade-prop-water', blame.get(i) ?? '', { x: site.x + Math.sin(heading) * 1.7, y: site.y + 1.1, z: site.z + Math.cos(heading) * 1.7 }, heading);
  }
  /** Sets the alarm off, or off again. A round breaks glass and leaves its hole; a blast some way off only wakes it. */
  function alarm(i: number, now: number, hole?: PropHole) {
    const old = states.get(i), on = !!old && now < old.until!, holes = [...old?.holes ?? [], ...(hole ? [hole] : [])].slice(0, LIVE_PROP.holes);
    states.set(i, { i, phase: 'leak', at: on ? old!.at : now, until: on ? old!.until : now + LIVE_PROP.alarm, ...(holes.length ? { holes } : {}) });
  }
  /** Each hit lets a few cans out; with none left it goes dark. */
  function jolt(i: number, now: number, holes: PropHole[]) {
    const old = states.get(i), made = [...old?.holes ?? [], ...holes].slice(0, LIVE_PROP.cans / LIVE_PROP.drop), was = old?.holes?.length ?? 0;
    if (made.length === was || was && now - old!.holes![was - 1][2] < LIVE_PROP.again) return;
    let cans = old?.cans ?? 0; for (let n = was * LIVE_PROP.drop; n < made.length * LIVE_PROP.drop; n++) cans |= 1 << n;
    states.set(i, { i, phase: made.length * LIVE_PROP.drop >= LIVE_PROP.cans ? 'gone' : 'leak', at: now, holes: made, cans });
  }
  return {
    sites, states, hit, pull,
    meet: (from: Point, ray: Point, reach: number, now: number) => meetLiveProp(sites, states, now, from, ray, reach),
    /** A blast sets cylinders hissing for a moment, so a row of them goes one after the other; everything else goes at once. */
    blast(point: Point, radius: number, by: string, now: number) {
      for (let i = 0; i < sites.length; i++) {
        const old = states.get(i), kind = sites[i].kind; if (old?.phase === 'gone') continue;
        if (kind === 'shutter') {
          // Close enough, a blast takes a hole out of it at once.
          const site = sites[i], at = own(site, point), half = (site.wide ?? 3) / 2, x = Math.max(-half, Math.min(half, at.x)), y = point.y - site.y;
          if (old && !old.tear && shutterClosed(old, now) > .8 && radius >= 2 && Math.hypot(at.x - x, at.z) < radius * .5 && y > -.5 && y < (site.tall ?? 3) + 1) { blame.set(i, by); states.set(i, { ...old, tear: torn(site, x, y) }); }
          continue;
        }
        const at = middle(i, now), d = Math.hypot(at.x - point.x, at.y - point.y, at.z - point.z);
        // An explosion down the street is enough for a car.
        if (kind === 'car' && radius >= 4 && d < LIVE_PROP.jolt && d > radius * .7) { blame.set(i, by); alarm(i, now); continue; }
        if (d > radius * .7 || d > .3 && !LIVE_PROPS[kind].boxes && !host.clear(point, at)) continue;
        const heading = Math.atan2(at.x - point.x, at.z - point.z); blame.set(i, by);
        const face: PropHole = [heading + Math.PI, .7, now];
        if (kind === 'car') { alarm(i, now, face); continue; }
        if (kind === 'vending') { jolt(i, now, [face, face, face]); continue; }
        if (kind === 'hydrant') { open(i, now, point); continue; }
        if (kind === 'durian') { tip(i, now, heading + Math.PI, 1); continue; }
        if (kind !== 'gas') { spend(i, now, heading); continue; }
        const until = now + .3 + d * .08;
        if (!old) states.set(i, { i, phase: 'leak', at: now, until, heading, holes: [[heading + Math.PI, .3, now]] });
        else if (until < old.until!) old.until = until;
      }
    },
    step(now: number) {
      for (const [i, s] of [...states]) {
        if (s.shut && host.rammed?.(sites[i])) { states.set(i, { i, phase: 'gone', at: now, shut: false }); continue; }
        // Nobody about for a while: somebody lifts it again.
        if (s.shut) { if (now - s.at > LIVE_PROP.back && !host.near(sites[i], LIVE_PROP.clear)) states.set(i, { ...s, shut: false, at: now }); continue; }
        if (s.phase === 'leak' && s.until !== undefined && now >= s.until && sites[i].kind !== 'car') spend(i, now, s.heading ?? 0);
        else if (now - s.at > LIVE_PROP.back && !host.near(sites[i], LIVE_PROP.clear)) { states.delete(i); blame.delete(i); }
      }
    },
    bodies(x: number, z: number) {
      const near: NonNullable<ReturnType<typeof livePropBody>>[] = [];
      for (let i = 0; i < sites.length; i++) if (Math.abs(sites[i].x - x) < 3 && Math.abs(sites[i].z - z) < 3) { const b = livePropBody(sites[i], states.get(i)); if (b) near.push(b); }
      return near;
    },
    /** Cylinders about to go. */
    dangers: (now: number) => [...states.values()].filter(s => s.phase === 'leak' && sites[s.i].kind === 'gas').map(s => ({ point: livePropPoint(sites[s.i], s, now), radius: LIVE_PROP.danger })),
    /** Whether water is running or spilt here. */
    wet: (p: Point, now: number) => [...states.values()].some(s => { if (sites[s.i].kind === 'hydrant') return !!waterPush(sites, new Map([[s.i, s]]), now, p); if (sites[s.i].kind !== 'drum') return false; const at = livePropPoint(sites[s.i], s, now); return Math.hypot(at.x - p.x, at.z - p.z) < LIVE_PROP.douse && Math.abs(at.y - (p.y - 1.75)) < 1.5; }),
    /** The shutters that are down, or on their way, and what of a ray one leaves. */
    down: (now: number) => [...states.values()].filter(s => s.shut || sites[s.i].kind === 'shutter' && shutterClosed(s, now) > .4),
    curtain(from: Point, ray: Point, reach: number, now: number) {
      let best = reach; for (const s of states.values()) if (sites[s.i].kind === 'shutter') best = Math.min(best, curtainDistance(from, ray, sites[s.i], s, now)); return best;
    },
    solids: (p: Point, now: number, radius?: number) => shutterSolids(sites, states, now, p, radius),
    /** The shutter somebody can reach, the nearest first. */
    beside(p: Point) { let best: { i: number; side: number; off: number; under: boolean } | undefined; for (let i = 0; i < sites.length; i++) { const at = atShutter(sites[i], p); if (at && at.off < (best?.off ?? Infinity)) best = { i, ...at }; } return best; },
    push: (p: Point, now: number) => waterPush(sites, states, now, p),
    /** Cars whose alarm is sounding, `at` when each began. */
    alarms: (now: number) => [...states.values()].filter(s => ringing(s, sites[s.i].kind, now)).map(s => ({ i: s.i, at: s.at, x: sites[s.i].x, y: sites[s.i].y, z: sites[s.i].z })),
    /** Whether an alarm this close drowns out footsteps. */
    drowned: (p: Point, now: number) => [...states.values()].some(s => ringing(s, sites[s.i].kind, now) && Math.hypot(sites[s.i].x - p.x, sites[s.i].z - p.z) < LIVE_PROP.drowns),
    /** The nearest can lying within `far` of somebody, on their own level. */
    can(p: Point, far: number, now: number) {
      let best: { i: number; n: number; d: number; point: Point } | undefined;
      for (const s of states.values()) {
        const site = sites[s.i]; if (!s.cans || Math.abs(site.x - p.x) > far + 2 || Math.abs(site.z - p.z) > far + 2 || Math.abs(site.y - (p.y - 1.75)) > 1.2) continue;
        // Not while it is still falling.
        for (let n = 0; n < LIVE_PROP.cans; n++) if (s.cans & 1 << n && now - s.holes![Math.floor(n / LIVE_PROP.drop)][2] > .5) { const point = canPoint(site, n), d = Math.hypot(point.x - p.x, point.z - p.z); if (d < far && d < (best?.d ?? Infinity)) best = { i: s.i, n, d, point }; }
      }
      return best;
    },
    take(i: number, n: number) { const s = states.get(i); if (s?.cans) states.set(i, { ...s, cans: s.cans & ~(1 << n) }); },
    snapshot: () => [...states.values()].map(s => ({ ...s, ...(s.holes ? { holes: s.holes.map(h => [...h] as unknown as PropHole) } : {}) })),
    reset() { states.clear(); blame.clear(); },
  };
}
export type LiveProps = ReturnType<typeof createLiveProps>;
