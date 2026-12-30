import { DEFAULT_IMPACT_PROFILE, sanitizeImpactProfile, type ImpactProfile } from './fps-impact-profile';
import { SURFACE_LOOKS, type DecalKind, type FinishKind } from './fps-surfaces';
/**
 * What a round leaves where it stops: a flash ring on the surface, a spray of
 * cooling sparks, a dust puff and a scorch that outlives all three.
 *
 * Every pool is a plain array with a hard ceiling, because the renderer draws
 * each pool as one instanced or batched object and its size is fixed at
 * construction. Nothing here touches the scene, so the arcs and the lifetimes
 * are testable on their own; the engine only reads them into matrices.
 *
 * A round that stops on a range target reads differently from one that stops on
 * concrete: brighter, shorter sparks, no dust and no scorch, so a hit on a
 * target cannot be mistaken for a miss behind it.
 *
 * A surface hit can also say what it struck (see fps-surfaces): metal throws
 * more sparks and a dent, wood splinters, glass shards and a crack star, a body
 * a red mist and droplets with no mark on it. A finish (fps-finish) says it more
 * closely still, plaster from brick from tarmac, and brings the struck colour,
 * which flakes, dust and some marks take. Without either, a hit keeps the
 * original generic look: sparks, dust and a crater.
 */
export interface ImpactVector { x: number; y: number; z: number }
export type ImpactKind = 'surface' | 'target';

/**
 * `style` on each record is an opaque tag naming the look the round that made
 * it was fired with. Nothing in this module reads it: it is here so the
 * renderer can go on drawing a mark in the colours of the weapon that left it
 * once the player has switched to another one.
 */
export interface Impact { x: number; y: number; z: number; nx: number; ny: number; nz: number; age: number; life: number; kind: ImpactKind; profile: ImpactProfile; spin: number; style?: string; surface?: FinishKind; colour?: string }
/** What a falling particle remembers of the ground under it: the last floor sampled, and where it was sampled. */
interface Grounded { floorY?: number; floorX?: number; floorZ?: number }
export interface Spark extends Grounded { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; style?: string }
export interface Scorch { x: number; y: number; z: number; nx: number; ny: number; nz: number; radius: number; depth: number; spin: number; age: number; life: number; style?: string; decal: DecalKind; /** The struck colour, and how much of it the mark takes. */ colour?: string; own?: number }
/** A solid fragment: a chip, splinter, shard, leaf or droplet. It tumbles and shrinks away. */
export interface Debris extends Grounded {
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  ax: number; ay: number; az: number; angle: number; spin: number;
  sx: number; sy: number; sz: number; gravity: number; drag: number;
  age: number; life: number; colour: string; flutter: number;
  /** Share of its fall speed a fragment keeps off the ground: a stone chip skips, a leaf or a droplet stays where it lands. */
  bounce: number; resting?: boolean;
}
/**
 * The highest thing a particle at height `y` could land on at (`x`, `z`): terrain, a deck, a roof, a crate top.
 * `null` where there is nothing under it (open water, a void), and the particle falls on through.
 */
export type GroundLookup = (x: number, z: number, y: number) => number | null;
export interface ImpactField { impacts: Impact[]; sparks: Spark[]; scorches: Scorch[]; debris: Debris[] }

export const MAX_IMPACTS = 24, MAX_SPARKS = 120, MAX_SCORCHES = 96, MAX_DEBRIS = 400;
/**
 * How much bigger every strike's smoke and debris are drawn than its calibre
 * profile alone would make them, so where a round lands reads at fighting
 * range. Profiles stay relative (the issued rifle is 1); this is applied here,
 * through `visibility`, so the heavy calibres that already fill a wall grow less.
 * `debrisLifetime` stretches every fragment's life alike, so a chip thrown off a
 * wall at chest height reaches the ground before it shrinks away.
 */
export const IMPACT_VISIBILITY = { smokeSize: 2.6, smokeOpacity: 1.35, smokeLifetime: 1.6, debrisCount: 2, debrisSize: 1.8, debrisLifetime: 1.5 } as const;
/**
 * Raises a calibre-relative amount (the issued rifle is 1) by `boost`, by less
 * the bigger it already is: a rifle's strike gets the whole boost, a .50's
 * about a third of it.
 */
export const visibility = (value: number, boost: number) => value * (1 + (boost - 1) / Math.sqrt(Math.max(1, value)));
export const IMPACT_LIFE = DEFAULT_IMPACT_PROFILE.smokeLifetime, TARGET_IMPACT_LIFE = 0.24;
export const RING_LIFE = 0.11, SCORCH_LIFE = 6;
/** Sparks per impact, and how far a spark's streak trails behind it per unit of speed. */
export const SPARKS_PER_IMPACT = 7, SPARK_TRAIL = 0.024;
const SPARK_GRAVITY = 14, SPARK_DRAG = 2.4;
/** One spark in this many is a heavier fleck of hot metal that outlives the flash, long enough to reach the ground and skip. */
export const EMBER_EVERY = 3, EMBER_LIFE = 2.5;
/** What a spark and a hard fragment keep of their fall speed and of their run along the ground at each bounce. */
export const SPARK_BOUNCE = .45, DEBRIS_BOUNCE = .32;
const SPARK_GRIP = .7, DEBRIS_GRIP = .55;
/** Below this rebound a particle stays down; a resting one loses its slide at `SLIDE_DRAG` per second. */
const SETTLE_SPEED = .35, SLIDE_DRAG = 9;
/** How far a particle travels before the floor under it is looked up again, and how far above itself it looks for one. */
const FLOOR_REACH = .25, FLOOR_STEP = .05;

export const createImpactField = (): ImpactField => ({ impacts: [], sparks: [], scorches: [], debris: [] });
export function clearImpactField(field: ImpactField) { field.impacts.length = 0; field.sparks.length = 0; field.scorches.length = 0; field.debris.length = 0; }

const unit = (v: ImpactVector): ImpactVector => {
  const length = Math.hypot(v.x, v.y, v.z);
  return length > 1e-6 ? { x: v.x / length, y: v.y / length, z: v.z / length } : { x: 0, y: 1, z: 0 };
};
/** Any unit vector perpendicular to `n`; the axis furthest from it makes a stable one. */
const tangent = (n: ImpactVector): ImpactVector => {
  const away = Math.abs(n.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  return unit({ x: n.y * away.z - n.z * away.y, y: n.z * away.x - n.x * away.z, z: n.x * away.y - n.y * away.x });
};
const push = <T>(list: T[], item: T, ceiling: number) => {
  if (list.length >= ceiling) list.shift();
  list.push(item);
  return item;
};

/** A direction inside a cone of half-angle `atan(width)` about `n`. */
function coneDirection(n: ImpactVector, u: ImpactVector, v: ImpactVector, width: number, random: () => number) {
  const spread = Math.tan(width * random()), theta = random() * Math.PI * 2;
  return unit({
    x: n.x + (u.x * Math.cos(theta) + v.x * Math.sin(theta)) * spread,
    y: n.y + (u.y * Math.cos(theta) + v.y * Math.sin(theta)) * spread,
    z: n.z + (u.z * Math.cos(theta) + v.z * Math.sin(theta)) * spread,
  });
}

/**
 * Records one impact and everything it throws off. `energy` scales the spray —
 * the engine passes the damage scale a round has left, so a shot that has
 * already punched through a wall lands visibly weaker on the far side.
 * `surface` names what was struck; a target ignores it. `widest` is the largest mark the struck part has room for,
 * and `colour` the colour it is drawn in, where that is known.
 */
export function recordImpact(field: ImpactField, point: ImpactVector, normal: ImpactVector, kind: ImpactKind = 'surface',
  energy = 1, random: () => number = Math.random, style?: string, profile: ImpactProfile = DEFAULT_IMPACT_PROFILE, surface?: FinishKind, widest = Infinity, colour?: string): Impact {
  const n = unit(normal), scale = Math.max(0.05, Math.min(1.5, Number.isFinite(energy) ? energy : 1));
  const look = kind === 'surface' && surface ? SURFACE_LOOKS[surface] : undefined;
  const authored = sanitizeImpactProfile(profile);
  const dustLife = look?.dust.life ?? 1;
  const resolved = { ...authored, holeDepth: authored.holeDepth * scale,
    smokeSize: visibility(authored.smokeSize, IMPACT_VISIBILITY.smokeSize) * Math.sqrt(scale),
    smokeOpacity: Math.min(.95, authored.smokeOpacity * Math.sqrt(scale) * IMPACT_VISIBILITY.smokeOpacity),
    smokeLifetime: visibility(authored.smokeLifetime / DEFAULT_IMPACT_PROFILE.smokeLifetime, IMPACT_VISIBILITY.smokeLifetime) * DEFAULT_IMPACT_PROFILE.smokeLifetime * Math.sqrt(scale) * dustLife };
  const impact = push(field.impacts, {
    x: point.x, y: point.y, z: point.z, nx: n.x, ny: n.y, nz: n.z,
    age: 0, life: kind === 'target' ? TARGET_IMPACT_LIFE : resolved.smokeLifetime, kind, profile: resolved, spin: random() * Math.PI * 2, style,
    ...(look ? { surface } : {}), ...(look && colour ? { colour } : {}),
  }, MAX_IMPACTS);
  const u = tangent(n), v = { x: n.y * u.z - n.z * u.y, y: n.z * u.x - n.x * u.z, z: n.x * u.y - n.y * u.x };
  const sparkCount = Math.round(authored.sparkCount * (look?.sparks ?? 1));
  for (let i = 0; i < sparkCount; i++) {
    // A cone about the surface normal: sparks come back off the wall, never into it.
    const spread = Math.tan((kind === 'target' ? 0.55 : 0.85) * random());
    const theta = random() * Math.PI * 2, speed = (kind === 'target' ? 3.4 : 2.6) * (0.55 + random()) * scale;
    const dx = n.x + (u.x * Math.cos(theta) + v.x * Math.sin(theta)) * spread;
    const dy = n.y + (u.y * Math.cos(theta) + v.y * Math.sin(theta)) * spread;
    const dz = n.z + (u.z * Math.cos(theta) + v.z * Math.sin(theta)) * spread;
    const d = unit({ x: dx, y: dy, z: dz });
    push(field.sparks, {
      x: point.x, y: point.y, z: point.z, vx: d.x * speed, vy: d.y * speed, vz: d.z * speed,
      age: 0, life: ((kind === 'target' ? 0.12 : 0.18) + random() * 0.2) * (kind === 'surface' && i % EMBER_EVERY === 0 ? EMBER_LIFE : 1), style,
    }, MAX_SPARKS);
  }
  if (look) {
    // Calibre and power set how much is thrown and how big it is; a round that
    // has already spent itself on a wall throws less of both.
    for (const debris of look.debris) for (let i = Math.round(debris.count * visibility(authored.debrisCount, IMPACT_VISIBILITY.debrisCount) * Math.sqrt(scale)); i > 0; i--) {
      const d = coneDirection(n, u, v, debris.spread, random), speed = debris.speed * (.45 + random() * .9) * Math.sqrt(scale) * Math.pow(authored.debrisSize, .25);
      const size = debris.size * (.6 + random() * .8) * visibility(authored.debrisSize, IMPACT_VISIBILITY.debrisSize), axis = unit({ x: random() - .5, y: random() - .5, z: random() - .5 });
      push(field.debris, {
        x: point.x + n.x * .01, y: point.y + n.y * .01, z: point.z + n.z * .01, vx: d.x * speed, vy: d.y * speed + debris.speed * .25, vz: d.z * speed,
        ax: axis.x, ay: axis.y, az: axis.z, angle: random() * Math.PI * 2, spin: (6 + random() * 18) * (random() < .5 ? -1 : 1),
        sx: size * debris.shape[0], sy: size * debris.shape[1], sz: size * debris.shape[2], gravity: debris.gravity, drag: debris.drag,
        age: 0, life: debris.life * (.6 + random() * .7) * IMPACT_VISIBILITY.debrisLifetime, colour: colour && debris.own && random() < debris.own ? colour : debris.colours[Math.floor(random() * debris.colours.length) % debris.colours.length],
        flutter: debris.gravity < 5 ? .8 + random() * .8 : 0, bounce: surface === 'foliage' || surface === 'flesh' ? 0 : DEBRIS_BOUNCE,
      }, MAX_DEBRIS);
    }
  }
  const decal = look ? look.decal : 'crater';
  if (kind === 'surface' && decal) {
    // On a part narrower than the mark (a railing's bar, a signpost) the mark is cut down to it, with no chips beside it.
    const full = authored.holeRadius * (look?.decalScale ?? 1) * (.85 + random() * .3) * (.8 + .2 * Math.sqrt(scale)), radius = Math.min(full, widest);
    // Heavy rounds spall the face around the hole: smaller, shallower chips of
    // the same kind, scattered just past its rim in the plane of the surface.
    const mark = { style, decal, ...(colour && look?.decalOwn ? { colour, own: look.decalOwn } : {}) };
    // A trunk's grain runs up it and a board's along or up the wall; anything else may lie any way round.
    const turn = () => look?.decalTurn === 'upright' ? (random() - .5) * .3 : look?.decalTurn === 'square' ? Math.floor(random() * 4) * Math.PI / 2 + (random() - .5) * .08 : random() * Math.PI * 2;
    const spalls = radius < full ? 0 : Math.round(authored.spallMarks * Math.min(1, scale));
    for (let i = 0; i < spalls; i++) {
      const theta = random() * Math.PI * 2, reach = radius * (.9 + random() * .6);
      const along = { x: u.x * Math.cos(theta) + v.x * Math.sin(theta), y: u.y * Math.cos(theta) + v.y * Math.sin(theta), z: u.z * Math.cos(theta) + v.z * Math.sin(theta) };
      push(field.scorches, {
        x: point.x + along.x * reach, y: point.y + along.y * reach, z: point.z + along.z * reach, nx: n.x, ny: n.y, nz: n.z,
        radius: radius * (.28 + random() * .2), depth: resolved.holeDepth * .5, spin: turn(), age: 0, life: SCORCH_LIFE, ...mark,
      }, MAX_SCORCHES);
    }
    // The main hole goes last, so it draws over the spall chips around it.
    push(field.scorches, {
      x: point.x, y: point.y, z: point.z, nx: n.x, ny: n.y, nz: n.z,
      radius, depth: resolved.holeDepth, spin: turn(), age: 0, life: SCORCH_LIFE, ...mark,
    }, MAX_SCORCHES);
  }
  return impact;
}

/**
 * A mark with no round of its own behind it: the blood thrown onto whatever
 * stood just behind a body that was hit. Flat, so it has no cavity depth.
 */
export function recordDecal(field: ImpactField, point: ImpactVector, normal: ImpactVector, decal: DecalKind, radius: number, random: () => number = Math.random): Scorch {
  const n = unit(normal);
  return push(field.scorches, {
    x: point.x, y: point.y, z: point.z, nx: n.x, ny: n.y, nz: n.z,
    radius: Math.max(.01, Math.min(.6, Number.isFinite(radius) ? radius : .1)), depth: 0, spin: random() * Math.PI * 2, age: 0, life: SCORCH_LIFE, decal,
  }, MAX_SCORCHES);
}

/**
 * Brings a falling particle to rest on, or back off, whatever is under it. `fromY` is where it was before this step,
 * so the floor it started on or above is found and one it began below is not. The floor is remembered and only looked
 * up again once the particle has moved on, which keeps a full pool to a handful of lookups a frame.
 */
function land(p: Grounded & { x: number; y: number; z: number; vx: number; vy: number; vz: number }, fromY: number, ground: GroundLookup, bounce: number, grip: number) {
  if (p.vy >= 0) return false;
  if (p.floorY === undefined || Math.abs(p.x - p.floorX!) + Math.abs(p.z - p.floorZ!) > FLOOR_REACH) {
    const floor = ground(p.x, p.z, fromY + FLOOR_STEP);
    // Nothing under it here: ask again next step rather than remember a hole, since a spark leaving a wall starts inside its footprint.
    if (floor === null || !Number.isFinite(floor)) { p.floorY = undefined; return false; }
    p.floorY = floor; p.floorX = p.x; p.floorZ = p.z;
  }
  if (p.y > p.floorY) return false;
  p.y = p.floorY; p.vy *= -bounce;
  // A real bounce scrubs speed off along the ground; one too weak to come back up just stays down.
  if (p.vy < SETTLE_SPEED) p.vy = 0; else { p.vx *= grip; p.vz *= grip; }
  return true;
}

/** Steps every pool. With `ground`, sparks and fragments land on the world instead of falling through it. */
export function advanceImpacts(field: ImpactField, dt: number, ground?: GroundLookup) {
  const step = Math.max(0, Math.min(dt, 0.25)), slide = Math.exp(-SLIDE_DRAG * step);
  for (let i = field.impacts.length - 1; i >= 0; i--) if ((field.impacts[i].age += step) >= field.impacts[i].life) field.impacts.splice(i, 1);
  for (let i = field.scorches.length - 1; i >= 0; i--) if ((field.scorches[i].age += step) >= field.scorches[i].life) field.scorches.splice(i, 1);
  // Exponential drag rather than a per-frame multiplier, so the arc is the same
  // shape whether the frame took 4 ms or 40.
  const drag = Math.exp(-SPARK_DRAG * step);
  for (let i = field.debris.length - 1; i >= 0; i--) {
    const piece = field.debris[i];
    piece.age += step;
    if (piece.age >= piece.life) { field.debris.splice(i, 1); continue; }
    // Lying where it came down: it only waits out its life and shrinks away.
    if (piece.resting) continue;
    const slow = Math.exp(-piece.drag * step), fromY = piece.y;
    piece.vy -= piece.gravity * step;
    piece.vx *= slow; piece.vy *= slow; piece.vz *= slow;
    // A leaf rocks side to side on its way down instead of dropping straight.
    const sway = piece.flutter * Math.sin(piece.age * 9 + piece.angle) * step;
    piece.x += piece.vx * step + sway; piece.y += piece.vy * step; piece.z += piece.vz * step + sway * .6;
    piece.angle += piece.spin * step;
    if (ground && land(piece, fromY, ground, piece.bounce, DEBRIS_GRIP)) {
      // Each landing takes most of the tumble out of it; one that does not come back up stops dead.
      piece.spin *= .4;
      if (piece.vy === 0) { piece.resting = true; piece.vx = piece.vz = 0; }
    }
  }
  for (let i = field.sparks.length - 1; i >= 0; i--) {
    const spark = field.sparks[i];
    spark.age += step;
    if (spark.age >= spark.life) { field.sparks.splice(i, 1); continue; }
    const fromY = spark.y;
    spark.vy -= SPARK_GRAVITY * step;
    spark.vx *= drag; spark.vy *= drag; spark.vz *= drag;
    spark.x += spark.vx * step; spark.y += spark.vy * step; spark.z += spark.vz * step;
    // A spark that no longer comes back up skitters along the ground until it is out.
    if (ground && land(spark, fromY, ground, SPARK_BOUNCE, SPARK_GRIP) && spark.vy === 0) { spark.vx *= slide; spark.vz *= slide; }
  }
}

const eased = (t: number) => { const c = Math.max(0, Math.min(1, t)); return 1 - (1 - c) * (1 - c); };
/** The bright disc on the surface: opens fast, gone well before the dust is. */
export const impactRing = (impact: Impact) => {
  const t = eased(impact.age / RING_LIFE), fade = Math.max(0, 1 - impact.age / RING_LIFE);
  const caliberScale = Math.sqrt(impact.profile.holeRadius / DEFAULT_IMPACT_PROFILE.holeRadius);
  const flash = impact.surface ? SURFACE_LOOKS[impact.surface].flash : 1;
  return { scale: (0.05 + t * (impact.kind === 'target' ? 0.26 : 0.34)) * caliberScale, brightness: fade * fade * (impact.kind === 'target' ? 1.4 : flash) };
};
/** Dust lifted off a struck surface; a target throws none. `out` is a jet straight off it, and `sag` heavy powder sinking. */
export const impactDust = (impact: Impact) => {
  if (impact.kind === 'target') return { scale: 0, rise: 0, out: 0, sag: 0, brightness: 0 };
  const t = Math.max(0, Math.min(1, impact.age / impact.life));
  const dust = impact.surface ? SURFACE_LOOKS[impact.surface].dust : undefined, size = impact.profile.smokeSize * (dust?.scale ?? 1);
  return { scale: (0.08 + t * 0.5) * size, rise: t * 0.3 * Math.sqrt(size), out: (dust?.jet ?? 0) * eased(t * 2.5) * Math.sqrt(size), sag: (dust?.sag ?? 0) * t * t * Math.sqrt(size), brightness: Math.min(.95, impact.profile.smokeOpacity * (dust?.opacity ?? 1)) * Math.min(1, t / 0.12) * Math.pow(1 - t, 1.6) };
};
/** Fragments hold their size, then shrink out over the last part of their life. */
export const debrisScale = (piece: Debris) => {
  const t = Math.max(0, Math.min(1, piece.age / piece.life));
  return t < .6 ? 1 : 1 - (t - .6) / .4;
};
/** White-hot at birth, ember by the end; the renderer lerps its colour on this. */
export const sparkHeat = (spark: Spark) => Math.max(0, 1 - spark.age / spark.life);
/** How far behind itself a spark is drawn, so speed reads as a streak. */
export const sparkStreak = (spark: Spark) =>
  Math.min(0.16, Math.max(0.015, Math.hypot(spark.vx, spark.vy, spark.vz) * SPARK_TRAIL));
/** The issued rifle's depth-to-radius: its mark gets the atlas's authored relief, 1. */
const REFERENCE_RELIEF = DEFAULT_IMPACT_PROFILE.holeDepth / DEFAULT_IMPACT_PROFILE.holeRadius;
/**
 * How strongly a mark's normal map tilts the light, as a multiple of the
 * atlas's authored slopes. Depth-to-radius rather than depth, so a wider bore
 * does not automatically look deeper; the square root keeps a pistol's wide,
 * shallow hole from reading flat while a .50 still reads deepest. A flat mark
 * (blood) has none.
 */
export const scorchRelief = (scorch: Scorch) =>
  scorch.depth > 0 ? Math.min(4, Math.sqrt(scorch.depth / Math.max(.001, scorch.radius) / REFERENCE_RELIEF)) : 0;
/** A scorch holds, then fades; it is the only mark left once the shot is over. */
export const scorchAlpha = (scorch: Scorch) => {
  const t = Math.max(0, Math.min(1, scorch.age / scorch.life));
  return t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45;
};
