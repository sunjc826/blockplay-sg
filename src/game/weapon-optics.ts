import * as THREE from 'three';
import type { WeaponSpec } from './fps-rules';
import { ADS_VIEW_FOV, HIP_FOV, opticMagnification, ownScope, secondSight } from './fps-rules';
import { buildReflexHousing } from './weapon-reflex';
import { buildSightHousing, windowShape, type SightWindow } from './weapon-sight-housings';
import { createOpticGlass, createScopeBacking, type OpticGlass } from './weapon-glass';
import type { EnemyOptic } from './enemy-weapon-layout';
import { enemyOptic } from './enemy-weapon-layout';
import { scopeReticleFor, scopeReticleGlsl, scopeReticleIlluminated, type ScopeReticle } from './scope-reticles';
import { createScopeBarrel } from './scope-barrel';
import { createDepthFocusUniforms, DEPTH_FOCUS_GLSL } from './depth-of-field';
import { SCOPE_TUBE, limitScopeEye, scopeEyeBox } from './scope-shadow';

/** Guns whose own telescope is modelled with an open eyepiece, which needs something solid behind the picture. */
const BACKED_SCOPES: ReadonlySet<string> = new Set(['xm8-inspired', 'ff-longwatch', 'ff-intervention', 'ff-oicw', 'ff-oicw-launcher', 'cc-network', 'cc-qts11', 'cc-qts11-launcher']);

export interface WeaponSight {
  aimHeight: number; aimDepth: number; radius: number; magnification: number;
  /** Variable scopes keep their live optical image at their 1× detent. */
  liveAtOne?: boolean;
  visibility: { value: number };
  /** NV-compatible illumination, shared by the core and its optical scatter. */
  nightVision: { value: number };
  /**
   * World picture's half-height tangent over the weapon camera's. The two are
   * drawn at different fields of view; this turns a lens pixel into the world
   * direction it covers, so the dot lands where the sight points. 1 when one
   * camera draws both, as in the shop.
   */
  viewScale: { value: number };
  lens: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  reflection?: OpticGlass;
  /** Only a scope has a separately rendered scene and its own depth samples. */
  scopeFocus?: ReturnType<typeof createDepthFocusUniforms>;
  /** The etched pattern, for magnified sights only. */
  reticle?: ScopeReticle;
  /** Whether that pattern's centre is lit red. */
  illuminated?: boolean;
  /** Eye displacement in lens UVs, used only to shade the outer aperture. */
  scopeEye?: { value: THREE.Vector2 };
  /** The eye box the shadow is drawn with: x is where it turns black, y how far inside that it starts, in lens UVs. */
  scopeBox?: { value: THREE.Vector2 };
  /** How far the lens sits off the bore line sideways, and the roll that stands it upright: both 0 but for an offset dot. */
  aimX: number; roll: number;
  /** A 1x dot at 45° beside a magnified sight, brought to the eye by canting the weapon over. */
  offset?: WeaponSight;
  /** Open sights on top of the scope's own housing, looked over the scope by raising the eye to them. No lens of their own. */
  irons?: EyePoint;
}
/** Where the eye goes for a sight: its height, its place off the bore line, the roll that stands it upright and how far back the eye sits. */
export type EyePoint = Pick<WeaponSight, 'aimHeight' | 'aimX' | 'roll' | 'aimDepth'>;
/**
 * The SAR 21's open sights, a notch and a post on top of its scope. The height is the line `IRONS` in
 * asset-pack/scripts/build_assets.py draws them on: move one and move the other.
 */
export const IRON_SIGHT: EyePoint = { aimHeight: .316, aimX: 0, roll: 0, aimDepth: -.235 };
const sights = new WeakMap<THREE.Object3D, WeaponSight>();
// EOTECH 0-reticle: 68 MOA ring and 1 MOA centre dot. The lens works in world
// angles (see `viewScale`), so the pattern needs no conversion of its own.
const HOLO_RING = Math.tan(THREE.MathUtils.degToRad(68 / 120)).toFixed(7);
/**
 * How much of the scene the lit reticle hides behind itself. Light only ever
 * adds, but it is laid over a finished 8-bit picture, where light added to a
 * white sky would leave no mark. This share stands in for the eye adapting to
 * the emitter; the rest of the scene still comes through. The holographic
 * pattern's strokes are thinner than a pixel, so they need more of it.
 */
const RETICLE_COVER = { dot: .7, holo: .85 } as const;
export const getWeaponSight = (root: THREE.Object3D) => sights.get(root);

/**
 * One lens: a live scope picture with its etching when magnified, otherwise a
 * collimated dot (with a holographic ring when `ring`) and its bloom.
 */
function createLens(magnification: number, radius: number, reticle: ScopeReticle | undefined, ring: boolean, window?: SightWindow) {
  const magnified = magnification > 1.01;
  const visibility = { value: magnified ? 0 : 1 }, nightVision = { value: 0 }, viewScale = { value: 1 };
  const scopeEye = { value: new THREE.Vector2() }, scopeBox = { value: new THREE.Vector2(.51, .13) };
  const scopeFocus = magnified ? createDepthFocusUniforms() : undefined;
  const lensMaterial = new THREE.MeshBasicMaterial({ color: '#ffffff', side: magnified ? THREE.DoubleSide : THREE.FrontSide, forceSinglePass: true, transparent: true, depthWrite: false });
  lensMaterial.toneMapped = magnified;
  // A lit reticle is light laid over the scene, not paint: its colour is added
  // whole, and only RETICLE_COVER of what is behind it gives way.
  if (!magnified) Object.assign(lensMaterial, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  // The etched scope uses lens UVs; the reflex uses a collimated ray. Both are
  // clipped by the recessed aperture and occluded by the physical housing.
  lensMaterial.onBeforeCompile = shader => {
    shader.uniforms.sightVisibility = visibility;
    shader.uniforms.scopeEye = scopeEye;
    shader.uniforms.scopeBox = scopeBox;
    shader.uniforms.sightNightVision = nightVision;
    shader.uniforms.sightBloom = { value: 0 };
    shader.uniforms.sightViewScale = viewScale;
    shader.vertexShader = 'varying vec2 sightUv;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n sightUv = uv;');
    if (!magnified) {
      shader.vertexShader = 'varying vec3 sightRay;\nuniform float sightViewScale;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
        #include <project_vertex>
        // The world direction this part of the glass covers, in the optic's
        // basis. A collimated dot depends on that direction alone: it follows
        // the eye across the aperture and turns with the sight, exactly.
        vec3 worldRay = vec3(mvPosition.xy * sightViewScale, mvPosition.z);
        sightRay = vec3(dot(worldRay, modelViewMatrix[0].xyz),
                        dot(worldRay, modelViewMatrix[1].xyz),
                        dot(worldRay, modelViewMatrix[2].xyz));
      `);
      shader.fragmentShader = 'varying vec3 sightRay;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <premultiplied_alpha_fragment>', `
        #include <premultiplied_alpha_fragment>
        if (sightBloom < 0.5) {
          // Through a tube the core keeps its full cover: see sightNightVision.
          float cover = mix(${RETICLE_COVER[ring ? 'holo' : 'dot'].toFixed(2)}, 1.0, sightNightVision);
          gl_FragColor = vec4(gl_FragColor.rgb * gl_FragColor.a, gl_FragColor.a * cover);
        }
      `);
    }
    if (scopeFocus) {
      Object.assign(shader.uniforms, scopeFocus);
      shader.fragmentShader = DEPTH_FOCUS_GLSL + shader.fragmentShader;
    }
    if (reticle) shader.fragmentShader = scopeReticleGlsl(reticle) + shader.fragmentShader;
    shader.fragmentShader = 'varying vec2 sightUv;\nuniform vec2 scopeEye;\nuniform vec2 scopeBox;\nuniform float sightVisibility;\nuniform float sightBloom;\nuniform float sightNightVision;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      vec2 p = sightUv - 0.5;
      float r = length(p);
      float aa = max(fwidth(p.x), fwidth(p.y));
      ${magnified ? `
      // Approximate curved glass at the periphery by resampling the existing
      // scope image. Keep the central aiming area undistorted.
      float bend = smoothstep(0.24, 0.49, r);
      vec2 glassUv = clamp(sightUv - p * bend * 0.075, vec2(0.002), vec2(0.998));
      #ifdef USE_MAP
        diffuseColor.rgb = texture2D(map, glassUv).rgb;
        // A restrained chromatic fringe makes the curved edge read as glass.
        diffuseColor.r = texture2D(map, clamp(glassUv + p * bend * 0.008, vec2(0.002), vec2(0.998))).r;
        diffuseColor.b = texture2D(map, clamp(glassUv - p * bend * 0.008, vec2(0.002), vec2(0.998))).b;
        // Focus the captured scene before painting the reticle onto the glass.
        if (blurFootprint.x > 0.0) diffuseColor.rgb = focusedColour(map, glassUv, diffuseColor).rgb;
      #endif
      // Restrained blue-green transmission tint; keep the centre nearly neutral.
      diffuseColor.rgb *= mix(vec3(0.96, 0.99, 1.0), vec3(0.80, 0.93, 0.97), bend * 0.55);
      // The etching sits on a glass plate, so the periphery bend leaves it alone.
      float line = scopeReticle(p, aa) * (1.0 - smoothstep(0.47, 0.49, r));
      diffuseColor.rgb = mix(diffuseColor.rgb, ${reticle === 'accord-ring' ? 'vec3(0.04, 0.46, 0.28)' : 'vec3(0.025, 0.035, 0.028)'}, line);
      ${scopeReticleIlluminated(reticle) ? `
      // Illumination: the lit strokes replace the black etching and spill a
      // faint halo. It sits on the reticle plane, so the eye box shadows it too.
      float clear = 1.0 - smoothstep(0.47, 0.49, r);
      float lit = scopeReticleGlow(p, aa) * clear;
      float halo = scopeReticleGlow(p, aa * 3.0 + 0.004) * clear;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.07, 0.03), lit) + vec3(0.55, 0.04, 0.02) * halo * (1.0 - lit);
      ` : ''}
      // Alignment moves only the shadow, never the image UVs or the etching.
      // The eye box is one true disc that goes fully black; the renderer limits
      // its travel so the central 44% of the radius stays clear. Only the
      // raise's own vignette needs masking off the centre here.
      float edge = smoothstep(mix(0.12, 0.39, sightVisibility), 0.5, r) * smoothstep(0.22, 0.36, r);
      float crescent = smoothstep(scopeBox.x - scopeBox.y, scopeBox.x, length(p - scopeEye));
      diffuseColor.rgb *= 1.0 - max(edge, crescent);
      diffuseColor.a = sightVisibility;
      ` : `
      // A distant virtual image: eye translation moves the window around the
      // reticle, never drags the aim towards its edge. The physical aperture
      // reveals it during the raise and clips it when out of view. Infinite
      // collimation approximates the real sight's finite focus range.
      vec2 angularPosition = sightRay.xy / max(abs(sightRay.z), 0.001);
      float angle = length(angularPosition);
      ${ring ? `
      // Coordinate derivatives stay well-defined at the dot centre.
      float angularAA = max(max(fwidth(angularPosition.x), fwidth(angularPosition.y)), 0.00001);
      // 68 MOA ring / 1 MOA dot. A small display-resolution floor keeps the
      // subpixel aiming dot usable; it does not scale with the glass or eye relief.
      float dotRadius = ${HOLO_RING} / 68.0;
      float dotSigma = max(dotRadius * 0.85, angularAA * 0.50);
      float dotCore = exp(-0.5 * pow(angle / dotSigma, 2.0));
      float ringLine = 0.000113;
      float strokeSigma = max(ringLine, angularAA * 0.34);
      float ringDistance = abs(angle - ${HOLO_RING});
      vec2 axes = abs(angularPosition);
      float radial = max(axes.x, axes.y);
      float tickDistance = length(vec2(min(axes.x, axes.y), max(max(${HOLO_RING} - radial, radial - ${HOLO_RING} * 1.20), 0.0)));
      float patternDistance = min(ringDistance, tickDistance);
      // Stable optical texture in angular space. Fade unresolved speckle to its
      // mean instead of sampling tiny random cells that shimmer during movement.
      const float grainCell = 0.000272;
      vec2 grainUv = angularPosition / grainCell;
      vec2 cell = floor(grainUv), blend = smoothstep(vec2(0.0), vec2(1.0), fract(grainUv));
      vec4 seeds = vec4(dot(cell, vec2(127.1, 311.7))) + vec4(0.0, 127.1, 311.7, 438.8);
      vec4 noise = fract(sin(seeds) * 43758.5453);
      float grain = mix(mix(noise.x, noise.y, blend.x), mix(noise.z, noise.w, blend.x), blend.y);
      float resolvedGrain = 1.0 - smoothstep(0.55, 1.4, angularAA / grainCell);
      float laserTexture = mix(0.88, mix(0.62, 1.0, grain), resolvedGrain);
      float patternCore = exp(-0.5 * pow(patternDistance / strokeSigma, 2.0));
      float core = max(dotCore, patternCore * laserTexture);
      ` : `float angularAA = max(fwidth(angle), 0.00017);
      float core = 1.0 - smoothstep(0.0025, 0.0025 + angularAA, angle);`}
      ${window ? 'float aperture = 1.0; // Geometry clips the whole reticle to the window.' : 'float aperture = 1.0 - smoothstep(0.46, 0.5, r);'}
      if (sightBloom > 0.5) {
        // Add light around the emitter without replacing the scene behind it.
        // Both halo scales are angular, so they stay steady as the eye moves.
        ${ring ? `
        // Low-intensity scatter hugs every illuminated stroke, including ticks.
        // Width follows pixel resolution without a broad central red fog.
        float scatterSigma = max(0.000283, angularAA * 0.75);
        float halo = exp(-0.5 * pow(patternDistance / scatterSigma, 2.0)) * 0.10;
        float bloom = exp(-0.5 * pow(angle / scatterSigma, 2.0)) * 0.14;
        float flare = 0.0;
        ` : `
        float halo = exp(-angle * angle / 0.000071) * 0.30;
        float bloom = exp(-angle * angle / 0.00031) * 0.065;
        vec2 streak = angularPosition / vec2(0.0159, 0.00102);
        float flare = exp(-dot(streak, streak)) * 0.045;
        `}
        diffuseColor.rgb = vec3(1.0, 0.025, 0.008);
        diffuseColor.a = (halo + bloom + flare) * aperture * sightVisibility;
      } else {
        // Holographic laser light stays red; the LED dot has a warmer centre.
        // Bloom is a separate light layer.
        ${ring ? 'diffuseColor.rgb = vec3(1.0, 0.008, 0.002);' : `float hotCentre = exp(-angle * angle / 0.0000019);
        diffuseColor.rgb = mix(vec3(1.0, 0.025, 0.008), vec3(1.0, 0.16, 0.07), hotCentre);`}
        diffuseColor.a = core * aperture * sightVisibility;
      }
      // The low-output NV setting is represented in the tube's response space;
      // the intensifier applies its own phosphor, softness and residual halo.
      // Keep the core's angular geometry and alpha intact for precise aiming.
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.28), sightNightVision);
      if (sightBloom > 0.5) diffuseColor.a *= mix(1.0, 0.22, sightNightVision);
      `}
    `);
  };
  const outline = ring ? '-holo-v5-window' : window ? '-window' : '';
  lensMaterial.customProgramCacheKey = () => magnified ? `scope-reticle-v8-focus-${reticle}` : `reflex-reticle-v8-light${outline}`;
  const lensGeometry = window ? new THREE.ShapeGeometry(windowShape(window), 8) : new THREE.CircleGeometry(radius, 48);
  if (window) {
    const positions = lensGeometry.attributes.position, uvs = lensGeometry.attributes.uv;
    for (let i = 0; i < positions.count; i++) uvs.setXY(i, .5 + positions.getX(i) / (2 * radius), .5 + positions.getY(i) / (2 * radius));
  }
  const lens = new THREE.Mesh(lensGeometry, lensMaterial); lens.name = 'fps-scope-lens';
  lens.visible = !magnified; lens.renderOrder = 2;
  let bloomMaterial: THREE.MeshBasicMaterial | undefined;
  if (!magnified) {
    bloomMaterial = lensMaterial.clone();
    bloomMaterial.blending = THREE.AdditiveBlending;
    bloomMaterial.onBeforeCompile = (shader, renderer) => {
      lensMaterial.onBeforeCompile(shader, renderer);
      shader.uniforms.sightBloom.value = 1;
    };
    bloomMaterial.customProgramCacheKey = () => `reflex-bloom-v5-nv${outline}`;
    const bloom = new THREE.Mesh(lensGeometry, bloomMaterial);
    bloom.name = 'fps-reflex-bloom'; bloom.renderOrder = 2;
    lens.renderOrder = 3;
    // Parenting shares the lens's visibility, clipping, and eye alignment.
    lens.add(bloom);
  }
  return { lens, visibility, nightVision, viewScale, scopeFocus, scopeEye, scopeBox, dispose() { lensGeometry.dispose(); lensMaterial.dispose(); bloomMaterial?.dispose(); } };
}

/** Shared by the shop and the FPS: one housing per optic slot. */
export function fitWeaponOptic(root: THREE.Object3D, weapon: WeaponSpec) {
  // Enemy-issue platforms carry their sight in the model itself; the config
  // `applyEnemyWeaponConfig` chose decides which one, and only its glass and
  // reticle are fitted here.
  const built: EnemyOptic | undefined = enemyOptic(weapon.id, root.userData.enemyConfig) ?? root.userData.proxyOptic;
  // A variant's own sight (weapon-accessories) brings its housing with it.
  const fitted = built ? undefined : weapon.accessories?.sight;
  if (weapon.optic === 'iron' && !built && !fitted) return () => {};
  const sar = weapon.id === 'sar21-inspired', integrated = built ? built.kind === 'scope' : ownScope(weapon);
  const original = root.getObjectByName('sar21-inspired__optic');
  const wasVisible = original?.visible ?? true;
  if (original) original.visible = integrated;
  // A red dot is a red dot whatever field of view the variant asks for.
  const kind = built?.kind ?? fitted ?? weapon.optic;
  const reflex = kind === 'reflex' || kind === 'mini-reflex' || kind === 'holo';
  const magnification = reflex ? 1 : opticMagnification(weapon);
  const lensPower = reflex ? 1 : Math.max(magnification, ...(weapon.zoomSteps ?? []));
  const magnified = lensPower > 1.01;
  // Only the reference-approved generic eyepieces are convex. The SAR's
  // integrated sight, G36 and OICW/QTS modules retain their unverified shape.
  // A fictional SAR match telescope is distinct from its integrated variants.
  // Sources and approximation boundaries: docs/OPTIC-GLASS.md.
  const convexEyepiece = magnified && (fitted === 'prism' || fitted === 'pistol-scope'
    || (!built && weapon.optic === 'precision')
    || (built?.kind === 'scope' && ['xm8-inspired', 'ff-scar-h', 'cc-network', 'ff-longwatch', 'ff-intervention'].includes(weapon.id)));
  const scopeCurvature = convexEyepiece ? -.0014 : .0014;
  const reticle = magnified ? scopeReticleFor(weapon, built) : undefined;
  const group = new THREE.Group(); group.name = 'equipped-optic'; root.add(group);
  const mount = fitted ? buildSightHousing(group, weapon.id, fitted, !!weapon.accessories?.offsetDot) : undefined;
  // A sight on a machine gun's feed cover rides it: offset by the cover's rest
  // position, the group keeps the model's space while the cover is shut.
  const carrier = mount?.carrier ? root.getObjectByName(mount.carrier) : undefined;
  if (carrier) { carrier.add(group); group.position.copy(carrier.position).negate(); }
  const folded: THREE.Object3D[] = [];
  root.traverse(node => { if (mount?.folds.includes(node.name) && node.visible) folded.push(node); });
  folded.forEach(node => { node.visible = false; });
  const aimHeight = mount?.main.y ?? built?.height ?? (integrated ? .289 : sar ? .3185 : .3358);
  const rearZ = integrated ? .1441 : sar ? .12 : .15;
  const radius = mount?.main.radius ?? built?.radius ?? (integrated ? .0147 : .042);
  let housing: ReturnType<typeof buildReflexHousing> | undefined;
  let scopeGlass: ReturnType<typeof createOpticGlass> | undefined;
  if (mount) {
    group.name = `fps-${fitted}-optic`;
    scopeGlass = createOpticGlass(radius, magnified ? scopeCurvature : fitted === 'holo' ? 0 : .005, magnified ? 'scope' : fitted === 'holo' ? 'holo' : 'reflex', reticle, mount.main.window);
    scopeGlass.reflection.surface.position.set(0, aimHeight, mount.main.glassZ);
    group.add(scopeGlass.reflection.surface);
  } else if (built) {
    group.name = integrated ? 'fps-integrated-optic' : 'fps-reflex-optic';
    // A scope's coating sits on the eye side of its picture; a reflex's
    // mirror sits just beyond the dot, as on the receiver-mounted housing.
    scopeGlass = createOpticGlass(radius, integrated ? scopeCurvature : .005, integrated ? 'scope' : 'reflex', reticle, built.window);
    scopeGlass.reflection.surface.position.set(0, aimHeight, built.lens + (integrated ? .0005 : -.003));
    group.add(scopeGlass.reflection.surface);
  } else if (!integrated) {
    group.name = weapon.optic === 'precision' ? 'fps-precision-optic' : 'fps-reflex-optic';
    housing = buildReflexHousing(group, aimHeight, rearZ, sar);
  } else {
    // The original SAR housing includes opaque lens faces. Seat the coating
    // just ahead of the rear face, and composite it over the live scope image.
    scopeGlass = createOpticGlass(radius, scopeCurvature, 'scope', reticle);
    scopeGlass.reflection.surface.position.set(0, aimHeight, rearZ + .0015);
    group.add(scopeGlass.reflection.surface);
  }
  const aimX = weapon.id === 'cc-qts11-launcher' && weapon.zoomSteps ? .058 : 0;
  if (scopeGlass) scopeGlass.reflection.surface.position.x = aimX;
  const main = createLens(lensPower, radius, reticle, fitted === 'holo', mount?.main.window ?? built?.window);
  main.lens.position.set(aimX, aimHeight, mount?.main.lensZ ?? built?.lens ?? (integrated ? rearZ + .001 : rearZ - .044)); group.add(main.lens);
  const barrel = magnified ? createScopeBarrel(radius) : undefined;
  if (barrel) {
    barrel.surface.position.copy(main.lens.position);
    group.add(barrel.surface);
  }
  // These telescopes have open modelled eyepieces. Keep actual glass behind
  // the PiP plane, including in the shop and during hip/inspection animations.
  const backing = magnified && BACKED_SCOPES.has(weapon.id) ? createScopeBacking(radius) : undefined;
  if (backing) {
    backing.surface.position.copy(main.lens.position); backing.surface.position.z -= .003;
    group.add(backing.surface);
  }
  const sight: WeaponSight = { reticle, illuminated: scopeReticleIlluminated(reticle), scopeFocus: main.scopeFocus, liveAtOne: magnified && weapon.zoomSteps?.includes(1), scopeEye: magnified ? main.scopeEye : undefined, scopeBox: magnified ? main.scopeBox : undefined, aimHeight, aimDepth: mount?.main.aimDepth ?? built?.aimDepth ?? (integrated ? -.248 : -.47), radius, magnification, lens: main.lens, visibility: main.visibility, nightVision: main.nightVision, viewScale: main.viewScale,
    reflection: scopeGlass?.reflection ?? housing?.reflection, aimX, roll: 0 };
  // The offset dot is a second sight in its own right: its own lens, glass and
  // place for the eye, mounted turned over by the roll that stands it upright.
  let dot: ReturnType<typeof createLens> | undefined, dotGlass: ReturnType<typeof createOpticGlass> | undefined;
  if (mount?.offset) {
    const at = mount.offset;
    dot = createLens(1, at.radius, undefined, false, at.window);
    dot.lens.position.set(at.x, at.y, at.lensZ); dot.lens.rotation.z = -at.roll; group.add(dot.lens);
    dotGlass = createOpticGlass(at.radius, .005, 'reflex', undefined, at.window);
    dotGlass.reflection.surface.position.set(at.x, at.y, at.glassZ); dotGlass.reflection.surface.rotation.z = -at.roll;
    group.add(dotGlass.reflection.surface);
    sight.offset = { aimHeight: at.y, aimX: at.x, roll: at.roll, aimDepth: at.aimDepth, radius: at.radius, magnification: 1, lens: dot.lens, visibility: dot.visibility, nightVision: dot.nightVision, viewScale: dot.viewScale, reflection: dotGlass.reflection };
  }
  if (secondSight(weapon) === 'irons') sight.irons = IRON_SIGHT;
  sights.set(root, sight);
  return () => {
    if (original) original.visible = wasVisible;
    folded.forEach(node => { node.visible = true; });
    sights.delete(root); group.removeFromParent(); housing?.dispose(); scopeGlass?.dispose(); backing?.dispose(); barrel?.dispose(); main.dispose(); dot?.dispose(); dotGlass?.dispose(); mount?.dispose();
  };
}

/** Set both primary and canted dots, including the one currently out of view. */
export function setSightNightVision(sight: WeaponSight | undefined, active: boolean) {
  if (!sight) return;
  sight.nightVision.value = active && sight.magnification <= 1.01 ? 1 : 0;
  if (sight.offset) setSightNightVision(sight.offset, active);
}

export { SCOPE_TUBE };

/** Ease into the magnified presentation when a variable optic leaves its 1× detent. */
export const magnifiedSightWeight = (sight: WeaponSight | undefined) =>
  sight?.scopeFocus ? THREE.MathUtils.smoothstep(sight.magnification, 1.01, 1.5) : 0;

/** Frame the mounted scope at its tuned size at every zoom setting, including 1×. */
export function aimedSightViewFov(sight: WeaponSight | undefined, aspect: number, cant: number) {
  if (!sight?.scopeFocus || cant === 1) return ADS_VIEW_FOV;
  const scale = 1.5 * Math.min(1, aspect);
  const scopedFov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(ADS_VIEW_FOV / 2)) / scale));
  return THREE.MathUtils.lerp(scopedFov, ADS_VIEW_FOV, cant);
}

/** The target covers only the lens, so crop FOV as well as applying magnification. */
export function scopeFov(worldFov: number, lensFraction: number, magnification: number) {
  return THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(worldFov / 2)) * lensFraction / magnification));
}

/** How much larger a world screen point appears through the lens, given the world's live field of view. */
export function scopeScreenScale(worldFov: number, magnification: number) {
  return magnification * Math.tan(THREE.MathUtils.degToRad(worldFov / 2)) / Math.tan(THREE.MathUtils.degToRad(HIP_FOV / 2));
}

export function createScopeRenderer(renderer: THREE.WebGLRenderer) {
  // One reusable PiP target, sized to the lens's on-screen pixels so the image
  // is not upscaled in fullscreen or at high DPI. Lens reflections have their own pass.
  const target = new THREE.WebGLRenderTarget(384, 384, { depthTexture: new THREE.DepthTexture(384, 384, THREE.UnsignedIntType), stencilBuffer: false });
  const camera = new THREE.PerspectiveCamera();
  const lensPosition = new THREE.Vector3(), eyePosition = new THREE.Vector3(), buffer = new THREE.Vector2();
  const sightLine = new THREE.Vector3(), lensFacing = new THREE.Quaternion();
  /** Gives a magnified lens its picture now, so its first aim changes no material (and compiles no shader). */
  function prepare(sight: WeaponSight) {
    if ((!sight.liveAtOne && sight.magnification <= 1.01) || sight.lens.material.map === target.texture) return;
    sight.lens.material.map = target.texture;
    sight.lens.material.needsUpdate = true;
  }
  return {
    prepare,
    /** The camera the lens's picture was last drawn with: lens UV (0–1) is this camera's NDC halved and moved to the centre. */
    camera,
    render(world: THREE.Scene, worldCamera: THREE.PerspectiveCamera, viewCamera: THREE.PerspectiveCamera, sight: WeaponSight | undefined, active: boolean, aimProgress = 1,
      /** `relief` is the scope driven back at the eye (see `createScopeShadow`): the picture tunnels in. */
      motion?: { relief?: number; focusStrength?: number;
        /** Draws the picture with whatever hangs in the air before it: smoke hides a target from a scope too. */
        through?: (draw: () => void, picture: THREE.WebGLRenderTarget, camera: THREE.PerspectiveCamera) => void }) {
      if (!sight) return false;
      // Powered reflex dots are gated by the optical aperture and eye alignment,
      // never by the aim button. Only magnified scopes fade with the ADS animation.
      sight.visibility.value = !sight.liveAtOne && sight.magnification <= 1.01 ? 1 : THREE.MathUtils.smoothstep(aimProgress, .12, .92);
      sight.viewScale.value = Math.tan(THREE.MathUtils.degToRad(worldCamera.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(viewCamera.fov / 2));
      if (sight.reflection) sight.reflection.uniforms.aiming.value = THREE.MathUtils.smoothstep(aimProgress, .12, .92);
      sight.lens.visible = active && sight.visibility.value > 0;
      if (!sight.lens.visible || (!sight.liveAtOne && sight.magnification <= 1.01)) return false;
      // The viewmodel camera is the eye. Lens-local coordinates include both
      // translation and tilt from what the weapon is actually doing; nothing
      // is added here, so the shadow always agrees with the gun on screen.
      viewCamera.updateWorldMatrix(true, false);
      if (sight.scopeEye) {
        viewCamera.getWorldPosition(eyePosition);
        sight.lens.worldToLocal(eyePosition);
        sight.scopeEye.value.set(-eyePosition.x, -eyePosition.y).multiplyScalar(.28 / sight.radius);
        // The eyepiece sits close to the eye, so a tilted scope barely moves the
        // eye across it; what darkens is the far end of the tube leaving the
        // line of sight. Add that as the sight line's slope in the lens's frame.
        viewCamera.getWorldDirection(sightLine).applyQuaternion(sight.lens.getWorldQuaternion(lensFacing).invert());
        sight.scopeEye.value.x += sightLine.x * SCOPE_TUBE; sight.scopeEye.value.y += sightLine.y * SCOPE_TUBE;
        const box = scopeEyeBox(sight.magnification, (motion?.relief ?? 0) * sight.visibility.value);
        limitScopeEye(sight.scopeEye.value, box);
        sight.scopeBox?.value.set(box.radius, box.soft);
      }
      sight.lens.getWorldPosition(lensPosition);
      const depth = -lensPosition.applyMatrix4(viewCamera.matrixWorldInverse).z;
      const fraction = sight.radius / (Math.max(.01, depth) * Math.tan(THREE.MathUtils.degToRad(viewCamera.fov / 2)));
      camera.copy(worldCamera); camera.aspect = 1;
      // Power is measured against the hip view, so the aim push-in and the sprint kick never change it.
      camera.fov = scopeFov(HIP_FOV, fraction, sight.magnification); camera.updateProjectionMatrix();
      // `fraction` is the lens radius over half the view height, so this is its
      // diameter in drawing-buffer pixels, in 128px steps to avoid reallocating.
      const size = THREE.MathUtils.clamp(Math.ceil(fraction * renderer.getDrawingBufferSize(buffer).y / 128) * 128, 384, 2048);
      if (target.width !== size) target.setSize(size, size);
      if (sight.scopeFocus) {
        const u = sight.scopeFocus;
        u.sceneDepth.value = target.depthTexture;
        u.cameraClip.value.set(camera.near, camera.far);
        // Express the blur radius in lens UVs; keep it visible on smaller optics.
        u.blurFootprint.value.setScalar(.012 * (motion?.focusStrength ?? 0));
        u.focusSensitivity.value = Math.sqrt(sight.magnification);
      }
      const previous = renderer.getRenderTarget();
      renderer.setRenderTarget(target); renderer.clear();
      if (motion?.through) motion.through(() => renderer.render(world, camera), target, camera); else renderer.render(world, camera);
      renderer.setRenderTarget(previous);
      prepare(sight);
      return true;
    },
    target,
    /** Draws the world into the target once while loading, so the GPU builds its pipelines for this target's format before the first aim needs them. */
    warm(world: THREE.Scene, worldCamera: THREE.Camera) {
      const previous = renderer.getRenderTarget(), shadows = renderer.shadowMap.needsUpdate;
      renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(world, worldCamera); renderer.setRenderTarget(previous);
      renderer.shadowMap.needsUpdate = shadows;
    },
    dispose() { target.dispose(); },
  };
}
