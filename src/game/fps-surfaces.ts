import * as THREE from 'three';

/**
 * What a round struck, as far as the impact it leaves is concerned. Districts
 * are built from plain coloured materials rather than tagged ones, so the
 * kind is read from the material itself (metalness, transparency, colour,
 * name) unless something along the hit object's parent chain, or its
 * material, declares one outright with `userData.impactSurface`.
 *
 * This decides how the hit sounds and, through its finish (`fps-finish.ts`), how
 * it looks: chips, splinters, shards or blood, and its mark. Damage never reads
 * it; how far an armour-piercing round goes through does (`round-through.ts`).
 */
export type SurfaceKind = 'concrete' | 'metal' | 'wood' | 'glass' | 'foliage' | 'dirt' | 'flesh';
export const SURFACE_KINDS: readonly SurfaceKind[] = ['concrete', 'metal', 'wood', 'glass', 'foliage', 'dirt', 'flesh'];
/**
 * What the struck thing is finished in, for the eye only. The seven kinds above also settle what an armour-piercing
 * round goes through, what a footstep sounds like and how a street echoes, so they stay coarse; a finish splits the
 * ones that look nothing like each other when they are hit. `fps-finish.ts` reads it.
 */
export type FinishKind = SurfaceKind | 'plaster' | 'brick' | 'tile' | 'stone' | 'asphalt' | 'painted' | 'bark' | 'turf' | 'sand';
export const FINISH_KINDS: readonly FinishKind[] = [...SURFACE_KINDS, 'plaster', 'brick', 'tile', 'stone', 'asphalt', 'painted', 'bark', 'turf', 'sand'];
/** The marks (`decal-painters.ts` draws them, several shapes to each hard one). `blood` is only ever left on what stood behind a body. */
export type DecalKind = 'crater' | 'splinter' | 'dent' | 'crack' | 'soil' | 'blood' | 'flake' | 'crumble' | 'shatter' | 'spall' | 'gravel' | 'chipped' | 'gouge' | 'divot' | 'dimple';
export const DECAL_KINDS: readonly DecalKind[] = ['crater', 'splinter', 'dent', 'crack', 'soil', 'blood', 'flake', 'crumble', 'shatter', 'spall', 'gravel', 'chipped', 'gouge', 'divot', 'dimple'];

/**
 * One sort of solid fragment: chips, splinters, shards, leaves or droplets. `shape` is the per-axis stretch of one
 * fragment, so a splinter is long and a leaf flat. `own` is the share of them that keep the colour of what was struck:
 * flecks of a red container's paint, the blue face of a chip off a blue wall.
 */
export interface DebrisThrow { count: number; colours: readonly string[]; own?: number; size: number; shape: readonly [number, number, number]; speed: number; gravity: number; drag: number; life: number; spread: number }
export interface SurfaceLook {
  /** The kind it sounds like, which is also the kind it is a finish of. */
  sound: SurfaceKind;
  /** Multiplier on the spark count the weapon's impact profile asks for. */
  sparks: number;
  /** Multiplier on the brightness of the flash ring. */
  flash: number;
  /**
   * What the struck surface throws up as dust, mist or powder. `jet` is how many metres it is thrown straight off the
   * surface before it hangs, `sag` how many it sinks by the end, and `own` how far it leans to the struck colour.
   */
  dust: { colour: string; scale: number; opacity: number; life: number; jet?: number; sag?: number; own?: number };
  /** Everything solid it throws. Counts add up to a dozen at most, so a burst does not empty the pool. */
  debris: readonly DebrisThrow[];
  /** The mark left behind, or null where nothing would hold one. */
  decal: DecalKind | null;
  decalScale: number;
  /** How far the mark takes the struck colour, where what is under the face is the same stuff as the face. */
  decalOwn?: number;
  /** How the mark may be turned: any way, with its top up (bark), or square to the wall (boards, tiles). */
  decalTurn?: 'upright' | 'square';
}

export const SURFACE_LOOKS: Readonly<Record<FinishKind, SurfaceLook>> = {
  // Chipped masonry: a grey powder cloud, a few stone chips, the odd spark.
  concrete: {
    sound: 'concrete', sparks: .5, flash: .8, dust: { colour: '#bfb8a8', scale: 1, opacity: 1, life: 1 },
    debris: [{ count: 6, colours: ['#9d978c', '#b9b3a6', '#7f7a72'], size: .011, shape: [1, .8, .9], speed: 3.2, gravity: 9.8, drag: 1.2, life: .7, spread: .9 }],
    decal: 'crater', decalScale: 1.25,
  },
  // Steel rings: a shower of sparks, almost no dust and a small bright dent.
  metal: {
    sound: 'metal', sparks: 1.7, flash: 1.45, dust: { colour: '#55575a', scale: .4, opacity: .55, life: .6 },
    debris: [{ count: 2, colours: ['#d4d8dc', '#8e9499'], size: .006, shape: [1, .25, .8], speed: 4.2, gravity: 9.8, drag: 1.5, life: .4, spread: .7 }],
    decal: 'dent', decalScale: 1.15,
  },
  // Timber tears rather than chips: no sparks, pale splinters and sawdust.
  wood: {
    sound: 'wood', sparks: 0, flash: .3, dust: { colour: '#b0916a', scale: .7, opacity: .8, life: .9 },
    debris: [{ count: 8, colours: ['#d2b083', '#a77f54', '#e6caa0'], size: .011, shape: [.22, .22, 2.6], speed: 3, gravity: 9.8, drag: 1.6, life: .9, spread: .8 }],
    decal: 'splinter', decalScale: 1.05, decalTurn: 'square',
  },
  // Glass crazes: a spray of glinting shards and a crack star much wider than the hole.
  glass: {
    sound: 'glass', sparks: 0, flash: .6, dust: { colour: '#e4eef0', scale: .3, opacity: .45, life: .45 },
    debris: [{ count: 6, colours: ['#eefaff', '#bfe3ea', '#ffffff'], size: .014, shape: [1, .06, .7], speed: 2.4, gravity: 9.8, drag: .8, life: .85, spread: 1 },
      { count: 5, colours: ['#ffffff', '#dff4f8'], size: .005, shape: [1, .3, .8], speed: 3.8, gravity: 9.8, drag: 1.4, life: .6, spread: .8 }],
    decal: 'crack', decalScale: 2.5,
  },
  // Leaves flutter down instead of falling; a crown holds no mark.
  foliage: {
    sound: 'foliage', sparks: 0, flash: 0, dust: { colour: '#71894f', scale: .45, opacity: .5, life: .8 },
    debris: [{ count: 7, colours: ['#5b8a4c', '#44703d', '#86a55a'], size: .022, shape: [1, .05, .7], speed: 1.8, gravity: 2.2, drag: 4, life: 1.4, spread: 1.1 }],
    decal: null, decalScale: 0,
  },
  // Earth kicks up a tall brown plume and clods, and darkens where it was struck.
  dirt: {
    sound: 'dirt', sparks: 0, flash: .15, dust: { colour: '#8f7656', scale: 1.35, opacity: 1.1, life: 1.3, jet: .22 },
    debris: [{ count: 8, colours: ['#5e4a35', '#7a6249', '#4a3a2a'], size: .014, shape: [1, .9, 1], speed: 3.6, gravity: 9.8, drag: 1, life: .8, spread: .45 }],
    decal: 'soil', decalScale: 1.2,
  },
  // A body: red mist and droplets, no flash and nothing left on a moving figure.
  flesh: {
    sound: 'flesh', sparks: 0, flash: 0, dust: { colour: '#7a0d0b', scale: .55, opacity: .95, life: .45 },
    debris: [{ count: 9, colours: ['#6b0b09', '#8a1310', '#4d0606'], size: .009, shape: [1, 1, 1], speed: 2.4, gravity: 9.8, drag: 1.2, life: .6, spread: 1.2 }],
    decal: null, decalScale: 0,
  },
  // Painted render over masonry: thin flakes with the wall's colour on them, and white powder that pours down the wall.
  plaster: {
    sound: 'concrete', sparks: 0, flash: .5, dust: { colour: '#e6e1d6', scale: 1.15, opacity: 1.1, life: 1.25, jet: .08, sag: .3, own: .2 },
    debris: [{ count: 6, colours: ['#e9e5da', '#c9c3b6'], own: .6, size: .015, shape: [1, .16, .8], speed: 2.3, gravity: 9.8, drag: 1.8, life: .85, spread: .9 },
      { count: 4, colours: ['#d8d2c5', '#b3ada0'], size: .006, shape: [1, .9, .9], speed: 1.5, gravity: 9.8, drag: 1, life: .9, spread: 1.1 }],
    decal: 'flake', decalScale: 1.4,
  },
  // Fired clay: blunt lumps and a heavy cloud of its own red dust.
  brick: {
    sound: 'concrete', sparks: .15, flash: .45, dust: { colour: '#b9795c', scale: 1.1, opacity: 1.1, life: 1.15, sag: .12, own: .5 },
    debris: [{ count: 6, colours: ['#a2563c', '#8a4632', '#c27a5c'], own: .5, size: .015, shape: [1, .8, .85], speed: 2.9, gravity: 9.8, drag: 1.1, life: .8, spread: .85 },
      { count: 5, colours: ['#c98a6d', '#9a4f38'], size: .006, shape: [1, 1, 1], speed: 3.8, gravity: 9.8, drag: 1.7, life: .6, spread: .6 }],
    decal: 'crumble', decalScale: 1.4, decalOwn: .7,
  },
  // Glaze on a biscuit body: sharp glossy slivers fly well clear, with little dust.
  tile: {
    sound: 'concrete', sparks: .25, flash: .7, dust: { colour: '#e2ddd2', scale: .6, opacity: .8, life: .8 },
    debris: [{ count: 7, colours: ['#e8e2d4', '#d8cdb8'], own: .65, size: .014, shape: [1, .14, .6], speed: 3.7, gravity: 9.8, drag: .9, life: .8, spread: 1 },
      { count: 4, colours: ['#d9ccb4', '#f2eee4'], size: .005, shape: [1, .5, .8], speed: 4.4, gravity: 9.8, drag: 1.5, life: .55, spread: .8 }],
    decal: 'shatter', decalScale: 1.55, decalTurn: 'square',
  },
  // Pavers, kerbs and cladding: hard, so it sparks and throws sharp grit, and is only bruised pale.
  stone: {
    sound: 'concrete', sparks: .9, flash: 1, dust: { colour: '#d3cfc6', scale: .75, opacity: .85, life: .8 },
    debris: [{ count: 4, colours: ['#b8b4aa', '#d6d2c8'], own: .4, size: .01, shape: [1, .45, .8], speed: 4, gravity: 9.8, drag: 1, life: .75, spread: .95 },
      { count: 5, colours: ['#cfcbc0', '#96928a'], size: .005, shape: [1, .8, .8], speed: 5, gravity: 9.8, drag: 1.8, life: .5, spread: .7 }],
    decal: 'spall', decalScale: 1.1, decalOwn: .45,
  },
  // Tarmac: black crumbs and pale stones skip along the road under a low dark cloud.
  asphalt: {
    sound: 'concrete', sparks: .6, flash: .65, dust: { colour: '#7d7a75', scale: .85, opacity: .95, life: 1, jet: .1 },
    debris: [{ count: 6, colours: ['#26282a', '#35383a', '#1d1f20'], size: .01, shape: [1, .8, .9], speed: 3.5, gravity: 9.8, drag: 1.1, life: .8, spread: .75 },
      { count: 4, colours: ['#a19c92', '#85817a', '#bdb8ad'], size: .008, shape: [1, .8, .8], speed: 4, gravity: 9.8, drag: 1, life: .85, spread: .85 }],
    decal: 'gravel', decalScale: 1.15,
  },
  // Painted steel: sparks as bare steel does, and flecks of the paint that flutter down after them.
  painted: {
    sound: 'metal', sparks: 1.4, flash: 1.3, dust: { colour: '#6a6864', scale: .45, opacity: .6, life: .65, own: .35 },
    debris: [{ count: 7, colours: ['#8a4a38', '#c4c8ca'], own: .8, size: .009, shape: [1, .06, .75], speed: 2.4, gravity: 4.2, drag: 3, life: 1.1, spread: 1.1 },
      { count: 2, colours: ['#d4d8dc', '#8e9499'], size: .006, shape: [1, .25, .8], speed: 4.2, gravity: 9.8, drag: 1.5, life: .4, spread: .7 }],
    decal: 'chipped', decalScale: .95,
  },
  // A living trunk: dark plates of bark, pale wet strings from under it, hardly any dust.
  bark: {
    sound: 'wood', sparks: 0, flash: .15, dust: { colour: '#8a7355', scale: .55, opacity: .7, life: .8 },
    debris: [{ count: 5, colours: ['#4f3d2c', '#6b543d', '#3d3024'], own: .4, size: .015, shape: [.7, .22, 1.3], speed: 2.5, gravity: 9.8, drag: 1.4, life: .9, spread: .9 },
      { count: 5, colours: ['#e2c794', '#d0ac74'], size: .009, shape: [.18, .18, 2.8], speed: 3.1, gravity: 9.8, drag: 1.7, life: .8, spread: .7 }],
    decal: 'gouge', decalScale: 1.25, decalTurn: 'upright',
  },
  // A lawn: torn blades drift down over clods that fall straight back.
  turf: {
    sound: 'dirt', sparks: 0, flash: .1, dust: { colour: '#7b6a4b', scale: 1, opacity: .9, life: 1.05, jet: .26 },
    debris: [{ count: 6, colours: ['#4a3a2a', '#5e4a35', '#382c20'], size: .013, shape: [1, .9, 1], speed: 3.5, gravity: 9.8, drag: 1, life: .8, spread: .45 },
      { count: 6, colours: ['#6f8f45', '#567537', '#8aa65c'], own: .5, size: .012, shape: [.16, .05, 2.2], speed: 2.7, gravity: 3.6, drag: 2.6, life: 1.3, spread: .7 }],
    decal: 'divot', decalScale: 1.3,
  },
  // Sand: a tall pale spout of grains that falls back where it came from, and no lumps at all.
  sand: {
    sound: 'dirt', sparks: 0, flash: .05, dust: { colour: '#dccba0', scale: 1.15, opacity: 1.1, life: 1.1, jet: .5, sag: .25, own: .4 },
    debris: [{ count: 12, colours: ['#d9c79a', '#c6b184', '#eadcb6'], own: .3, size: .006, shape: [1, 1, 1], speed: 4, gravity: 9.8, drag: .9, life: .85, spread: .35 }],
    decal: 'dimple', decalScale: 1.5, decalOwn: .85,
  },
};

export const isSurfaceKind = (value: unknown): value is SurfaceKind => typeof value === 'string' && (SURFACE_KINDS as readonly string[]).includes(value);

/** What a material offers to go on: colour as sRGB hue/saturation/lightness in [0, 1]. */
export interface SurfaceSample {
  h: number; s: number; l: number;
  metalness?: number; opacity?: number; transmission?: number; name?: string;
  /** World-space y of the struck face's normal: grass underfoot is earth, not leaves. */
  normalY?: number;
}
const NAME_HINTS: readonly [RegExp, SurfaceKind][] = [
  [/wood|timber|plank|bamboo|crate|pallet|parquet/i, 'wood'],
  [/glass|window|windscreen|pane/i, 'glass'],
  [/metal|steel|iron|chrome|alumin|brass|copper/i, 'metal'],
  [/leaf|leaves|foliage|hedge|canopy|grass/i, 'foliage'],
  [/soil|dirt|mud|sand|earth|gravel/i, 'dirt'],
  [/concrete|stone|brick|plaster|asphalt|tile|marble/i, 'concrete'],
];

/**
 * A best reading of an untagged material. Deliberately conservative: anything
 * it cannot place is concrete, which is what most of every district is.
 */
export function classifySurface(sample: SurfaceSample): SurfaceKind {
  const named = sample.name ? NAME_HINTS.find(([pattern]) => pattern.test(sample.name!)) : undefined;
  let kind: SurfaceKind = named?.[1] ?? 'concrete';
  if (!named) {
    const { h, s, l } = sample;
    if ((sample.transmission ?? 0) > .2 || (sample.opacity ?? 1) < .85) kind = 'glass';
    else if ((sample.metalness ?? 0) >= .45) kind = 'metal';
    // Leaf greens: from yellow-green to blue-green, never so pale it is paint.
    else if (h >= .17 && h <= .45 && s >= .2 && l >= .1 && l <= .6) kind = 'foliage';
    // Stained and raw timber is an orange-brown, darker and duller than an
    // awning; terracotta and brick sit redder than .055 and stay masonry.
    else if (h >= .055 && h <= .13 && s >= .18 && s <= .56 && l >= .12 && l <= .5) kind = 'wood';
  }
  // A green face pointing up is a lawn or a slope, and a lawn throws earth.
  if (kind === 'foliage' && (sample.normalY ?? 0) > .7) kind = 'dirt';
  return kind;
}

const hsl = { h: 0, s: 0, l: 0 };
/** Reads one material, preferring an explicit `userData.impactSurface` on it. */
export function materialSurface(material: THREE.Material | undefined, normalY = 0): SurfaceKind {
  if (!material) return 'concrete';
  if (isSurfaceKind(material.userData.impactSurface)) return material.userData.impactSurface;
  const coloured = material as THREE.Material & { color?: THREE.Color; metalness?: number; transmission?: number };
  // `isColor` rather than instanceof, so a colour from another copy of three still reads.
  if (coloured.color?.isColor) coloured.color.getHSL(hsl, THREE.SRGBColorSpace);
  else { hsl.h = 0; hsl.s = 0; hsl.l = .6; }
  return classifySurface({ ...hsl, metalness: coloured.metalness, transmission: coloured.transmission,
    opacity: material.transparent ? material.opacity : 1, name: material.name, normalY });
}

/** The kinds a merged mesh may be made of, in the order its `surface` attribute numbers them. */
export const PATCH_SURFACES = ['concrete', 'wood', 'metal', 'foliage'] as const satisfies readonly SurfaceKind[];
/** What the struck face of a merged mesh is made of, where its corners say so in a `surface` attribute: that goes with
 * a face wherever a later pass moves it (surface-ownership.ts). */
export function patchSurface(hit: Pick<THREE.Intersection, 'object' | 'faceIndex'>): SurfaceKind | undefined {
  const geometry = (hit.object as THREE.Mesh).geometry as THREE.BufferGeometry | undefined, kinds = geometry?.getAttribute('surface'), face = hit.faceIndex;
  return kinds && !geometry!.index && face !== undefined && face !== null ? PATCH_SURFACES[Math.round(kinds.getX(face * 3))] : undefined;
}

/**
 * The surface a raycast struck. An explicit tag anywhere up the parent chain
 * wins, so a whole character rig can be declared flesh once at its root; the
 * struck face's own material is read otherwise.
 */
export function hitSurface(hit: Pick<THREE.Intersection, 'object' | 'face' | 'faceIndex'>, normalY = 0): SurfaceKind {
  const patch = patchSurface(hit); if (patch) return patch;
  for (let node: THREE.Object3D | null = hit.object; node; node = node.parent)
    if (isSurfaceKind(node.userData.impactSurface)) return node.userData.impactSurface;
  const material = (hit.object as THREE.Mesh).material;
  return materialSurface(Array.isArray(material) ? material[hit.face?.materialIndex ?? 0] : material, normalY);
}
