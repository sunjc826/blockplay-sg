import { projectEyepiece } from './frame-blur';
import type { WeaponSight } from './weapon-optics';
import { cutLeafCards, hasLeafCards } from './leaf-cards';
import { inheritTreeWind } from './tree-wind';
import * as THREE from 'three';
import type { LightingState } from './world-lighting';
import { isWaterObject } from './water';
import { createVisionMount, visionMountPose } from './fps-vision-mount';
import { activePalette, HEAT_SOURCES, iffActive, isHeatSource, tubeGain, visionFootprint, visionGain, visionHasPicture, visionOverload, visionStrain, type VisionSpec, type VisionState } from './vision-devices';
import { createIffOverlay, EMPTY_IFF_FRAME, type IffFrame } from './fps-iff';
import { ACES_BOOST_GLSL, acesFilmic, inverseAcesFilmic, type SkyDome } from './district-look';

/**
 * Draws what a worn vision device sees (vision-devices holds the devices).
 *
 * Night vision amplifies light, so while a tube is lit the world is drawn at a
 * higher exposure (`tubeGain`): shadows the screen would crush to black arrive
 * with detail in them. The gain is confined to the eyepiece: the post pass
 * undoes the extra exposure through the tone curve for the uncovered eye, and
 * the sky colour is raised to match so it comes back unchanged. Effects drawn
 * without tone mapping (beacons, glows) look a little dimmer to that eye.
 * The tube's response is logarithmic: near-black shadows are multiplied by the
 * tube's full gain, brighter surfaces by less, so a lamp pool stays the
 * brightest thing without swallowing the street. In daylight the picture
 * blooms to the phosphor's white and flattens until the tube trips off.
 *
 * Thermal sees heat, which no material in the scene carries, so while it is on
 * every opaque mesh draws with an unlit temperature shader instead: people are
 * hot, engines and the range's heated targets warm, dark and sunlit surfaces
 * warmer than pale and shaded ones, metal, water and the sky cold. Glass turns
 * opaque, as it does in long-wave infrared. Effects (flashes, tracers, smoke)
 * keep their own materials, so a muzzle flash still reads as the hottest thing
 * on screen. Because the swap is on the meshes, the scope's picture-in-picture
 * and the optic reflections see the same thing for free. A post pass then
 * applies the core's resolution, palette, edge enhancement and noise.
 *
 * Both post passes read the finished canvas back (world, weapon and all), so
 * they need nothing from the passes before them.
 *
 * Switching is animated. A gloved hand flips tier-specific hardware down from
 * its helmet hinge, the naked-eye world showing round it, and only powers once it is in
 * front of the eyes: a tube lights from the middle out with a surge its
 * brightness control then reins in; a thermal core shows a flat field, scans
 * its first picture in from the top and clicks its shutter. Switched off, a
 * tube's phosphor fades on the last picture it drew, brightest parts last,
 * and a thermal display folds to a line, then a point; then the device swings
 * back up.
 *
 * An IFF reader has no picture of its own: once it is up, its friend-or-foe
 * boxes (fps-iff) go over everything, inside the tube's circle when it rides
 * on one. Set to IFF only (J), that tube crossfades to the naked eye and its
 * gain falls away, while the boxes stay and fill the screen.
 */

const THERMAL_VERTEX = /* glsl */`
#include <common>
#include <batching_pars_vertex>
#include <color_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
varying vec3 vWorldNormal;
varying vec3 vViewNormal;
varying vec3 vViewPosition;
void main() {
  #include <color_vertex>
  #include <morphinstance_vertex>
  #include <morphcolor_vertex>
  #include <batching_vertex>
  #include <beginnormal_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vViewNormal = transformedNormal;
  vViewPosition = -mvPosition.xyz;
  vec3 worldNormal = objectNormal;
  #ifdef USE_INSTANCING
    worldNormal = mat3(instanceMatrix) * worldNormal;
  #endif
  vWorldNormal = mat3(modelMatrix) * worldNormal;
}`;
const THERMAL_FRAGMENT = /* glsl */`
#include <common>
#include <color_pars_fragment>
uniform float uBase;
uniform float uHeat;
uniform float uAbsorb;
uniform float uSunlight;
uniform float uAir;
uniform float uReach;
uniform vec3 uSun;
varying vec3 vWorldNormal;
varying vec3 vViewNormal;
varying vec3 vViewPosition;
void main() {
  vec4 diffuseColor = vec4(1.0);
  // Leaf cards are cut to their leaves here (leaf-cards.ts), as they are for the eye.
  #include <alphatest_fragment>
  vec3 n = normalize(vWorldNormal), viewNormal = normalize(vViewNormal);
  bool leaf = false;
  #ifdef LEAF_THERMAL
    leaf = vLeafCard.z > 0.0;
  #endif
  // A leaf's direction is its clump's, the same from both sides.
  if (!gl_FrontFacing && !leaf) { n = -n; viewNormal = -viewNormal; }
  // Sun-facing surfaces are warmer, dark ones most of all; at night the ground keeps a little.
  // Kept well under a body's heat, so midday pavement does not swallow the people standing on it.
  float t = uBase + max(dot(n, uSun), 0.0) * uSunlight * (0.04 + 0.08 * uAbsorb) + max(n.y, 0.0) * 0.025 * uAbsorb;
  #ifdef USE_COLOR
    t += (dot(vColor.rgb, vec3(0.299, 0.587, 0.114)) - 0.5) * 0.05;
  #endif
  // Leaves differ a little among themselves, so a crown is not one grey shape.
  if (leaf) t += (dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)) - 0.7) * 0.05;
  // A warm body is warmest where it faces you and cools towards its outline.
  float facing = abs(dot(viewNormal, normalize(vViewPosition)));
  t += uHeat * (0.62 + 0.38 * facing);
  // The air in between: distant things settle towards the air's own temperature.
  t = mix(t, uAir, (1.0 - exp(-length(vViewPosition) / uReach)) * 0.85);
  gl_FragColor = vec4(vec3(max(t, 0.0)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const luma = (c: THREE.Color) => c.r * .2126 + c.g * .7152 + c.b * .0722;
/** Small, stable per-material variation, so neighbouring buildings are not one flat temperature. */
const variation = (id: string) => { let h = 2166136261; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619); return ((h >>> 0) % 1000) / 1000 - .5; };

/**
 * What a material emits as heat, from what it looks like: dark absorbs, green
 * transpires, bare metal and water read cold, lamps are hot.
 */
export function thermalProperties(material: THREE.Material, water = false) {
  const m = material as THREE.MeshStandardMaterial;
  const color = m.color instanceof THREE.Color ? m.color : null;
  const dark = color ? 1 - Math.min(1, luma(color) * 1.6) : .5;
  let base = .25 + .05 * dark + variation(material.uuid) * .04;
  if (color && color.g > color.r * 1.12 && color.g > color.b * 1.08) base -= .05;
  if ((m.metalness ?? 0) > .5) base -= .06;
  const glow = m.emissive instanceof THREE.Color ? luma(m.emissive) * (m.emissiveIntensity ?? 1) : 0;
  if (glow > .04) base += Math.min(.45, glow * 1.2);
  if (water) return { base: .13, absorb: 0 };
  return { base, absorb: dark };
}

/**
 * Glows, invisible colliders and see-through surfaces keep their own look: a
 * scope lens or a reflex window has to stay a window onto its picture. The one
 * exception is glass on something hot, a vehicle's windscreen, which goes
 * opaque the way glass does in long-wave infrared.
 */
function keepsOwnMaterial(material: THREE.Material, hot: boolean) {
  if (!material.colorWrite || material.blending === THREE.AdditiveBlending || material.blending === THREE.CustomBlending) return true;
  if (material.alphaTest > 0) return true;
  return material.transparent && (!hot || material.opacity < .02 || !!(material as THREE.MeshBasicMaterial).map);
}

/**
 * Swaps meshes onto temperature materials and back. A heat tag on an object
 * (`userData.heat`: a key of HEAT_SOURCES, or 'none' to stop one) applies to its
 * whole subtree; a character rig's flesh counts as a body. Below an `fpsEffect`
 * flag (flashes, smoke, markers) meshes keep their look, unless something hot
 * sits inside it, like a raid helicopter among the combat-event visuals.
 */
export function createThermalMaterials() {
  const shared = { uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunlight: { value: 1 }, uAir: { value: .2 }, uReach: { value: 260 } };
  const cache = new Map<string, THREE.ShaderMaterial>(), ours = new Set<THREE.Material>();
  const swapped = new Map<THREE.Mesh, { original: THREE.Material | THREE.Material[]; thermal: THREE.Material | THREE.Material[] }>();
  function thermalFor(material: THREE.Material, heat: number, water: boolean): THREE.Material {
    if (ours.has(material) || keepsOwnMaterial(material, heat > 0)) return material;
    const key = `${material.uuid}:${heat}:${water ? 1 : 0}`;
    let thermal = cache.get(key);
    if (!thermal) {
      const { base, absorb } = thermalProperties(material, water);
      // Metal gear on a figure (helmet, webbing hardware) is cooler than the body under it.
      const warmth = heat * ((material as THREE.MeshStandardMaterial).metalness > .3 ? .45 : 1);
      thermal = new THREE.ShaderMaterial({ name: `thermal:${material.name}`, vertexShader: THERMAL_VERTEX, fragmentShader: THERMAL_FRAGMENT,
        uniforms: { ...shared, uBase: { value: base }, uHeat: { value: warmth }, uAbsorb: { value: absorb } },
        side: material.side, vertexColors: material.vertexColors });
      // The cut before the wind, the order the tree's own material has them in.
      if (hasLeafCards(material)) { thermal.defines.LEAF_THERMAL = ''; cutLeafCards(thermal); }
      inheritTreeWind(material, thermal);
      cache.set(key, thermal); ours.add(thermal);
    }
    return thermal;
  }
  function swap(mesh: THREE.Mesh, heat: number) {
    const current = mesh.material, record = swapped.get(mesh);
    if (record && record.thermal === current) return;
    const water = isWaterObject(mesh);
    const thermal = Array.isArray(current) ? current.map(m => thermalFor(m, heat, water)) : thermalFor(current, heat, water);
    const changed = Array.isArray(current) ? (thermal as THREE.Material[]).some((m, i) => m !== current[i]) : thermal !== current;
    if (!changed) return;
    // Game code that replaced the material since the last scan owns the original now.
    swapped.set(mesh, { original: current, thermal }); mesh.material = thermal;
  }
  function walk(object: THREE.Object3D, heat: number, effect: boolean) {
    const tag = object.userData.heat, source = isHeatSource(tag) || (tag === undefined && object.userData.impactSurface === 'flesh');
    const here = tag === 'none' ? 0 : isHeatSource(tag) ? HEAT_SOURCES[tag] : source ? HEAT_SOURCES.body : heat;
    const decoration = source ? false : effect || !!object.userData.fpsEffect;
    if ((object as THREE.Mesh).isMesh && !decoration) swap(object as THREE.Mesh, here);
    for (const child of object.children) walk(child, here, decoration);
  }
  return {
    /** Puts every eligible mesh under `root` on its temperature material; safe to call repeatedly. */
    apply(root: THREE.Object3D) { walk(root, 0, false); },
    /** Hands every mesh its own material back, unless game code has since replaced it. */
    restore() {
      for (const [mesh, { original, thermal }] of swapped) if (mesh.material === thermal) mesh.material = original;
      swapped.clear();
    },
    /** The hour: where the sun is and how much it is warming things. */
    update(lighting: LightingState) {
      shared.uSun.value.set(lighting.key.x, lighting.key.y, lighting.key.z);
      shared.uSunlight.value = Math.max(0, 1 - lighting.shift) * Math.min(1.2, lighting.keyScale);
      shared.uAir.value = .17 + .05 * (1 - lighting.shift);
    },
    get swappedCount() { return swapped.size; },
    isThermal: (material: THREE.Material) => ours.has(material),
    dispose() { this.restore(); cache.forEach(m => m.dispose()); cache.clear(); ours.clear(); },
  };
}

/**
 * The sky colour to clear to while the world is drawn `boost` times brighter
 * (linear, as displayed), so the uncovered eye's re-exposure hands back `color`.
 */
export function boostedSky(color: THREE.Color, boost: number, target = new THREE.Color()) {
  return target.setRGB(...acesFilmic(inverseAcesFilmic([color.r, color.g, color.b], 1), boost));
}

const POST_VERTEX = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const POST_COMMON = /* glsl */`
varying vec2 vUv;
uniform sampler2D tFrame;
uniform sampler2D tGlow;
uniform vec2 uResolution;
uniform float uTime;
uniform float uNoise;
uniform float uBlur;
uniform float uHalo;
uniform float uAperture;
uniform float uDistortion;
uniform float uWarm;
uniform float uOff;
uniform float uCover;
uniform vec3 uTint;
// Reduce pixel coordinates before mixing; large multipliers made bright specks
// line up in columns as float precision ran out on some renderers.
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
/**
 * 1 at the middle of the screen's longer edges, larger into the corners: a portrait phone loses top and bottom, not the middle.
 * The physical eyepiece is seated before the sensor picture takes over.
 */
float rim() { return length((vUv - 0.5) * uResolution) / (0.5 * max(uResolution.x, uResolution.y)); }
/** Premultiplied blend from the physical eyecup into its sensor picture. */
vec4 present(vec3 picture) { return vec4(picture, 1.0) * uCover; }
vec2 lens(float r) { return 0.5 + (vUv - 0.5) * (1.0 - uDistortion * 0.1 * r * r); }
/** The device's image circle: black outside, a soft rim, a gentle falloff inside. */
float aperture(float r) {
  // Relative to the lens, so a portrait/ultrawide screen does not eat the thermal view with a wider feather.
  float edge = uAperture * (0.02 + 0.04 * uBlur);
  return (1.0 - smoothstep(uAperture - edge, uAperture, r)) * (1.0 - 0.32 * pow(clamp(r / uAperture, 0.0, 1.0), 2.5));
}`;
const NVG_FRAGMENT = /* glsl */`
${POST_COMMON}
uniform float uStrain;
uniform float uGlare;
uniform float uCurve;
uniform float uBoost; // how much brighter the world was drawn for the tube
uniform bool uFocusedLens;
uniform mat3 uNdcToLens;
uniform vec2 uTurn; // displacement of the far aperture, in radii
uniform vec3 uEyepiece; // radius, horizontal offset, half-separation in pixels
uniform float uForeground;
${ACES_BOOST_GLSL}
/** What the uncovered eye sees of the canvas: the frame without the tube's extra exposure. */
vec3 unaided(vec3 c) {
  vec3 l = acesBoost(mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)), 1.0 / uBoost);
  return mix(l * 12.92, 1.055 * pow(l, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, l));
}
/** The device layer over the canvas, premultiplied; with the world drawn brighter, what shows through is taken back down. */
vec4 over(vec3 colour, float opacity) {
  if (uBoost < 1.001) return vec4(colour, opacity) * uCover;
  float a = opacity * uCover;
  return vec4(colour * uCover + unaided(texture2D(tFrame, vUv).rgb) * (1.0 - a), 1.0);
}
void main() {
  vec2 centre = vec2(0.5 + uEyepiece.y / uResolution.x, 0.5);
  vec2 delta = vUv - centre, p = delta * uResolution;
  vec2 eye = p / uEyepiece.x;
  float spacing = uEyepiece.z / uEyepiece.x;
  // Both far apertures move behind one fixed helmet mount.
  vec2 glass = eye - uTurn;
  float radial = length(vec2(abs(glass.x) - spacing, glass.y));
  float binocular = step(0.5, uEyepiece.z);
  float side = smoothstep(-0.7, 1.55, eye.x + 0.38 * eye.y);
  if (radial >= 1.0) {
    // The glass sits behind the nearer eyecup. Their offset centres expose
    // the inside wall on one side, as seen from slightly off the optical axis.
    vec2 front = eye - vec2(mix(0.105, 0.05, binocular), 0.075);
    float mouth = length(vec2(abs(front.x) - uEyepiece.z / uEyepiece.x, front.y)) / 1.16;
    // Only the immediate lip shades the uncovered eye.
    float lipShadow = 0.16 * (1.0 - smoothstep(1.0, 1.09, mouth));
    // The binocular housing leaves a faint unaided view beyond its silhouette.
    float surround = mix(lipShadow, 0.70, binocular);
    float cup = 1.0 - smoothstep(0.985, 1.025, mouth);
    float wallDepth = clamp((radial - 1.0) / max(0.025, radial - mouth), 0.0, 1.0);
    float grazing = clamp(0.48 + 0.42 * eye.y - 0.23 * eye.x, 0.1, 1.0);
    float shoulder = smoothstep(0.59, 0.81, wallDepth) * (1.0 - smoothstep(0.81, 1.0, wallDepth));
    vec3 wall = mix(uTint * 0.09 * grazing, vec3(0.021, 0.025, 0.027), wallDepth);
    wall += vec3(0.067, 0.073, 0.075) * shoulder * grazing;
    wall *= 1.0 - 0.4 * smoothstep(0.8, 1.0, wallDepth);
    wall += vec3(0.044) * grazing * smoothstep(0.92, 0.985, mouth);

    // The mounting arm leaves the housing at its upper shoulder and extends
    // beyond the brow. The widening foot and bevel give it a side face.
    float rise = max(eye.y - 0.85, 0.0);
    float armX = mix(0.36, 0.0, binocular) + 0.26 * min(rise, 0.72);
    float width = mix(0.27, 0.14, smoothstep(0.0, 0.42, rise));
    float across = (eye.x - armX) / width;
    float arm = smoothstep(0.79, 0.98, eye.y) * (1.0 - smoothstep(0.90, 1.09, abs(across)));
    vec3 metal = vec3(0.062, 0.068, 0.070) * (0.58 + 0.90 * smoothstep(0.32, 0.80, across));
    metal *= 1.0 - 0.46 * smoothstep(0.65, 1.1, rise);
    // A shoe overlaps the lip at the joint. Its inset pin and the short edge
    // catching light make the connection visible against the dark housing.
    vec2 foot = eye - vec2(mix(0.39, 0.04, binocular), 1.13);
    foot.y += foot.x * 0.21;
    vec2 shoeEdge = abs(foot) - vec2(0.205, 0.051);
    float shoeDist = length(max(shoeEdge, 0.0)) + min(max(shoeEdge.x, shoeEdge.y), 0.0) - 0.032;
    float shoe = 1.0 - smoothstep(-0.012, 0.014, shoeDist);
    float pin = length(foot - vec2(0.105, 0.0));
    vec3 shoeColour = vec3(0.050, 0.055, 0.058) * (0.66 + 0.75 * smoothstep(0.015, 0.080, foot.y));
    shoeColour *= 0.58 + 0.42 * smoothstep(0.023, 0.038, pin);
    shoeColour += vec3(0.050) * (1.0 - smoothstep(0.006, 0.015, abs(pin - 0.040)));
    float opacity = mix(mix(mix(surround, 1.0, arm), 1.0, cup), 1.0, shoe);
    gl_FragColor = over(mix(mix(arm * metal, wall, cup), shoeColour, shoe), opacity);
    return;
  }
  // The curved shoulder bends the scene more sharply in the last part of the glass.
  // Even the best tube has a little refraction; its centre stays undistorted.
  // Sample scenery in fixed screen coordinates as the aperture moves across it.
  float opticalRadius = length(vec2(abs(eye.x) - spacing, eye.y));
  float shoulder = smoothstep(0.72, 1.0, opticalRadius);
  float bend = (0.025 + uDistortion * 0.12) * pow(opticalRadius, 4.0)
    + (0.018 + uDistortion * 0.045) * shoulder * shoulder;
  vec2 uv = centre + delta * (1.0 - bend);
  // A cheap tube is soft everywhere and softer at its rim.
  vec2 px = (uBlur * (1.0 + 1.6 * opticalRadius * opticalRadius) * 1.8 + shoulder * (0.7 + uDistortion * 2.0)) / uResolution;
  float l = luma(texture2D(tFrame, uv).rgb) * 0.4
    + (luma(texture2D(tFrame, uv + px).rgb) + luma(texture2D(tFrame, uv - px).rgb)
    + luma(texture2D(tFrame, uv + vec2(px.x, -px.y)).rgb) + luma(texture2D(tFrame, uv + vec2(-px.x, px.y)).rgb)) * 0.15;
  // A displaced, faint second image at the bevel reads as thick glass, in the tube's phosphor colour.
  float refracted = luma(texture2D(tFrame, uv - delta * (0.012 + uDistortion * 0.035)).rgb);
  l = mix(l, refracted, shoulder * (0.12 + uDistortion * 0.18));
  // The reduced pass marks pixels changed by the close equipment. Filter the
  // final image there so hidden scenery cannot show through an opaque surface.
  vec4 optics = texture2D(tGlow, uv);
  if (uForeground > 0.5) {
    float coverage = smoothstep(0.0, 0.018, optics.g);
    if (uFocusedLens) {
      vec3 lens = uNdcToLens * vec3(uv * 2.0 - 1.0, 1.0);
      if (lens.z > 0.0) coverage *= smoothstep(1.0, 1.06, length(lens.xy / lens.z));
    }
    l = mix(l, optics.a, 0.84 * coverage);
  }
  // Logarithmic response: the darkest shadows get the tube's full gain (the
  // curve's slope at black), each brighter step less, and white stays white.
  l = log(1.0 + uCurve * l) / log(1.0 + uCurve);
  // Reserve the palest phosphor for highlights above the compressed midtones.
  l *= 0.82 + 0.18 * smoothstep(0.82, 1.0, l);
  // Daylight swamps the tube: the whole picture is driven past the phosphor's full brightness and its contrast goes.
  l = mix(l, 0.8 + 0.7 * l, uGlare);
  // Halos: bright points spread into the tube around them, and in daylight everything is a bright point.
  vec2 h = (0.004 + 0.012 * uHalo) * (1.0 + 1.5 * uGlare) * vec2(uResolution.y / uResolution.x, 1.0);
  float glow = optics.r * 0.4 + (texture2D(tGlow, uv + h).r + texture2D(tGlow, uv - h).r
    + texture2D(tGlow, uv + vec2(h.x, -h.y)).r + texture2D(tGlow, uv + vec2(-h.x, h.y)).r) * 0.15;
  l += glow * (uHalo + 0.5 * uGlare) * 1.6;
  // Lighting: the tube catches from the middle out, and overshoots before its brightness control reins it in.
  float lit = 1.0 - smoothstep(uWarm * 2.4 - 0.5, uWarm * 2.4, radial);
  float surge = smoothstep(0.12, 0.42, uWarm) * (1.0 - smoothstep(0.42, 0.95, uWarm));
  l *= lit * (1.0 + surge * 1.5);
  // Switched off, the phosphor glows on with the last picture, its brightest parts longest, closing towards the middle.
  float dying = 1.0 - uOff;
  l *= pow(dying, 1.0 + 2.5 * (1.0 - clamp(l, 0.0, 1.0))) * (1.0 - smoothstep(dying * 1.5 - 0.2, dying * 1.5 + 0.2, radial) * uOff);
  // Grain is coarser on a blurry tube, worst when the gain is up and while the tube is still lighting.
  vec2 cell = floor(vUv * uResolution / (1.0 + uBlur * 0.45));
  float amount = uNoise * (0.3 + 0.7 * uStrain) * (1.6 - 0.6 * uWarm) * dying;
  // Keep grain below the image signal: fixed-strength snow used to drown the
  // very shadows the tube is meant to reveal, especially on the first generation.
  float grain = min(amount * 0.31, max(l, 0.0) * (0.35 + uNoise));
  l += (hash(cell + fract(uTime * 7.31) * 113.0) - 0.5) * grain * lit;
  // Scintillation: the odd bright speck from the photocathode.
  l += step(1.0 - 0.00045 * uNoise * uStrain, hash(cell * 1.37 + fract(uTime * 3.7) * 71.0)) * min(1.0, uNoise * 100.0) * 0.35 * lit * dying;
  l = max(l, 0.0);
  float highlight = smoothstep(0.62, 1.12, l);
  // Overdriven, a green phosphor clips to a saturated green rather than paling to white.
  vec3 colour = mix(uTint, vec3(0.94, 0.99, 0.94), 0.72 * highlight * (1.0 - 0.7 * uGlare)) * l;
  // The far glass rolls into the recessed wall, with a softer transition on
  // the uncovered-eye side. No specular line runs all the way round the image.
  float edge = 1.0 - smoothstep(mix(0.91, 0.967, side), 1.0, radial);
  float falloff = 1.0 - 0.25 * pow(opticalRadius, 3.0);
  // The trailing side loses a little light; the shared field stays clear in the middle.
  falloff *= 1.0 - 10.0 * max(dot(eye, uTurn), 0.0) * smoothstep(0.70, 0.98, radial);
  vec3 innerWall = uTint * 0.09 * clamp(0.48 + 0.42 * eye.y - 0.23 * eye.x, 0.1, 1.0);
  gl_FragColor = over(mix(innerWall, colour * falloff * smoothstep(0.0, 1.0, uWarm), edge), 1.0);
}`;
const THERMAL_POST_FRAGMENT = /* glsl */`
${POST_COMMON}
uniform float uRows;
uniform float uDetail;
uniform float uPalette;
vec3 ironbow(float t) {
  t = clamp(t, 0.0, 1.0) * 5.0;
  vec3 a = vec3(0.0, 0.0, 0.03), b = vec3(0.2, 0.0, 0.48), c = vec3(0.74, 0.07, 0.47), d = vec3(0.98, 0.42, 0.04), e = vec3(1.0, 0.85, 0.18), f = vec3(1.0, 1.0, 0.92);
  return t < 1.0 ? mix(a, b, t) : t < 2.0 ? mix(b, c, t - 1.0) : t < 3.0 ? mix(c, d, t - 2.0) : t < 4.0 ? mix(d, e, t - 3.0) : mix(e, f, t - 4.0);
}
void main() {
  float r = rim();
  vec2 uv = lens(r);
  // Switched off, the display folds to a bright line, the line to a point, and the point goes out.
  vec2 squeeze = max(vec2(1.0 - smoothstep(0.42, 0.78, uOff), 1.0 - smoothstep(0.0, 0.45, uOff)), vec2(0.002));
  vec2 fold = (uv - 0.5) / squeeze, px = 1.5 / (uResolution * squeeze);
  float shown = (1.0 - smoothstep(0.5 - px.x, 0.5, abs(fold.x))) * (1.0 - smoothstep(0.5 - px.y, 0.5, abs(fold.y)));
  uv = 0.5 + fold;
  vec2 cells = vec2(uRows * uResolution.x / uResolution.y, uRows);
  vec2 cell = floor(uv * cells), q = (cell + 0.5) / cells;
  float sharp = luma(texture2D(tFrame, q).rgb), soft = luma(texture2D(tGlow, q).rgb);
  // A sensor pixel averages what falls on it; poor optics smear further.
  float t = mix(sharp, soft, clamp(0.25 + uBlur, 0.0, 1.0));
  // Detail enhancement: lift the edges against their surroundings.
  t += (sharp - soft) * uDetail * 1.4;
  // Warm bodies bloom a little into the cold around them.
  t += max(soft - 0.55, 0.0) * uHalo * 0.8;
  // Level and span: the city at night lands around a third, a body near the top, the sky at the bottom.
  t = clamp((t - 0.47) / 0.42, 0.0, 1.0);
  t += (hash(cell + fract(uTime * 5.3) * 91.0) - 0.5) * uNoise * 0.32;
  // Fixed-pattern column noise, the signature of an uncooled core.
  t += (hash(vec2(cell.x, 7.0)) - 0.5) * uNoise * 0.14;
  t = clamp(t, 0.0, 1.0);
  vec3 colour = uPalette < 0.5 ? vec3(t) : uPalette < 1.5 ? vec3(1.0 - t) : ironbow(t);
  // A core coming up shows a flat field with boot noise, scans its first picture in from the top,
  // then clicks its shutter for a moment of flat grey before settling.
  float scan = (uWarm - 0.3) / 0.45, below = 1.0 - vUv.y;
  vec3 field = vec3(0.3 + (hash(vec2(floor(vUv.y * 90.0), floor(uTime * 24.0))) - 0.5) * 0.08 * (1.0 - step(1.0, uWarm)));
  colour = mix(field, colour, step(below, scan));
  colour += (1.0 - smoothstep(0.0, 0.03, abs(below - scan))) * 0.35 * step(scan, 1.0);
  float shutter = smoothstep(0.82, 0.85, uWarm) * (1.0 - smoothstep(0.9, 0.94, uWarm));
  colour = mix(colour, vec3(0.34), shutter);
  // The fold's line and point burn brighter as the picture squeezes into them.
  colour = mix(colour, vec3(1.0), smoothstep(0.25, 0.55, uOff) * 0.85) * (1.0 - smoothstep(0.8, 1.0, uOff));
  colour *= uTint * shown;
  gl_FragColor = present(colour * aperture(r) * smoothstep(0.0, 0.25, uWarm));
}`;
const GLOW_FRAGMENT = /* glsl */`
varying vec2 vUv;
uniform sampler2D tFrame;
uniform vec2 uTexel;
uniform float uThreshold;
uniform sampler2D tWorld;
uniform float uForeground;
void main() {
  const vec3 weights = vec3(0.2126, 0.7152, 0.0722);
  float difference = 0.0, soft = 0.0;
  vec3 sum = vec3(0.0);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    vec2 uv = vUv + vec2(float(x), float(y)) * uTexel;
    vec3 frame = texture2D(tFrame, uv).rgb;
    sum += max(frame - uThreshold, 0.0);
    if (uForeground > 0.5) {
      difference += abs(dot(frame - texture2D(tWorld, uv).rgb, weights));
      soft += dot(frame, weights);
    }
  }
  // Thermal needs the full-colour average. NVG packs halo, foreground mask
  // and defocused brightness into the existing quarter-resolution target.
  gl_FragColor = uThreshold == 0.0 ? vec4(sum / 9.0, 1.0)
    : vec4(dot(sum, weights), difference, 0.0, soft) / 9.0;
}`;

const PALETTE_INDEX = { 'white-hot': 0, 'black-hot': 1, ironbow: 2 } as const;


/**
 * The strength `k` of the tube's response log(1 + k·l) / log(1 + k) whose
 * slope at black is `gain`, that is k / ln(1 + k) = gain. 1 leaves the picture as it is.
 */
export function tubeCurve(gain: number) {
  if (gain <= 1.0005) return 1e-3;
  let low = 1e-3, high = 1e6;
  for (let i = 0; i < 60; i++) { const k = Math.sqrt(low * high); if (k / Math.log1p(k) < gain) low = k; else high = k; }
  return Math.sqrt(low * high);
}

/** The two post passes, drawn over the finished canvas. */
function createVisionPost(renderer: THREE.WebGLRenderer, turn: THREE.Vector2) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new THREE.Scene();
  const glow = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, type: THREE.HalfFloatType });
  const common = () => ({ tFrame: { value: null as THREE.Texture | null }, tGlow: { value: glow.texture }, uResolution: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
    uNoise: { value: 0 }, uBlur: { value: 0 }, uHalo: { value: 0 }, uAperture: { value: 1 }, uDistortion: { value: 0 }, uWarm: { value: 1 },
    uOff: { value: 0 }, uCover: { value: 1 }, uTint: { value: new THREE.Color() } });
  const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, over = false) =>
    new THREE.ShaderMaterial({ vertexShader: POST_VERTEX, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, transparent: over, premultipliedAlpha: over });
  const nvg = pass(NVG_FRAGMENT, { ...common(), uStrain: { value: 0 }, uGlare: { value: 0 }, uCurve: { value: 1e-3 }, uBoost: { value: 1 },
    uTurn: { value: turn }, uFocusedLens: { value: false }, uNdcToLens: { value: new THREE.Matrix3() }, uEyepiece: { value: new THREE.Vector3() }, uForeground: { value: 0 } }, true);
  const thermal = pass(THERMAL_POST_FRAGMENT, { ...common(), uRows: { value: 240 }, uDetail: { value: 0 }, uPalette: { value: 0 } }, true);
  const bright = pass(GLOW_FRAGMENT, { tFrame: { value: null }, uTexel: { value: new THREE.Vector2() }, uThreshold: { value: 0 }, tWorld: { value: null }, uForeground: { value: 0 } });
  const quad = new THREE.Mesh(geometry, nvg); quad.frustumCulled = false; quadScene.add(quad);
  const size = new THREE.Vector2();
  let frame: THREE.FramebufferTexture | null = null, world: THREE.FramebufferTexture | null = null;
  let worldCaptured = false;
  function capture(texture: THREE.FramebufferTexture | null) {
    renderer.getDrawingBufferSize(size);
    if (!texture || texture.image.width !== size.x || texture.image.height !== size.y) {
      texture?.dispose(); texture = new THREE.FramebufferTexture(size.x, size.y);
      texture.minFilter = texture.magFilter = THREE.LinearFilter;
    }
    renderer.state.activeTexture(renderer.getContext().TEXTURE0);
    renderer.copyFramebufferToTexture(texture);
    return texture;
  }
  return {
    captureWorld(eye?: THREE.PerspectiveCamera, sight?: Pick<WeaponSight, 'lens' | 'radius'>) {
      world = capture(world); worldCaptured = true;
      nvg.uniforms.uFocusedLens.value = !!(eye && sight?.lens.visible);
      if (eye && sight?.lens.visible) projectEyepiece(eye, sight.lens, sight.radius, nvg.uniforms.uNdcToLens.value);
    },
    /** Reads the canvas back and draws the device's picture over it. `hold` keeps the last frame (a calibration freeze, or a dying picture). */
    present(spec: VisionSpec, state: VisionState, info: { gain: number; strain: number; glare: number; boost: number; time: number; hold: boolean }) {
      renderer.getDrawingBufferSize(size);
      const previous = renderer.getRenderTarget();
      renderer.setRenderTarget(null);
      const resized = !frame || frame.image.width !== size.x || frame.image.height !== size.y;
      const thermalPass = spec.kind === 'thermal';
      if (!info.hold || resized) {
        frame = capture(frame);
        glow.setSize(Math.max(1, Math.ceil(size.x / 4)), Math.max(1, Math.ceil(size.y / 4)));
        const foreground = !thermalPass && worldCaptured ? 1 : 0;
        bright.uniforms.uForeground.value = nvg.uniforms.uForeground.value = foreground;
        bright.uniforms.tWorld.value = foreground ? world : frame;
        nvg.uniforms.uCurve.value = tubeCurve(info.gain); nvg.uniforms.uGlare.value = info.glare;
      }
      worldCaptured = false;
      bright.uniforms.tFrame.value = frame; bright.uniforms.uTexel.value.set(2 / size.x, 2 / size.y);
      // Night vision halos only what is bright; thermal blurs everything for its soft sensor average.
      bright.uniforms.uThreshold.value = thermalPass ? 0 : .52;
      quad.material = bright; renderer.setRenderTarget(glow); renderer.render(quadScene, quadCamera);
      const material = thermalPass ? thermal : nvg, u = material.uniforms;
      u.tFrame.value = frame; u.uResolution.value.copy(size); u.uTime.value = info.time;
      u.uNoise.value = spec.noise; u.uBlur.value = spec.blur; u.uHalo.value = spec.halo; u.uAperture.value = spec.aperture;
      u.uDistortion.value = spec.distortion; u.uWarm.value = state.warm; u.uTint.value.set(spec.phosphor);
      u.uOff.value = state.on ? 0 : 1 - state.fading;
      // The physical eyecup meets the eye before the sensor takes over. The
      // reverse blend reveals the same housing after the last picture dies.
      // A tube with a reader set to IFF only crossfades its picture away to the naked eye.
      u.uCover.value = visionMountPose(state.mount).cover * (thermalPass ? 1 : state.tube);
      if (thermalPass) {
        u.uRows.value = spec.rows || size.y; u.uDetail.value = spec.detail;
        u.uPalette.value = PALETTE_INDEX[activePalette(state, spec) || 'white-hot'];
      } else {
        const { radius, offset, separation } = visionFootprint(spec, size.x, size.y);
        u.uEyepiece.value.set(radius, offset, separation);
        u.uStrain.value = info.strain; u.uBoost.value = info.boost;
      }
      quad.material = material; renderer.setRenderTarget(null); renderer.render(quadScene, quadCamera);
      renderer.setRenderTarget(previous);
    },
    dispose() { frame?.dispose(); world?.dispose(); glow.dispose(); geometry.dispose(); nvg.dispose(); thermal.dispose(); bright.dispose(); },
  };
}

/**
 * The device in the frame loop. `begin` runs before anything draws the world
 * (scope, reflections, the world itself) and returns the exposure to render at;
 * `end` runs once the weapon is on the canvas.
 */
export function createVisionSystem(renderer: THREE.WebGLRenderer, scenes: { world: THREE.Scene; view: THREE.Scene }) {
  const turn = new THREE.Vector2(), targetTurn = new THREE.Vector2();
  let lastYaw: number | undefined, lastPitch = 0;
  const materials = createThermalMaterials(), post = createVisionPost(renderer, turn), mount = createVisionMount(), iff = createIffOverlay();
  const viewport = new THREE.Vector2();
  const background = new THREE.Color(), fog = new THREE.Color(), COLD_SKY = new THREE.Color(.004, .004, .005);
  let thermalOn = false, rescan = 0, saved: { background: THREE.Color | null; fog: THREE.Color | null } | null = null;
  let gain = 1, strain = 0, overload = 0, boost = 1;
  return {
    /** Whether the scene is drawing temperature this frame; ambient occlusion has no meaning then. */
    get thermal() { return thermalOn; },
    get swapped() { return materials.swappedCount; },
    warm() { return Promise.all([mount.warm(renderer), iff.warm(renderer)]); },
    begin(spec: VisionSpec | undefined, state: VisionState, frame: { dt: number; lighting: LightingState; blackout: number; exposure: number; look?: { yaw: number; pitch: number } }) {
      // Nothing changes the world's picture until the device is in front of the eyes.
      const lowered = state.on && state.mount >= 1;
      const look = lowered && spec?.kind === 'nvg' && state.tube > 0 ? frame.look : undefined;
      if (look && lastYaw !== undefined && frame.dt > 0 && frame.dt <= .15) {
        const yaw = look.yaw - lastYaw;
        // Use head turn speed before camera shake or weapon sway. At full travel
        // the glass shifts 1.8% of its radius; the near lip and bracket stay put.
        targetTurn.set(Math.atan2(Math.sin(yaw), Math.cos(yaw)), lastPitch - look.pitch)
          .multiplyScalar(.006 / frame.dt).clampLength(0, .018);
        turn.lerp(targetTurn, -Math.expm1(-23 * frame.dt));
      } else turn.set(0, 0);
      lastYaw = look?.yaw;
      lastPitch = look?.pitch ?? 0;
      const wantThermal = spec?.kind === 'thermal' && lowered;
      if (wantThermal !== thermalOn) {
        thermalOn = wantThermal; rescan = 0;
        if (!wantThermal) materials.restore();
      }
      if (thermalOn) {
        (scenes.world.userData.skyDome as SkyDome | undefined)?.setBoost(1); boost = 1;
        // New figures, vehicles and pickups join on the next scan.
        rescan -= frame.dt;
        if (rescan <= 0) { rescan = .4; materials.apply(scenes.world); materials.apply(scenes.view); }
        materials.update(frame.lighting);
        const sky = scenes.world.background instanceof THREE.Color ? scenes.world.background : null, haze = scenes.world.fog?.color ?? null;
        saved = { background: sky ? background.copy(sky) : null, fog: haze ? fog.copy(haze) : null };
        sky?.copy(COLD_SKY); haze?.copy(COLD_SKY);
        return 1;
      }
      const tube = spec?.kind === 'nvg' && lowered ? state.tube : 0, split = tubeGain(spec, frame.lighting.shift, frame.blackout);
      // The curve's share is there from the first glimmer; the extra light comes up with the tube.
      gain = 1 + (split.curve - 1) * tube;
      strain = visionStrain(spec, 1 + (visionGain(spec, frame.lighting.shift, frame.blackout) - 1) * tube);
      boost = 1 + (split.exposure - 1) * tube * state.warm;
      overload = visionOverload(spec, frame.lighting.shift, frame.blackout) * tube;
      // A district's sky dome comes up itself (and would flatten to a changed clear colour); a plain clear-colour sky is raised here.
      const dome = scenes.world.userData.skyDome as SkyDome | undefined, sky = scenes.world.background instanceof THREE.Color ? scenes.world.background : null;
      dome?.setBoost(boost);
      if (!dome && sky && boost > 1.001) { saved = { background: background.copy(sky), fog: null }; boostedSky(background, boost, sky); }
      return frame.exposure * boost;
    },
    captureWorld: post.captureWorld,
    /** `iffFrame` is the IFF reader's boxes, already projected; drawn only while the reader is up. */
    end(spec: VisionSpec | undefined, state: VisionState, time: number, iffFrame: IffFrame = EMPTY_IFF_FRAME, wallFrame: IffFrame = EMPTY_IFF_FRAME) {
      if (saved) {
        if (saved.background && scenes.world.background instanceof THREE.Color) scenes.world.background.copy(saved.background);
        if (saved.fog && scenes.world.fog) scenes.world.fog.color.copy(saved.fog);
        saved = null;
      }
      renderer.getDrawingBufferSize(viewport);
      mount.update(spec, state, viewport.x / viewport.y); mount.render(renderer);
      // Off, the canvas has gone back to the naked eye; the dying picture is the last one the device drew.
      if (spec && visionHasPicture(spec) && visionMountPose(state.mount).cover > 0 && (spec.kind !== 'nvg' || state.tube > 0)) post.present(spec, state, { gain, strain, glare: overload * (.7 + .3 * state.glare), boost, time, hold: state.calibrating > 0 || !state.on });
      if (wallFrame.boxes.length) iff.draw(renderer, wallFrame, undefined, .75);
      if (spec && iffActive(spec, state)) iff.draw(renderer, iffFrame, spec.kind === 'nvg' && state.tube >= .5 ? spec : undefined, 1, turn);
    },
    dispose() { materials.dispose(); post.dispose(); mount.dispose(); iff.dispose(); },
  };
}
