/**
 * Props a round does something to, the same thing on every screen: a gas cylinder that hisses and then goes off, a water
 * drum that runs dry and rolls over, an extinguisher and sacks that burst into a cloud. The host owns them. Blasts and
 * clouds themselves are grenade events (`PROP_BURSTS`), so walls, smoke, bots and the kill feed treat them like any other.
 * No rendering here; see live-prop-models and live-prop-visuals.
 */
import type { Body } from './body-blocking';
export type LivePropKind = 'gas' | 'drum' | 'extinguisher' | 'rice' | 'flour' | 'cement' | 'turmeric' | 'chilli';
export interface LivePropSpec {
  name: string;
  /** What a round has to pass through: an upright cylinder `base` metres off the floor. */
  radius: number; height: number; base: number;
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
  /** Spent props are put back after this long, once nobody is near. */
  back: 90, clear: 18,
} as const;
export interface LivePropSite { kind: LivePropKind; x: number; y: number; z: number; yaw: number }
/** A hole: its bearing round the prop, its height above the floor, and when it was made. */
export type PropHole = readonly [angle: number, height: number, at: number];
export interface LivePropState {
  /** Which site. */
  i: number; phase: 'leak' | 'gone';
  /** When this phase began, and for a hissing cylinder when it goes off. */
  at: number; until?: number;
  holes?: PropHole[];
  /** Where it slides or rolls to, and the way it was pushed. */
  to?: readonly [x: number, z: number]; heading?: number;
}
type Point = { x: number; y: number; z: number };
export const MAX_LIVE_PROPS = 96;
const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
export function validLiveProps(value: unknown, sites: readonly LivePropSite[], now: number): value is LivePropState[] {
  return Array.isArray(value) && value.length <= sites.length && new Set(value.map(s => s?.i)).size === value.length && value.every((s: LivePropState) => !!s && typeof s === 'object' &&
    Number.isInteger(s.i) && !!sites[s.i] && (s.phase === 'leak' || s.phase === 'gone') && finite(s.at) && s.at >= 0 && s.at <= now + .01 &&
    (s.until === undefined || finite(s.until) && s.until >= s.at && s.until - s.at <= LIVE_PROP.fuse + .01) && (s.heading === undefined || finite(s.heading)) &&
    (s.to === undefined || Array.isArray(s.to) && s.to.length === 2 && s.to.every(finite) && Math.hypot(s.to[0] - sites[s.i].x, s.to[1] - sites[s.i].z) <= LIVE_PROP.skid + 1) &&
    (s.holes === undefined || Array.isArray(s.holes) && s.holes.length <= LIVE_PROP.holes && s.holes.every(h => Array.isArray(h) && h.length === 3 && h.every(finite) && h[1] >= -.1 && h[1] <= 1.5 && h[2] <= now + .01)));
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
/** The first standing prop along a ray. Shared by the host, which acts on it, and by each screen, which stops its own copy of the round there. */
export function meetLiveProp(sites: readonly LivePropSite[], states: ReadonlyMap<number, LivePropState>, now: number, from: Point, ray: Point, reach: number) {
  let hit: { i: number; distance: number } | undefined;
  for (let i = 0; i < sites.length; i++) {
    const site = sites[i]; if (Math.abs(site.x - from.x) > reach + 12 || Math.abs(site.z - from.z) > reach + 12) continue;
    const state = states.get(i), spec = LIVE_PROPS[site.kind];
    if (state?.phase === 'gone') continue;
    const at = livePropPoint(site, state, now), d = cylinderDistance(from, ray, at, spec.radius, at.y + spec.base, at.y + spec.base + spec.height);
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
    } else spend(i, now, heading);
  }
  return {
    sites, states, hit,
    meet: (from: Point, ray: Point, reach: number, now: number) => meetLiveProp(sites, states, now, from, ray, reach),
    /** A blast sets cylinders hissing for a moment, so a row of them goes one after the other; everything else goes at once. */
    blast(point: Point, radius: number, by: string, now: number) {
      for (let i = 0; i < sites.length; i++) {
        const old = states.get(i); if (old?.phase === 'gone') continue;
        const at = middle(i, now), d = Math.hypot(at.x - point.x, at.y - point.y, at.z - point.z);
        if (d > radius * .7 || d > .3 && !host.clear(point, at)) continue;
        const heading = Math.atan2(at.x - point.x, at.z - point.z); blame.set(i, by);
        if (sites[i].kind !== 'gas') { spend(i, now, heading); continue; }
        const until = now + .3 + d * .08;
        if (!old) states.set(i, { i, phase: 'leak', at: now, until, heading, holes: [[heading + Math.PI, .3, now]] });
        else if (until < old.until!) old.until = until;
      }
    },
    step(now: number) {
      for (const [i, s] of [...states]) {
        if (s.phase === 'leak' && s.until !== undefined && now >= s.until) spend(i, now, s.heading ?? 0);
        else if (now - s.at > LIVE_PROP.back && (s.phase === 'gone' || sites[i].kind === 'drum') && !host.near(sites[i], LIVE_PROP.clear)) { states.delete(i); blame.delete(i); }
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
    wet: (p: Point, now: number) => [...states.values()].some(s => { if (sites[s.i].kind !== 'drum') return false; const at = livePropPoint(sites[s.i], s, now); return Math.hypot(at.x - p.x, at.z - p.z) < LIVE_PROP.douse && Math.abs(at.y - (p.y - 1.75)) < 1.5; }),
    snapshot: () => [...states.values()].map(s => ({ ...s, ...(s.holes ? { holes: s.holes.map(h => [...h] as unknown as PropHole) } : {}) })),
    reset() { states.clear(); blame.clear(); },
  };
}
export type LiveProps = ReturnType<typeof createLiveProps>;
