import * as THREE from 'three';
import { hitSurface, type FinishKind, type SurfaceKind } from './fps-surfaces';

/**
 * The finish of what a round struck, for the look of the hit alone: which mark, fragments and dust. It starts from the
 * kind `hitSurface` gives and splits it by the colour that is really drawn there. That is the material's colour times
 * the copy's own (an HDB block's walls are copies of one white box) times the corners' (hills are painted by corner).
 */
export interface FinishSample {
  kind: SurfaceKind;
  /** The drawn colour as sRGB hue, saturation and lightness in [0, 1]. */
  h: number; s: number; l: number;
  metalness: number; roughness: number;
  /** World-space y of the struck face's normal. */
  normalY: number;
  /** Everything the material and the object are called. */
  name: string;
  /** Land painted by corner, or marked as ground: green and brown on it are grass and earth however steep it is. */
  terrain?: boolean;
  /** `userData.terrainCover`, where a district says what its ground is. */
  cover?: string;
  opacity?: number;
}

const green = (h: number, s: number, l: number) => h >= .17 && h <= .45 && s >= .1 && l <= .68;
const brown = (h: number, s: number, l: number) => h >= .04 && h < .17 && s >= .14 && l <= .55;

export function classifyFinish({ kind, h, s, l, metalness, roughness, normalY, name, terrain = false, cover, opacity = 1 }: FinishSample): FinishKind {
  const up = normalY > .7;
  if (kind === 'flesh') return 'flesh';
  if (cover === 'sand') return 'sand';
  if (kind === 'glass') return metalness >= .35 && roughness >= .4 && opacity < 1 ? 'metal' : 'glass'; // a chain-link fence is see-through steel
  // Bare steel is grey and shines; anything else called metal has a coat of paint on it.
  if (kind === 'metal') return metalness >= .45 && s < .2 ? 'metal' : 'painted';
  // Trunks are painted by corner as hills are, so their name comes first; bare ground is as brown as a plank.
  if (kind === 'wood') return /bark|trunk|tree/i.test(name) ? 'bark' : terrain ? 'dirt' : 'wood';
  if (kind === 'foliage') {
    if (/leaf|leaves|foliage|hedge|canopy|grass|tree/i.test(name)) return 'foliage';
    if (terrain) return 'turf';
    // A green container, and jade shutters and awnings bluer than any leaf here, have nothing to shed but paint.
    return roughness <= .62 ? 'painted' : h > .39 ? 'plaster' : 'foliage';
  }
  if (kind === 'dirt') return green(h, s, l) ? 'turf' : 'dirt';
  // From here on it is what `hitSurface` could only call concrete.
  if (/boardwalk|timber|decking/i.test(name)) return 'wood';
  if (/tile|mosaic|ceramic|porcelain/i.test(name)) return 'tile';
  if (/brick|terracotta/i.test(name)) return 'brick';
  if (/hedge/i.test(name)) return 'foliage';
  if (/shop window|shopfront/i.test(name)) return 'glass';
  // Tower and shop glass is drawn solid: smooth, a little metallic and blue-green.
  if (roughness <= .36 && h >= .42 && h <= .68 && s >= .08) return 'glass';
  if (metalness >= .2) return 'painted';
  if (up || terrain) {
    if (green(h, s, l)) return 'turf';
    if (terrain && brown(h, s, l)) return 'dirt';
    // Pale and yellow and quite matt, lying flat: a beach, not a cream ledge.
    if (up && h >= .095 && h <= .16 && s >= .34 && l > .6 && roughness >= .88 && !/path|trail|lane|paving/i.test(name)) return 'sand';
  }
  // Smooth colour on a wall is a container, a hoarding or a machine; rougher than that and it is a painted wall.
  if (!up && roughness <= .62 && s >= .04 && l < .85) return 'painted';
  // Terracotta, brick and clay roof tiles: an orange-red duller than red paint.
  if (h >= .02 && h <= .065 && s >= .3 && s <= .56 && l >= .28 && l <= .62) return 'brick';
  if (up) return l < .44 && s < .16 ? 'asphalt' : 'stone';
  // The slate of window frames, gates and plant: nothing cast or rendered here is so dark and so blue.
  if (l < .34 && s >= .08 && h >= .45 && h <= .68) return 'painted';
  if (/stone|granite|marble|cladding|kerb/i.test(name)) return 'stone';
  return s < .13 && l < .74 ? 'concrete' : 'plaster';
}

type Struck = Pick<THREE.Intersection, 'object' | 'face' | 'faceIndex' | 'instanceId'> & { point?: THREE.Vector3 };
const own = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };

/** The colour drawn where a ray struck, in the renderer's own space; false where a picture hides what it is. */
export function struckColour(hit: Struck, result: THREE.Color) {
  const mesh = hit.object as THREE.InstancedMesh, list = mesh.material as THREE.Material | THREE.Material[] | undefined;
  const material = (Array.isArray(list) ? list[hit.face?.materialIndex ?? 0] : list) as (THREE.Material & { color?: THREE.Color; map?: THREE.Texture | null; vertexColors?: boolean }) | undefined;
  if (!material?.color?.isColor) return false;
  result.copy(material.color);
  if (mesh.isInstancedMesh && mesh.instanceColor && hit.instanceId !== undefined) { mesh.getColorAt(hit.instanceId, own); result.multiply(own); }
  const corners = material.vertexColors ? mesh.geometry?.getAttribute('color') : undefined;
  if (corners && hit.face && hit.face.a < corners.count) result.multiply(own.setRGB(corners.getX(hit.face.a), corners.getY(hit.face.a), corners.getZ(hit.face.a)));
  return !material.map || result.r + result.g + result.b < 2.9;
}

export interface Struckness { kind: SurfaceKind; finish: FinishKind; colour?: string }
/** Everything the look of a hit needs. `normalY` is the world-space y of the struck face's normal. */
export function hitFinish(hit: Struck, normalY = 0): Struckness {
  const kind = hitSurface(hit, normalY), mesh = hit.object as THREE.Mesh;
  if (kind === 'flesh') return { kind, finish: 'flesh' };
  // An undrawn shape that stands for something else, such as a parked car, says what it stands for.
  const standsFor = mesh.userData.struckAs as ((at: THREE.Vector3, normalY: number) => { finish: FinishKind; colour: string }) | undefined;
  if (standsFor && hit.point) return { kind, ...standsFor(hit.point, normalY) };
  const list = mesh.material as THREE.Material | THREE.Material[] | undefined;
  const material = (Array.isArray(list) ? list[hit.face?.materialIndex ?? 0] : list) as THREE.MeshStandardMaterial | undefined;
  const colour = new THREE.Color(), known = struckColour(hit, colour);
  if (known) colour.getHSL(hsl, THREE.SRGBColorSpace); else { hsl.h = 0; hsl.s = 0; hsl.l = .7; }
  const name = `${material?.name ?? ''} ${mesh.name}${material?.userData.nightShopWindow ? ' shop window' : ''}`, cover = mesh.userData.terrainCover as string | undefined;
  // Life-size furniture (`patchSurface`) numbers glazed counters, painted stall walls and stone stools alike as concrete.
  const glazed = kind === 'concrete' && mesh.userData.lifeSize === true && hsl.h >= .4 && hsl.h <= .7 && hsl.s >= .15;
  const finish = glazed ? 'tile' : classifyFinish({
    ...hsl, kind, metalness: material?.metalness ?? 0, roughness: material?.roughness ?? .8, normalY, name, cover,
    terrain: !!cover || mesh.userData.terrain === true || (!!material?.vertexColors && (material.roughness ?? 0) >= .9), opacity: material?.transparent ? material.opacity : 1,
  });
  return { kind, finish, ...(known ? { colour: `#${colour.getHexString()}` } : {}) };
}
