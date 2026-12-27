import * as THREE from 'three';

/**
 * The clouds of smoke and gas standing in a scene, as volumes rather than meshes. Whoever owns a cloud (a grenade,
 * a combat event) lists it here each frame, and `volumetrics.ts` draws the list by stepping through the air.
 *
 * Each owner also keeps an ordinary mesh for the same cloud, its stand-in. That is what shows wherever the volume
 * pass does not run: light graphics settings, software renderers, thermal sights, the view from overhead, mirrors.
 * Every view must show one or the other. A view with neither would see through smoke that hides everybody else.
 */
export interface SmokeVolume {
  /** Middle of the cloud's foot. */
  x: number; y: number; z: number;
  /** The radius and height that block sight (`smokeBetween` in arena-rules.ts). The cloud is drawn a little past them. */
  radius: number; height: number;
  /** 0–1: thin while it builds and as it clears. */
  density: number;
  color: THREE.Color;
  /** Any number; clouds with different ones billow differently. */
  seed: number;
}
export interface SmokeField {
  /** The clouds each owner has up this frame. */
  volumes: Map<string, readonly SmokeVolume[]>;
  standIns: Set<THREE.Object3D>;
}
/** How many clouds one view draws; the farthest are left out past this. Events hold ten at most (`PUFFS`), and the rest is for grenades. */
export const MAX_SMOKE_VOLUMES = 16;
/** Light lost per metre in a full cloud: about a tenth is left after two metres. */
export const SMOKE_EXTINCTION = 1.3;
/** The drawn cloud's reach past the one that blocks sight, so its ragged edge lies outside and not inside. */
export const SMOKE_MARGIN = 1.1;

export function smokeField(scene: THREE.Object3D): SmokeField {
  return scene.userData.smokeField ??= { volumes: new Map(), standIns: new Set() } satisfies SmokeField;
}

/** Draws without the stand-in meshes, for a view the volume pass is about to serve. */
export function withoutStandIns<T>(field: SmokeField, draw: () => T): T {
  const hidden = [...field.standIns].filter(object => object.visible);
  hidden.forEach(object => { object.visible = false; });
  try { return draw(); } finally { hidden.forEach(object => { object.visible = true; }); }
}

/** How far inside the cloud a point is: 1 at the middle of its foot, 0 at its drawn edge, negative outside. The shader has the same line. */
export function smokeShape(volume: Pick<SmokeVolume, 'x' | 'y' | 'z' | 'radius' | 'height'>, x: number, y: number, z: number) {
  const r = Math.hypot(x - volume.x, z - volume.z) / (volume.radius * SMOKE_MARGIN), h = Math.max(0, y - volume.y) / (volume.height * SMOKE_MARGIN);
  return y < volume.y - 1 ? -1 : 1 - r ** 4 - h ** 4;
}

/**
 * For the passes that shade what lies behind smoke: how much of it shows, 0–1, from the alpha of the volume pass. Four
 * smoothed taps average its 4 x 4 start pattern, which would show as a weave otherwise.
 */
export const SMOKE_LEFT_GLSL = /* glsl */`
float smokeLeft(sampler2D smoke, vec2 uv){
  // From the nearest corner between its pixels, where each tap is an even average of four.
  vec2 size = vec2(textureSize(smoke, 0)), t = 1.0 / size; uv = floor(uv * size + .5) * t;
  return .25 * (textureLod(smoke, uv + t, 0.0).a + textureLod(smoke, uv - t, 0.0).a + textureLod(smoke, uv + vec2(t.x, -t.y), 0.0).a + textureLod(smoke, uv + vec2(-t.x, t.y), 0.0).a);
}`;

const sphere = new THREE.Sphere();
/** The clouds a camera can see, nearest first. */
export function visibleSmoke(field: SmokeField, frustum: THREE.Frustum, eye: THREE.Vector3): SmokeVolume[] {
  const seen: { volume: SmokeVolume; away: number }[] = [];
  for (const list of field.volumes.values()) for (const volume of list) {
    if (volume.density <= .005 || volume.radius <= 0) continue;
    const reach = SMOKE_MARGIN * Math.hypot(volume.radius, volume.height / 2);
    sphere.center.set(volume.x, volume.y + volume.height / 2, volume.z); sphere.radius = reach;
    if (frustum.intersectsSphere(sphere)) seen.push({ volume, away: eye.distanceTo(sphere.center) - reach });
  }
  return seen.sort((a, b) => a.away - b.away).slice(0, MAX_SMOKE_VOLUMES).map(s => s.volume);
}
