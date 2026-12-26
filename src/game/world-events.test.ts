import { describe, expect, it, afterEach } from 'vitest';
import * as THREE from 'three';
import { automaticWeather, CELEBRATIONS, DEFAULT_ENVIRONMENT, flagSeason, lunarYear, resolveEnvironment, sanitizeEnvironment, seasonalCelebration, WEATHER, WEATHER_PERIOD_MS } from './world-events';
import { createWorldAtmosphere } from './world-atmosphere';
import { setEnvironmentSettings } from './environment-settings';
const at = (date: string) => Date.parse(date);
afterEach(() => setEnvironmentSettings({ ...DEFAULT_ENVIRONMENT }));

describe('Singapore event calendar', () => {
  it('switches Christmas and New Year at Singapore midnight, including year wrap', () => {
    expect(seasonalCelebration(at('2026-11-30T15:59:59Z'))).toBe('none');
    expect(seasonalCelebration(at('2026-11-30T16:00:00Z'))).toBe('christmas');
    expect(seasonalCelebration(at('2026-12-30T15:59:59Z'))).toBe('christmas');
    expect(seasonalCelebration(at('2026-12-30T16:00:00Z'))).toBe('new-year');
    expect(seasonalCelebration(at('2027-01-02T15:59:59Z'))).toBe('new-year');
    expect(seasonalCelebration(at('2027-01-02T16:00:00Z'))).toBe('none');
  });
  it('gives the lunar year that is on, or the next to come once its fifteen days are over', () => {
    expect(['2026-12-26T00:00:00Z', '2027-02-05T16:00:00Z', '2027-02-20T15:59:59Z', '2027-02-20T16:00:00Z', '2028-01-10T00:00:00Z'].map(d => lunarYear(at(d)))).toEqual([2027, 2027, 2027, 2028, 2028]);
  });
  it('uses the lunar calendar rather than a fixed January/February day', () => {
    expect(seasonalCelebration(at('2026-02-16T15:59:59Z'))).toBe('none');
    expect(seasonalCelebration(at('2026-02-16T16:00:00Z'))).toBe('lunar-new-year');
    expect(seasonalCelebration(at('2026-03-03T12:00:00Z'))).toBe('lunar-new-year');
    expect(seasonalCelebration(at('2026-03-03T16:00:00Z'))).toBe('none');
    expect(seasonalCelebration(at('2027-02-06T12:00:00Z'))).toBe('lunar-new-year');
  });
  it('has Hari Raya up from the day Lunar New Year comes down to a fortnight after the holiday', () => {
    expect(['2027-02-20T15:59:59Z', '2027-02-20T16:00:00Z', '2027-03-10T04:00:00Z', '2027-03-24T15:59:59Z', '2027-03-24T16:00:00Z'].map(d => seasonalCelebration(at(d)))).toEqual(['lunar-new-year', 'hari-raya', 'hari-raya', 'hari-raya', 'none']);
    // A year whose holidays are not announced yet has none, and can still be given one by hand.
    expect(seasonalCelebration(at('2028-02-27T04:00:00Z'))).toBe('none'); expect(resolveEnvironment({ ...DEFAULT_ENVIRONMENT, celebration: 'hari-raya' }, at('2028-06-01')).celebration).toBe('hari-raya');
  });
  it('has National Day up all of August, and its last fireworks on the ninth', () => {
    expect(['2027-07-31T15:59:59Z', '2027-07-31T16:00:00Z', '2027-08-31T15:59:59Z', '2027-08-31T16:00:00Z'].map(d => seasonalCelebration(at(d)))).toEqual(['none', 'national-day', 'national-day', 'none']);
    const shells = (d: string, celebration: 'auto' | 'national-day' | 'christmas' = 'auto') => resolveEnvironment({ ...DEFAULT_ENVIRONMENT, celebration }, at(d)).fireworks;
    expect([shells('2027-08-01T12:00:00Z'), shells('2027-08-09T15:59:59Z'), shells('2027-08-09T16:00:00Z'), shells('2027-08-20T12:00:00Z', 'national-day'), shells('2027-12-31T12:00:00Z'), shells('2027-08-05T12:00:00Z', 'christmas')]).toEqual([true, true, false, true, true, false]);
  });
  it('has Deepavali up from five weeks before it to a fortnight after', () => {
    expect(['2027-09-22T15:59:59Z', '2027-09-22T16:00:00Z', '2027-10-28T04:00:00Z', '2027-11-11T15:59:59Z', '2027-11-11T16:00:00Z'].map(d => seasonalCelebration(at(d), 'little-india'))).toEqual(['none', 'deepavali', 'deepavali', 'deepavali', 'none']);
    expect(seasonalCelebration(at('2028-10-20T04:00:00Z'))).toBe('none'); expect(resolveEnvironment({ ...DEFAULT_ENVIRONMENT, celebration: 'deepavali' }, at('2028-06-01'))).toMatchObject({ celebration: 'deepavali', fireworks: false });
  });
  it('has Halloween in the last week of October, and never on Deepavali', () => {
    expect(['2028-10-23T15:59:59Z', '2028-10-23T16:00:00Z', '2028-11-01T15:59:59Z', '2028-11-01T16:00:00Z'].map(d => seasonalCelebration(at(d)))).toEqual(['none', 'halloween', 'halloween', 'none']);
    // In 2027 it waits for the day after Deepavali and stays ten days. Little India keeps its own lights.
    const days = ['2027-10-24T04:00:00Z', '2027-10-28T15:59:59Z', '2027-10-28T16:00:00Z', '2027-11-07T15:59:59Z', '2027-11-07T16:00:00Z'].map(at);
    expect(days.map(d => seasonalCelebration(d))).toEqual(['deepavali', 'deepavali', 'halloween', 'halloween', 'none']); expect(days.map(d => seasonalCelebration(d, 'little-india'))).toEqual(Array(5).fill('deepavali'));
    expect(resolveEnvironment(DEFAULT_ENVIRONMENT, days[2])).toMatchObject({ celebration: 'halloween', fireworks: false }); expect(resolveEnvironment(DEFAULT_ENVIRONMENT, days[2], 'little-india').celebration).toBe('deepavali');
  });
  it('uses the national flag only from July to September', () => {
    expect(['2027-06-30T15:59:59Z', '2027-06-30T16:00:00Z', '2027-09-30T15:59:59Z', '2027-09-30T16:00:00Z'].map(d => flagSeason(at(d)))).toEqual([false, true, true, false]);
  });
  it('supports forced events outside their season and explicit off', () => {
    expect(resolveEnvironment({ ...DEFAULT_ENVIRONMENT, celebration: 'christmas', weather: 'squall' }, at('2026-06-01'))).toMatchObject({ celebration: 'christmas', weather: 'squall' });
    expect(resolveEnvironment({ ...DEFAULT_ENVIRONMENT, celebration: 'none' }, at('2026-12-25')).celebration).toBe('none');
  });
  it('rejects corrupt saves, inherited keys and unsupported presets', () => {
    for (const value of [null, 42, { weather: '__proto__', celebration: 'constructor', reducedEffects: 'yes' }, { weather: 'snow' }]) expect(sanitizeEnvironment(value)).toEqual(DEFAULT_ENVIRONMENT);
  });
  it('turns ambient occlusion on for saves from before the setting, and keeps it off once chosen', () => {
    expect(sanitizeEnvironment({ weather: 'sunny', shadows: true }).occlusion).toBe(true);
    expect(sanitizeEnvironment({ occlusion: false }).occlusion).toBe(false);
    expect(resolveEnvironment({ ...DEFAULT_ENVIRONMENT, occlusion: false }).occlusion).toBe(false);
  });
  it('keeps weather deterministic within each UTC slot and exercises every preset', () => {
    const found = new Set<string>();
    for (let now = at('2026-01-01'); now < at('2027-01-01'); now += WEATHER_PERIOD_MS) {
      const weather = automaticWeather(now); found.add(weather);
      expect(automaticWeather(now + WEATHER_PERIOD_MS - 1)).toBe(weather);
    }
    expect([...found].sort()).toEqual(Object.keys(WEATHER).sort());
  });
});

describe('world atmosphere lifecycle', () => {
  function setup(multiplayer = false, obstacles: { minX: number; maxX: number; minZ: number; maxZ: number; maxY?: number }[] = []) {
    const scene = new THREE.Scene(), background = new THREE.Color('#ddeeff'), fog = new THREE.Fog('#ddeeff', 100, 600);
    scene.background = background; scene.fog = fog;
    const light = new THREE.DirectionalLight('#ffffff', 2); scene.add(light);
    const camera = new THREE.PerspectiveCamera(); camera.position.set(0, 2, 0);
    const atmosphere = createWorldAtmosphere(scene, [{ x: 0, z: 0 }], obstacles, multiplayer);
    return { scene, background, fog, light, camera, atmosphere };
  }
  it('blends storm visibility and restores original scene state exactly on disposal', () => {
    setEnvironmentSettings({ weather: 'thunderstorm', celebration: 'none' });
    const { scene, background, fog, light, camera, atmosphere } = setup();
    for (let i = 0; i < 120; i++) atmosphere.update(.1, camera, at('2026-06-01') + i * 100);
    expect((scene.fog as THREE.Fog).far).toBeLessThan(300); expect(light.intensity).toBeLessThan(1);
    atmosphere.dispose(); atmosphere.dispose();
    expect(scene.background).toBe(background); expect(scene.fog).toBe(fog); expect(light.intensity).toBe(2);
    expect(scene.children).toEqual([light]);
  });
  it('uses fixed pools, supports every celebration, and excludes effects from rays', () => {
    const { camera, atmosphere } = setup();
    const count: THREE.Object3D[] = []; atmosphere.root.traverse(o => count.push(o));
    for (const celebration of Object.keys(CELEBRATIONS) as (keyof typeof CELEBRATIONS)[]) {
      setEnvironmentSettings({ weather: 'squall', celebration }); atmosphere.update(.1, camera, at('2026-06-01T04:00:00Z')); // By day: the first shells after dark add to the pool.
      expect(atmosphere.root.userData.celebration).toBe(celebration);
      const after: THREE.Object3D[] = []; atmosphere.root.traverse(o => after.push(o)); expect(after).toEqual(count);
    }
    atmosphere.root.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 6.2, 10), new THREE.Vector3(0, 0, -1));
    expect(ray.intersectObject(atmosphere.root, true)).toEqual([]);
    atmosphere.dispose();
  });
  it('disables fireworks with reduced effects and keeps rain bounded', () => {
    setEnvironmentSettings({ weather: 'squall', celebration: 'new-year', reducedEffects: true });
    const { camera, atmosphere } = setup();
    for (let i = 0; i < 100; i++) atmosphere.update(.1, camera);
    const rain = atmosphere.root.children[0].children[0] as THREE.LineSegments;
    expect(atmosphere.root.getObjectByName('fireworks')?.visible ?? false).toBe(false); expect(rain.geometry.drawRange.count).toBeLessThanOrEqual(450);
    atmosphere.dispose();
  });
  it('reports shelter while keeping surrounding outdoor rain visible', () => {
    setEnvironmentSettings({ weather: 'squall' });
    const { camera, atmosphere } = setup(false, [{ minX: -3, maxX: 3, minZ: -3, maxZ: 3, maxY: 5 }]);
    atmosphere.update(.1, camera); const rain = atmosphere.root.children[0].children[0]; expect(rain.visible).toBe(true); expect(atmosphere.air.sheltered).toBe(true);
    camera.position.y = 8; atmosphere.update(.1, camera); expect(rain.visible).toBe(true); expect(atmosphere.air.sheltered).toBe(false);
    atmosphere.dispose();
  });
  it('ignores local weather, time and celebration overrides in LAN, including reported conditions', () => {
    setEnvironmentSettings({ weather: 'haze', celebration: 'christmas', timeOfDay: 'night' });
    const { camera, atmosphere } = setup(true), now = at('2026-06-01T04:00:00Z'); atmosphere.update(.1, camera, now);
    expect(atmosphere.root.userData.weather).toBe(automaticWeather(now)); expect(atmosphere.root.userData.celebration).toBe('none');
    expect(atmosphere.conditions.weather).toBe(automaticWeather(now));
    expect(atmosphere.conditions.hour).toBe(12);
    expect(atmosphere.light.lighting.shift).toBe(0);
    atmosphere.dispose();
  });
  it('reports changing rendered time and weather independently of cosmetic effect settings', () => {
    setEnvironmentSettings({ weather: 'sunny', timeOfDay: 'noon' });
    const { camera, atmosphere } = setup();
    atmosphere.update(.1, camera);
    expect(atmosphere.conditions.weather).toBe('sunny');
    expect(atmosphere.light.lighting.shift).toBe(0);
    setEnvironmentSettings({ weather: 'thunderstorm', timeOfDay: 'night', reducedEffects: true });
    atmosphere.update(.1, camera);
    expect(atmosphere.conditions.weather).toBe('thunderstorm');
    expect(atmosphere.light.lighting.shift).toBe(1);
    atmosphere.dispose();
  });
});
