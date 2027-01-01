import * as THREE from 'three';
import { compileSettled } from './warm-render-objects';
import { FESTIVE_SHOTS, type EffectStyle } from './fps-effect-styles';

/**
 * What a round leaves behind it in the air: a short pale flash, a thread of vapour, and churned air that bends what is seen
 * through it. Each point of the path is lit, or stirred, as the round passes and settles from there. So how long a streak is
 * comes out of how fast the round flies, it looks the same at any frame rate, and it fades where the round struck instead of
 * vanishing with it. The flash and the vapour of every round are one draw, and the air is one pass over the finished picture.
 */
/** The flash: seconds it takes to cool by about two thirds, half its width in metres, and how wide its head is beside that. */
const FLASH = { hot: .004, width: .05, head: 1.1 };
/** How hard the air is churned, how wide in metres it opens, and how long it takes to settle. */
const AIR = { strength: .55, width: .17, lasts: .16 };
/** Lit by the day rather than by itself. */
const VAPOUR = { strength: .32, width: .08, lasts: .14 };

/** What the size of the round does to its trail, beside a 5.56's: how wide and how long the flash is, how wide the air is churned, how thick the vapour. */
export interface StreakBuild { glint: number; lasts: number; air: number; vapour: number }
const PISTOL: StreakBuild = { glint: 0.7, lasts: 0.7, air: 0.6, vapour: 0.3 }, RIFLE: StreakBuild = { glint: 1, lasts: 1, air: 1, vapour: 1 };
const BATTLE: StreakBuild = { glint: 1.5, lasts: 1.25, air: 1.6, vapour: 1.7 }, MAGNUM: StreakBuild = { glint: 1.95, lasts: 1.5, air: 2.2, vapour: 2.2 }, HEAVY: StreakBuild = { glint: 2.7, lasts: 1.9, air: 3.2, vapour: 2.9 };
/** By bore in mm. A 9 mm is wider than a rifle round but far weaker, so it is named rather than measured. */
export const streakBuild = (mm = 5.56): StreakBuild => mm >= 12 ? HEAVY : mm >= 10 ? MAGNUM : mm >= 8.8 ? PISTOL : mm >= 7 ? BATTLE : RIFLE;

/** The colour a trail carries, and how much of it: 0 is none, 1 all of it. `bright` is the flash's. The middle of the flash stays near white and the churned air has no colour whatever this says. */
export interface StreakPaint { colour: string; stripe?: string; dye: number; bright: number }
/** Skins whose shots have no tracer colour of their own. The camouflage ones are left out on purpose: they keep a plain trail. */
const SKIN_TRAILS: Record<string, string> = { 'skin-gold': '#ffcf5a', 'skin-orchid': '#c47ae0', 'skin-giftwrap': '#ffcf70', 'skin-tart': '#ffc25a', 'skin-flats': '#ffa860', 'skin-murukku': '#ffc060' };
const TIER_DYE: Record<string, number> = { ultra: .4, legendary: .5, ultimate: .55, mythic: .55 };
export function streakPaint(style: Pick<EffectStyle, 'id' | 'tracer'>): StreakPaint {
  const parts = style.id.split(':'), skin = parts.find(part => part.startsWith('skin-')) ?? '', bright = .7 + .3 * style.tracer.opacity;
  if (FESTIVE_SHOTS[skin]?.tracer) return { colour: style.tracer.colour, stripe: style.tracer.stripe, dye: .8, bright };
  if (SKIN_TRAILS[skin]) return { colour: SKIN_TRAILS[skin], dye: .7, bright };
  return { colour: style.tracer.colour, dye: TIER_DYE[parts[0]] ?? .1, bright };
}

interface Point { x: number; y: number; z: number }
export interface StreakRound {
  /** Metres a second, and how fast it falls in m/s². */
  velocity: number; drop: number;
  /** Where the round set off from, and where it is seen to begin: the muzzle, when it is flown from the shooter's eye. */
  origin: Point; start?: Point;
  /** Its bore in mm. */
  calibre?: number;
  paint: StreakPaint;
  /** Fired by whoever is looking: kept slimmer, so that it does not cover what is being aimed at. */
  own?: boolean;
}
export interface Streak {
  id: number;
  /** The round's own path: where it set off, where it is, and how far it sags from the straight line between them (g / 2v²). */
  origin: Point; head: Point; length: number; sag: number;
  /** From the origin to the muzzle. What is drawn starts there and has eased onto the round's own path `eased` metres on. */
  veer: Point; eased: number;
  velocity: number; own: boolean; build: StreakBuild; paint: StreakPaint;
  /** Seconds since the round stopped, or 0 while it still flies. */
  stopped: number; flying: boolean;
  /** Stopped since the last frame, which has yet to show the end of its path. */
  fresh: boolean;
}
export const MAX_STREAKS = 96;
/** Seen from behind the gun a streak is nearly end-on, so the shooter's own cools this much slower to look as long as anyone else's. */
export const OWN_SLOWER = 2.6;
/** Long enough that a streak leaves the muzzle along the barrel rather than bending across the view. */
export const EASED = 14;
/** A point of the drawn path, `d` metres along. It depends on nothing that changes as the round flies on, so what hangs in the air stays put. */
export function streakPoint(s: Pick<Streak, 'origin' | 'head' | 'length' | 'sag' | 'veer' | 'eased'>, d: number): Point {
  const t = s.length > 0 ? d / s.length : 0, u = Math.min(1, Math.max(0, d / s.eased)), aside = 1 - u * u * (3 - 2 * u);
  return { x: s.origin.x + (s.head.x - s.origin.x) * t + s.veer.x * aside, y: s.origin.y + (s.head.y - s.origin.y) * t + s.veer.y * aside + s.sag * d * (s.length - d), z: s.origin.z + (s.head.z - s.origin.z) * t + s.veer.z * aside };
}
/** How far behind the head there is still anything to draw, in seconds: of the flash, and of the air or the vapour. */
const LIT = 4.2, settles = (part: { lasts: number }) => part.lasts * 2.6;

/**
 * Follows the rounds in the air. One no longer listed has stopped: its streak stays where it was and fades. `describe` is
 * asked about each round once, when it is first seen.
 */
export function followRounds<R extends { id: number; position: Point }>(streaks: Streak[], rounds: readonly R[], describe: (round: R) => StreakRound) {
  const live = new Set<number>();
  for (const round of rounds) {
    live.add(round.id);
    let streak = streaks.find(s => s.id === round.id);
    if (!streak) {
      if (streaks.length >= MAX_STREAKS) streaks.shift();
      const { origin: o, start = o, velocity, drop, own, calibre, paint } = describe(round), fast = Math.max(1, velocity);
      streaks.push(streak = { id: round.id, origin: { ...o }, head: { ...o }, length: 0, sag: drop / (2 * fast ** 2), veer: { x: start.x - o.x, y: start.y - o.y, z: start.z - o.z }, eased: EASED, velocity: fast, own: !!own, build: streakBuild(calibre), paint, stopped: 0, flying: true, fresh: false });
    }
    reach(streak, round.position);
  }
  for (const streak of streaks) if (streak.flying && !live.has(streak.id)) { streak.flying = false; streak.fresh = true; }
}
function reach(streak: Streak, { x, y, z }: Point) {
  streak.head = { x, y, z }; streak.length = Math.hypot(x - streak.origin.x, y - streak.origin.y, z - streak.origin.z);
}
/** Ends a round's streak where it struck, which is short of where its last step would have taken it. */
export function endStreak(streaks: Streak[], id: number, at: Point) {
  const streak = streaks.find(s => s.id === id); if (!streak) return;
  reach(streak, at); streak.flying = false; streak.fresh = true;
  // Against something close the path has to have met the round's by the time it gets there.
  streak.eased = Math.max(.01, Math.min(streak.eased, streak.length));
}
export function advanceStreaks(streaks: Streak[], dt: number) {
  const step = Math.max(0, Math.min(dt, .1));
  for (let i = streaks.length - 1; i >= 0; i--) {
    const s = streaks[i]; if (s.flying) continue;
    // A round crosses a room within one frame. What it left is shown once as it was at the strike, or it would never be seen.
    if (s.fresh) { s.fresh = false; continue; }
    s.stopped += step; if (s.stopped > Math.max(settles(AIR), settles(VAPOUR)) * s.build.lasts) streaks.splice(i, 1);
  }
}

/** Anywhere but straight onto the canvas the picture is tone mapped afterwards, which greys a white. The flash and the vapour are raised to come out as they do there. */
const TONED = [2.4, 1.6] as const;
/** What a trail with no paint is made of. */
const PALE = new THREE.Color('#edf2ff');
const SEGMENTS = 14, INSTANCES = MAX_STREAKS * 3;
const vertexShader = `attribute vec3 tail, head, tint; attribute vec4 band, look, shape, path; attribute vec3 veer;
uniform float pixels;
varying vec2 vAt, vSide; varying float vWide, vClear, vAway, vLasts; varying vec3 vTint; varying vec4 vBand, vLook; varying float vBehind, vAlong;
void main() {
  // look: kind (0 flash, 1 its head, 2 vapour), speed, seconds since it stopped, brightness. shape: half width, widest angle, metres kept clear at the muzzle, seconds to open, which is half of what it takes to settle.
  // path: metres from the origin to the tail, metres to the head, metres over which it eases off the muzzle, sag. As streakPoint has it.
  vTint = tint; vBand = band; vLook = look; vClear = shape.z; vLasts = shape.w * 2.0;
  vec3 a = (viewMatrix * vec4(tail, 1.0)).xyz, b = (viewMatrix * vec4(head, 1.0)).xyz, off = mat3(viewMatrix) * veer, rise = mat3(viewMatrix) * vec3(0.0, path.w, 0.0); float whole = max(1e-4, distance(a, b));
  float pixel = pixels / projectionMatrix[1][1];
  if (look.x > .5 && look.x < 1.5) {
    b += off * (1.0 - smoothstep(0.0, path.z, path.y));
    float deep = max(.05, -b.z), r = clamp(shape.x, deep * pixel * 2.2, max(deep * shape.y, deep * pixel * 2.2));
    vAt = position.xy; vBehind = 0.0; vAlong = path.y; b.xy += position.xy * r;
    gl_Position = b.z > -.05 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * vec4(b, 1.0); return;
  }
  // Cut at the eye, so a round going past does not fold over the picture.
  float from = 0.0, to = 1.0, near = -.06;
  if (a.z > near && b.z > near) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  if (a.z > near) from = (near - a.z) / (b.z - a.z); else if (b.z > near) to = (near - a.z) / (b.z - a.z);
  vec3 p = mix(a, b, from), q = mix(a, b, to);
  // Spaced by how it looks on screen rather than evenly along the path, but not all of it spent on the first metre.
  float s = position.y * .5 + .5, close = max(1.5, -p.z), far = max(1.5, -q.z), t = s * close / mix(far, close, s);
  float d = path.x + whole * mix(from, to, t), u = clamp(d / path.z, 0.0, 1.0);
  vec3 at = mix(p, q, t) + off * (1.0 - u * u * (3.0 - 2.0 * u)) + rise * d * (path.y - d);
  vec3 side = cross((b - a) / whole - off * 6.0 * u * (1.0 - u) / path.z + rise * (path.y - 2.0 * d), at); float sideways = length(side); side = sideways > 1e-5 ? side / sideways : vec3(1.0, 0.0, 0.0);
  float deep = max(.05, length(at)), slim = deep * pixel * 2.4, wide = clamp(shape.x, slim, max(slim, deep * shape.y));
  vAt = position.xy; vAlong = d; vBehind = path.y - d; vAway = deep;
  // Disturbed air and vapour open out from the path; light does not.
  if (shape.w > 0.0) wide = max(slim, wide * (.22 + .78 * (1.0 - exp(-(vBehind / look.y + look.z) / shape.w))));
  vec4 flat0 = projectionMatrix * vec4(at, 1.0), flat1 = projectionMatrix * vec4(at + side * .01, 1.0); vSide = flat1.xy / flat1.w - flat0.xy / flat0.w; vSide.x *= projectionMatrix[1][1] / projectionMatrix[0][0];
  vSide = length(vSide) > 1e-7 ? normalize(vSide) : vec2(1.0, 0.0); vWide = wide / deep;
  gl_Position = projectionMatrix * vec4(at + side * position.x * wide, 1.0);
}`;
/**
 * Where on the path a pixel is. With MSAA a pixel the quad only clips is worked out at its middle, outside the quad, and at the
 * far tip of a streak seen end-on that lands hundreds of metres past the head: an age so far below zero that exp(-age) is
 * infinite, and infinity times nothing is NaN. Bloom spreads one such pixel over the whole picture, which blinks black.
 */
const ON_PATH = `float behind = clamp(vBehind, 0.0, 4000.0), route = clamp(vAlong, 0.0, 4000.0);`;
const fragmentShader = `varying float vClear, vLasts; uniform float cooling; uniform vec3 mist; uniform vec2 lift; // seconds the flash takes to cool; the light on the vapour; how far each is raised, flash first
varying vec2 vAt; varying vec3 vTint; varying vec4 vBand, vLook; varying float vBehind, vAlong;
float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float noise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }
void main() {
  ${ON_PATH}
  vec3 dye = vTint, white = mix(vec3(1.0, .97, .9), dye, .12), c; float a, lay;
  if (vLook.x > 1.5) {
    // A thread that wanders, frays and thins. It is lit, not lit up: darker by night, and it covers rather than adds.
    float age = behind / vLook.y + vLook.z, worn = age / vLasts, x = vAt.x + (noise(route * .9) - .5) * min(1.0, worn) * .9 + (noise(route * 3.1 + 9.0) - .5) * min(1.0, worn) * .4;
    float thread = exp(-x * x * mix(30.0, 7.0, min(1.0, worn))) * smoothstep(1.0, .75, abs(vAt.x)), torn = smoothstep(worn * .5 - .3, worn * .5 + .35, noise(route * 1.7 + 4.0) * .65 + noise(route * 5.3) * .35);
    a = thread * torn * exp(-worn) * vLook.w * smoothstep(0.0, .5, behind) * smoothstep(vClear * .3, vClear, route); if (a < .004) discard;
    gl_FragColor = vec4(mist * (vBand.w > .5 && fract(route / .7) > .5 ? vBand.rgb : vTint), 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a * lift.y, a); return;
  }
  if (vLook.x < .5) {
    vec3 own = dye; if (vBand.w > .5 && fract(route / .7) > .5) own = vBand.rgb;
    float age = behind / vLook.y + vLook.z, heat = exp(-age / cooling);
    float x = abs(vAt.x), u = x / mix(.26, 1.0, heat), edge = smoothstep(1.0, .7, x), nose = smoothstep(0.0, .22, behind + vLook.z * vLook.y);
    // White only at the head; behind it the weapon's own colour, deepening as it cools.
    float core = exp(-u * u * 46.0) * pow(heat, .6), halo = exp(-u * u * 6.5) * edge * pow(heat, .75); vec3 deep = own * own * own * own, warm = mix(deep, own * own, heat);
    c = (mix(own, white, heat) * core * 1.2 + warm * halo * .9) * nose; a = (core + halo * .75) * nose; lay = .85;
  } else {
    float r = length(vAt); if (r > 1.0) discard; float fade = exp(-vLook.z / .014), soft = (1.0 - r) * (1.0 - r);
    c = (white * exp(-r * r * 30.0) * 1.2 + mix(dye * dye, dye, .4) * soft * .8) * fade; a = (exp(-r * r * 26.0) + soft * .4) * fade; lay = .5;
  }
  a = clamp(a * vLook.w, 0.0, 1.0); if (a < .004) discard;
  // Hue and strength apart: encoding them together bleaches a faint glow to cream.
  gl_FragColor = vec4(c / max(1e-4, max(c.r, max(c.g, c.b))), 1.0);
  #include <colorspace_fragment>
  // Partly laid on and partly added, so a streak keeps its colour against a noon sky and still glows at night.
  gl_FragColor = vec4(gl_FragColor.rgb * a * lift.x, a * lay);
}`;

/** Churned air, first half: how far each wake pushes the picture aside, in rolling rings that settle. Wakes that cross are summed here. */
const pushShader = `uniform highp sampler2D solid; uniform vec2 texel; uniform vec3 settling; // strength, metres of the shooter's own wake kept, metres over which it goes
varying vec2 vAt, vSide; varying float vWide, vClear, vAway, vLasts; varying vec4 vLook; varying float vBehind, vAlong;
float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float noise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }
void main() {
  ${ON_PATH}
  // A wake behind a wall is not seen through it.
  if (gl_FragCoord.z > texture2D(solid, gl_FragCoord.xy * texel).r) discard;
  float age = behind / vLook.y + vLook.z, worn = age / vLasts, x = vAt.x, edge = 1.0 - x * x; edge *= edge;
  float still = exp(-worn) * smoothstep(0.0, .3, behind) * smoothstep(vClear * .3, vClear, route) * (1.0 - smoothstep(18.0, 40.0, vAway));
  // The shooter's own wake is gone before it could lie over whoever is being shot at.
  if (vLook.w > .5) still *= 1.0 - smoothstep(settling.y, settling.y + settling.z, route);
  // Rings, unevenly spaced, that lean back at the rim the way a wake does; and the hollow the bullet left down the middle.
  float turn = route * 5.2 + noise(route * .7) * 5.0 + abs(x) * 2.8 - age * 24.0, fine = smoothstep(2.6, .7, fwidth(turn)), ring = sin(turn) * fine, hollow = sin(x * 3.14159);
  float across = hollow * (.75 + .55 * ring), along = cos(turn) * .7 * fine;
  vec2 way = vec2(-vSide.y, vSide.x);
  // The rim of each ring catches a little of the light it bends, so it can be seen against plain sky and road.
  gl_FragColor = vec4((vSide * across + way * along) * min(vWide * .95, .045), (ring * .5 + hollow * .5) * .3, 0.0) * edge * still * settling.x;
}`;
/** Second half: the picture seen through the sum. However many wakes cross, it is never pushed further than MOST_PUSH of its height. */
const MOST_PUSH = .016;
const airShader = `uniform sampler2D picture, pushed; uniform vec2 size;
void main() {
  vec2 at = gl_FragCoord.xy / size; vec3 sum = texture2D(pushed, at).rgb;
  vec2 push = sum.xy / (1.0 + length(sum.xy) / ${MOST_PUSH}); float shade = sum.z / (1.0 + abs(sum.z) / .16);
  gl_FragColor = vec4(texture2D(picture, clamp(at + push * vec2(size.y / size.x, 1.0), .001, .999)).rgb * (1.0 + shade), 1.0);
}`;

export function createBulletStreaks(parent: THREE.Object3D, options: { reduced?: () => boolean } = {}) {
  const streaks: Streak[] = [], quad = new THREE.PlaneGeometry(2, 2, 1, SEGMENTS);
  const pool = (instances: number) => {
    const geometry = new THREE.InstancedBufferGeometry(); geometry.index = quad.index; geometry.setAttribute('position', quad.getAttribute('position'));
    const stream = (name: string, size: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(instances * size), size); a.setUsage(THREE.DynamicDrawUsage); geometry.setAttribute(name, a); return a; };
    const a = { tail: stream('tail', 3), head: stream('head', 3), tint: stream('tint', 3), band: stream('band', 4), look: stream('look', 4), shape: stream('shape', 4), path: stream('path', 4), veer: stream('veer', 3) };
    // One instance of nothing until the first shot, so the shader and its pipeline are ready while the game loads.
    geometry.instanceCount = 1; return { geometry, ...a, all: Object.values(a) };
  };
  const lit = pool(INSTANCES), air = pool(MAX_STREAKS), pixels = { value: 2 / 1080 };
  const uniforms = { pixels, cooling: { value: FLASH.hot }, mist: { value: new THREE.Vector3() }, lift: { value: new THREE.Vector2(1, 1) } };
  const material = new THREE.ShaderMaterial({ name: 'Bullet streaks', uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const mesh = new THREE.Mesh(lit.geometry, material); mesh.name = 'fps-bullet-streaks'; mesh.frustumCulled = false; mesh.userData.fpsEffect = true; mesh.raycast = () => {}; mesh.renderOrder = 3; parent.add(mesh);
  // A scope draws the same streaks at its own size, so the thinnest a streak may be is set for each picture.
  const view = new THREE.Vector4();
  mesh.onBeforeRender = renderer => { renderer.getCurrentViewport(view); pixels.value = 2 / Math.max(1, view.w); if (renderer.getRenderTarget()) uniforms.lift.value.set(...TONED); else uniforms.lift.value.set(1, 1); material.uniformsNeedUpdate = true; };
  // The air goes in passes of its own, over a copy of the finished picture, and only while some of it is still moving.
  const pushes = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false });
  const airUniforms = { pixels, solid: { value: null as THREE.Texture | null }, texel: { value: new THREE.Vector2(.5, .5) }, picture: { value: null as THREE.Texture | null }, pushed: { value: pushes.texture }, size: { value: new THREE.Vector2(1, 1) }, settling: { value: new THREE.Vector3(AIR.strength, 2.5, 4.5) } };
  const plain = { uniforms: airUniforms, vertexShader, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, forceSinglePass: true };
  const pushMaterial = new THREE.ShaderMaterial({ ...plain, name: 'Bullet air push', fragmentShader: pushShader, transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
  const airMaterial = new THREE.ShaderMaterial({ ...plain, name: 'Bullet air', fragmentShader: airShader, blending: THREE.NoBlending });
  const sheet = (m: THREE.ShaderMaterial) => { const scene = new THREE.Scene(), drawn = new THREE.Mesh(air.geometry, m); drawn.frustumCulled = false; scene.add(drawn); return scene; };
  const pushScene = sheet(pushMaterial), airScene = sheet(airMaterial);
  let picture: THREE.FramebufferTexture | null = null, churning = false, day = 1;
  const colour = new THREE.Color(), stripe = new THREE.Color(), cleared = new THREE.Color(), size = new THREE.Vector2();
  /** Both passes, onto the canvas. */
  function drawAir(renderer: THREE.WebGLRenderer, camera: THREE.Camera, solid: THREE.Texture | null) {
    renderer.getDrawingBufferSize(size);
    if (!picture || picture.image.width !== size.x || picture.image.height !== size.y) { picture?.dispose(); picture = new THREE.FramebufferTexture(size.x, size.y); picture.minFilter = picture.magFilter = THREE.LinearFilter; }
    const w = Math.max(1, Math.ceil(size.x / 2)), h = Math.max(1, Math.ceil(size.y / 2)); if (pushes.width !== w || pushes.height !== h) pushes.setSize(w, h);
    airUniforms.solid.value = solid; airUniforms.picture.value = picture; airUniforms.size.value.copy(size); airUniforms.texel.value.set(1 / w, 1 / h); pixels.value = 2 / Math.max(1, size.y);
    airMaterial.uniformsNeedUpdate = pushMaterial.uniformsNeedUpdate = true;
    const clear = renderer.autoClear, target = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(); renderer.getClearColor(cleared); renderer.autoClear = false;
    renderer.setRenderTarget(null);
    // An earlier pass may have left another texture unit active.
    renderer.state.activeTexture(renderer.getContext().TEXTURE0); renderer.copyFramebufferToTexture(picture);
    renderer.setRenderTarget(pushes); renderer.setClearColor(0, 0); renderer.clear(true, false, false); renderer.render(pushScene, camera);
    renderer.setRenderTarget(null); renderer.setClearColor(cleared, alpha); renderer.render(airScene, camera);
    renderer.setRenderTarget(target); renderer.autoClear = clear;
  }
  return {
    mesh, streaks: streaks as readonly Streak[],
    /** Daylight: about 1 at noon, near 0 at night. It lights the vapour, and the flash is let burn a little longer without it. */
    light(amount: number) { day = Math.min(1, Math.max(0, amount)); uniforms.mist.value.set(.8, .82, .85).multiplyScalar(day); },
    /** Whether any air is still moving. A frame without any costs nothing. */
    get churning() { return churning; },
    /** Draws the churned air over the canvas, which holds the finished world and not yet the gun. `solid` is the depth of that world. */
    bend(renderer: THREE.WebGLRenderer, camera: THREE.Camera, solid: THREE.Texture | null) { if (churning && solid) drawAir(renderer, camera, solid); return churning && !!solid; },
    warm: (renderer: THREE.WebGLRenderer, camera: THREE.Camera) => Promise.all([pushScene, airScene].map(scene => compileSettled(renderer, scene, camera))),
    /** Takes hold of the air's programs without drawing. */
    compile(renderer: THREE.WebGLRenderer, camera: THREE.Camera) { for (const scene of [pushScene, airScene]) renderer.compile(scene, camera); },
    /** Draws the air once while loading, as the driver only makes a pipeline on first use. The caller repaints. */
    use(renderer: THREE.WebGLRenderer, camera: THREE.Camera) { drawAir(renderer, camera, null); },
    follow<R extends { id: number; position: Point }>(rounds: readonly R[], describe: (round: R) => StreakRound) { followRounds(streaks, rounds, describe); },
    end(id: number, at: Point) { endStreak(streaks, id, at); },
    update(dt: number) {
      const dark = 1 - day, hot = FLASH.hot * (1 + .6 * dark), calm = !!options.reduced?.(); let n = 0, m = 0;
      advanceStreaks(streaks, dt); uniforms.cooling.value = hot;
      for (const s of streaks) {
        if (s.length < .01) continue;
        const { build, paint, own } = s, wider = Math.sqrt(build.air), sharp = Math.sqrt(build.glint), slower = (own ? OWN_SLOWER : 1) * build.lasts;
        const put = (into: typeof lit, i: number, kind: number, seconds: number, speed: number, since: number, bright: number, width: number, angle: number, clear: number, opens: number) => {
          // Only as much of the path as still shows: metres along to the oldest part of it, and that point of the line from origin to head.
          const d = Math.max(0, s.length - Math.max(0, seconds) * speed), t = d / s.length;
          into.tail.setXYZ(i, s.origin.x + (s.head.x - s.origin.x) * t, s.origin.y + (s.head.y - s.origin.y) * t, s.origin.z + (s.head.z - s.origin.z) * t); into.head.setXYZ(i, s.head.x, s.head.y, s.head.z);
          into.tint.setXYZ(i, colour.r, colour.g, colour.b); into.band.setXYZW(i, stripe.r, stripe.g, stripe.b, paint.stripe ? 1 : 0);
          into.look.setXYZW(i, kind, speed, since, bright); into.shape.setXYZW(i, width, angle, clear, opens); into.path.setXYZW(i, d, s.length, s.eased, s.sag); into.veer.setXYZ(i, s.veer.x, s.veer.y, s.veer.z);
        };
        colour.set(paint.colour).lerp(PALE, 1 - paint.dye); stripe.set(paint.stripe ?? paint.colour).lerp(PALE, 1 - paint.dye);
        if (!calm && s.stopped < settles(AIR) * build.lasts) put(air, m++, 0, settles(AIR) * build.lasts - s.stopped, s.velocity, s.stopped, own ? 1 : 0, AIR.width * build.air, (own ? .035 : .07) * wider, own ? .5 : 3, AIR.lasts * build.lasts * .5);
        if (s.stopped < settles(VAPOUR) * build.lasts) {
          // Coloured vapour is let show a little in the dark, where plain vapour has nothing to light it.
          const lift = 1 + 1.6 * dark * paint.dye; colour.multiplyScalar(lift); stripe.multiplyScalar(lift);
          put(lit, n++, 2, settles(VAPOUR) * build.lasts - s.stopped, s.velocity, s.stopped, Math.min(.9, VAPOUR.strength * build.vapour * (1 + 1.1 * paint.dye)), VAPOUR.width * build.air, (own ? .017 : .024) * wider, own ? .6 : 3.5, VAPOUR.lasts * build.lasts * .5);
          colour.multiplyScalar(1 / lift); stripe.multiplyScalar(1 / lift);
        }
        if (s.stopped > hot * LIT * slower) continue;
        const since = s.stopped / slower, width = FLASH.width * build.glint * (1 + .35 * dark);
        put(lit, n++, 0, hot * LIT - since, s.velocity * slower, since, paint.bright, width, (own ? .014 : .026) * sharp, 0, 0);
        if (s.stopped < .06) put(lit, n++, 1, 0, s.velocity, s.stopped, paint.bright, width * FLASH.head, (own ? .02 : .05) * sharp, 0, 0);
      }
      lit.geometry.instanceCount = Math.max(1, n); mesh.visible = n > 0; if (n) for (const a of lit.all) a.needsUpdate = true;
      air.geometry.instanceCount = Math.max(1, m); churning = m > 0; if (m) for (const a of air.all) a.needsUpdate = true;
    },
    reset() { streaks.length = 0; mesh.visible = churning = false; },
    dispose() { mesh.removeFromParent(); quad.dispose(); lit.geometry.dispose(); air.geometry.dispose(); material.dispose(); airMaterial.dispose(); pushMaterial.dispose(); pushes.dispose(); picture?.dispose(); },
  };
}
