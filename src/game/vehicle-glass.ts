import * as THREE from 'three';

/**
 * Vehicle glazing. One blend stands in for what a pane does to light:
 *
 * - Tint. The pane takes a share of what is behind it, more the longer the path through it, so a windscreen
 *   seen at a glance is darker than one seen square on.
 * - Reflection. The sky and the sun's glint come off it by Fresnel: a few percent head on, nearly all at a
 *   glance. A plain transparent material multiplies its highlights by its opacity, which at a tenth leaves
 *   none; here a highlight covers what is behind it by its own brightness.
 * - Rim. Within `rim.width` of a framed edge the pane rolls over, so reflections bend there, the tint deepens,
 *   and, where the renderer keeps last frame's picture, the view through it is drawn in towards the pane.
 */
export const VEHICLE_GLASS = {
  /** Albedo of the pane itself: the hue it lends what is seen through it. */
  colour: '#3d6964',
  /** Share of the view a pane takes seen square on. */
  tint: .2,
  roughness: .06,
  /** Longest path through the pane, in thicknesses, that deepens the tint. */
  path: 3.5,
  rim: {
    /** Metres from a framed edge over which the pane rolls over. */
    width: .075,
    /** How far the surface normal leans out at the edge itself. */
    bend: .55,
    /** Extra thickness of glass at the edge, in pane thicknesses. */
    depth: 1.2,
    /** Metres the view through the edge is drawn in towards the pane, each time it is read. */
    shift: .04,
    /** Share of the rim that shows last frame's picture, drawn in; the rest is this frame's, where it lies. */
    bent: .55,
  },
} as const;

/** A distance no fragment is within: the pane carries on past this side. */
const OPEN = 1e3;

/** Shared by every pane: the picture the rim bends, and whether this render may read it. */
const backdropUniforms = {
  glassScene: { value: null as THREE.Texture | null },
  glassViewport: { value: new THREE.Vector2(1, 1) },
  glassReady: { value: 0 },
};
let paneDrawn = false;

/**
 * A four-cornered pane, corners in order round it. `framed[i]` says whether the side from corner `i` to the
 * next ends in a frame; a side shared with the next section of a curved screen does not. Each vertex carries
 * its distance in metres to the four sides (`glassRim`), which is what the rim is drawn from.
 */
export function glassPane(points: readonly (readonly number[])[], framed: readonly boolean[] = [true, true, true, true]) {
  const corners = points.map(p => new THREE.Vector3(p[0], p[1], p[2])), rim: number[] = [];
  const side = new THREE.Line3(), nearest = new THREE.Vector3();
  for (const corner of corners) for (let i = 0; i < 4; i++) {
    if (!framed[i]) { rim.push(OPEN); continue; }
    side.set(corners[i], corners[(i + 1) % 4]).closestPointToPoint(corner, false, nearest);
    rim.push(corner.distanceTo(nearest));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flatMap(p => [p[0], p[1], p[2]]), 3));
  geometry.setAttribute('glassRim', new THREE.Float32BufferAttribute(rim, 4));
  geometry.setIndex([0, 1, 2, 0, 2, 3]); geometry.computeVertexNormals();
  return geometry;
}

const f = (value: number) => value.toFixed(4);
type Defined = THREE.MeshStandardMaterial & { defines: Record<string, string> };

/** The shader edits, apart from the material so a test can check each anchor is still in three's source. */
export function patchVehicleGlassShader(shader: { vertexShader: string; fragmentShader: string; uniforms: Record<string, THREE.IUniform> }) {
  const { rim } = VEHICLE_GLASS;
  Object.assign(shader.uniforms, backdropUniforms);
  shader.vertexShader = `varying float vGlassScale;
#ifdef GLASS_RIM
  attribute vec4 glassRim;
  varying vec4 vGlassRim;
#endif
` + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  // Screen heights a metre covers at this depth.
  vGlassScale = projectionMatrix[1][1] / max(.05, -mvPosition.z);
#ifdef GLASS_RIM
  vGlassRim = glassRim;
#endif`);
  shader.fragmentShader = `varying float vGlassScale;
uniform sampler2D glassScene;
uniform vec2 glassViewport;
uniform float glassReady;
#ifdef GLASS_RIM
  varying vec4 vGlassRim;
#endif
` + shader.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  float glassBand = 0.0;
  vec2 glassInward = vec2(0.0);
#ifdef GLASS_RIM
  float glassEdge = min(min(vGlassRim.x, vGlassRim.y), min(vGlassRim.z, vGlassRim.w));
  glassBand = 1.0 - smoothstep(0.0, ${f(rim.width)}, glassEdge);
  glassBand *= glassBand;
  // Which way on screen the pane lies from its nearest edge. View space shares the screen's axes.
  vec2 glassSlope = vec2(dFdx(glassEdge), dFdy(glassEdge));
  float glassSteep = length(glassSlope);
  if (glassSteep > 1e-7) glassInward = glassSlope / glassSteep;
  normal = normalize(normal - vec3(glassInward, 0.0) * glassBand * ${f(rim.bend)});
#endif`).replace('#include <opaque_fragment>', `
  float glassFacing = saturate(abs(dot(normal, normalize(vViewPosition))));
  float glassPath = min(${f(VEHICLE_GLASS.path)}, 1.0 / max(glassFacing, 1e-3)) * (1.0 + glassBand * ${f(rim.depth)});
  float glassTint = 1.0 - pow(1.0 - diffuseColor.a, glassPath);
  float glassMirror = 0.04 + 0.96 * pow(1.0 - glassFacing, 5.0);
  // Premultiplied: what the pane adds, and the share of the view behind that it takes away.
  vec3 glassLight = totalDiffuse * glassTint + totalSpecular + totalEmissiveRadiance;
  float glassCover = 1.0 - (1.0 - glassTint) * (1.0 - glassMirror);
  glassCover = clamp(max(glassCover, dot(totalSpecular, vec3(0.2126, 0.7152, 0.0722))), 0.0, 1.0);
#ifdef GLASS_RIM
  if (glassReady > 0.5 && glassBand > 0.0) {
    vec2 glassUv = gl_FragCoord.xy / glassViewport
      + glassInward * glassBand * ${f(rim.shift * .5)} * vGlassScale * vec2(glassViewport.y / glassViewport.x, 1.0);
    // Last frame's picture, premultiplied over a sky that is not in it. It already holds this pane, so it stands
    // in for the pane and the view together, never under a second coat of tint. Part of each frame stays
    // undisplaced: the picture read is itself bent, and all of it would run the rim into one smear.
    vec4 glassBehind = texture2D(glassScene, clamp(glassUv, 0.0, 1.0));
    // A NaN or infinite pixel in that picture must not come back into this frame, where bloom would spread it.
    float glassBent = dot(abs(glassBehind), vec4(1.0)) < 1.0e6 ? smoothstep(0.0, 0.35, glassBand) * ${f(rim.bent)} : 0.0;
    if (glassBent == 0.0) glassBehind = vec4(0.0);
    glassLight = mix(glassLight, glassBehind.rgb, glassBent);
    glassCover = mix(glassCover, clamp(glassBehind.a, 0.0, 1.0), glassBent);
  }
#endif
  // Straight alpha from here, so tone mapping and fog see a colour; premultiplied_alpha_fragment undoes it.
  gl_FragColor = vec4(glassLight / max(glassCover, 1e-3), glassCover);`);
}

/**
 * The material for a vehicle's panes. `rim` needs geometry from `glassPane`; glazing built from boxes or any
 * other geometry passes `rim: false` and gets the tint and reflection alone.
 */
export function createVehicleGlass(options: { rim?: boolean; side?: THREE.Side } = {}) {
  const material = new THREE.MeshStandardMaterial({
    name: 'Vehicle glass', color: VEHICLE_GLASS.colour, roughness: VEHICLE_GLASS.roughness, metalness: 0,
    transparent: true, opacity: VEHICLE_GLASS.tint, premultipliedAlpha: true, depthWrite: false,
    side: options.side ?? THREE.DoubleSide, forceSinglePass: true,
  });
  if (options.rim !== false) (material as Defined).defines = { STANDARD: '', GLASS_RIM: '' };
  material.onBeforeCompile = patchVehicleGlassShader;
  material.onBeforeRender = () => { paneDrawn = true; };
  return material;
}

/**
 * Hands the panes last frame's picture to bend at their rims. The picture is the pipeline's own when a later
 * pass left it in a buffer of its own, and otherwise a copy of the scene buffer, taken only on frames a pane
 * was drawn. Renders outside `begin`/`end` (scope and reflection cameras, the plain path) bend nothing.
 */
export function createGlassBackdrop(renderer: THREE.WebGLRenderer) {
  let copy: THREE.WebGLRenderTarget | null = null, previous: THREE.Texture | null = null;
  const u = backdropUniforms;
  return {
    /** Before the world is drawn into `target`. */
    begin(target: THREE.WebGLRenderTarget) {
      paneDrawn = false;
      u.glassScene.value = previous; u.glassViewport.value.set(target.width, target.height);
      u.glassReady.value = previous ? 1 : 0;
    },
    end() { u.glassReady.value = 0; },
    /** After the frame's effects: `picture` is what goes to the canvas, `scene` the buffer the next frame draws into. */
    keep(picture: THREE.WebGLRenderTarget, scene: THREE.WebGLRenderTarget) {
      if (picture !== scene) { previous = picture.texture; return; }
      if (!paneDrawn) { previous = null; return; }
      if (!copy) copy = new THREE.WebGLRenderTarget(scene.width, scene.height, { type: THREE.HalfFloatType, depthBuffer: false });
      if (copy.width !== scene.width || copy.height !== scene.height) copy.setSize(scene.width, scene.height);
      // r180 can leave another texture unit active when the destination is cached on unit zero.
      renderer.resetState(); renderer.initRenderTarget(copy);
      renderer.copyTextureToTexture(scene.texture, copy.texture);
      previous = copy.texture;
    },
    /** When a buffer the picture may have come from is about to be disposed, or nothing was drawn to keep. */
    forget() { previous = null; u.glassScene.value = null; u.glassReady.value = 0; },
    dispose() { this.forget(); copy?.dispose(); copy = null; },
  };
}
