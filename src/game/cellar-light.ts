/**
 * The light of a built space under the ground (region-collision's `Cellar`). The sun, the moon and the sky do not reach
 * it, so by day or by night it has its own: one level of lamp light on everything in it, people and guns included, less
 * in the parts said to be dim. A district says so with `scene.userData.cellarLight`; night-exposure.ts puts it into every
 * lit material there, and no other district's materials are touched. Muzzle flashes and torches add to it as anywhere.
 */
import * as THREE from 'three';

interface Plan { minX: number; maxX: number; minZ: number; maxZ: number }
export interface CellarLight {
  /** What counts as inside: this ground plan, below this height. */
  box: Plan; top: number;
  /** An opening above, under which the outdoor light falls in too. */
  well?: Plan;
  color: string; level: number;
  /** A lit hall over it on the street, whose lamps also reach a little past its glass. By day the sun drowns them. */
  above?: Plan & { height: number; level: number; color: string };
  /** Darker parts, below a height: their share of the level, and their colour. The first that holds a point is used. */
  dim: readonly (Plan & { below: number; level: number; color: string })[];
}
export const CELLAR_DIMS = 6;
const SPILL = 7;
const inside = (r: Plan, x: number, z: number) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ;
/** The light at a point, as a level and a colour, or null where it is not underground. Mirrors the shader. */
export function cellarLightAt(light: CellarLight | undefined, x: number, y: number, z: number): { level: number; color: string; well: boolean } | null {
  if (!light || y >= light.top || !inside(light.box, x, z)) return null;
  const dim = light.dim.find(d => y < d.below && inside(d, x, z));
  return { level: light.level * (dim?.level ?? 1), color: dim?.color ?? light.color, well: !!light.well && inside(light.well, x, z) };
}

/** The lamp light of the hall over it at a point, 0 where it does not reach. Mirrors the shader. */
export function cellarHallLightAt(light: CellarLight | undefined, x: number, y: number, z: number) {
  const hall = light?.above; if (!hall || y < light.top || y > hall.height) return 0;
  const past = Math.min(1, Math.hypot(Math.max(hall.minX - x, x - hall.maxX, 0), Math.max(hall.minZ - z, z - hall.maxZ, 0)) / SPILL);
  return hall.level * (1 - past * past * (3 - 2 * past));
}

const plan = (r: Plan) => new THREE.Vector4(r.minX, r.minZ, r.maxX, r.maxZ);
export function cellarUniforms(light: CellarLight): Record<string, THREE.IUniform> {
  const nowhere = new THREE.Vector4(1, 1, 0, 0), dims = Array.from({ length: CELLAR_DIMS }, (_, i) => light.dim[i]);
  return {
    cellarBox: { value: plan(light.box) }, cellarTop: { value: light.top }, cellarWell: { value: light.well ? plan(light.well) : nowhere },
    cellarColor: { value: new THREE.Color(light.color).multiplyScalar(light.level) },
    cellarDim: { value: dims.map(d => d ? plan(d) : nowhere.clone()) }, cellarDimBelow: { value: dims.map(d => d?.below ?? -1e4) },
    cellarHall: { value: light.above ? plan(light.above) : nowhere }, cellarHallTop: { value: light.above?.height ?? -1e4 },
    cellarHallColor: { value: new THREE.Color(light.above?.color ?? '#000000').multiplyScalar(light.above?.level ?? 0) },
    cellarDimColor: { value: dims.map(d => new THREE.Color(d?.color ?? '#000000').multiplyScalar(light.level * (d?.level ?? 0))) },
  };
}
export const CELLAR_GLSL = /* glsl */`
uniform vec4 cellarBox; uniform float cellarTop; uniform vec4 cellarWell; uniform vec3 cellarColor;
uniform vec4 cellarHall; uniform float cellarHallTop; uniform vec3 cellarHallColor;
uniform vec4 cellarDim[${CELLAR_DIMS}]; uniform float cellarDimBelow[${CELLAR_DIMS}]; uniform vec3 cellarDimColor[${CELLAR_DIMS}];
bool cellarIn(vec4 r, vec2 p) { return p.x > r.x && p.y > r.y && p.x < r.z && p.y < r.w; }
/** 1 underground, 0 anywhere else. */
float cellarShare(vec3 p) { return p.y < cellarTop && cellarIn(cellarBox, p.xz) ? 1.0 : 0.0; }
/** How much of the outdoors falls in at a point: all of it above ground, some under the well, none elsewhere. */
float cellarDaylight(vec3 p) {
  if (cellarShare(p) < 0.5) return 1.0;
  if (cellarWell.z <= cellarWell.x) return 0.0;
  vec2 past = max(max(cellarWell.xy - p.xz, p.xz - cellarWell.zw), 0.0);
  return 1.0 - smoothstep(0.0, 1.5 + (cellarTop - p.y) * 0.6, length(past));
}
/** What the lamps of the hall over it give: all of it inside, less and less outside its glass. */
vec3 cellarHallLamps(vec3 p, vec3 n) {
  if (p.y < cellarTop || p.y > cellarHallTop) return vec3(0.0);
  vec2 past = max(max(cellarHall.xy - p.xz, p.xz - cellarHall.zw), 0.0);
  return cellarHallColor * (1.0 - smoothstep(0.0, ${SPILL}.0, length(past))) * mix(0.55, 1.0, n.y * 0.5 + 0.5);
}
/** Lamp light from overhead: most on what faces up, least on a ceiling, which has only what the floor sends back. */
vec3 cellarLamps(vec3 p, vec3 n) {
  vec3 light = cellarColor;
  for (int i = 0; i < ${CELLAR_DIMS}; i++) if (p.y < cellarDimBelow[i] && cellarIn(cellarDim[i], p.xz)) { light = cellarDimColor[i]; break; }
  float facing = n.y > 0.0 ? mix(0.62, 1.0, n.y) : mix(0.62, 0.5, -n.y);
  // Two walls that meet are not the same brightness, or a room of one colour has no corners.
  return light * facing * (1.0 - 0.14 * abs(n.x)) * (0.95 + 0.05 * cos(p.x * 1.532));
}
`;
