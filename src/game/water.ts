import * as THREE from 'three';
import type { LightingState } from './world-lighting';
import { waterWaveField, waterNormalField } from './water-surface-field';
import { airflowDeclarations, BLAST_LIFE, idleAirUniforms } from './airflow';

/**
 * Open water: a surface a round can splash into rather than a floor it chips.
 *
 * `createWaterMaterial` is the surface every body of water wears. Marina Bay
 * and the Sentosa beach build it over a modelled bed; the other districts get
 * it through `createDistrictWater` (scene-kit's `water`), on the slabs, discs
 * and falls they author, batched into instanced meshes or not. `markWater` only
 * tags a material as water, for tests and for anything that is wet but is not
 * a surface. The baseline sky reflection is procedural; Ultra can supply a
 * bounded planar scene capture through water-reflections, for the water the
 * player is at (water-focus).
 * Rain rings stay in the surface shader. Per fragment it
 *
 *  - sums a handful of travelling sine waves into a surface slope (so the
 *    normal moves, even though the mesh is flat enough to raycast as a plane),
 *  - adds the ring ripples shots have dropped into it, each a damped wave
 *    packet expanding from where the round went in,
 *  - mixes body colour and reflected sky by Schlick's Fresnel term — near-clear
 *    looking straight down, a mirror at a grazing angle, which is most of what
 *    makes a flat plane read as water — and adds a sharp sun glint.
 *
 * Opacity follows the same Fresnel term, so a bed laid under the surface shows
 * through where the player looks down into the basin and vanishes at range.
 */

/** How many shot ripples the shader tracks at once; the oldest is overwritten. */
export const MAX_WATER_RIPPLES = 12;
/** Seconds a ripple lives, and the speed its ring spreads at in metres per second. */
export const RIPPLE_LIFE = 2.6, RIPPLE_SPEED = 1.6;

/** Tags any material as water, so a raycast that strikes it knows. */
export function markWater<T extends THREE.Material>(...materials: T[]) {
  for (const material of materials) material.userData.fpsWater = true;
  return materials[0];
}

/**
 * Is what a ray struck water? The mesh or its material can carry the tag, and
 * a batched instanced mesh keeps the material it was built from, so either
 * survives a district's static batching.
 */
export function isWaterObject(object: THREE.Object3D) {
  if (object.userData.fpsWater) return true;
  const material = (object as THREE.Mesh).material;
  if (!material) return false;
  return Array.isArray(material) ? material.some(m => m.userData.fpsWater) : !!material.userData.fpsWater;
}

type WaterMesh = THREE.Mesh<THREE.BufferGeometry, WaterMaterial>;
const isSurface = (object: THREE.Object3D): object is WaterMesh => object instanceof THREE.Mesh && !Array.isArray(object.material)
  && typeof object.material.userData.setLighting === 'function';

/** Where a water mesh's surface lies: the height most of its upward faces share, and the ground they cover. */
export interface WaterLevel {
  height: number; area: number;
  /** minX, minZ, maxX, maxZ of the faces at `height`. */
  bounds: THREE.Vector4;
  /** Every upward face at any height, as world x,z triples: the water's true outline, islands and bridge gaps cut out. */
  faces: Float32Array;
}
const levels = new WeakMap<THREE.Mesh, WaterLevel>();
/**
 * A bay is one plane, but a district's water is slabs: batched, re-cut around
 * whatever stands in it, sometimes at more than one height in one mesh. The
 * passes that need "the surface" read it from the faces rather than the origin.
 */
export function waterSurfaceLevel(mesh: THREE.Mesh): WaterLevel {
  const known = levels.get(mesh); if (known) return known;
  mesh.updateWorldMatrix(true, false);
  const position = mesh.geometry.getAttribute('position'), index = mesh.geometry.index;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), normal = new THREE.Vector3();
  const matrix = new THREE.Matrix4(), faces: number[] = [], heights: number[] = [];
  const buckets = new Map<number, { area: number; weighted: number }>();
  const instances = mesh instanceof THREE.InstancedMesh ? mesh.count : 1;
  for (let i = 0; i < instances; i++) {
    if (mesh instanceof THREE.InstancedMesh) { mesh.getMatrixAt(i, matrix); matrix.premultiply(mesh.matrixWorld); } else matrix.copy(mesh.matrixWorld);
    for (let f = 0; f < (index?.count ?? position.count); f += 3) {
      [a, b, c].forEach((v, n) => v.fromBufferAttribute(position, index ? index.getX(f + n) : f + n).applyMatrix4(matrix));
      const size = normal.subVectors(b, a).cross(c.sub(a)).length();
      if (size < 1e-9 || normal.y < size * .99) continue;
      c.add(a);
      const y = (a.y + b.y + c.y) / 3, key = Math.round(y * 50), bucket = buckets.get(key) ?? { area: 0, weighted: 0 };
      bucket.area += size / 2; bucket.weighted += y * size / 2; buckets.set(key, bucket);
      faces.push(a.x, a.z, b.x, b.z, c.x, c.z); heights.push(y);
    }
  }
  let best: { area: number; weighted: number } | undefined;
  for (const bucket of buckets.values()) if (!best || bucket.area > best.area) best = bucket;
  const level: WaterLevel = { height: best ? best.weighted / best.area : mesh.getWorldPosition(a).y, area: best?.area ?? 0,
    bounds: new THREE.Vector4(Infinity, Infinity, -Infinity, -Infinity), faces: new Float32Array(faces) };
  heights.forEach((y, n) => {
    if (Math.abs(y - level.height) > .02) return;
    for (let k = 0; k < 6; k += 2) {
      const x = faces[n * 6 + k], z = faces[n * 6 + k + 1], r = level.bounds;
      r.set(Math.min(r.x, x), Math.min(r.y, z), Math.max(r.z, x), Math.max(r.w, z));
    }
  });
  levels.set(mesh, level); return level;
}

const chosen = new WeakMap<THREE.Scene, WaterMesh>();
/**
 * The one broad surface that owns a district's bounded Ultra buffers: the
 * planar reflection, the wave simulation and, over a modelled bed, refraction
 * and caustics. Marina Bay and the Sentosa beach are named; anywhere else it is
 * the largest body of water the district authored. Water at other heights keeps
 * the shared surface without those buffers.
 */
export function primaryWaterSurface(scene: THREE.Scene) {
  const named = scene.getObjectByName(scene.userData.primaryWater ?? 'marina-bay-water') as WaterMesh | undefined;
  if (named || scene.userData.primaryWater) return named;
  const known = chosen.get(scene); if (known?.parent) return known;
  let best: WaterMesh | undefined, area = 400;
  scene.traverse(object => {
    if (!isSurface(object) || object.userData.fpsEffect) return;
    const size = waterSurfaceLevel(object).area;
    if (size > area) { area = size; best = object; }
  });
  if (best) chosen.set(scene, best);
  return best;
}

/** Every material in the scene that wears the surface shader. */
export function waterSurfaceMaterials(scene: THREE.Scene) {
  const materials = new Set<WaterMaterial>();
  scene.traverse(object => { if (isSurface(object)) materials.add(object.material); });
  return materials;
}

export interface WaterOptions {
  /** What a metre of the water takes out of red, green and blue light on its way to the bed and back (Ultra). */
  absorb?: readonly [number, number, number];
  /** Colour of the water body seen straight down. */
  deep: string;
  /** Colour it lightens to where waves face the viewer. */
  shallow: string;
  /** Reflected sky overhead and at the horizon. */
  sky: string; horizon: string;
  /** Direction *towards* the sun, for the glint. */
  sun: THREE.Vector3;
  /** Floor opacity when looking straight down; the rim is always opaque. */
  clarity?: number;
  /** Overall wave height scale. The bay is sheltered, so the default is small. */
  choppiness?: number;
  /** Scale of the vertex swell. Zero for coarse slabs, whose few corners would tilt rather than roll. */
  swell?: number;
  /** Falling water: faces seen side-on run with white streaks instead of standing still. */
  falls?: boolean;
  /** A surface with nothing modelled beneath it: drawn solid, writing depth like the ground around it. */
  opaque?: boolean;
}

const vertexShader = /* glsl */ `
  ${waterWaveField}
  ${waterNormalField}
  attribute float waterPatch;
  varying float vWaterPatch;
  varying vec3 vWorld;
  varying float vBaseHeight;
  uniform float uSwell;
  #include <common>
  #include <fog_pars_vertex>
  #include <shadowmap_pars_vertex>
  void main() {
    vec4 local = vec4(position, 1.0);
    // Districts batch their water boxes into instanced draws.
    #ifdef USE_INSTANCING
      local = instanceMatrix * local;
    #endif
    vec4 world = modelMatrix * local;
    vBaseHeight = world.y;
    vWaterPatch = waterPatch;
    if (waterPatch>.5 && uWaveReady>.5) world.y += waveHeight(world.xz,vBaseHeight);
    // A slow swell moves the vertices; the fine chop lives only in the normal.
    world.y += waterSwellHeight(world.xz) * uSwell;
    vWorld = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
    // The sun's shadow map, as the ground beside the water reads it.
    vec4 worldPosition = world;
    vec3 transformedNormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    #include <shadowmap_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #define RIPPLES ${MAX_WATER_RIPPLES}
  ${waterWaveField}
  ${waterNormalField}
  varying float vWaterPatch;
  uniform float uClarity;
  uniform float uShallowDetail;
  uniform float uCausticLight;
  uniform float uCausticResponse;
  uniform float uRefractionReady;
  uniform sampler2D uSceneColor;
  uniform sampler2D uSceneDepth;
  uniform vec2 uViewport;
  uniform vec2 uCameraRange;
  uniform mat4 uInverseViewProjection;
  uniform float uReflectionReady;
  uniform float uReflectionHeight;
  uniform float uReflectionBand;
  uniform float uWaterMask;
  uniform vec3 uAbsorb; uniform vec4 uMixAt[2]; uniform vec3 uMixDeep; uniform vec3 uMixShallow; uniform vec4 uMixAbsorb;
  uniform sampler2D uReflectionMap;
  uniform mat4 uReflectionMatrix;
  varying float vBaseHeight;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uSky;
  uniform vec3 uHorizon;
  uniform vec3 uSun;
  uniform float uSurfaceLight;
  uniform float uGlintStrength;
  uniform vec3 uGlintColor;
  // xy = centre on the surface (world x, z), z = birth time, w = strength.
  uniform vec4 uRipples[RIPPLES];
  varying vec3 vWorld;
  uniform float uFalls;
  #include <common>
  #include <packing>
  #include <fog_pars_fragment>
  #include <bsdfs>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>

  float foamNoise(vec2 p) {
    vec2 cell=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
    return mix(mix(waterHash(cell),waterHash(cell+vec2(1,0)),f.x),
      mix(waterHash(cell+vec2(0,1)),waterHash(cell+vec2(1,1)),f.x),f.y);
  }
  ${airflowDeclarations}
  uniform float uWind, uGustTime;
  // Broken white water: thin curling lines, not patches, blurred to their mean far off.
  float spume(vec2 p, float footprint) {
    float line=1.0-abs(2.4*(foamNoise(p)*.6+foamNoise(p*2.7+5.3)*.4)-1.2), bits=foamNoise(p*4.1+line);
    return mix(.22,smoothstep(.62,1.0,line)*(.25+.75*smoothstep(.3,.75,bits)),1.0-smoothstep(.15,.7,footprint*2.0));
  }
  // Moving air on the water. A helicopter low over it: cat's-paws racing outward, chopped fine
  // under the disc, and torn to white streaks where the wash runs hardest.
  // Returns the slope it adds, and in z the foam.
  vec3 blownWater(vec2 p, float footprint) {
    vec3 result=vec3(0.0);
    for (int i=0; i<airDownCount; i++) {
      vec3 point=vec3(p.x,vBaseHeight,p.y), air=downAir(i,point);
      float sheet=length(air.xz);
      if (sheet<.004) continue;
      vec2 away=downAway(i,point);
      float d=length(away), r=d/airRadii[i];
      vec2 dir=away/max(.05,d);
      // Noise by direction, not by angle, so there is no seam behind the hull. Two copies of the
      // streaks slide outward and hand over to each other, so they never stretch.
      float turn=fract(uTime*1.6), other=fract(uTime*1.6+.5);
      float streak=mix(foamNoise(dir*(17.0+.7*d-3.0*turn)),foamNoise(dir*(17.0+.7*d-3.0*other)+31.7),abs(2.0*turn-1.0));
      float gust=foamNoise(dir*2.3+vec2(d*.22-uTime*1.9,uTime*.31));
      float force=sheet*(.5+.8*gust);
      float run=d+.7*foamNoise(p*.9)+.5*streak;
      float crest=sin(run*3.4-uTime*15.0)*(1.0-smoothstep(.9,3.0,3.4*footprint))
        +.6*sin(run*7.9-uTime*27.0+gust*4.0)*(1.0-smoothstep(.9,3.0,7.9*footprint));
      result.xy+=dir*crest*force*.17;
      result.xy+=windSlope(p*5.3+vec2(uTime*1.9,-uTime*1.6))*force*.16*(1.0-smoothstep(.05,.3,footprint));
      // White water in thin streaks drawn outward, thickest where the wash turns along the surface.
      float band=smoothstep(.35,.95,r)*(1.0-smoothstep(1.3,3.4,r));
      result.z+=force*force*band*(.05+smoothstep(.45,.8,streak)*(.12+.85*spume(p*2.3-dir*uTime*.6,footprint)));
    }
    // Something fast on a bridge or a bank ruffles the water beside it.
    for (int i=0; i<airBodyCount; i++) {
      vec3 air=slipAir(i,vec3(p.x,vBaseHeight,p.y));
      float push=length(air.xz);
      if (push>.004) result.xy+=(windSlope(p*4.1-air.xz*uTime*.6)*.16+air.xz*.1*sin(dot(p,airShapes[i].xy)*4.0-uTime*13.0))*push*(1.0-smoothstep(.06,.35,footprint));
    }
    // A blast's front crosses it as one hard ring with torn water behind.
    for (int i=0; i<airBlastCount; i++) {
      vec4 blast=airBlasts[i]; vec2 size=airBlastSizes[i];
      vec3 away=vec3(p.x,vBaseHeight,p.y)-blast.xyz;
      float share=length(away)/size.x, front=1.0-exp(-blast.w*5.0);
      if (share>=1.0) continue;
      float left=size.y*(1.0-share)*(1.0-blast.w/${BLAST_LIFE.toFixed(2)});
      float edge=exp(-pow((share-front)*size.x*.9,2.0)), wake=smoothstep(-.02,.14,front-share)*exp(-max(0.0,front-share)*5.0);
      vec2 dir=away.xz/max(.05,length(away.xz));
      result.xy+=dir*left*(edge*.3+wake*.1*sin(share*size.x*4.0-uTime*16.0));
      result.xy+=windSlope(p*4.7+uTime*1.3)*wake*left*.12*(1.0-smoothstep(.06,.35,footprint));
      float froth=spume(p*1.9,footprint);
      result.z+=left*(edge*(.06+.3*froth)+wake*.3*froth);
    }
    // Gas from a gun held low over it, and the scratch a flat shot leaves.
    for (int i=0; i<airGunCount; i++) {
      vec3 air=gunAir(i,vec3(p.x,vBaseHeight,p.y));
      float push=length(air);
      if (push<.004) continue;
      result.xy+=(air.xz*.16*sin(length(p-airGuns[i].xz)*14.0-uTime*30.0)+windSlope(p*7.0+uTime)*.14*push)*(1.0-smoothstep(.03,.2,footprint));
      result.z+=push*push*.16*spume(p*8.0,footprint*3.0);
    }
    for (int i=0; i<airShotCount; i++) result.xy+=shotAir(i,vec3(p.x,vBaseHeight,p.y)).xz*.14*(1.0-smoothstep(.05,.3,footprint));
    return result;
  }
  // The weather's wind on the water: cat's-paws in the gust fronts the trees and
  // the rain meet (wind-gusts.ts), and in a squall the first white horses.
  vec3 windWater(vec2 p, float footprint) {
    vec2 down=vec2(.984,.177);
    float front=dot(p,down)-uGustTime*7.0, wave=.5+.5*sin(front*.045+1.5*sin(front*.017+uGustTime*.11));
    float paw=smoothstep(.3,.75,foamNoise(vec2(front*.09,dot(p,vec2(-.177,.984))*.05)+uGustTime*.05));
    float ruffle=min(1.0,uWind*.28)*(.25+.35*paw+.9*wave*wave*wave*(.5+.5*paw));
    vec3 result=vec3(windSlope(p*3.3-down*uGustTime*1.7)*.085*ruffle*(1.0-smoothstep(.08,.45,footprint)),0.0);
    result.xy+=down*sin(dot(p,down)*2.9+foamNoise(p*.6)*4.0-uGustTime*5.2)*.05*ruffle*(1.0-smoothstep(1.0,3.0,2.9*footprint));
    if (uWind>2.0) {
      float cap=foamNoise(vec2(front*1.3+uGustTime*6.6,dot(p,vec2(-.177,.984))*.6));
      result.z=smoothstep(.8,.95,cap)*smoothstep(.45,1.1,ruffle)*smoothstep(2.0,6.0,uWind)*(.1+.8*spume(p*2.7,footprint));
    }
    return result;
  }
  float viewDepth(float depth) {
    return uCameraRange.x*uCameraRange.y /
      (uCameraRange.y-depth*(uCameraRange.y-uCameraRange.x));
  }
  vec3 scenePosition(vec2 uv, float depth) {
    vec4 world=uInverseViewProjection*vec4(uv*2.0-1.0,depth*2.0-1.0,1.0);
    return world.xyz/world.w;
  }


  void main() {
    vec2 p = vWorld.xz;
    float simulated=waveWeight(p,vBaseHeight);
    if (uWaveReady>.5 && abs(vBaseHeight-uWaveHeight)<.02) {
      vec2 local=p-uWaveOrigin;
      // Keep a narrow underlying border so MSAA coverage at the patch edge
      // cannot leave subpixel holes between the two independently rasterized meshes.
      bool inPatch=all(greaterThan(local,vec2(.2))) && all(lessThan(local,vec2(waveSpan-.2)));
      // The patch is a square; the water is not. Both sides ask the same
      // question, so the surface gives way exactly where the patch draws.
      bool covered=all(greaterThanEqual(p,uWaveBounds.xy)) && all(lessThanEqual(p,uWaveBounds.zw))
        && (uWaterMask<.5 || shoreDepth(p)>.02);
      if (vWaterPatch<.5 && inPatch && covered) discard;
      if (vWaterPatch>.5 && !covered) discard;
    }
    float shoreline = shoreFade(p);
    float waterFootprint = max(length(dFdx(p)), length(dFdy(p)));
    vec2 slope=ambientWaterSlope(p,waterFootprint);
    if(simulated>0.0) slope+=interactionWaterSlope(p,vBaseHeight)*(1.0-smoothstep(.08,.3,waterFootprint));

    float foam = 0.0;
    if (simulated>0.0) {
      float trail=texture2D(uWaveMap,(p-uWaveOrigin)/waveSpan).b*simulated;
      // A broken, soft stern trail, held in world space as the hull turns away.
      if (trail>.001) {
        float bubbles=.4+.6*smoothstep(.2,.8,foamNoise(p*9.0+uTime*.025)*.65+foamNoise(p*21.0)*.35);
        bubbles=mix(bubbles,.7,smoothstep(.035,.12,waterFootprint));
        foam=trail*bubbles;
      }
    }
    for (int i = 0; i < RIPPLES; i++) {
      vec4 r = uRipples[i];
      float age = uTime - r.z;
      if (r.w <= 0.0 || age < 0.0 || age > ${RIPPLE_LIFE.toFixed(2)}) continue;
      vec2 offset = p - r.xy;
      float d = length(offset);
      // A packet of rings trailing the front: the front runs outwards at a
      // steady speed while the amplitude falls with age (damping) and with
      // radius (the same energy spread over a longer ring).
      float front = age * ${RIPPLE_SPEED.toFixed(2)};
      float behind = front - d;
      float envelope = exp(-behind * behind * 3.0) * step(0.0, behind + 0.35);
      float decay = r.w * exp(-age * 1.6) / (1.0 + d * 1.4);
      float phase = behind * 11.0;
      float dh = cos(phase) * envelope * decay * (1.0 - smoothstep(1.0, 3.14159, 11.0 * waterFootprint));
      slope += (d > 1e-3 ? offset / d : vec2(0.0)) * dh * 0.9 * (1.0-simulated) * shoreline;
      // Fresh white water where the round broke the surface.
      foam += mix(1.0,.12,simulated) * r.w * exp(-age * 3.2) * smoothstep(0.5 + age * 0.9, 0.0, d);
    }

    // Small, short-lived rain rings deform the surface itself, never floating
    // white wire circles. Two staggered cell layers avoid a regular grid.
    float rainFoam = 0.0;
    if (uRain > .01) for (int layer=0; layer<2; layer++) {
      vec2 cell=floor(p*1.25+float(layer)*.5);
      float seed=fract(sin(dot(cell,vec2(127.1,311.7))+float(layer)*43.1)*43758.5453);
      float age=fract(uTime*.9+seed*7.0);
      vec2 centre=(cell+vec2(.28+.44*seed,.28+.44*fract(seed*13.7))-float(layer)*.5)/1.25;
      vec2 delta=p-centre;float d=length(delta),radius=age*.24;
      float ringWidth=sqrt(1.0/(95.0*95.0)+.25*waterFootprint*waterFootprint);
      float ring=exp(-pow((d-radius)/ringWidth,2.0))/(95.0*ringWidth)*(1.0-smoothstep(.25,.65,age))*smoothstep(0.0,.06,age);
      float amount=uRain*(.5+seed*.5)*(1.0-smoothstep(20.0,65.0,distance(cameraPosition.xz,p)));
      slope += delta/max(d,.001)*ring*amount*.08*shoreline;
      rainFoam += ring*amount*.035;
    }
    if (uWind > .05) {
      vec3 breeze = windWater(p, waterFootprint);
      slope += breeze.xy * shoreline; foam += breeze.z;
    }
    if (airDownCount + airBodyCount + airBlastCount + airGunCount + airShotCount > 0) {
      vec3 blown = blownWater(p, waterFootprint);
      slope += blown.xy * shoreline; foam += blown.z;
    }
    foam = (foam + rainFoam) * shoreline;
    vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));
    // The same water seen side-on. A slab's rim is still; on a fall, streaks
    // run down the face and break into white where the sheet thins.
    vec3 face = cross(dFdx(vWorld), dFdy(vWorld));
    float faceLength = length(face);
    bool sheet = faceLength > 0.0 && abs(face.y) < faceLength * .6;
    float sheetFoam = 0.0;
    if (sheet) {
      face /= faceLength;
      vec3 across = normalize(vec3(-face.z, 0.0, face.x));
      float u = dot(vWorld, across), fall = vWorld.y + uTime * 3.2;
      float sheetFootprint = max(length(dFdx(vWorld)), length(dFdy(vWorld)));
      float fine = 1.0 - smoothstep(.05, .3, sheetFootprint);
      float broad = foamNoise(vec2(u * 1.7, fall * .16));
      float streak = mix(.5, foamNoise(vec2(u * 6.5 + 11.0, fall * .42 + broad * 1.5)), fine);
      float lean = ((broad - .5) * .5 + (streak - .5) * .35) * uFalls;
      normal = normalize(face + across * lean + vec3(0.0, .18, 0.0));
      sheetFoam = smoothstep(.42, .9, broad * .55 + streak * .6) * .75 * uFalls;
      slope = vec2(lean * .1);
      foam = 0.0;
    }
    vec3 toEye = normalize(cameraPosition - vWorld);
    float facing = clamp(dot(normal, toEye), 0.0, 1.0);
    // Schlick's approximation with water's F0 of about 0.02.
    // Capped below a perfect mirror: the chop scatters part of a grazing
    // reflection back into the body colour, and at range that is most of it.
    float fresnel = min(0.02 + 0.98 * pow(1.0 - facing, 5.0), mix(0.78,0.96,uUltra));

    vec3 reflected = reflect(-toEye, normal);
    // Where one water runs into another, as a creek into the sea: how much of the second there is here.
    float other = 0.0;
    for (int i = 0; i < 2; i++) if (uMixAt[i].z > 0.0) other = max(other, 1.0 - smoothstep(.72, 1.0, length((vWorld.xz - uMixAt[i].xy) / uMixAt[i].zw)));
    vec3 sky = mix(uHorizon, uSky, smoothstep(0.0, 0.45, reflected.y));
    sky = mix(sky, uMixShallow * uSurfaceLight, other * .6);
    if (uReflectionReady > .5 && !sheet && abs(vBaseHeight-uReflectionHeight)<uReflectionBand) {
      vec4 projected=uReflectionMatrix*vec4(vWorld,1.0);
      // Resolve the larger angular deflection of nearby interactive crests.
      float distortion=mix(.018,.05+.025*(1.0-facing),uWaveReady);
      vec2 calm=projected.xy/projected.w;
      float border=min(min(calm.x,calm.y),min(1.0-calm.x,1.0-calm.y));
      if(projected.w>0.0 && border>-.02) {
        // The capture ends where the screen does. Bend it less near its edge, so that a
        // ripple never looks past the end: fading to plain sky there drew a strip down each side.
        vec2 uv=clamp(calm+slope*distortion*mix(.3,1.0,smoothstep(0.0,.06,border)),.002,.998);
        vec3 captured=texture2D(uReflectionMap,uv).rgb;
        if (uUltra > .5) {
          // Mip filtering removes distant shimmer; the short vertical kernel
          // gives lights and silhouettes a soft, wind-stretched reflection.
          float blur=1.1+uRain*.8+(1.0-facing)*.8;
          vec2 spread=vec2(.0005,.0018)*(1.0+uRain);
          captured=texture2D(uReflectionMap,uv,blur).rgb*.5;
          captured+=texture2D(uReflectionMap,clamp(uv+spread,.001,.999),blur).rgb*.25;
          captured+=texture2D(uReflectionMap,clamp(uv-spread,.001,.999),blur).rgb*.25;
        }
        sky=mix(sky,captured,mix(.9,.95,uUltra));
      }
    }
    // Under a bridge or a tree the body loses the sun and keeps the sky.
    float sunlit = getShadowMask();
    float shade = mix(.58, 1.0, sunlit);
    vec3 deepColour = mix(uDeep, uMixDeep, other), shallowColour = mix(uShallow, uMixShallow, other), absorb = mix(uAbsorb, uMixAbsorb.xyz, other);
    vec3 body = mix(deepColour, shallowColour, clamp(facing * 0.6 + slope.x * 2.0, 0.0, 1.0) * 0.55) * uSurfaceLight * shade;
    vec3 contactColour=body;
    float contactCoverage=1.0;
    bool refracting=uRefractionReady>.5;
    if (refracting) {
      vec2 uv=gl_FragCoord.xy/uViewport;
      float surfaceDepth=viewDepth(gl_FragCoord.z);
      float opaqueDepth=texture2D(uSceneDepth,uv).x;
      float thickness=max(0.0,viewDepth(opaqueDepth)-surfaceDepth);
      vec3 opaqueWorld=scenePosition(uv,opaqueDepth);
      float contactDepth=max(0.0,vWorld.y-opaqueWorld.y);
      // A thin film joins its receiver gently instead of drawing a hard mirror
      // edge. Both depth and thickness matter at grazing views of quay walls.
      float contact=opaqueDepth<.99999?clamp(min(contactDepth,thickness),0.0,1.0):1.0;
      contactCoverage=mix(1.0,smoothstep(0.0,.12,contact),uShallowDetail);
      contactColour=texture2D(uSceneColor,uv).rgb;
      vec3 viewNormal=mat3(viewMatrix)*normal;
      vec2 offset=viewNormal.xy*.025*min(thickness,2.0)/max(1.0,surfaceDepth*.12);
      offset*=mix(1.0,smoothstep(.025,.32,contact),uShallowDetail);
      float edge=smoothstep(0.0,.04,min(min(uv.x,uv.y),min(1.0-uv.x,1.0-uv.y)));
      vec2 refractedUv=clamp(uv+offset*edge,vec2(.001),vec2(.999));
      float displacedDepth=texture2D(uSceneDepth,refractedUv).x;
      vec3 behind=scenePosition(refractedUv,displacedDepth);
      // Never pull a foreground hull, quay or above-water object into the bay.
      if (displacedDepth>=.99999 || viewDepth(displacedDepth)<=surfaceDepth+.02 || behind.y>vBaseHeight+.02) {
        refractedUv=uv; displacedDepth=opaqueDepth;
        behind=scenePosition(uv,opaqueDepth);
      }
      // Keep refraction from dragging a different stair tread across its riser.
      float discontinuity=smoothstep(.06,.28,abs(behind.y-opaqueWorld.y))*uShallowDetail;
      refractedUv=mix(refractedUv,uv,discontinuity);
      displacedDepth=texture2D(uSceneDepth,refractedUv).x;
      behind=scenePosition(refractedUv,displacedDepth);
      if(displacedDepth>=.99999 || viewDepth(displacedDepth)<=surfaceDepth+.02 || behind.y>vBaseHeight+.02) {
        refractedUv=uv;displacedDepth=opaqueDepth;behind=opaqueWorld;
      }
      float path=min(30.0,max(0.0,viewDepth(displacedDepth)-surfaceDepth)/max(.15,-normalize((viewMatrix*vec4(vWorld,1.0)).xyz).z));
      float depth=max(0.0,vBaseHeight-behind.y);
      vec3 transmission=exp(-absorb*path);
      if (displacedDepth>=.99999) transmission=vec3(0.0);
      vec3 scatter=mix(shallowColour,deepColour,1.0-exp(-depth*.65))*uSurfaceLight*shade;
      vec3 receiver=texture2D(uSceneColor,refractedUv).rgb;
      body=receiver*transmission+scatter*(1.0-transmission);
    }
    vec3 colour = mix(body, sky, fresnel);
    // Broaden subpixel highlights and conserve their energy instead of flashing single pixels.
    vec3 reflectionDx = dFdx(reflected), reflectionDy = dFdy(reflected);
    float glintVariance = .5 * (dot(reflectionDx, reflectionDx) + dot(reflectionDy, reflectionDy));
    float glintPower = 1.0 / (1.0 / 380.0 + glintVariance);
    float glint = pow(max(dot(reflected, uSun), 0.0), glintPower) * (glintPower / 380.0);
    glint *= sunlit;
    colour += uGlintColor * glint * uGlintStrength;
    colour = mix(colour, vec3(0.9, 0.96, 0.97) * uSurfaceLight, clamp(foam + sheetFoam, 0.0, 0.85));
    if(refracting)colour=mix(contactColour,colour,contactCoverage);

    float alpha = clamp(mix(mix(uClarity, uMixAbsorb.w, other), 1.0, fresnel) + glint + foam, 0.0, 1.0);
    // Refraction already contains the bed colour: do not alpha-blend it twice.
    gl_FragColor = vec4(colour, refracting ? 1.0 : alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

export type WaterMaterial = THREE.ShaderMaterial & {
  userData: {
    fpsWater: true;
    /** Authored as slabs cut around banks and islands (createDistrictWater), not one plane. */
    slabs?: boolean;
    /** Made translucent over a bed laid by water-beds. */
    bedded?: boolean;
    /** Depth in metres of the bed water-beds lays, where the district wants shallower than its default. */
    bedDepth?: number;
    ripple: (x: number, z: number, strength?: number) => void;
    /** Optional Ultra simulation hook; cheap rings remain the fallback. */
    waveImpulse?: (x: number, z: number, strength: number) => void;
    waveCoverage?: (x: number, z: number, radius: number) => boolean;
    setTime: (seconds: number) => void;
    setRain: (intensity: number, reduced: boolean) => void;
    /** The weather's wind (0 to 7) and the clock its gust fronts run on. */
    setWind: (wind: number, gustTime: number) => void;
    setLighting: (lighting: LightingState, sky: THREE.Color, horizon: THREE.Color, sunlight: number, blend: number) => void;
    resetLighting: () => void;
  };
};

export function createWaterMaterial(options: WaterOptions): WaterMaterial {
  const ripples = Array.from({ length: MAX_WATER_RIPPLES }, () => new THREE.Vector4(0, 0, -1e3, 0));
  let next = 0;
  const material = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, THREE.UniformsLib.lights, {
      uTime: { value: 0 },
      uRain: { value: 0 },
      uUltra: { value: 0 },
      uShallowDetail: { value: 1 }, uCausticLight: { value: 1 },
      uCausticResponse: { value: 1 },
      uWaterDepthMap: { value: null }, uWaterDepthReady: { value: 0 },
      uWaterDepthBounds: { value: new THREE.Vector4() },
      uWaveReady: { value: 0 }, uWaveMap: { value: null }, uWaveHeight: { value: 0 },
      uWaveOrigin: { value: new THREE.Vector2() }, uWaveBounds: { value: new THREE.Vector4() },
      uRefractionReady: { value: 0 },
      uSceneColor: { value: null }, uSceneDepth: { value: null },
      uViewport: { value: new THREE.Vector2(1,1) },
      uCameraRange: { value: new THREE.Vector2(.08,1000) },
      uInverseViewProjection: { value: new THREE.Matrix4() },
      uReflectionReady: { value: 0 },
      uReflectionHeight: { value: 0 },
      // A bay and the pond beside it are different mirrors. A district's slabs sit
      // within a step of each other and share the one capture.
      uReflectionBand: { value: options.opaque ? .25 : .02 }, uWaterMask: { value: 0 },
      uAbsorb: { value: new THREE.Vector3(...(options.absorb ?? BAY_WATER.absorb)) },
      uMixAt: { value: [new THREE.Vector4(), new THREE.Vector4()] }, uMixDeep: { value: new THREE.Color() }, uMixShallow: { value: new THREE.Color() }, uMixAbsorb: { value: new THREE.Vector4() },
      uReflectionMap: { value: null },
      uReflectionMatrix: { value: new THREE.Matrix4() },
      uChop: { value: options.choppiness ?? 1 },
      uSwell: { value: options.swell ?? 1 }, uFalls: { value: options.falls ? 1 : 0 },
      uClarity: { value: options.opaque ? 1 : options.clarity ?? 0.62 },
      uDeep: { value: new THREE.Color(options.deep) },
      uShallow: { value: new THREE.Color(options.shallow) },
      uSky: { value: new THREE.Color(options.sky) },
      uHorizon: { value: new THREE.Color(options.horizon) },
      uSun: { value: options.sun.clone().normalize() },
      uSurfaceLight: { value: 1 },
      uGlintStrength: { value: 2.4 },
      uGlintColor: { value: new THREE.Color(1, .96, .86) },
      uRipples: { value: ripples }, ...idleAirUniforms(), uWind: { value: 0 }, uGustTime: { value: 0 },
    }]),
    vertexShader, fragmentShader, fog: true, lights: true, transparent: !options.opaque, depthWrite: !!options.opaque,
  }) as WaterMaterial;
  // UniformsUtils.merge clones values; keep writing to the array the shader reads.
  const live = material.uniforms.uRipples.value as THREE.Vector4[];
  Object.assign(material.defaultAttributeValues, { waterPatch: [0] });
  material.userData.fpsWater = true;
  /** Drops a ring into the surface at world (x, z), aged from the current time. */
  material.userData.ripple = (x, z, strength = 1) => {
    if (![x,z,strength].every(Number.isFinite)) return;
    strength = Math.max(0, Math.min(3, strength));
    material.userData.waveImpulse?.(x,z,strength);
    live[next].set(x, z, material.uniforms.uTime.value, strength);
    next = (next + 1) % MAX_WATER_RIPPLES;
  };
  material.userData.setTime = seconds => { material.uniforms.uTime.value = seconds; };
  material.userData.setRain = (intensity, reduced) => { material.uniforms.uRain.value = reduced ? 0 : THREE.MathUtils.clamp(intensity,0,1); };
  material.userData.setWind = (wind, gustTime) => { material.uniforms.uWind.value = THREE.MathUtils.clamp(wind,0,7); material.uniforms.uGustTime.value = gustTime; };
  const daySky = new THREE.Color(options.sky), dayHorizon = new THREE.Color(options.horizon);
  const daySun = options.sun.clone().normalize();
  const targetSky = new THREE.Color(), targetHorizon = new THREE.Color(), targetGlint = new THREE.Color();
  const u = material.uniforms;
  material.userData.setLighting = (lighting, sky, horizon, sunlight, blend) => {
    // Reflections follow the same eased sky as the world; the water body and
    // fresh foam must also lose their daylight brightness after sunset.
    targetSky.lerpColors(daySky, sky, lighting.skyWeight);
    targetHorizon.lerpColors(dayHorizon, horizon, lighting.skyWeight);
    u.uSky.value.lerp(targetSky, blend); u.uHorizon.value.lerp(targetHorizon, blend);
    const weather = THREE.MathUtils.clamp(sunlight, .05, 1);
    const nightLight = .025 + .34 * lighting.keyScale + .10 * lighting.ambientScale;
    const surfaceLight = (1 - lighting.shift + lighting.shift * nightLight) * weather;
    u.uSurfaceLight.value += (surfaceLight - u.uSurfaceLight.value) * blend;
    const glint = 2.4 * weather * (1 - lighting.shift + lighting.shift * lighting.keyScale);
    u.uGlintStrength.value += (glint - u.uGlintStrength.value) * blend;
    // Moonlight uses a positive key direction too, so gate by solar elevation.
    const causticLight=THREE.MathUtils.smoothstep(lighting.elevation,3,25)*weather*weather;
    u.uCausticLight.value += (causticLight-u.uCausticLight.value)*blend;
    targetGlint.setRGB(1, .96, .86).lerp(targetSky.set(lighting.keyColor), lighting.shift);
    u.uGlintColor.value.lerp(targetGlint, blend);
    u.uSun.value.set(lighting.key.x, lighting.key.y, lighting.key.z);
  };
  material.userData.resetLighting = () => {
    u.uRain.value=0;u.uWind.value=0;u.uReflectionReady.value=0;u.uRefractionReady.value=0;u.uUltra.value=0;u.uWaveReady.value=0;
    u.uSky.value.copy(daySky); u.uHorizon.value.copy(dayHorizon); u.uSun.value.copy(daySun);
    u.uSurfaceLight.value = 1; u.uGlintStrength.value = 2.4; u.uGlintColor.value.setRGB(1, .96, .86);
    u.uCausticLight.value = 1;
  };
  return material;
}

/** The sky every water mirrors when nothing is captured for it, and what a water without a kind of its own takes. */
export const BAY_WATER = { sky: '#8db6d4', horizon: '#557788', clarity: .55, choppiness: .9, absorb: [.85, .38, .29] } as const;
/** Luminance past which a water given only a colour is darkened: a pale body under a pale horizon is a sheet of milk from the bank. */
const PALEST = .17;

/**
 * The kinds of water in the game. `absorb` is how much red, green and blue a metre of it takes away (Ultra, which sees
 * the bed through it); `clarity` is how solid the surface is drawn over its bed below Ultra, 1 being opaque.
 * `tint` is how much of its own colour is in the sky it mirrors where no reflection is drawn (below Ultra): the banks
 * and trees round a still pond hide the blue.
 * Colours follow photographs of the real places or of others like them, except the pool's (docs/PROJECT-GUIDE.md, "Water").
 */
export const WATER_KINDS = {
  pool: { absorb: [.3, .06, .04], deep: '#1c7ca6', shallow: '#62c4dc', choppiness: .4, clarity: .35, tint: .15 },
  beach: { absorb: [.8, .24, .34], deep: '#1a6350', shallow: '#5aa88c', choppiness: .6, clarity: .45, tint: .3 },
  /** Harbours, straits and the river mouths that open into them. */
  strait: { absorb: [1.25, .68, .8], deep: '#2a4a3f', shallow: '#54745f', choppiness: 1, clarity: .75, tint: .4 },
  /** Reservoirs, flooded quarries and wide slow rivers. */
  lake: { absorb: [1.5, .85, 1.25], deep: '#1b3426', shallow: '#3a5a3c', choppiness: .35, clarity: .8, tint: .65 },
  /** Shallow and silty: streams, marshes, prawn ponds. */
  pond: { absorb: [1.1, .75, 1.25], deep: '#3b4529', shallow: '#66704a', choppiness: .4, clarity: .7, tint: .65 },
  /** Mangrove mud. */
  creek: { absorb: [3.4, 3.1, 3.6], deep: '#5a5342', shallow: '#7b735e', choppiness: .35, clarity: .95, tint: .7 },
  /** A kept garden pond, clear enough to see fish in. */
  garden: { absorb: [1, .42, .8], deep: '#1c3a2a', shallow: '#3f6b4c', choppiness: .3, clarity: .6, tint: .6 },
} as const satisfies Record<string, Pick<WaterOptions, 'deep' | 'shallow' | 'choppiness' | 'clarity' | 'absorb'> & { tint: number }>;
export type WaterKind = keyof typeof WATER_KINDS;
/** A kind of water, or a colour for the few that are none of them (falls, floods). */
export type WaterLook = WaterKind | `#${string}`;

const tinted = (sky: string, by: THREE.Color, amount: number) => `#${new THREE.Color(sky).lerp(by, amount).getHexString()}`;
/** What a kind of water is made with, under a background if the place has one of its own. */
export function waterOfKind(kind: WaterKind, background?: THREE.ColorRepresentation) {
  const { tint, ...own } = WATER_KINDS[kind], body = new THREE.Color(own.shallow), sky = background === undefined ? BAY_WATER.sky : tinted(BAY_WATER.sky, new THREE.Color(background), .15);
  return { ...own, sky: tinted(sky, body, tint * .5), horizon: tinted(BAY_WATER.horizon, body, tint) };
}

/**
 * The same surface for a district's authored water: lakes, canals, ponds and
 * straits built as slabs, with the sky it sits under in its reflections. Built
 * solid; the district build then lays a bed under it and makes it translucent (water-beds).
 */
export function createDistrictWater(look: WaterLook, options: { sun: THREE.Vector3; background: THREE.ColorRepresentation; choppiness?: number; falls?: boolean; depth?: number; relief?: number }) {
  const kind = look in WATER_KINDS ? look as WaterKind : undefined, shared = { sun: options.sun, falls: options.falls, swell: 0, opaque: true };
  let material: WaterMaterial;
  if (kind) { const own = waterOfKind(kind, options.background); material = createWaterMaterial({ ...own, choppiness: options.choppiness ?? own.choppiness, ...shared }); }
  else {
    const body = new THREE.Color(look), light = body.r * .2126 + body.g * .7152 + body.b * .0722;
    if (!options.falls && light > PALEST) body.multiplyScalar(PALEST / light);
    material = createWaterMaterial({
      deep: `#${body.clone().multiplyScalar(options.falls ? .5 : .32).getHexString()}`, shallow: `#${body.getHexString()}`,
      sky: tinted(BAY_WATER.sky, new THREE.Color(options.background), .15), horizon: tinted(BAY_WATER.horizon, body, .2),
      choppiness: options.choppiness ?? BAY_WATER.choppiness, ...shared,
    });
  }
  material.userData.slabs = true; material.userData.waterKind = kind; material.userData.clarity = kind && WATER_KINDS[kind].clarity;
  if (options.depth !== undefined) material.userData.bedDepth = options.depth;
  if (options.relief) material.userData.bedRelief = options.relief;
  return material;
}

/** Turns a water into another kind within one or two ovals, fading over the outer quarter: a creek's mud running out into the sea. */
export function mixWater(water: WaterMaterial, kind: WaterKind, ovals: readonly { x: number; z: number; rx: number; rz: number }[]) {
  const { deep, shallow, absorb, clarity } = WATER_KINDS[kind], u = water.uniforms;
  if (ovals.length > u.uMixAt.value.length) throw new Error('A water mixes with another in two places at most');
  ovals.forEach(({ x, z, rx, rz }, i) => u.uMixAt.value[i].set(x, z, rx, rz));
  u.uMixDeep.value.set(deep); u.uMixShallow.value.set(shallow); u.uMixAbsorb.value.set(...absorb, clarity);
}

/** Hands a shot's ripple to whatever water it struck, if that water can take one. */
export function rippleWater(object: THREE.Object3D, x: number, z: number, strength = 1) {
  const material = (object as THREE.Mesh).material;
  const target = Array.isArray(material) ? material.find(m => m.userData.ripple) : material;
  (target?.userData.ripple as ((x: number, z: number, s: number) => void) | undefined)?.(x, z, strength);
}
