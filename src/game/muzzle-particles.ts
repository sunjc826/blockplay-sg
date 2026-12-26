import * as THREE from 'three';
import type { EffectStyle, FlareShape } from './fps-effect-styles';
import { flashPixels } from './festive-flash';

/**
 * What a shot throws out of the muzzle: tongues of flame that billow, thin and burn away, sparks, a breath of smoke, and
 * for a Christmas skin a handful of its own small shapes. Everything moves in the world, so it stays put when the view
 * turns, and is drawn with the gun, in one call. No shot is the same twice, and nothing is allocated while firing.
 */
export const MAX_BURST = 180;
export type BurstKind = 'flame' | 'spark' | 'smoke' | 'shape';
const SHAPES: readonly FlareShape[] = ['snowflake', 'peppermint', 'bow', 'star', 'coin', 'orange', 'tart', 'paper', 'ketupat', 'lapis', 'songket', 'flame', 'shell', 'mosaic', 'vanda', 'washing', 'coil', 'marigold', 'paisley', 'feather', 'grin', 'skull', 'bat', 'petal'];
/** How many pictures a particle's code has room for. */
export const PICTURES = 32;
const KIND: Record<BurstKind, number> = { flame: 0, spark: 1, smoke: 2, shape: 3 };
export interface BurstParticle {
  kind: BurstKind; age: number; life: number; seed: number;
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  /** Speed lost and speed gained downwards, a second. */
  drag: number; fall: number;
  /** Metres across at birth and at death. */
  from: number; to: number;
  turn: number; spin: number; tumble: number; alpha: number;
  /** Which of the pool's colours it is drawn in, and which picture a shape is. */
  tint: number; cell: number;
}
/** How each skin's shapes leave: how many, how wide in metres, and how they come down. */
export const SHAPE_MOTION: Readonly<Record<FlareShape, { count: number; size: number; speed: number; drag: number; fall: number; life: number; tumble: number; spin: number }>> = {
  snowflake: { count: 6, size: .095, speed: 1.9, drag: 5, fall: .5, life: .62, tumble: 3, spin: 3 },
  peppermint: { count: 4, size: .08, speed: 2.2, drag: 2.2, fall: 6, life: .55, tumble: 0, spin: 14 },
  bow: { count: 3, size: .12, speed: 1.9, drag: 3.6, fall: 2.6, life: .6, tumble: 7, spin: 2 },
  star: { count: 6, size: .1, speed: 2.3, drag: 6, fall: .2, life: .5, tumble: 0, spin: 1.5 },
  coin: { count: 4, size: .085, speed: 2.2, drag: 2.4, fall: 5, life: .55, tumble: 11, spin: 1 },
  orange: { count: 3, size: .095, speed: 2, drag: 2.6, fall: 4.5, life: .58, tumble: 0, spin: 7 },
  tart: { count: 3, size: .09, speed: 1.9, drag: 2.6, fall: 5, life: .55, tumble: 5, spin: 3 },
  ketupat: { count: 3, size: .1, speed: 1.9, drag: 2.8, fall: 4.5, life: .58, tumble: 6, spin: 4 },
  lapis: { count: 4, size: .08, speed: 2.1, drag: 2.4, fall: 5, life: .55, tumble: 7, spin: 3 },
  songket: { count: 6, size: .085, speed: 2.2, drag: 5.5, fall: .6, life: .55, tumble: 4, spin: 2 },
  flame: { count: 5, size: .095, speed: 1.7, drag: 5, fall: -.8, life: .5, tumble: 0, spin: .6 },
  shell: { count: 5, size: .11, speed: 2.3, drag: 6, fall: .3, life: .5, tumble: 0, spin: 1 },
  mosaic: { count: 4, size: .08, speed: 2.2, drag: 2.4, fall: 5.5, life: .55, tumble: 8, spin: 5 },
  vanda: { count: 4, size: .1, speed: 1.9, drag: 5, fall: .8, life: .62, tumble: 3, spin: 3 },
  coil: { count: 4, size: .09, speed: 2.1, drag: 2.4, fall: 5, life: .55, tumble: 0, spin: 10 },
  marigold: { count: 4, size: .09, speed: 1.9, drag: 4.4, fall: 2, life: .6, tumble: 3, spin: 4 },
  paisley: { count: 5, size: .1, speed: 2.2, drag: 5.5, fall: .6, life: .55, tumble: 4, spin: 2 },
  grin: { count: 4, size: .1, speed: 1.9, drag: 4.2, fall: 2.4, life: .6, tumble: 0, spin: .7 },
  skull: { count: 4, size: .1, speed: 1.9, drag: 4.4, fall: 1.6, life: .6, tumble: 0, spin: .7 },
  bat: { count: 5, size: .13, speed: 2.6, drag: 3.4, fall: -1.4, life: .62, tumble: 5, spin: .4 },
  petal: { count: 5, size: .09, speed: 1.9, drag: 5.4, fall: .8, life: .68, tumble: 5, spin: 2.4 },
  feather: { count: 4, size: .125, speed: 1.9, drag: 5.4, fall: .9, life: .68, tumble: 4, spin: 1.5 },
  washing: { count: 4, size: .1, speed: 2, drag: 4.4, fall: 1.4, life: .62, tumble: 5, spin: 2 },
  paper: { count: 9, size: .055, speed: 2.7, drag: 6, fall: .9, life: .7, tumble: 13, spin: 9 },
};
export interface BurstShot {
  at: THREE.Vector3; /** Unit axes of the muzzle: to its right, up, and out along the bore. */ right: THREE.Vector3; up: THREE.Vector3; ahead: THREE.Vector3;
  carry: { x: number; y: number; z: number };
  /** The weapon's kick (about 1) and how much flash its muzzle device lets out (1 bare, about a tenth suppressed). */
  power: number; size: number; shape?: FlareShape;
  /** 0 from the hip, 1 with the muzzle in the middle of the view. */
  aimed: number; reduced: boolean;
  /** Which of the pool's colours to use, the share of the usual number of pieces, and how much larger each is drawn: for shots seen from across a street. */
  tint?: number; share?: number; swell?: number;
}
/** How many weapons' colours a pool can show at once. */
export const TINTS = 8;

/** Adds one shot's particles, dropping the oldest when the pool is full. */
export function emitBurst(pool: BurstParticle[], shot: BurstShot, random: () => number = Math.random, most = MAX_BURST) {
  const { at, right, up, ahead, carry, aimed } = shot, open = Math.min(1.3, shot.size), scale = Math.sqrt(open) * Math.min(1.35, .75 + .3 * shot.power), few = (shot.reduced ? .5 : 1) * (shot.share ?? 1), swell = shot.swell ?? 1, tint = shot.tint ?? 0, cell = shot.shape ? SHAPES.indexOf(shot.shape) : 0;
  const span = (lo: number, hi: number) => lo + (hi - lo) * random();
  const add = (kind: BurstKind, angle: number, out: number, along: number, p: Pick<BurstParticle, 'life' | 'drag' | 'fall' | 'from' | 'to' | 'alpha'> & Partial<BurstParticle>) => {
    if (pool.length >= most) pool.shift();
    const c = Math.cos(angle) * out, s = Math.sin(angle) * out;
    pool.push({ kind, age: 0, seed: random(), x: at.x + ahead.x * .015, y: at.y + ahead.y * .015, z: at.z + ahead.z * .015,
      vx: right.x * c + up.x * s + ahead.x * along + carry.x, vy: right.y * c + up.y * s + ahead.y * along + carry.y, vz: right.z * c + up.z * s + ahead.z * along + carry.z,
      turn: random() * Math.PI * 2, spin: 0, tumble: 0, tint, cell, ...p, from: p.from * swell, to: p.to * swell });
  };
  // Aimed, the fire is in front of what is being shot at: there is less of it, and it is thinner.
  const clear = 1 - .6 * aimed;
  // A jet down the bore, and tongues out of the sides that never sit at the same angles twice.
  const jets = Math.max(1, Math.round((shot.reduced ? 3 : 6) * open * (shot.share ?? 1))), tongues = Math.max(1, Math.round((5 + Math.floor(random() * 4)) * open * few)), roll = random() * Math.PI * 2;
  for (let i = 0; i < jets; i++) add('flame', random() * Math.PI * 2, span(0, .9) * scale, span(2.5, 9) * scale, { life: span(.06, .125), drag: 17, fall: -.6, from: .09 * scale, to: span(.17, .27) * scale, alpha: .95 * clear });
  for (let i = 0; i < tongues; i++) add('flame', roll + (i + span(-.3, .3)) * Math.PI * 2 / tongues, span(1.8, 5) * scale, span(.4, 2.4) * scale, { life: span(.05, .12), drag: 16, fall: -.8, from: .07 * scale, to: span(.12, .22) * scale, alpha: .9 * clear });
  const sparks = Math.round((5 + random() * 6) * open * few * (1 - .4 * aimed));
  for (let i = 0; i < sparks; i++) add('spark', random() * Math.PI * 2, Math.pow(random(), .7) * 5.5, span(1.5, 9), { life: span(.09, .3), drag: 4.5, fall: 7, from: span(.004, .008), to: .002, alpha: 1 });
  if (!shot.reduced && aimed < .5 && few > .5) add('smoke', random() * Math.PI * 2, span(.1, .5), span(.6, 1.6), { life: span(.3, .5), drag: 5, fall: -.5, from: .05 * scale, to: span(.2, .3) * scale, alpha: .13, spin: span(-1, 1) });
  if (!shot.shape) return;
  const m = SHAPE_MOTION[shot.shape], count = Math.max(1, Math.round(m.count * Math.min(1, open) * few * (1 - .5 * aimed))), start = random() * Math.PI * 2;
  // Thrown clear of the line of sight rather than along it.
  for (let i = 0; i < count; i++) add('shape', start + (i + span(-.35, .35)) * Math.PI * 2 / count, span(.65, 1.25) * m.speed, span(.2, 1.1) * m.speed, { life: span(.75, 1.2) * m.life * (1 - .35 * aimed), drag: m.drag, fall: m.fall,
    from: m.size * .45, to: m.size * span(.75, 1.2), alpha: 1 - .55 * aimed, spin: shot.reduced ? 0 : span(-1, 1) * m.spin, tumble: shot.reduced ? 0 : m.tumble * span(.6, 1.4), turn: shot.shape === 'bow' || shot.shape === 'star' || shot.shape === 'flame' || shot.shape === 'washing' || shot.shape === 'feather' || shot.shape === 'grin' || shot.shape === 'skull' || shot.shape === 'bat' ? Math.PI / 2 + span(-.5, .5) : random() * Math.PI * 2 });
}

/** What a festival's grenade throws out as it goes off: its shapes, tossed up and falling slowly. `size` is how wide each is, in metres. */
export function emitConfetti(pool: BurstParticle[], burst: { at: BurstShot['at']; shapes: readonly FlareShape[]; count: number; size: number; reduced?: boolean; speed?: number }, random: () => number = Math.random, most = MAX_BURST) {
  const span = (lo: number, hi: number) => lo + (hi - lo) * random(), count = Math.round(burst.count * (burst.reduced ? .4 : 1));
  for (let i = 0; i < count; i++) {
    if (pool.length >= most) pool.shift(); const a = i * 2.39996 + random(), up = span(.25, 1), out = Math.sqrt(1 - up * up), v = span(5, 11) * (burst.speed ?? 1), size = burst.size * span(.7, 1.25);
    pool.push({ kind: 'shape', age: 0, seed: random(), x: burst.at.x, y: burst.at.y + .3, z: burst.at.z, vx: Math.cos(a) * out * v, vy: up * v, vz: Math.sin(a) * out * v, turn: span(-.5, .5), spin: burst.reduced ? 0 : span(-1.2, 1.2), tumble: burst.reduced ? 0 : span(0, 1.6), tint: 0,
      cell: SHAPES.indexOf(burst.shapes[i % burst.shapes.length]), life: span(1.1, 1.9), drag: 2.4, fall: 5, from: size * .5, to: size, alpha: 1 });
  }
}

export function advanceBurst(pool: BurstParticle[], dt: number) {
  const step = Math.max(0, Math.min(dt, .1));
  let kept = 0;
  for (const p of pool) {
    p.age += step; if (p.age >= p.life) continue;
    const slow = Math.exp(-p.drag * step);
    p.vx *= slow; p.vy = p.vy * slow - p.fall * step; p.vz *= slow;
    p.x += p.vx * step; p.y += p.vy * step; p.z += p.vz * step; p.turn += p.spin * step;
    pool[kept++] = p;
  }
  pool.length = kept;
}
/** How wide a particle is, `t` of the way through its life. Flames and shapes are thrown open and then only creep. */
export const burstWidth = (p: Pick<BurstParticle, 'from' | 'to'>, t: number) => p.from + (p.to - p.from) * (1 - (1 - t) ** 3);

const CELL = 64;
function shapeAtlas() {
  const data = new Uint8Array(CELL * SHAPES.length * CELL * 4);
  SHAPES.forEach((shape, n) => { const cell = flashPixels(shape, CELL); for (let y = 0; y < CELL; y++) data.set(cell.subarray(y * CELL * 4, (y + 1) * CELL * 4), (y * SHAPES.length + n) * CELL * 4); });
  const texture = new THREE.DataTexture(data, CELL * SHAPES.length, CELL, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace; texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearMipmapLinearFilter; texture.generateMipmaps = true; texture.needsUpdate = true;
  return texture;
}
const vertexShader = `attribute vec3 centre; attribute vec4 lay; attribute vec4 look;
uniform vec3 core[TINTS], star[TINTS], cone[TINTS], hot[TINTS], smoke[TINTS];
varying vec2 vAt; varying vec4 vLook; varying float vCell; varying vec3 vCore, vStar, vCone, vHot, vSmoke;
void main() {
  // lay: the long axis on screen, then half the width and half the length.
  vec2 p = position.xy, along = lay.xy, across = vec2(-along.y, along.x);
  // look.x packs three things: the kind, then the picture (one of PICTURES), then the colours.
  float code = look.x; int tint = int(floor(code / ${PICTURES * 4}.0 + .001)); code -= float(tint) * ${PICTURES * 4}.0; vCell = floor(code / 4.0 + .01); code -= vCell * 4.0;
  vCore = core[tint]; vStar = star[tint]; vCone = cone[tint]; vHot = hot[tint]; vSmoke = smoke[tint];
  vAt = p; vLook = vec4(code, look.yzw);
  #ifdef IN_WORLD
  vec4 view = vec4(centre, 1.0);
  #else
  vec4 view = viewMatrix * vec4(centre, 1.0);
  #endif
  view.xy += across * p.x * lay.z + along * p.y * lay.w;
  gl_Position = projectionMatrix * view;
}`;
const fragmentShader = `uniform sampler2D shapes;
varying vec2 vAt; varying vec4 vLook; varying float vCell; varying vec3 vCore, vStar, vCone, vHot, vSmoke;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), f.x), f.y); }
void main() {
  // look: which kind, how far through its life, its own random number, and how solid.
  vec3 core = vCore, star = vStar, cone = vCone, hot = vHot, smoke = vSmoke; float cell = floor(vCell + .5);
  float kind = vLook.x, t = vLook.y, seed = vLook.z * 91.7, a = 0.0, glow = 0.0; vec3 c;
  if (kind < .5) {
    // Fire: a blob eaten away by drifting noise, white at its hottest and reddening as it thins.
    vec2 q = vec2(vAt.x * (1.25 + .35 * vAt.y), vAt.y); float r = length(q); if (r > 1.0) discard;
    vec2 n = vAt * 1.9 + vec2(seed, seed * .37 - t * 2.6); float churn = noise(n) * .5 + noise(n * 2.2 + 7.1) * .3 + noise(n * 4.7 + 3.3) * .2;
    float heat = (1.0 - r) * 1.35 + (churn - .5) * 1.5 - t * .95;
    // Soft where it is thin, so tongues run into one another instead of overlapping like cut paper.
    a = smoothstep(0.0, .62, heat) * smoothstep(1.0, .55, r) * (1.0 - t * t * .6); heat *= 1.0 - .4 * t;
    vec3 deep = cone * cone; c = mix(deep * .7, deep, smoothstep(.05, .3, heat)); c = mix(c, star * mix(vec3(1.0), star, .6), smoothstep(.25, .65, heat)); c = mix(c, core * 1.1, smoothstep(.6, 1.05, heat)); glow = .42;
  } else if (kind < 1.5) {
    float w = 1.0 - abs(vAt.x), l = 1.0 - abs(vAt.y); a = w * w * smoothstep(0.0, .6, l) * (1.0 - t * t); c = mix(core, hot, smoothstep(.25, 1.0, t)) * 1.3; glow = .9;
  } else if (kind < 2.5) {
    float r = length(vAt); if (r > 1.0) discard;
    float churn = noise(vAt * 1.8 + seed + t); a = smoothstep(0.0, .75, (1.0 - r) * 1.2 + churn - .55) * (1.0 - t) * smoothstep(0.0, .12, t); c = smoke;
  } else {
    vec2 uv = clamp(vAt * .5 + .5, .02, .98); vec4 s = texture2D(shapes, vec2((uv.x + cell) / ${SHAPES.length}.0, uv.y));
    // Lit by the flash it came out of, then by its own light, then gone.
    a = s.a * smoothstep(1.0, .62, t); c = s.rgb * (1.0 + .25 * (1.0 - smoothstep(0.0, .15, t))); glow = .06;
  }
  a *= vLook.w; if (a < .004) discard;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  // Partly laid on and partly added, so fire keeps its colour against a bright sky and still glows in the dark.
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - glow));
}`;

/** `world` draws with everything else, for other people's shots, rather than with the gun in the player's hands. */
export function createMuzzleParticles(view: THREE.Scene, options: { world?: boolean; most?: number } = {}) {
  const most = options.most ?? MAX_BURST;
  const pool: BurstParticle[] = [], atlas = shapeAtlas(), quad = new THREE.PlaneGeometry(2, 2), geometry = new THREE.InstancedBufferGeometry();
  geometry.index = quad.index; geometry.setAttribute('position', quad.getAttribute('position'));
  const stream = (name: string, size: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(most * size), size); a.setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, a); return a; };
  const centre = stream('centre', 3), lay = stream('lay', 4), look = stream('look', 4);
  const color = () => ({ value: Array.from({ length: TINTS }, () => new THREE.Color()) }), uniforms = { shapes: { value: atlas }, core: color(), star: color(), cone: color(), hot: color(), smoke: color() };
  const material = new THREE.ShaderMaterial({ name: 'Muzzle particles', uniforms, defines: { TINTS, ...(options.world ? { IN_WORLD: '' } : {}) }, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(geometry, material); mesh.name = 'fps-muzzle-particles'; mesh.frustumCulled = false; mesh.userData.fpsEffect = true; mesh.raycast = () => {};
  // Sorted as something at the muzzle, so a scope's glass is drawn over it.
  if (!options.world) mesh.position.z = -1.2; else mesh.renderOrder = 3; view.add(mesh);
  // One quad of no size until the first shot, so the shader and its pipeline are ready while the game loads.
  geometry.instanceCount = 1;
  const at = new THREE.Vector3(), speed = new THREE.Vector3(), turn = new THREE.Quaternion(), toView = new THREE.Matrix4();
  const tints: string[] = []; let nextTint = 0;
  const colour = (style: EffectStyle, tint: number) => { uniforms.core.value[tint].set(style.flare.core); uniforms.star.value[tint].set(style.flare.star); uniforms.cone.value[tint].set(style.flare.cone); uniforms.hot.value[tint].set(style.spark.cold); uniforms.smoke.value[tint].set(style.smoke); };
  return {
    mesh, pool: pool as readonly BurstParticle[],
    paint(style: EffectStyle) {
      colour(style, 0);
    },
    /** The slot holding this weapon's colours, taking over the oldest one when all are used. */
    tint(style: EffectStyle) {
      let slot = tints.indexOf(style.id); if (slot < 0) { slot = nextTint; nextTint = (nextTint + 1) % TINTS; tints[slot] = style.id; colour(style, slot); }
      return slot;
    },
    emit(shot: BurstShot) { emitBurst(pool, shot, Math.random, most); },
    confetti(burst: Parameters<typeof emitConfetti>[1]) { emitConfetti(pool, burst, Math.random, most); },
    update(dt: number, camera: THREE.Camera) {
      if (!pool.length) { if (mesh.visible && geometry.instanceCount > 1) mesh.visible = false; return; }
      advanceBurst(pool, dt); toView.copy(camera.matrixWorld).invert(); turn.setFromRotationMatrix(toView);
      let n = 0;
      for (const p of pool) {
        at.set(p.x, p.y, p.z).applyMatrix4(toView); if (at.z > -.06) continue;
        const t = p.age / p.life, width = burstWidth(p, t) / 2; let x = Math.cos(p.turn), y = Math.sin(p.turn), across = width, length = width;
        if (p.kind === 'flame' || p.kind === 'spark') {
          // Drawn out along the way it is travelling on screen, which is not the way it is travelling when it is going away.
          speed.set(p.vx, p.vy, p.vz).applyQuaternion(turn); const depth = -at.z, sx = speed.x + at.x * speed.z / depth, sy = speed.y + at.y * speed.z / depth, fast = Math.hypot(sx, sy);
          if (fast > 1e-4) { x = sx / fast; y = sy / fast; }
          length = p.kind === 'spark' ? Math.max(width * 1.5, fast * .011) : width * (1 + Math.min(1.1, fast * .32));
        } else if (p.tumble) across = width * (.25 + .75 * Math.abs(Math.cos(p.age * p.tumble * 2 + p.seed * 6)));
        // A shape's picture stands on its long axis.
        centre.setXYZ(n, at.x, at.y, at.z); lay.setXYZW(n, x, y, across, length); look.setXYZW(n, KIND[p.kind] + p.cell * 4 + p.tint * PICTURES * 4, t, p.seed, p.alpha); n++;
      }
      geometry.instanceCount = Math.max(2, n); for (let i = n; i < 2; i++) lay.setXYZW(i, 1, 0, 0, 0);
      centre.needsUpdate = lay.needsUpdate = look.needsUpdate = true; mesh.visible = n > 0;
    },
    reset() { pool.length = 0; if (geometry.instanceCount > 1) mesh.visible = false; },
    dispose() { mesh.removeFromParent(); geometry.dispose(); quad.dispose(); material.dispose(); atlas.dispose(); },
  };
}
