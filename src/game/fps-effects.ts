import { createBulletHoleMaterial, createDecalAtlas, decalTile, withInstanceOpacity } from './fps-impact-material';
import * as THREE from 'three';
import { advanceCasings, casingFade, caseSize, ejectCasing, MAX_CASINGS, type Casing } from './fps-casings';
import { advanceImpacts, type GroundLookup, clearImpactField, createImpactField, debrisScale, impactDust, impactRing, MAX_DEBRIS, MAX_IMPACTS, MAX_SCORCHES, MAX_SPARKS, recordDecal, recordImpact, scorchAlpha, scorchRelief, sparkHeat, sparkStreak, type ImpactKind } from './fps-impacts';
import { SURFACE_LOOKS, type DecalKind, type SurfaceKind } from './fps-surfaces';
import { advanceMuzzle, createMuzzle, igniteMuzzle, muzzleShape, resetMuzzle } from './fps-muzzle';
import { MAX_ROUNDS_IN_FLIGHT } from './fps-projectiles';
import { advanceSplashes, clearSplashField, createSplashField, dropletScale, MAX_DROPLETS, MAX_SPLASHES, recordSplash, splashColumn, splashFoam, splashRings } from './fps-splashes';
import type { ImpactProfile } from './fps-impact-profile';
import { ISSUED_STYLE, type CaseShape, type EffectStyle } from './fps-effect-styles';
import { createMuzzleParticles } from './muzzle-particles';
import { createFestiveCasings } from './festive-casings';
import { disturbFoliage } from './foliage-disturbance';
import { advanceShotSmoke, MAX_SHOT_SMOKE, recordShotSmoke, shotSmokeOpacity, type ShotSmoke } from './fps-shot-smoke';

/**
 * Everything a shot leaves behind, drawn. The arcs, lifetimes and shapes are
 * owned by the pure modules beside this one; this file is the part that cannot
 * run without a renderer, and it is deliberately the only part that knows what
 * a `THREE.InstancedMesh` is.
 *
 * Every pool is allocated once at its ceiling and drawn as a single object:
 * one instanced draw for the brass, one for the impact rings, one for the dust
 * and smoke, one for the scorches (every material's mark shares one atlas), one
 * for the chips, splinters, shards and droplets a struck surface throws, one
 * batched `LineSegments` for every spark in the air, one for the faint shot
 * wakes, and four for water: the foam rings and a billboard pool shared by
 * the spray columns and droplets. Nothing is created or disposed while firing, which is what
 * keeps a held trigger from sawing at the allocator on a software renderer.
 *
 * The whole world-space tree is flagged `fpsEffect`, so the engine's raycasts
 * filter it out wholesale: brass on the floor can never stop a bullet.
 *
 * Weapon colours come from an `EffectStyle` rather than from a constant here, so
 * a premium weapon flares, traces and ejects in its own colours without this
 * file knowing anything about the armoury. Because the pools are shared and a
 * player can switch weapons while their last burst is still in the air, each
 * spawn is tagged with the style that made it and is drawn in that style for
 * the rest of its life — switching weapons never retints the brass already on
 * the floor or the marks already on the wall. Shot wakes stay neutral grey,
 * distinct from every weapon's coloured, luminous tracer.
 */
export type { ImpactKind };

/** Wisps of barrel smoke alight at once, beyond the dust the impacts throw. */
const MAX_SMOKE = 10;
const PUFFS_PER_IMPACT = 3;
const IMPACT_PUFF_CAPACITY = MAX_IMPACTS * PUFFS_PER_IMPACT;
const PUFF_CAPACITY = IMPACT_PUFF_CAPACITY + MAX_SMOKE;

interface Smoke { x: number; y: number; z: number; vy: number; drift: number; age: number; life: number }

/**
 * A soft radial disc as raw bytes rather than a canvas, so no DOM is touched
 * and the falloff is exactly the alpha curve written here.
 */
function radialTexture(size: number, edge: number) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (x + .5) / size * 2 - 1, dy = (y + .5) / size * 2 - 1;
    const distance = Math.min(1, Math.hypot(dx, dy));
    const falloff = Math.round(Math.pow(Math.max(0, 1 - distance), edge) * 255);
    const i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 255;
    data[i + 3] = falloff;
  }
  return finishTexture(data, size);
}
/** Tapered, slightly curled wisps, rather than repeated round dust blobs. */
function wakeTexture(size: number) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size * 2 - 1, v = (y + .5) / size * 2 - 1;
    const curl = u + Math.sin(v * 5) * .17;
    const alpha = Math.pow(Math.max(0, 1 - Math.hypot(curl, v)), 1.5) * (.78 + .22 * Math.sin(v * 13 + u * 7));
    const i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 255; data[i + 3] = Math.round(alpha * 255);
  }
  return finishTexture(data, size);
}
function finishTexture(data: Uint8Array, size: number) {
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace; texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
/**
 * A plume of thrown water seen side on: a dense white core at the base that
 * narrows upward and breaks into clumps under a ragged top. Row 0 is the bottom.
 */
function columnTexture(size: number) {
  const data = new Uint8Array(size * size * 4);
  const hash = (x: number, y: number) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  const noise = (x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * sx, bottom = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * sx;
    return top + (bottom - top) * sy;
  };
  const smooth = (lo: number, hi: number, x: number) => { const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + .5) / size * 2 - 1, v = (y + .5) / size;
    const width = .5 - .28 * v, core = Math.exp(-Math.pow(u / width, 2) * 2.2);
    const clumps = smooth(.35, .7, noise(u * 7 + 3, v * 9) * .65 + noise(u * 15, v * 19) * .35);
    const top = 1 - smooth(.62, .95, v + (noise(u * 5, 2.5) - .5) * .3);
    const alpha = core * top * (v < .3 ? 1 : 1 - smooth(.3, .75, v) * (1 - clumps)) * (u * u < .98 ? 1 : 0);
    const i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 255;
    data[i + 3] = Math.round(Math.max(0, Math.min(1, alpha * 1.15)) * 255);
  }
  return finishTexture(data, size);
}
/**
 * A soft annulus in alpha, peaking at `peak` of the radius: a ripple ring seen
 * from above, whose foam is brightest on the crest and gone either side of it.
 */
function ringTexture(size: number, peak: number, width: number) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (x + .5) / size * 2 - 1, dy = (y + .5) / size * 2 - 1;
    const off = (Math.hypot(dx, dy) - peak) / width, i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 255;
    data[i + 3] = Math.round(Math.exp(-off * off) * (Math.hypot(dx, dy) < 1 ? 255 : 0));
  }
  return finishTexture(data, size);
}

/** One case striking the floor: where, how fast it came down, and how big it is. */
export interface CasingLanding { x: number; y: number; z: number; speed: number; diameter: number; length: number }
export function createFpsEffects(world: THREE.Scene, view: THREE.Scene, options: { worldLight?: boolean; style?: EffectStyle; reduced?: () => boolean } = {}) {
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [], textures: THREE.Texture[] = [];
  const keep = <T extends THREE.BufferGeometry>(g: T) => { geometries.push(g); return g; };
  const hold = <T extends THREE.Material>(m: T) => { materials.push(m); return m; };
  const paint = <T extends THREE.Texture>(t: T) => { textures.push(t); return t; };

  // Every style this round can draw in, by id. A spawn stores its style's id
  // and looks it back up here, so a case thrown by the rifle keeps its brass
  // after the player has swapped to the support weapon. Two entries in
  // practice, one per equipped weapon.
  const known = new Map<string, EffectStyle>();
  let current: EffectStyle = options.style ?? ISSUED_STYLE;
  known.set(current.id, current);
  const styleOf = (tag?: string) => (tag && known.get(tag)) || current;
  const root = new THREE.Group(); root.name = 'fps-effects'; root.userData.fpsEffect = true; root.frustumCulled = false; world.add(root);
  const soft = paint(radialTexture(64, 1.6)), blob = paint(radialTexture(64, .9));

  // --- muzzle -------------------------------------------------------------
  const muzzle = createMuzzle();
  const flare = new THREE.Group(); flare.name = 'fps-muzzle-flare'; flare.visible = false;
  // Transparent and double-sided, three draws back faces then front faces and
  // flags the material changed for each, rebuilding its shader key twice a
  // frame. Additive light and flat quads look the same in one pass: `forceSinglePass`.
  const additive = (color: string, map?: THREE.Texture) => hold(new THREE.MeshBasicMaterial({ color, ...(map ? { map } : {}), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false }));
  const flashCore = additive('#ffe6b4'), flashStar = additive('#ffd489', soft);
  const core = new THREE.Mesh(keep(new THREE.SphereGeometry(.026, 8, 6)), flashCore); core.position.z = -.02; flare.add(core);
  const star = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), flashStar); star.position.z = -.03; flare.add(star);
  // The fire itself: what the shot throws out, moving (muzzle-particles.ts). The two above are only its first bright instant.
  const burst = createMuzzleParticles(view);
  /** The guns bolted to vehicles that have fired, each with its own barrel to heat, and the last of them to light the street. */
  const mounts = new Map<THREE.Object3D, ReturnType<typeof createMuzzle>>(); let litMount: THREE.Object3D | null = null;
  /** The round that has left but not yet been drawn: it burns where the muzzle is once the gun has been posed for the frame. */
  let lit: { x: number; y: number; z: number } | null = null;
  // The viewmodel scene holds the weapon and two hands and nothing else, so a
  // light in it is nearly free and lights exactly what a real flash would.
  const viewLight = new THREE.PointLight('#ffca7a', 0, 2.2, 2); view.add(viewLight);
  // The map is a different matter: one point light is the whole budget, and it
  // is the only reason a flash brightens the wall you are standing next to.
  const worldLight = options.worldLight === false ? null : new THREE.PointLight('#ffb968', 0, 13, 2);
  if (worldLight) { worldLight.userData.fpsEffect = true; root.add(worldLight); }

  // --- brass --------------------------------------------------------------
  const casings: Casing[] = [];
  const landings: CasingLanding[] = [];
  // White base colour, because the brass tint arrives per instance: two weapons
  // firing into the same pool can leave two different colours of case on the floor.
  const casingMaterial = hold(new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: .85, roughness: .34 }));
  const casingMesh = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(.47, .5, 1, 8)), casingMaterial, MAX_CASINGS);
  casingMesh.name = 'fps-brass';
  casingMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); casingMesh.frustumCulled = false; casingMesh.userData.fpsEffect = true; root.add(casingMesh);

  // A skin's own cases, one more draw each and only once a loadout names them.
  const festive = new Map<CaseShape, ReturnType<typeof createFestiveCasings>>();
  const stock = (style: EffectStyle) => { const shape = style.brass.shape; if (shape && !festive.has(shape)) { const made = createFestiveCasings(shape, MAX_CASINGS); festive.set(shape, made); root.add(made.mesh); } };

  // --- impacts ------------------------------------------------------------
  const field = createImpactField();
  const quad = keep(new THREE.PlaneGeometry(1, 1));
  const ringMesh = new THREE.InstancedMesh(quad, additive('#ffffff', blob), MAX_IMPACTS);
  ringMesh.name = 'fps-impact-rings';
  ringMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); ringMesh.frustumCulled = false; ringMesh.userData.fpsEffect = true; root.add(ringMesh);

  const puffGeometry = keep(new THREE.PlaneGeometry(1, 1));
  const puffOpacity = new THREE.InstancedBufferAttribute(new Float32Array(PUFF_CAPACITY), 1).setUsage(THREE.DynamicDrawUsage);
  puffGeometry.setAttribute('effectOpacity', puffOpacity);
  const puffMaterial = hold(withInstanceOpacity(new THREE.MeshBasicMaterial({
    color: '#ffffff', map: soft, transparent: true, depthWrite: false, toneMapped: false,
  })));
  const puffMesh = new THREE.InstancedMesh(puffGeometry, puffMaterial, PUFF_CAPACITY);
  puffMesh.name = 'fps-puffs';
  puffMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); puffMesh.frustumCulled = false; puffMesh.userData.fpsEffect = true; root.add(puffMesh);

  const scorchGeometry = keep(new THREE.PlaneGeometry(1, 1));
  const atlas = createDecalAtlas(); paint(atlas.map); paint(atlas.normalMap);
  const scorchMaterial = hold(createBulletHoleMaterial(atlas, atlas.columns));
  const scorchOpacity = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SCORCHES), 1).setUsage(THREE.DynamicDrawUsage);
  const scorchDepth = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SCORCHES), 1).setUsage(THREE.DynamicDrawUsage);
  const scorchTile = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SCORCHES), 1).setUsage(THREE.DynamicDrawUsage);
  scorchGeometry.setAttribute('effectOpacity', scorchOpacity);
  scorchGeometry.setAttribute('impactDepth', scorchDepth);
  scorchGeometry.setAttribute('decalTile', scorchTile);
  const scorchMesh = new THREE.InstancedMesh(scorchGeometry, scorchMaterial, MAX_SCORCHES);
  scorchMesh.name = 'fps-scorches';
  scorchMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scorchMesh.frustumCulled = false; scorchMesh.userData.fpsEffect = true; root.add(scorchMesh);

  // Lit, opaque fragments: a low-poly stone stretched per instance into a chip,
  // a splinter, a flat shard or leaf, or a round droplet. They shrink out
  // rather than fade, so no transparency sort is needed.
  const debrisMesh = new THREE.InstancedMesh(keep(new THREE.IcosahedronGeometry(1, 0)),
    hold(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .62, metalness: .08, flatShading: true })), MAX_DEBRIS);
  debrisMesh.name = 'fps-debris';
  debrisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); debrisMesh.frustumCulled = false; debrisMesh.userData.fpsEffect = true; root.add(debrisMesh);

  // --- splashes --------------------------------------------------------------
  // Water throws back spray rather than sparks: see fps-splashes. Two draws:
  // the foam rings lying on the surface, and one billboard pool shared by every
  // droplet in the air and the white column standing over each entry point.
  const splashField = createSplashField();
  const foamRing = paint(ringTexture(64, .78, .12));
  const splashRingMesh = new THREE.InstancedMesh(quad, additive('#ffffff', foamRing), MAX_SPLASHES * 2);
  splashRingMesh.name = 'fps-splash-rings';
  splashRingMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); splashRingMesh.frustumCulled = false; splashRingMesh.userData.fpsEffect = true; root.add(splashRingMesh);
  // Normally blended, not additive: white spray has to show against a bright
  // sky as well as against the water, and adding white to sky shows nothing.
  // Droplets; the plume over each entry point; and the churned foam patch on
  // the surface. The plume and foam fade per instance rather than popping.
  const sprayMesh = new THREE.InstancedMesh(quad, hold(new THREE.MeshBasicMaterial({ color: '#ffffff', map: blob, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false })), MAX_DROPLETS);
  sprayMesh.name = 'fps-spray';
  sprayMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); sprayMesh.frustumCulled = false; sprayMesh.userData.fpsEffect = true; root.add(sprayMesh);
  const fading = (name: string, map: THREE.Texture) => {
    const geometry = keep(new THREE.PlaneGeometry(1, 1)), opacity = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SPLASHES), 1).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('effectOpacity', opacity);
    const mesh = new THREE.InstancedMesh(geometry, hold(withInstanceOpacity(new THREE.MeshBasicMaterial({ color: '#ffffff', map, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false }))), MAX_SPLASHES);
    mesh.name = name; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.userData.fpsEffect = true; root.add(mesh);
    return { mesh, opacity };
  };
  // The plume's base sits on the water, so the quad is shifted to stand on its bottom edge.
  const column = fading('fps-splash-column', paint(columnTexture(64))); column.mesh.geometry.translate(0, .5, 0);
  const foamPatch = fading('fps-splash-foam', blob);
  // Marina water renders at order 1. These transparent pools do not write
  // depth, so drawing them first lets the water paint over airborne spray
  // (only the tip above the water's screen silhouette survives). Composite
  // after the surface, retaining depth tests against water and solid cover.
  for (const mesh of [splashRingMesh, foamPatch.mesh, column.mesh, sprayMesh]) mesh.renderOrder = 2;
  const flat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
  const upright = new THREE.Quaternion(), turn = new THREE.Quaternion(), yawOnly = new THREE.Euler(0, 0, 0, 'YXZ');
  const spray = new THREE.Color('#e9f4f6'), foam = new THREE.Color('#d8eef0');

  const sparkGeometry = keep(new THREE.BufferGeometry());
  sparkGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_SPARKS * 6), 3));
  sparkGeometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(MAX_SPARKS * 6), 3));
  sparkGeometry.setDrawRange(0, 0);
  const sparkMesh = new THREE.LineSegments(sparkGeometry, hold(new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
  sparkMesh.name = 'fps-sparks';
  sparkMesh.frustumCulled = false; sparkMesh.userData.fpsEffect = true; root.add(sparkMesh);

  // --- tracers ------------------------------------------------------------
  const tracerMaterial = hold(new THREE.LineBasicMaterial({ color: '#ffe8b0', vertexColors: true, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  // A plain streak is one stretch of line; a striped one is laid in bands of its two colours.
  const BEAM_BANDS = 60, TRAIL_BANDS = 8;
  const streaks = (count: number) => { const g = keep(new THREE.BufferGeometry()); for (const name of ['position', 'color']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(count * 6), 3).setUsage(THREE.DynamicDrawUsage)); return g; };
  const stripe = new THREE.Color(1, 1, 1);
  const streak = (g: THREE.BufferGeometry, at: number, bands: number, x: number, y: number, z: number, dx: number, dy: number, dz: number) => {
    const p = g.getAttribute('position'), c = g.getAttribute('color'), n = current.tracer.stripe ? bands : 1;
    for (let i = 0; i < n; i++) for (const end of [0, 1]) { const k = (at + i) * 2 + end, t = (i + end) / n; p.setXYZ(k, x + dx * t, y + dy * t, z + dz * t); if (i % 2) c.setXYZ(k, stripe.r, stripe.g, stripe.b); else c.setXYZ(k, 1, 1, 1); }
    p.needsUpdate = c.needsUpdate = true; return at + n;
  };
  const beamGeometry = streaks(BEAM_BANDS);
  const beam = new THREE.LineSegments(beamGeometry, tracerMaterial); beam.frustumCulled = false; beam.visible = false; beam.userData.fpsEffect = true; root.add(beam);
  const trailGeometry = streaks(MAX_ROUNDS_IN_FLIGHT * TRAIL_BANDS);
  trailGeometry.setDrawRange(0, 0);
  // One batched draw for every round in the air, rather than a line object each.
  const trails = new THREE.LineSegments(trailGeometry, tracerMaterial);
  trails.frustumCulled = false; trails.visible = false; trails.userData.fpsEffect = true; root.add(trails);
  let beamTime = 0;

  // Soft, normally blended ribbons stay behind after the bright tracer passes.
  // One draw, separate from impact dust: thin wakes never borrow its dense alpha.
  const shotSmoke: ShotSmoke[] = [];
  const wakeGeometry = keep(new THREE.PlaneGeometry(1, 1));
  const wakeOpacity = new THREE.InstancedBufferAttribute(new Float32Array(MAX_SHOT_SMOKE), 1).setUsage(THREE.DynamicDrawUsage);
  wakeGeometry.setAttribute('effectOpacity', wakeOpacity);
  const wakeMesh = new THREE.InstancedMesh(wakeGeometry, hold(withInstanceOpacity(new THREE.MeshBasicMaterial({
    color: '#a4a7a9', map: paint(wakeTexture(64)), transparent: true, depthWrite: false,
  }))), MAX_SHOT_SMOKE);
  wakeMesh.name = 'fps-shot-smoke'; wakeMesh.count = 0;
  wakeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); wakeMesh.frustumCulled = false; wakeMesh.userData.fpsEffect = true; root.add(wakeMesh);

  const smoke: Smoke[] = [];
  const matrix = new THREE.Matrix4(), quaternion = new THREE.Quaternion(), position = new THREE.Vector3(), scale = new THREE.Vector3(), colour = new THREE.Color(), hotSpark = new THREE.Color();
  const axis = new THREE.Vector3(), forward = new THREE.Vector3(0, 0, 1), spin = new THREE.Quaternion();
  const right = new THREE.Vector3(), up = new THREE.Vector3(), back = new THREE.Vector3();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const pools = [casingMesh, ringMesh, puffMesh, scorchMesh, debrisMesh, splashRingMesh, sprayMesh, column.mesh, foamPatch.mesh];
  pools.forEach(mesh => {
    for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, hidden);
    mesh.instanceMatrix.needsUpdate = true;
  });
  pools.forEach(mesh => { for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, colour.setRGB(0, 0, 0)); mesh.instanceColor!.needsUpdate = true; });

  /**
   * Paints the parts of the rig that only ever belong to the weapon in hand:
   * the flare, its two lights and the tracer. Everything else is painted per
   * spawn in `update`, from the style that spawn was tagged with.
   */
  function applyStyle(style: EffectStyle) {
    current = style; known.set(style.id, style);
    flashCore.color.set(style.flare.core); flashStar.color.set(style.flare.star); burst.paint(style);
    viewLight.color.set(style.flare.light);
    // With a stripe the vertices carry both colours, since a line can only be darkened from its material's.
    tracerMaterial.color.set(style.tracer.colour); tracerMaterial.opacity = style.tracer.opacity; stock(style);
    if (style.tracer.stripe) { const a = tracerMaterial.color, b = stripe.set(style.tracer.stripe); stripe.setRGB(b.r / Math.max(.004, a.r), b.g / Math.max(.004, a.g), b.b / Math.max(.004, a.b)); }
    casingMaterial.metalness = style.brass.metalness; casingMaterial.roughness = style.brass.roughness;
    if (worldLight) { worldLight.color.set(style.flare.light); worldLight.distance = 13 * style.flare.reach; }
  }
  applyStyle(current);

  function eject(shot: { eject?: THREE.Object3D | null; camera: THREE.Camera; carry?: THREE.Vector3 }) {
    if (!shot.eject) return;
    // The viewmodel lives in camera space, so the port's world transform there
    // becomes a world one by carrying the camera's own rotation and origin.
    shot.eject.getWorldQuaternion(quaternion).premultiply(shot.camera.quaternion);
    shot.eject.getWorldPosition(position); shot.camera.localToWorld(position);
    right.set(1, 0, 0).applyQuaternion(quaternion); up.set(0, 1, 0).applyQuaternion(quaternion); back.set(0, 0, 1).applyQuaternion(quaternion);
    ejectCasing(casings, position, right, up, back, shot.carry ?? { x: 0, y: 0, z: 0 }, Math.random, current.id, current.casing);
  }

  return {
    eject,
    /** The cases that struck the floor in the last `update`, for whoever makes their sound. */
    landings: landings as readonly CasingLanding[],
    root, flare,
    get style() { return current; },
    /** Live counts, surfaced so a browser smoke can assert the effects ran. */
    get counts() { return { casings: casings.length, impacts: field.impacts.length, sparks: field.sparks.length, scorches: field.scorches.length, debris: field.debris.length, smoke: smoke.length, shotSmoke: shotSmoke.length, splashes: splashField.splashes.length, droplets: splashField.droplets.length }; },
    /** Re-parents the flare when the equipped weapon changes. */
    attachMuzzle(socket?: THREE.Object3D | null) { if (socket) socket.add(flare); else flare.removeFromParent(); },
    /**
     * Declares every look this round can draw in and picks the one in hand.
     * Called once per weapon change; the whole list is passed each time so the
     * styles of weapons not currently held stay resolvable for anything they
     * left lying in the world.
     */
    setStyles(styles: readonly EffectStyle[], active = 0) {
      styles.forEach(style => { known.set(style.id, style); stock(style); });
      applyStyle(styles[active] ?? styles[0] ?? current);
    },
    /**
     * One round leaves the barrel: the flare lights, a case leaves the port on
     * the weapon's own axes, and the barrel takes on a little heat.
     */
    fire(shot: { recoil: number; eject?: THREE.Object3D | null; camera: THREE.Camera; carry?: THREE.Vector3 }) {
      igniteMuzzle(muzzle, shot.recoil); lit = shot.carry ?? { x: 0, y: 0, z: 0 };
      eject(shot);
    },
    /** A gun bolted to a vehicle fires: its light, its hot barrel and, for whoever is riding with it, the case out of its side. */
    mounted(muzzle: THREE.Object3D, power: number, brass?: { gun: THREE.Object3D; calibre: number; carry: { x: number; y: number; z: number } }) {
      let state = mounts.get(muzzle); if (!state) mounts.set(muzzle, state = createMuzzle());
      igniteMuzzle(state, 0); state.power = power; litMount = muzzle;
      if (!brass) return;
      brass.gun.updateWorldMatrix(true, false); brass.gun.getWorldQuaternion(quaternion); position.set(.3, -.02, .05).applyMatrix4(brass.gun.matrixWorld);
      right.set(1, 0, 0).applyQuaternion(quaternion); up.set(0, 1, 0).applyQuaternion(quaternion); back.set(0, 0, 1).applyQuaternion(quaternion);
      known.set(ISSUED_STYLE.id, ISSUED_STYLE);
      // Thrown hard enough to clear the roof.
      ejectCasing(casings, position, right, up, back, { x: brass.carry.x + right.x * 1.5, y: brass.carry.y, z: brass.carry.z + right.z * 1.5 }, Math.random, ISSUED_STYLE.id, caseSize(brass.calibre));
    },
    /** The streak a hitscan round leaves between the muzzle and where it stopped. */
    beam(from: THREE.Vector3, to: THREE.Vector3) {
      beamGeometry.setDrawRange(0, streak(beamGeometry, 0, BEAM_BANDS, from.x, from.y, from.z, to.x - from.x, to.y - from.y, to.z - from.z) * 2);
      beamTime = .055;
      recordShotSmoke(shotSmoke, from, to, from.distanceTo(to));
    },
    /** Called with the resolved flight segment, including a round's final hit. */
    smokeTrail(from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }, travelled: number) {
      recordShotSmoke(shotSmoke, from, to, travelled);
    },
    /** A short streak behind each round still in the air, so a slow shot reads as travelling. */
    trails(rounds: readonly { position: { x: number; y: number; z: number }; direction: { x: number; y: number; z: number }; travelled: number }[]) {
      const count = Math.min(rounds.length, MAX_ROUNDS_IN_FLIGHT); let laid = 0;
      for (let i = 0; i < count; i++) {
        const round = rounds[i], tail = Math.min(round.travelled, 2.5);
        laid = streak(trailGeometry, laid, TRAIL_BANDS, round.position.x - round.direction.x * tail, round.position.y - round.direction.y * tail, round.position.z - round.direction.z * tail, round.direction.x * tail, round.direction.y * tail, round.direction.z * tail);
      }
      trailGeometry.setDrawRange(0, laid * 2); trails.visible = count > 0;
    },
    /**
     * `style` names the look of the weapon that fired the round, which for one
     * still in the air need not be the weapon now in hand. `surface` names what
     * it struck, which picks the debris, dust and mark (see fps-surfaces);
     * `widest` is the largest mark a narrow part has room for.
     */
    impact(point: THREE.Vector3, normal: THREE.Vector3, kind: ImpactKind = 'surface', energy = 1, style?: string, surface?: SurfaceKind, widest?: number) {
      const source = styleOf(style);
      recordImpact(field, point, normal, kind, energy, Math.random, source.id, source.impact, surface, widest);
      // A round into or beside a plant shakes it: more for a strike on leaves or wood than for a wall nearby.
      if (kind === 'surface') disturbFoliage(world, point, surface === 'foliage' || surface === 'wood' ? 2.6 : 1.5, Math.min(2.2, .55 + energy * .5));
    },
    /** A mark with no impact of its own, such as blood thrown onto a wall behind a body. */
    decal(point: THREE.Vector3, normal: THREE.Vector3, kind: DecalKind, radius: number) {
      recordDecal(field, point, normal, kind, radius);
    },
    /**
     * A round meeting water at `point`, travelling along `direction`. Water
     * leaves no scorch and throws no sparks, whatever the weapon, so a splash
     * carries no style; `profile` is the firing weapon's impact profile, so a
     * heavier calibre throws a bigger splash.
     */
    splash(point: THREE.Vector3, direction: THREE.Vector3, energy = 1, profile?: ImpactProfile) {
      recordSplash(splashField, point, direction, energy, Math.random, profile);
    },
    /**
     * Advances every pool and writes it into the buffers the renderer reads.
     * `groundY` is the floor brass lands on; `camera` billboards the puffs.
     * `ground` is what sparks and fragments land on, wherever they come down.
     */
    update(dt: number, camera: THREE.Camera, groundY = 0, ground?: GroundLookup) {
      if (advanceMuzzle(muzzle, dt) && flare.parent) {
        flare.getWorldPosition(position); camera.localToWorld(position);
        if (smoke.length >= MAX_SMOKE) smoke.shift();
        smoke.push({ x: position.x, y: position.y, z: position.z, vy: .22 + Math.random() * .16, drift: Math.random() * Math.PI * 2, age: 0, life: 1.1 + Math.random() * .6 });
      }
      for (const [barrel, state] of mounts) if (advanceMuzzle(state, dt)) {
        barrel.getWorldPosition(position); if (smoke.length >= MAX_SMOKE) smoke.shift();
        smoke.push({ x: position.x, y: position.y, z: position.z, vy: .3 + Math.random() * .2, drift: Math.random() * Math.PI * 2, age: 0, life: 1.2 + Math.random() * .7 });
      }
      landings.length = 0;
      advanceCasings(casings, dt, groundY, (casing, speed) => { landings.push({ x: casing.x, y: casing.y, z: casing.z, speed, diameter: casing.diameter, length: casing.length }); });
      advanceImpacts(field, dt, ground);
      advanceSplashes(splashField, dt);
      advanceShotSmoke(shotSmoke, dt);
      for (let i = smoke.length - 1; i >= 0; i--) {
        const wisp = smoke[i]; wisp.age += Math.max(0, Math.min(dt, .25));
        if (wisp.age >= wisp.life) { smoke.splice(i, 1); continue; }
        wisp.y += wisp.vy * dt; wisp.x += Math.cos(wisp.drift) * .06 * dt; wisp.z += Math.sin(wisp.drift) * .06 * dt;
      }
      beamTime = Math.max(0, beamTime - dt); beam.visible = beamTime > 0;

      burst.update(dt, camera);
      if (lit && flare.parent) {
        flare.getWorldPosition(position); flare.parent.getWorldQuaternion(quaternion);
        // From the hip the gun is held to one side; aimed, its muzzle comes to the middle of the view.
        const aimed = 1 - THREE.MathUtils.smoothstep(Math.abs(position.x), .04, .16);
        quaternion.premultiply(camera.quaternion); camera.localToWorld(position);
        right.set(1, 0, 0).applyQuaternion(quaternion); up.set(0, 1, 0).applyQuaternion(quaternion); back.set(0, 0, -1).applyQuaternion(quaternion);
        burst.emit({ at: position, right, up, ahead: back, carry: lit, power: muzzle.power, size: current.flare.size, shape: current.flare.shape, aimed, reduced: !!options.reduced?.() });
        burst.update(.004, camera);
      }
      lit = null;
      const shape = muzzleShape(muzzle);
      flare.visible = shape.live;
      if (shape.live) {
        const size = current.flare.size;
        flare.rotation.z = shape.roll;
        core.scale.set(shape.core * size, shape.core * size, shape.core * 2.6 * size);
        star.scale.setScalar((.08 + shape.core * .24) * size);
        flashCore.opacity = Math.min(1, shape.core * .7); flashStar.opacity = Math.min(1, shape.light * .55);
        flare.getWorldPosition(position);
        viewLight.position.copy(position); viewLight.intensity = shape.light * 5.5 * current.flare.reach;
        if (worldLight) { camera.localToWorld(position); worldLight.position.copy(position); worldLight.intensity = shape.light * 26 * current.flare.reach; }
      } else {
        viewLight.intensity = 0; if (worldLight) worldLight.intensity = 0;
      }
      if (litMount && worldLight) {
        const bright = muzzleShape(mounts.get(litMount)!).light * 26;
        if (bright > worldLight.intensity) { worldLight.position.copy(litMount.getWorldPosition(position)); worldLight.intensity = bright; }
        else if (!bright) litMount = null;
      }

      festive.forEach(own => { own.mesh.count = 0; });
      for (let i = 0; i < MAX_CASINGS; i++) {
        const casing = casings[i];
        if (!casing) { casingMesh.setMatrixAt(i, hidden); continue; }
        const fade = casingFade(casing), look = styleOf(casing.style).brass.shape, own = look && festive.get(look);
        quaternion.setFromAxisAngle(axis.set(casing.ax, casing.ay, casing.az), casing.angle);
        if (own) {
          own.size(casing, scale); position.set(casing.x, casing.y + (look === 'candy' ? casing.diameter : scale.x * .8) / 2, casing.z);
          own.mesh.setMatrixAt(own.mesh.count++, matrix.compose(position, quaternion, scale.multiplyScalar(fade))); casingMesh.setMatrixAt(i, hidden); continue;
        }
        casingMesh.setColorAt(i, colour.set(styleOf(casing.style).brass.colour));
        casingMesh.setMatrixAt(i, matrix.compose(position.set(casing.x, casing.y + casing.diameter / 2, casing.z), quaternion, scale.set(casing.diameter * fade, casing.length * fade, casing.diameter * fade)));
      }
      casingMesh.instanceMatrix.needsUpdate = true; casingMesh.instanceColor!.needsUpdate = true;
      festive.forEach(own => { own.mesh.instanceMatrix.needsUpdate = true; });

      for (let i = 0; i < MAX_IMPACTS; i++) {
        const impact = field.impacts[i];
        if (!impact) { ringMesh.setMatrixAt(i, hidden); continue; }
        const ring = impactRing(impact);
        quaternion.setFromUnitVectors(forward, axis.set(impact.nx, impact.ny, impact.nz));
        // Lifted off the surface by a hair, or it z-fights the wall it marks.
        ringMesh.setMatrixAt(i, matrix.compose(
          position.set(impact.x + impact.nx * .008, impact.y + impact.ny * .008, impact.z + impact.nz * .008),
          quaternion, scale.set(ring.scale, ring.scale, 1)));
        const ringStyle = styleOf(impact.style).ring;
        ringMesh.setColorAt(i, colour.set(impact.kind === 'target' ? ringStyle.target : ringStyle.surface).multiplyScalar(Math.min(1, ring.brightness)));
      }
      ringMesh.instanceMatrix.needsUpdate = true; ringMesh.instanceColor!.needsUpdate = true;

      camera.getWorldQuaternion(quaternion);
      for (let i = 0; i < PUFF_CAPACITY; i++) {
        const impact = i < IMPACT_PUFF_CAPACITY ? field.impacts[Math.floor(i / PUFFS_PER_IMPACT)] : undefined;
        const wisp = i >= IMPACT_PUFF_CAPACITY ? smoke[i - IMPACT_PUFF_CAPACITY] : undefined;
        if (impact) {
          const dust = impactDust(impact), dustStyle = styleOf(impact.style);
          const layer = i % PUFFS_PER_IMPACT, phase = impact.spin + layer * 2.094;
          const spread = dust.scale * dustStyle.dustScale * (1 - layer * .16);
          // A known surface lends the cloud its own colour: grey powder, sawdust, red mist.
          if (impact.surface) puffMesh.setColorAt(i, colour.set(SURFACE_LOOKS[impact.surface].dust.colour).lerp(hotSpark.set(dustStyle.smoke), .15 + layer * .1).multiplyScalar(impact.surface === 'flesh' ? 1 : .8));
          else puffMesh.setColorAt(i, colour.set(dustStyle.dust).lerp(hotSpark.set(dustStyle.smoke), .65 + layer * .15).multiplyScalar(.65));
          puffOpacity.setX(i, Math.max(0, Math.min(.95, dust.brightness * 1.25 * (1 - layer * .15))));
          puffMesh.setMatrixAt(i, spread > 0 ? matrix.compose(
            position.set(impact.x + impact.nx * dust.rise + Math.cos(phase) * dust.scale * .12,
              impact.y + impact.ny * dust.rise + dust.rise * (.35 + layer * .3),
              impact.z + impact.nz * dust.rise + Math.sin(phase) * dust.scale * .12),
            quaternion, scale.set(spread, spread, 1)) : hidden);
        } else if (wisp) {
          const t = wisp.age / wisp.life, size = .06 + t * .3;
          puffMesh.setColorAt(i, colour.set(current.smoke));
          puffOpacity.setX(i, Math.max(0, .34 * Math.min(1, t / .15) * Math.pow(1 - t, 1.4)));
          puffMesh.setMatrixAt(i, matrix.compose(position.set(wisp.x, wisp.y, wisp.z), quaternion, scale.set(size, size, 1)));
        } else { puffOpacity.setX(i, 0); puffMesh.setMatrixAt(i, hidden); }
      }
      puffMesh.instanceMatrix.needsUpdate = true; puffMesh.instanceColor!.needsUpdate = true; puffOpacity.needsUpdate = true;

      // Align each ribbon with the shot, facing the viewer. End-on wakes fade
      // away instead of stacking into a dark spot over the sights; close ones
      // also fade as the player walks through them. Real depth testing and fog
      // keep them behind cover and part of the scene.
      const wakeStrength = options.reduced?.() ? .45 : 1;
      for (let i = 0; i < shotSmoke.length; i++) {
        const wisp = shotSmoke[i], t = wisp.age / wisp.life;
        position.set(wisp.x, wisp.y, wisp.z);
        axis.set(wisp.dx, wisp.dy, wisp.dz);
        back.copy(camera.position).sub(position);
        const distance = back.length(); back.normalize();
        right.crossVectors(axis, back);
        const side = right.length(); right.normalize();
        up.crossVectors(back, right).normalize();
        if (side > .01) quaternion.setFromRotationMatrix(matrix.makeBasis(right, up, back));
        else camera.getWorldQuaternion(quaternion);
        const width = (.085 + t * .16) * (.85 + Math.sin(wisp.phase) * .15);
        wakeOpacity.setX(i, shotSmokeOpacity(wisp) * (.18 + .82 * side) * Math.min(1, Math.max(0, (distance - 1.2) / 2)) * wakeStrength);
        wakeMesh.setMatrixAt(i, matrix.compose(position, quaternion, scale.set(width, Math.max(width * 1.4, wisp.length * side), 1)));
      }
      wakeMesh.count = shotSmoke.length;
      wakeMesh.instanceMatrix.needsUpdate = true; wakeOpacity.needsUpdate = true;

      for (let i = 0; i < MAX_SCORCHES; i++) {
        const scorch = field.scorches[i];
        if (!scorch) { scorchOpacity.setX(i, 0); scorchDepth.setX(i, 0); scorchMesh.setMatrixAt(i, hidden); continue; }
        quaternion.setFromUnitVectors(forward, axis.set(scorch.nx, scorch.ny, scorch.nz));
        quaternion.multiply(spin.setFromAxisAngle(forward, scorch.spin));
        // Blood is not powder burn, so the weapon's scorch darkness never reaches it.
        scorchMesh.setColorAt(i, colour.setScalar(scorch.decal === 'blood' ? 1 : Math.max(.1, 1.7 - styleOf(scorch.style).scorch)));
        scorchTile.setX(i, decalTile(scorch.decal));
        scorchOpacity.setX(i, scorchAlpha(scorch));
        scorchDepth.setX(i, scorchRelief(scorch));
        scorchMesh.setMatrixAt(i, matrix.compose(
          position.set(scorch.x + scorch.nx * .006, scorch.y + scorch.ny * .006, scorch.z + scorch.nz * .006),
          quaternion, scale.set(scorch.radius * 2, scorch.radius * 2, 1)));
      }
      scorchMesh.instanceMatrix.needsUpdate = true; scorchMesh.instanceColor!.needsUpdate = true;
      scorchOpacity.needsUpdate = true; scorchDepth.needsUpdate = true; scorchTile.needsUpdate = true;

      for (let i = 0; i < MAX_DEBRIS; i++) {
        const piece = field.debris[i];
        if (!piece) { debrisMesh.setMatrixAt(i, hidden); continue; }
        const size = debrisScale(piece);
        quaternion.setFromAxisAngle(axis.set(piece.ax, piece.ay, piece.az), piece.angle);
        debrisMesh.setColorAt(i, colour.set(piece.colour));
        debrisMesh.setMatrixAt(i, matrix.compose(position.set(piece.x, piece.y, piece.z), quaternion, scale.set(piece.sx * size, piece.sy * size, piece.sz * size)));
      }
      debrisMesh.instanceMatrix.needsUpdate = true; debrisMesh.instanceColor!.needsUpdate = true;

      for (let i = 0; i < MAX_SPLASHES; i++) {
        const splash = splashField.splashes[i];
        if (!splash) { splashRingMesh.setMatrixAt(i * 2, hidden); splashRingMesh.setMatrixAt(i * 2 + 1, hidden); continue; }
        splashRings(splash).forEach((ring, j) => {
          quaternion.copy(flat).multiply(spin.setFromAxisAngle(forward, splash.spin + j));
          // A couple of millimetres proud of the water, or the two z-fight.
          splashRingMesh.setMatrixAt(i * 2 + j, ring.brightness > 0 ? matrix.compose(position.set(splash.x, splash.y + .006, splash.z), quaternion, scale.set(ring.radius * 2, ring.radius * 2, 1)) : hidden);
          splashRingMesh.setColorAt(i * 2 + j, colour.copy(foam).multiplyScalar(ring.brightness * .8));
        });
      }
      splashRingMesh.instanceMatrix.needsUpdate = true; splashRingMesh.instanceColor!.needsUpdate = true;

      // The column turns only about the vertical, as a real one would look from
      // anywhere around it; droplets face the camera outright.
      camera.getWorldQuaternion(quaternion);
      upright.setFromEuler(yawOnly.setFromQuaternion(quaternion, 'YXZ').set(0, yawOnly.y, 0, 'YXZ'));
      for (let i = 0; i < MAX_SPLASHES; i++) {
        const splash = splashField.splashes[i];
        const plume = splash && splashColumn(splash), patch = splash && splashFoam(splash);
        column.opacity.setX(i, plume ? Math.min(1, Math.sqrt(plume.brightness) * 1.05) : 0);
        column.mesh.setColorAt(i, spray);
        column.mesh.setMatrixAt(i, plume && plume.brightness > .005 ? matrix.compose(position.set(splash.x, splash.y + .01, splash.z), upright,
          scale.set(plume.width, plume.height, 1)) : hidden);
        foamPatch.opacity.setX(i, patch ? patch.opacity : 0);
        foamPatch.mesh.setColorAt(i, foam);
        foamPatch.mesh.setMatrixAt(i, patch && patch.opacity > .005 ? matrix.compose(position.set(splash.x, splash.y + .004, splash.z),
          spin.copy(flat).multiply(turn.setFromAxisAngle(forward, splash.spin)), scale.set(patch.radius * 2, patch.radius * 2, 1)) : hidden);
      }
      for (const fade of [column, foamPatch]) { fade.mesh.instanceMatrix.needsUpdate = true; fade.mesh.instanceColor!.needsUpdate = true; fade.opacity.needsUpdate = true; }
      for (let i = 0; i < MAX_DROPLETS; i++) {
        const drop = splashField.droplets[i];
        if (!drop) { sprayMesh.setMatrixAt(i, hidden); continue; }
        const size = dropletScale(drop);
        sprayMesh.setColorAt(i, spray);
        sprayMesh.setMatrixAt(i, matrix.compose(position.set(drop.x, drop.y, drop.z), quaternion, scale.set(size, size, 1)));
      }
      sprayMesh.instanceMatrix.needsUpdate = true; sprayMesh.instanceColor!.needsUpdate = true;

      const sparkPosition = sparkGeometry.getAttribute('position'), sparkColour = sparkGeometry.getAttribute('color');
      field.sparks.forEach((spark, i) => {
        const sparkStyle = styleOf(spark.style).spark;
        const heat = sparkHeat(spark), streak = sparkStreak(spark) * sparkStyle.streak, speed = Math.max(1e-6, Math.hypot(spark.vx, spark.vy, spark.vz));
        sparkPosition.setXYZ(i * 2, spark.x, spark.y, spark.z);
        sparkPosition.setXYZ(i * 2 + 1, spark.x - spark.vx / speed * streak, spark.y - spark.vy / speed * streak, spark.z - spark.vz / speed * streak);
        colour.set(sparkStyle.cold).lerp(hotSpark.set(sparkStyle.hot), heat).multiplyScalar(Math.pow(heat, 1.4));
        sparkColour.setXYZ(i * 2, colour.r, colour.g, colour.b);
        // The tail is dimmer than the head, which is what makes it read as motion.
        sparkColour.setXYZ(i * 2 + 1, colour.r * .15, colour.g * .15, colour.b * .15);
      });
      sparkPosition.needsUpdate = true; sparkColour.needsUpdate = true;
      sparkGeometry.setDrawRange(0, field.sparks.length * 2);
      sparkMesh.visible = field.sparks.length > 0;
    },
    reset() {
      festive.forEach(own => { own.mesh.count = 0; }); casings.length = 0; smoke.length = 0; shotSmoke.length = 0; wakeMesh.count = 0; clearImpactField(field); clearSplashField(splashField); resetMuzzle(muzzle);
      beamTime = 0; beam.visible = trails.visible = flare.visible = sparkMesh.visible = false;
      burst.reset(); lit = litMount = null; mounts.clear(); viewLight.intensity = 0; if (worldLight) worldLight.intensity = 0;
      trailGeometry.setDrawRange(0, 0); sparkGeometry.setDrawRange(0, 0);
      pools.forEach(mesh => {
        for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, hidden);
        mesh.instanceMatrix.needsUpdate = true;
      });
      pools.forEach(mesh => {
        for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, colour.setScalar(0));
        mesh.instanceColor!.needsUpdate = true;
      });
    },
    dispose() {
      flare.removeFromParent(); viewLight.removeFromParent(); root.removeFromParent();
      pools.forEach(mesh => mesh.dispose()); burst.dispose(); festive.forEach(own => own.dispose());
      wakeMesh.dispose();
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
    },
  };
}
export type FpsEffects = ReturnType<typeof createFpsEffects>;
