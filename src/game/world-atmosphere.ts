import { districtOf } from './baked-answers';
import { CHRISTMAS_LAYOUTS, createChristmasLights, type ChristmasLights } from './christmas-lights';
import { LUNAR_LAYOUTS } from './lunar-layouts';
import { createLunarLights } from './lunar-lights';
import { createFireworks, FIREWORK_COLOURS, showOver } from './fireworks';
import { createDeepavaliLights, DEEPAVALI_LAYOUTS } from './deepavali-lights';
import { createHalloweenLights, HALLOWEEN_LAYOUTS } from './halloween-lights';
import { createNationalLights, NATIONAL_LAYOUTS } from './national-lights';
import { createRayaLights, RAYA_LAYOUTS } from './raya-lights';
import { takeAllSteps } from './district-standby';
import { moonRayAmount, type SunRayLight } from './sun-rays';
import { setNearLeaves, setTreeWeather, treeWindTime } from './tree-wind';
import { gustFactor, gustWave } from './wind-gusts';
import { createLightning } from './lightning';
import { updateFoliageDisturbance } from './foliage-disturbance';
import { advanceAirflow, airCounts, applyAirflow, registerSlipstream, takeBlasts } from './airflow';
import { createAirflowEffects } from './airflow-effects';
import * as THREE from 'three';
import type { Obstacle } from './region-collision';
import { getEnvironmentSettings } from './environment-settings';
import { CELEBRATIONS, DEFAULT_ENVIRONMENT, WEATHER, flagSeason, resolveEnvironment, type CelebrationId } from './world-events';
import { dayLighting, nightExposureAmount, singaporeDayOfYear, type LightingState } from './world-lighting';
import { createSkyLight, type Rgb } from './world-sky-light';
import type { WaterMaterial } from './water';
import { setBedLight } from './bed-light';
import { nightExposureSteps, skyVisibility } from './night-exposure';
import { createRainEffects, createRainSurface } from './rain-effects';
import { createWetSurfaces } from './wet-surfaces';
import { leafWetness } from './leaf-shading';
import { getGraphicsSettings } from './graphics-settings';
import { createAmbientDrift, type AmbientDriftWeather, type FoliageDriftDeclaration } from './ambient-drift';
import { createWaterRipples } from './water-ripples';
import { createRainReceivers } from './rain-receivers';
import { createVehicleRain } from './vehicle-rain';
import { blendGrade, createDistrictLook, type ColorGrade, type DistrictLook } from './district-look';
import { softwareRenderer } from './fps-sun-shadows';
import { createBounceVolume } from './bounce-volume';

/** Milliseconds a frame may spend laying grass out again as the viewer moves (see `createGrass`'s `update`). */
const GRASS_LAYOUT_BUDGET = 1.2;

/**
 * One bounded effect pool per scene. No textures, network traffic or shadow passes.
 * Given the renderer, the district's hemisphere light hands over to a sky light (`world-sky-light`).
 * A scene with `userData.districtLook` also gets its gradient sky, clouds, height haze, baked
 * daytime indirect light and colour grade (`district-look`); other districts are unchanged.
 */
export function createWorldAtmosphere(...of: Parameters<typeof worldAtmosphereSteps>) { return takeAllSteps(worldAtmosphereSteps(...of)); }
/** `createWorldAtmosphere`, able to stop between its pieces (district-standby.ts). */
export function* worldAtmosphereSteps(scene: THREE.Scene, anchors: readonly { x: number; z: number }[], obstacles: readonly Obstacle[], multiplayer = false, renderer?: THREE.WebGLRenderer, tutorialDaylight = false, groundHeight?: (x: number, z: number) => number) {
  const originalBackground = scene.background, originalFog = scene.fog;
  const coarsePointer = typeof matchMedia !== 'undefined' ? matchMedia('(pointer: coarse)') : null;
  const background = originalBackground instanceof THREE.Color ? originalBackground.clone() : new THREE.Color('#b9dcea');
  const fog = new THREE.Fog(background, 150, 700);
  scene.background = background; scene.fog = fog;
  // Each district authored one sun and one sky; time of day moves and recolours them from those originals.
  const lights: { light: THREE.Light; intensity: number; sun: boolean; color: THREE.Color; ground?: THREE.Color; reach: number }[] = [];
  const water = new Set<WaterMaterial>();
  scene.traverse(object => {
    if (object instanceof THREE.Mesh) for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (material.userData.fpsWater && typeof material.userData.setLighting === 'function') water.add(material as WaterMaterial);
    }
    if (object instanceof THREE.DirectionalLight || object instanceof THREE.HemisphereLight) lights.push({ light: object, intensity: object.intensity, sun: object instanceof THREE.DirectionalLight,
      color: object.color.clone(), ground: object instanceof THREE.HemisphereLight ? object.groundColor.clone() : undefined,
      reach: object instanceof THREE.DirectionalLight ? Math.max(60, object.position.distanceTo(object.target.position)) : 0 });
  });
  const originalPositions = lights.map(({ light }) => light.position.clone());
  const sunLight = lights.find(l => l.sun)?.light as THREE.DirectionalLight | undefined;
  const skyFill = lights.find(l => !l.sun)?.light as THREE.HemisphereLight | undefined;
  const skyLight = renderer && skyFill ? createSkyLight(renderer, scene) : null;
  const lookOptions = scene.userData.districtLook as DistrictLook | undefined;
  const look = lookOptions ? createDistrictLook(lookOptions, { software: !!renderer && softwareRenderer(renderer) }) : null;
  const gtaoCapable = !!renderer && !softwareRenderer(renderer) && renderer.capabilities.isWebGL2;
  // Baked bounced sunlight, where the district asks for it and the look lights indirectly at all.
  const bounce = look?.extension && scene.userData.bounceLight ? createBounceVolume() : null;
  yield 'look';
  const exposure = yield* nightExposureSteps(scene, bounce && look?.extension ? bounce.extend(look.extension) : look?.extension, groundHeight);
  yield 'exposure';
  const sunIrradiance = new THREE.Color(), keyColor = new THREE.Color(), groundColor = new THREE.Color(), lensSky = new THREE.Color();
  let lookDay = 0;
  // The sky light replaces the hemisphere's lighting; the hemisphere keeps being driven so its colours and intensity feed the sky.
  if (skyLight && skyFill) skyFill.visible = false;
  const rgb = (c: THREE.Color): Rgb => [c.r, c.g, c.b];
  const keyDirection = new THREE.Vector3(), shiftColor = new THREE.Color();
  const exposurePoint = new THREE.Vector3();
  let lighting: LightingState = dayLighting(13);
  /** What the frame's light amounts to, for the parts of the view the scene's lights do not reach. */
  const output = { lighting, key: 1, ambient: 1, skyVisibility: 1, moonVisibility: 1, shadows: true, occlusion: true };
  // Shared with the depth-based sunlight post-process.
  const originalSunRays = scene.userData.sunRays;
  const sunRays: SunRayLight = { direction: { x: 0, y: 1, z: 0 }, color: '#fff3e2', elevation: -90, sunlight: 0, reduced: false };
  scene.userData.sunRays = sunRays;
  /** Eased air conditions around the camera, shared with lens and audio effects. `gust` is the wind here and now as a share of `wind`. */
  const air = { rain: 0, haze: 0, sunlight: 1, wind: 0, gust: 1, sheltered: false, storm: false, clock: 0 };
  // Gust fronts run on the trees' clock where the scene animates trees, so rain meets the front the canopy leans to.
  let gustClock = 0, treeClock = treeWindTime(scene);
  const root = new THREE.Group(); root.name = 'world-atmosphere'; root.userData.fpsEffect = true; scene.add(root);
  const foliage = scene.userData.foliageDrift as FoliageDriftDeclaration | undefined;
  const drift = foliage?.leafSources.length ? createAmbientDrift(scene, foliage) : null;
  const driftWeather: AmbientDriftWeather = { wind: 0, rain: 0, sun: 1, night: 0, reduced: false, detail: 'high', mobile: false };
  look?.attach(scene, root);
  const receivers = createRainReceivers(scene), rainGround = scene.userData.rainGroundHeight ?? groundHeight ?? (() => 0);
  // One sample asks for the water here twice (as the ground, then to tell water from solid); the second reads the first's answer.
  let waterX = NaN, waterZ = NaN, waterY: number | null = null;
  const waterAt = (x:number,z:number) => { if(x!==waterX||z!==waterZ){waterX=x;waterZ=z;waterY=receivers.water(x,z);}return waterY; };
  const columns = createRainSurface(obstacles, (x,z) => waterAt(x,z) ?? rainGround(x,z));
  const staticHit = { height: 0, normal: new THREE.Vector3(0,1,0) };
  const rainSurface = (x:number,z:number) => { staticHit.height=columns(x,z);return receivers.sample(x,z,staticHit).height; };
  bounce?.attach({ blockers: exposure.blockers, bounds: exposure.bounds, width: exposure.field.width, depth: exposure.field.depth, ground: groundHeight, water: receivers.water });
  if (bounce) root.userData.bounce = bounce.stats;
  const vehicleRain = createVehicleRain(scene, groundHeight ?? (() => 0));
  const rainEffects = createRainEffects(root, columns, (x,z,hit) => {
    const waterY=waterAt(x,z);hit.kind=waterY!==null&&Math.abs(hit.height-waterY)<.001?'water':'solid';
    return receivers.sample(x,z,hit);
  }, { ceiling: (minX,minZ,maxX,maxZ) => Math.max(columns.ceiling(minX,minZ,maxX,maxZ), receivers.ceiling(minX,minZ,maxX,maxZ)),
    vehicles: (x,z,hit,low) => vehicleRain.sample(x,z,hit,low) });
  const bolts = createLightning(root);
  const wetGround = { surface: scene.userData.groundCover?.wetGround as ((x: number, z: number) => number | null) | undefined, exposed: rainSurface, wetness: 0, time: 0, rain: 0 };
  scene.userData.wetGround = wetGround;
  const shelterHit = { height: 0, normal: new THREE.Vector3(0, 1, 0), object: undefined as THREE.Object3D | undefined };
  const wetSurfaces = createWetSurfaces(scene);
  const ripples = createWaterRipples(scene,water,receivers.water,rainSurface);
  // What lies under a rotor or a burst: the topmost surface, or, below a bridge or a roof, the water or ground beneath it.
  const washSurface = (x: number, z: number, below: number) => { const top = rainSurface(x, z); return top <= below ? top : Math.min(below, waterAt(x, z) ?? rainGround(x, z)); };
  let trainsFound = false;
  const airflow = createAirflowEffects(root, scene, {
    water: (x, z) => { const y = waterAt(x, z); return y !== null && rainSurface(x, z) <= y + .15 ? y : null; },
    ground: (x, z) => waterAt(x, z) ?? rainGround(x, z),
  }, foliage);
  const celebrationRoot = new THREE.Group(); celebrationRoot.name = 'plain-strings'; root.add(celebrationRoot);
  const bulbGeometry = new THREE.SphereGeometry(.2, 6, 4);
  const lanternGeometry = new THREE.SphereGeometry(.48, 8, 6);
  const starGeometry = new THREE.OctahedronGeometry(.6);
  const cordGeometry = new THREE.BufferGeometry();
  const cordMaterial = new THREE.LineBasicMaterial({ color: '#57685b' });
  const materials = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()];
  const places = anchors.slice(0, 8);
  const bulbs = materials.map(material => new THREE.InstancedMesh(bulbGeometry, material, Math.max(1, places.length * 13)));
  bulbs.forEach(mesh => { mesh.count = 0; celebrationRoot.add(mesh); });
  const bulbMatrix = new THREE.Matrix4();
  const festivalObjects: { lantern: THREE.Mesh; star: THREE.Mesh }[] = [];
  const cords: number[] = [];
  for (const [index, anchor] of places.entries()) {
    const display = new THREE.Group(); display.position.set(anchor.x, 0, anchor.z); celebrationRoot.add(display);
    // Hanging decorations stay above head height and never obstruct authored routes.
    for (let i = 0; i <= 12; i++) {
      const x = i - 6, y = 7 + .035 * x * x;
      const bulb = bulbs[(i + index) % 2];
      bulb.setMatrixAt(bulb.count++, bulbMatrix.makeTranslation(anchor.x + x, y, anchor.z));
      if (i) cords.push(anchor.x + x - 1, 7 + .035 * (x - 1) ** 2, anchor.z, anchor.x + x, y, anchor.z);
    }
    const lantern = new THREE.Mesh(lanternGeometry, materials[0]); lantern.position.set(0, 6.2, 0); lantern.scale.y = 1.3; display.add(lantern);
    const star = new THREE.Mesh(starGeometry, materials[1]); star.position.set(0, 6.2, 0); display.add(star);
    festivalObjects.push({ lantern, star });
  }
  bulbs.forEach(mesh => { mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); });
  cordGeometry.setAttribute('position', new THREE.Float32BufferAttribute(cords, 3)); celebrationRoot.add(new THREE.LineSegments(cordGeometry, cordMaterial));
  /** A district with a light-up of its own for a celebration puts it up the first time that comes round, in place of the strings above. */
  const district = districtOf(scene) ?? '', christmasLayout = CHRISTMAS_LAYOUTS[district], lunarLayout = LUNAR_LAYOUTS[district], rayaLayout = RAYA_LAYOUTS[district], nationalLayout = NATIONAL_LAYOUTS[district], deepavaliLayout = DEEPAVALI_LAYOUTS[district], halloweenLayout = HALLOWEEN_LAYOUTS[district];
  const ownLights: Partial<Record<CelebrationId, () => ChristmasLights>> = {
    ...(christmasLayout ? { christmas: () => createChristmasLights(scene, christmasLayout, groundHeight, obstacles) } : {}),
    ...(lunarLayout ? { 'lunar-new-year': () => createLunarLights(scene, lunarLayout, groundHeight, obstacles) } : {}),
    ...(nationalLayout ? { 'national-day': () => createNationalLights(scene, nationalLayout, groundHeight, obstacles, flagSeason(Date.now())) } : {}),
    ...(deepavaliLayout ? { deepavali: () => createDeepavaliLights(scene, deepavaliLayout, groundHeight, obstacles) } : {}),
    ...(halloweenLayout ? { halloween: () => createHalloweenLights(scene, halloweenLayout, groundHeight, obstacles) } : {}),
    ...(rayaLayout ? { 'hari-raya': () => createRayaLights(scene, rayaLayout, groundHeight, obstacles) } : {}),
  };
  const put = new Map<CelebrationId, ChristmasLights>();
  /** Puts up the celebration's own lights, if the district has any, and hides the others'. */
  const lightUp = (id: CelebrationId) => {
    let own = put.get(id); const make = ownLights[id];
    if (!own && make) { own = make(); put.set(id, own); root.add(own.root); }
    for (const lights of put.values()) lights.root.visible = lights === own;
    scene.userData.festiveLamps = own?.lamps; return !!own && !own.beside;
  };
  let shells: ReturnType<typeof createFireworks> | null = null;
  // Cosmetic meshes must not obstruct any ray, including host-owned bot sight lines.
  root.traverse(object => { object.raycast = () => {}; object.userData.fpsEffect = true; });
  const motion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  let previousEvent: CelebrationId | undefined, lastCheck = -Infinity, lastNow = -Infinity;
  const courseSettings = (settings: ReturnType<typeof getEnvironmentSettings>) => tutorialDaylight ? { ...settings, timeOfDay: 'noon' as const, weather: 'sunny' as const, celebration: 'none' as const } : settings;
  let active = resolveEnvironment(courseSettings(getEnvironmentSettings()), Date.now(), district), lastSettings = getEnvironmentSettings();
  // Up before the first frame, so the night lights bake its pools with their own.
  lightUp((multiplayer ? resolveEnvironment(DEFAULT_ENVIRONMENT, Date.now(), district) : active).celebration);
  const targetColor = new THREE.Color();
  let wetness = 0, wind = 0, haze = 0, sunlight = 1, disposed = false, started = false;
  const sky = { x: 0, y: 0, z: 0 };
  return {
    root,
    scanMaterials: exposure.scanMaterials,
    /** The light this frame resolved to: the hour's state and its effective key and fill, weather included. */
    get light() { return output; },
    /** Resolved scene conditions, including the shared automatic conditions in multiplayer. */
    get conditions() { return active; },
    get air() { return air; },
    /** Static natural-light visibility, also useful for renderer-independent review. */
    get exposure() { return exposure; },
    /** The district look, when the scene has one. */
    get look() { return look; },
    /** Baked bounced sunlight, in districts that have it (`bounce-volume`). */
    get bounce() { return bounce; },
    /**
     * For the lens flare: the colour clear sky round the sun reaches the canvas as,
     * when this district draws a gradient sky; null otherwise (the plain clear colour applies).
     */
    lensSky(graded: boolean) { return look ? look.skyAtSun(graded ? scene.userData.colorGrade as ColorGrade : null, lensSky) : null; },
    update(dt: number, camera: THREE.Camera, now = Date.now(), ground?: { x: number; z: number }) {
      if (disposed) return;
      waterX = NaN; // The water moves: an answer is only good within the frame.
      const settings = getEnvironmentSettings();
      if (settings !== lastSettings || now - lastCheck >= 1000 || now < lastNow) {
        active = resolveEnvironment(multiplayer ? { ...DEFAULT_ENVIRONMENT, reducedEffects: settings.reducedEffects, shadows: settings.shadows, occlusion: settings.occlusion } : courseSettings(settings), now, district);
        lastCheck = now; lastSettings = settings;
      }
      lastNow = now;
      root.userData.weather = active.weather; root.userData.celebration = active.celebration;
      const preset = WEATHER[active.weather], reduced = active.reducedEffects || !!motion?.matches;
      // The first frame lands on the hour's light; only later changes ease in.
      const step = Math.max(0, Math.min(.1, Number.isFinite(dt) ? dt : 0)), blend = started ? 1 - Math.exp(-step * .65) : 1;
      started = true;
      lighting = dayLighting(active.hour, singaporeDayOfYear(now));
      const night = nightExposureAmount(lighting.elevation);
      const cloudFill = 1 - night * .55 * (1 - preset.sun);
      exposure.update(night, lighting.key, step, lookDay);
      const local = exposure.sample(camera.getWorldPosition(exposurePoint));
      output.skyVisibility = 1 - night * (1 - skyVisibility(local.sky));
      output.moonVisibility = 1 - night * .975 * (1 - local.moon);
      targetColor.set(preset.sky).lerp(shiftColor.set(lighting.sky), lighting.skyWeight); background.lerp(targetColor, blend); fog.color.copy(background);
      fog.near += (preset.fogNear - fog.near) * blend; fog.far += (preset.fogFar - fog.far) * blend;
      wetness += (preset.rain - wetness) * blend; wind += (preset.wind - wind) * blend;
      setTreeWeather(scene, wind, reduced); setNearLeaves(scene, getGraphicsSettings().grassDetail !== 'low'); updateFoliageDisturbance(scene, step, reduced);
      // The set pieces add their trains after this is made.
      if (!trainsFound) { trainsFound = true; scene.traverse(o => { if (o.name.endsWith('-train')) registerSlipstream(scene, o); }); }
      advanceAirflow(scene, step, exposurePoint, washSurface, reduced);
      haze += ((active.weather === 'haze' ? 1 : 0) - haze) * blend; sunlight += (preset.sun - sunlight) * blend;
      sunRays.direction = lighting.key; sunRays.color = lighting.keyColor; sunRays.elevation = lighting.elevation;
      sunRays.sunlight = sunlight; sunRays.reduced = reduced; sunRays.haze = haze; sunRays.moon = moonRayAmount(lighting.elevation);
      const time = (now % 3600_000) / 1000, trees = treeWindTime(scene);
      if (trees !== treeClock) gustClock = treeClock = trees; else gustClock += step;
      scene.userData.groundCover?.grass.update(camera, gustClock, reduced, coarsePointer?.matches ?? false, getGraphicsSettings().grassDetail, wind, GRASS_LAYOUT_BUDGET, ground);
      driftWeather.wind = wind; driftWeather.rain = wetness; driftWeather.sun = sunlight; driftWeather.night = night;
      driftWeather.reduced = reduced; driftWeather.detail = getGraphicsSettings().grassDetail; driftWeather.mobile = coarsePointer?.matches ?? false;
      drift?.update(time, driftWeather, exposurePoint);
      // A bolt some way off and one smooth pulse over the scene, never a full-screen white strobe. Disabled with reduced motion.
      camera.getWorldPosition(exposurePoint);
      const lightning = bolts.update(time, camera, !reduced && active.weather === 'thunderstorm', groundHeight?.(exposurePoint.x, exposurePoint.z) ?? 0) * .24;
      root.userData.lightning = lightning;
      keyDirection.set(lighting.key.x, lighting.key.y, lighting.key.z);
      for (const { light, intensity, sun, color, ground, reach } of lights) {
        light.intensity += (intensity * (sun ? (preset.sun + lightning) * lighting.keyScale : (preset.ambient * cloudFill + lightning) * lighting.ambientScale) - light.intensity) * blend;
        if (light instanceof THREE.DirectionalLight) {
          // Kept at its authored distance from wherever its target is, so a following shadow frustum follows too.
          light.position.copy(light.target.position).addScaledVector(keyDirection, reach);
          light.color.copy(color).lerp(shiftColor.set(lighting.keyColor), lighting.shift);
        } else if (light instanceof THREE.HemisphereLight && ground) {
          light.color.copy(color).lerp(shiftColor.set(lighting.skyFill), lighting.shift);
          light.groundColor.copy(ground).lerp(shiftColor.set(lighting.groundFill), lighting.shift);
        }
      }
      if (look && lookOptions) {
        sunIrradiance.copy(sunLight?.color ?? keyColor.setRGB(1, 1, 1)).multiplyScalar(sunLight?.intensity ?? 0);
        lookDay = look.update({ background, keyColor: keyColor.set(lighting.keyColor), keyDirection: lighting.key, elevation: lighting.elevation, shift: lighting.shift,
          night, sun: sunlight, rain: wetness, haze, wind, exposure: lighting.exposure, sunIrradiance, groundColor: groundColor.set(lighting.groundFill), dt: step, reduced, lowDetail: active.reducedEffects, gtao: active.occlusion && gtaoCapable });
        bounce?.update(lighting.key, sunIrradiance, 1 - night, step, !active.reducedEffects);
        // Materials that keep three's fog (water, grass, glows) fade to the haze's average horizon.
        fog.color.copy(look.horizon);
        scene.userData.colorGrade = blendGrade(lookOptions.grade, lighting.shift, night, Math.max(0, Math.min(1, (.6 - sunlight) / .45)));
      }
      for (const material of water) { material.userData.setLighting(lighting, background, fog.color, preset.sun + lightning, blend); material.userData.setRain(wetness, reduced); material.userData.setWind(reduced ? 0 : wind, gustClock); applyAirflow(scene, material); }
      takeBlasts(scene, (x, y, z, reach, strength) => {
        airflow.burst(x, y, z, reach, strength);
        const surface = waterAt(x, z);
        if (surface !== null && Math.abs(y - surface) < reach * .4) for (const material of water) material.userData.ripple(x, z, Math.min(3, strength * 1.4));
      });
      if (skyLight && skyFill) {
        const fill = Math.max(1e-4, skyFill.intensity);
        skyLight.update({ sky: rgb(skyFill.color), horizon: rgb(background), ground: rgb(skyFill.groundColor), key: rgb(sunLight?.color ?? skyFill.color),
          keyDirection: lighting.key, keyRatio: sunLight ? sunLight.intensity / fill : 0 }, skyFill.intensity, step);
      }
      output.lighting = lighting; output.key = preset.sun * lighting.keyScale; output.ambient = preset.ambient * cloudFill * lighting.ambientScale; output.shadows = active.shadows; output.occlusion = active.occlusion;
      root.userData.timeOfDay = active.hour;
      if (previousEvent !== active.celebration) {
        previousEvent = active.celebration;
        const event = CELEBRATIONS[active.celebration];
        materials.forEach((material, i) => material.color.set(event.colors[i]));
        const lit = lightUp(active.celebration);
        celebrationRoot.visible = active.celebration !== 'none' && !lit;
        festivalObjects.forEach(({ lantern, star }) => { lantern.visible = active.celebration === 'lunar-new-year'; star.visible = !lantern.visible; });
      }
      camera.getWorldPosition(exposurePoint);
      sky.x = exposurePoint.x; sky.y = exposurePoint.y; sky.z = exposurePoint.z;
      vehicleRain.update(step, exposurePoint, wetness, reduced, rainEffects.splash);
      shelterHit.height = rainSurface(sky.x, sky.z); shelterHit.object = undefined;
      const sheltered = vehicleRain.sample(sky.x, sky.z, shelterHit).height > sky.y + .15;
      air.rain = wetness; air.haze = haze; air.sunlight = sunlight; air.wind = wind; air.gust = reduced ? 1 : gustFactor(gustWave(sky.x, sky.z, gustClock)); air.sheltered = sheltered; air.storm = active.weather === 'thunderstorm'; air.clock = (now % 3600_000) / 1000;
      // Rain takes the air's colour, which darkens with the hour; at night it is dimmed further, all but dark except where a street lamp catches it.
      rainEffects.setLight(1 - .6 * night, scene.userData.lampLight);
      rainEffects.update(step, exposurePoint, wetness, wind, reduced, getGraphicsSettings().rainDetail, gustClock, fog.color);
      const { waterDetail, grassDetail } = getGraphicsSettings();
      if (water.size) void setBedLight(waterDetail !== 'low' && !active.reducedEffects);
      airflow.update(step, { reduced, water: waterDetail, plants: grassDetail, mobile: driftWeather.mobile, tint: fog.color });
      wetSurfaces.update(step, wetness); leafWetness.value = wetSurfaces.wetness;
      ripples.update(camera,getGraphicsSettings().waterDetail,reduced,wetness);root.userData.waterRipples=ripples.mesh.count;root.userData.airflow={...airflow.counts,...airCounts(scene)};
      wetGround.wetness = wetSurfaces.wetness; wetGround.time = time; wetGround.rain = reduced ? 0 : wetness;
      root.userData.rain = { ...rainEffects.counts, radius: rainEffects.radius, spray: rainEffects.sprayCount, lampStreaks: rainEffects.lampStreaks, gust: air.gust, lightning: root.userData.lightning ?? 0 };
      for (const lights of put.values()) if (lights.root.visible) lights.update(time, night, reduced, fog);
      const bright = !reduced && active.fireworks && night > .3 && places.length > 0;
      if (bright && !shells) { shells = createFireworks(showOver(district, places)); root.add(shells.points); }
      if (shells) { shells.points.visible = bright; if (bright) shells.update(time, night, FIREWORK_COLOURS[active.celebration === 'new-year' ? 'new-year' : 'national-day'], fog); }
    },
    dispose() {
      if (disposed) return; disposed = true;
      drift?.dispose();
      if (originalSunRays === undefined) delete scene.userData.sunRays; else scene.userData.sunRays = originalSunRays;
      bulbs.forEach(mesh => mesh.dispose()); put.forEach(lights => lights.dispose()); shells?.dispose(); delete scene.userData.festiveLamps;
      bolts.dispose(); airflow.dispose(); rainEffects.dispose(); ripples.dispose(); vehicleRain.dispose(); wetSurfaces.dispose(); leafWetness.value = 0; delete scene.userData.wetGround;
      skyLight?.dispose(); if (skyFill) skyFill.visible = true;
      look?.dispose(); bounce?.dispose(); delete scene.userData.colorGrade;
      exposure.dispose();
      for (const material of water) material.userData.resetLighting();
      scene.remove(root); scene.background = originalBackground; scene.fog = originalFog;
      lights.forEach(({ light, intensity, color, ground }, index) => {
        light.intensity = intensity; light.color.copy(color); light.position.copy(originalPositions[index]);
        if (light instanceof THREE.HemisphereLight && ground) light.groundColor.copy(ground);
      });
      [bulbGeometry, lanternGeometry, starGeometry, cordGeometry].forEach(g => g.dispose());
      [cordMaterial, ...materials].forEach(m => m.dispose());
    },
  };
}
