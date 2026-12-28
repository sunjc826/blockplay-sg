import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createCombatEventVisuals } from './combat-event-visuals';
import { SMOKE_SCREEN } from './combat-event-catalog';
import { createGrenadeVisuals } from './grenade-visuals';
import type { GrenadeEvent } from './grenade-system';
import { MAX_SMOKE_VOLUMES, smokeField, smokeShape, visibleSmoke, withoutStandIns, type SmokeVolume } from './smoke-volumes';
import type { SunRayLight } from './sun-rays';
import { airScatter, drawOrder, nearestLamps, shaftScatter, smokeNoise } from './volumetrics';

const cloud = (x: number, z: number, more: Partial<SmokeVolume> = {}): SmokeVolume => ({ x, y: 0, z, radius: 5, height: 6, density: 1, color: new THREE.Color('#ffffff'), seed: 1, ...more });
const looking = (camera = new THREE.PerspectiveCamera(75, 16 / 9, .1, 500)) => {
  camera.position.set(0, 1.7, 0); camera.updateMatrixWorld();
  return { eye: camera.position, frustum: new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)) };
};

describe('smoke as volumes', () => {
  it('covers everybody standing where the rules say smoke blocks sight', () => {
    for (let a = 0; a < 6.3; a += .3) for (const r of [0, 2.5, 4.99]) for (const y of [0, 1, 2])
      expect(smokeShape(cloud(3, -2), 3 + Math.cos(a) * r, y, -2 + Math.sin(a) * r)).toBeGreaterThan(.2);
    expect(smokeShape(cloud(0, 0), 5.6, 1, 0)).toBeLessThan(0);
    expect(smokeShape(cloud(0, 0), 0, 6.7, 0)).toBeLessThan(0);
  });

  it('draws what is in view, nearest first, and leaves out the farthest past the limit', () => {
    const field = smokeField(new THREE.Scene()), { eye, frustum } = looking();
    field.volumes.set('a', [cloud(0, -40), cloud(0, -12), cloud(0, 30), cloud(0, -20, { density: 0 })]);
    field.volumes.set('b', [cloud(0, -25)]);
    expect(visibleSmoke(field, frustum, eye).map(v => v.z)).toEqual([-12, -25, -40]);
    // Standing in one with its middle behind you, it is still in view.
    field.volumes.set('b', [cloud(0, 2)]);
    expect(visibleSmoke(field, frustum, eye)[0].z).toBe(2);
    field.volumes.set('b', Array.from({ length: 30 }, (_, i) => cloud(0, -50 - i)));
    const seen = visibleSmoke(field, frustum, eye);
    expect(seen).toHaveLength(MAX_SMOKE_VOLUMES); expect(seen[0].z).toBe(-12);
  });

  it('hides the stand-in meshes for one draw only, even when it fails', () => {
    const field = smokeField(new THREE.Scene()), shown = new THREE.Group(), hidden = new THREE.Group(); hidden.visible = false;
    field.standIns.add(shown).add(hidden);
    expect(withoutStandIns(field, () => shown.visible)).toBe(false);
    expect([shown.visible, hidden.visible]).toEqual([true, false]);
    expect(() => withoutStandIns(field, () => { throw new Error('lost'); })).toThrow('lost');
    expect(shown.visible).toBe(true);
  });

  it('follows a smoke grenade from its burst to the last of it', () => {
    const scene = new THREE.Scene(), visual = createGrenadeVisuals(scene, () => {}), field = smokeField(scene);
    const event: GrenadeEvent = { serial: 1, id: 'grenade-smoke', caller: 'test', point: { x: 4, y: .15, z: 2 }, heading: 0, start: 0, seed: 1 };
    const at = (now: number) => { visual.update([], [event], now); return field.volumes.get('grenades')?.[0]; };
    const early = at(.2)!.radius, full = at(4)!;
    expect(early).toBeLessThan(full.radius); expect(full).toMatchObject({ x: 4, z: 2, height: 6, density: 1 });
    expect(field.standIns.size).toBe(1);
    expect(at(200)).toBeUndefined(); expect(field.standIns.size).toBe(0);
    at(4); visual.reset(); expect(field.volumes.size + field.standIns.size).toBe(0);
    at(4); visual.dispose(); expect(field.volumes.size + field.standIns.size).toBe(0);
  });

  it('follows the clouds of a smoke screen called in from outside', () => {
    const scene = new THREE.Scene(), field = smokeField(scene), camera = new THREE.PerspectiveCamera();
    const visuals = createCombatEventVisuals(scene, origin => new THREE.Vector3(origin.x, 0, origin.z), { reduced: () => false });
    const event = { id: 'e', kind: 'smoke-screen', seed: 4, start: 0, target: { x: 10, z: -20 }, heading: 0, intensity: 1 };
    visuals.update(1 / 60, [event], 1, camera); expect(field.volumes.has('events')).toBe(false);
    visuals.update(1 / 60, [event], 12, camera);
    expect(field.volumes.get('events')).toHaveLength(SMOKE_SCREEN.canisters);
    expect(field.volumes.get('events')![0]).toMatchObject({ radius: SMOKE_SCREEN.radius, height: 6, density: 1 });
    expect(field.standIns.size).toBe(1);
    visuals.update(1 / 60, [], 13, camera); expect(field.volumes.has('events')).toBe(false);
    visuals.update(1 / 60, [event], 12, camera); visuals.dispose();
    expect(field.volumes.size + field.standIns.size).toBe(0);
  });

  it('draws scenery, then smoke, then effects, whatever order they ask for', () => {
    const sheet = new THREE.Object3D(), effects = new THREE.Group(), tracer = new THREE.Object3D(), water = new THREE.Object3D(), wave = new THREE.Object3D(), glass = new THREE.Object3D(), stars = new THREE.Object3D();
    effects.userData.fpsEffect = true; effects.add(tracer); wave.userData.fpsEffect = wave.userData.scenery = stars.userData.fpsEffect = true;
    const drawn = [[tracer, 0, 90], [sheet, 0, 0], [glass, 2, 1], [wave, 1, 1], [water, 1, 50], [stars, -1, 0]] as const;
    const sorted = drawn.map(([object, renderOrder, z], id) => ({ object, renderOrder, z, id, groupOrder: 0 })).sort(drawOrder(sheet)).map(d => d.object);
    expect(sorted).toEqual([stars, water, wave, glass, sheet, tracer]);
  });
});

describe('light in the air', () => {
  const light = (more: Partial<SunRayLight> = {}): SunRayLight => ({ direction: { x: 0, y: 1, z: 0 }, elevation: 60, sunlight: 1, reduced: false, ...more } as SunRayLight);
  it('is thickest with a low sun or haze, and gone under rain cloud or with reduced effects', () => {
    expect(airScatter(light({ elevation: 10 }))).toBeGreaterThan(airScatter(light()));
    expect(airScatter(light({ haze: 1 }))).toBeGreaterThan(airScatter(light()));
    expect(airScatter(light({ sunlight: 0 }))).toBe(0);
    expect(airScatter(light({ reduced: true }))).toBe(0);
    expect(airScatter(undefined)).toBe(0);
    expect(airScatter(light({ elevation: -20, moon: 1 }))).toBeGreaterThan(0);
  });

  it('puts far more in the air among trees than in the open, most with a high sun', () => {
    for (const elevation of [15, 30, 65]) expect(shaftScatter(light({ elevation })) / airScatter(light({ elevation })), String(elevation)).toBeGreaterThan(15);
    expect(shaftScatter(light({ elevation: 65 }))).toBeGreaterThan(shaftScatter(light({ elevation: 15 })));
    for (const none of [light({ sunlight: 0 }), light({ reduced: true }), undefined]) expect(shaftScatter(none)).toBe(0);
  });

  it('takes the nearest lamps, fading one out before another takes its place', () => {
    const heads = [30, 5, 0, 5, 10, 5, 0, 5, 20, 5, 0, 5, 200, 5, 0, 5], out = [new THREE.Vector4(), new THREE.Vector4()], weights = [0, 0];
    expect(nearestLamps(heads, { x: 0, y: 5, z: 0 }, out, weights)).toBe(2);
    expect(out.map(v => v.x)).toEqual([10, 20]); expect(weights).toEqual([1, 1]);
    // Half way between the second and third, they weigh nothing and can change places unseen.
    nearestLamps(heads, { x: 25, y: 5, z: 0 }, [out[0]], weights); expect(weights[0]).toBeCloseTo(0);
    expect(nearestLamps(heads, { x: 0, y: 5, z: 0 }, Array.from({ length: 6 }, () => new THREE.Vector4()), [])).toBe(3);
  });

  it('has cloud shapes that fill their range', () => {
    const data = smokeNoise(16); expect(data).toHaveLength(16 ** 3);
    expect(Math.min(...data)).toBeLessThan(40); expect(Math.max(...data)).toBeGreaterThan(200);
  });
});
