import { afterEach, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { createFpsVehicles } from './fps-vehicles';
import { WORLD_VEHICLES } from './world-vehicles';
import { firstVisibleHit } from './fps-raycast';
import { createSharedVehicle } from './vehicle-seats';
import { createVehicle, driveVehicle } from './vehicle-rules';
import { vehicleCollisionDamage } from './vehicle-combat';
import type { WaterBoat } from './boat-wake';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('feeds boat wakes from the rendered shared pose and releases them on reset, destruction and disposal', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  let now=0; vi.spyOn(performance,'now').mockImplementation(()=>now);
  const scene=new THREE.Scene(),spawns={car:{x:80,z:80,yaw:0},helicopter:{x:90,z:80,yaw:0},'dragon-boat-red':{x:-30,z:20,yaw:0}};
  const fleet=createFpsVehicles(scene,[],{car:'',helicopter:''},{spawns});
  const shared=createSharedVehicle('dragon-boat-red',spawns['dragon-boat-red']);
  try {
    const sources=scene.userData.waterBoats as WaterBoat[];expect(sources).toHaveLength(1);
    fleet.adoptShared([shared],'observer');now=100;fleet.adoptShared([{...shared,z:19.6,speed:4}],'observer');now=150;fleet.sharedStep(.05);
    expect(sources[0].z).toBeCloseTo(19.8);expect(sources[0].z).toBe(fleet.models['dragon-boat-red'].position.z);
    expect(sources[0].z).not.toBe(fleet.states['dragon-boat-red'].z);
    sources[0].wakeBlend=1;fleet.sharedStep(0);
    const wake=fleet.models['dragon-boat-red'].getObjectByName('dragon-wake') as THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>;
    expect(wake.material.opacity).toBe(0);
    fleet.reset();expect(sources[0]).toMatchObject({revision:1,wakeBlend:0,z:20});
    fleet.damage('dragon-boat-red',1000);expect(sources[0].active).toBe(false);
    fleet.reset();fleet.omit(['dragon-boat-red']);expect(sources[0].active).toBe(false);
  } finally { fleet.dispose(); }
  expect(scene.userData.waterBoats).toBeUndefined();
});

it('updates cockpit hull/ammunition from local and shared authority and restores it on reset', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const vehicles = createFpsVehicles(new THREE.Scene(), [], { car: '', helicopter: '' });
  const dashboard = vehicles.models.helicopter.getObjectByName('helicopter-dashboard')!;
  const screen = dashboard.getObjectByName('cockpit-status-display') as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  try {
    expect(dashboard.userData.telemetry).toMatchObject({ health: 1080, ammo: 400, critical: false });
    const initial = screen.material.map!.version;
    vehicles.step(new Set(), .05);
    expect(screen.material.map!.version).toBe(initial); // unchanged telemetry does not upload again
    vehicles.interact(vehicles.states.helicopter); vehicles.aim(new THREE.Vector3(0, 5, -100));
    expect(vehicles.fire()).not.toBeNull(); vehicles.step(new Set(), .05);
    expect(dashboard.userData.telemetry.ammo).toBe(399);
    vehicles.damage('helicopter', 880);
    expect(dashboard.userData.telemetry).toMatchObject({ health: 200, ammo: 399, critical: true });
    const air = createSharedVehicle('helicopter', { x: 0, z: 0, yaw: 0 });
    air.health = 125; air.ammo = 0; air.occupants[0] = 'pilot';
    vehicles.adoptShared([createSharedVehicle('car', { x: 40, z: 0, yaw: 0 }), air], 'pilot');
    expect(dashboard.userData.telemetry).toMatchObject({ health: 125, ammo: 0, critical: true });
    vehicles.reset();
    expect(dashboard.userData.telemetry).toMatchObject({ health: 1080, ammo: 400, critical: false });
  } finally { vehicles.dispose(); }
});

it('applies speed-dependent damage at contact and allows separate impacts without a timer', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const wall = { minX: -10, maxX: 10, minZ: -5, maxZ: 0 };
  const spawns = { car: { x: 0, z: 2.4, yaw: 0 }, helicopter: { x: 30, z: 0, yaw: 0 } };
  const vehicles = createFpsVehicles(new THREE.Scene(), [wall], { car: '', helicopter: '' }, { spawns });
  try {
    expect(vehicles.interact(vehicles.states.car)?.entered).toBe(true);
    for (const speed of [4, 9.5, 14.5, 19.5]) {
      // The throttle is still down for the tick that reaches the wall.
      const damage = vehicleCollisionDamage(driveVehicle({ ...createVehicle('car'), x: 0, z: 50, yaw: 0, speed }, 1, 0, false, .05, []).state.speed);
      expect(damage > 0).toBe(speed > 5);
      Object.assign(vehicles.states.car, spawns.car, { speed, health: 600 });
      vehicles.step(new Set(['w']), .05);
      expect(vehicles.states.car.health).toBeCloseTo(600 - damage);
      const afterImpact = vehicles.states.car.health;
      for (let i = 0; i < 20; i++) vehicles.step(new Set(['w']), .05);
      expect(vehicles.states.car.health).toBe(afterImpact);
    }
    // The handbrake does not stop the car on the spot, but twelve metres of it takes most of the sting out.
    Object.assign(vehicles.states.car, spawns.car, { z: 14.4, speed: 20, health: 600 });
    for (let i = 0; i < 40; i++) vehicles.step(new Set(['w', ' ']), .05);
    expect(vehicles.states.car.health).toBeLessThan(600); expect(vehicles.states.car.health).toBeGreaterThan(550);
  } finally { vehicles.dispose(); }
});

it('puts whoever a car has been driven onto to the side that has room, and leaves everybody else alone', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const vehicles = createFpsVehicles(new THREE.Scene(), [], { car: '', helicopter: '' }, { spawns: { car: { x: 0, z: 0, yaw: 0 }, helicopter: { x: 30, z: 0, yaw: 0 } } });
  try {
    let at = { x: .4, z: 1 }; const walk = (room: (x: number, z: number) => boolean) => { for (let i = 0; i < 60; i++) at = vehicles.pushedAside(at, 0, 1 / 60, room) ?? at; return at; };
    expect(walk(() => true).x).toBeGreaterThan(1.5);
    at = { x: .4, z: 1 }; expect(walk(x => x < 1).x).toBeLessThan(-1.5);
    at = { x: .4, z: 1 }; expect(walk(() => false)).toEqual({ x: .4, z: 1 });
    expect(vehicles.pushedAside({ x: 1.7, z: 0 }, 0, 1 / 60, () => true)).toBeNull();
    expect(vehicles.pushedAside({ x: 0, z: 0 }, 4, 1 / 60, () => true)).toBeNull();
  } finally { vehicles.dispose(); }
});

it('does not damage a fast helicopter for a gentle vertical roof contact', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const roof = { minX: -10, maxX: 10, minZ: -10, maxZ: 10, maxY: 5 };
  const spawns = { car: { x: -30, z: 0, yaw: 0 }, helicopter: { x: 0, z: 0, yaw: 0 } };
  const vehicles = createFpsVehicles(new THREE.Scene(), [roof], { car: '', helicopter: '' }, { spawns });
  try {
    expect(vehicles.interact(vehicles.states.helicopter)?.entered).toBe(true);
    Object.assign(vehicles.states.helicopter, { y: 5.02, speed: 20, climb: -2 });
    vehicles.step(new Set(['w']), .05);
    expect(vehicles.states.helicopter.health).toBe(1080);
    expect(vehicles.states.helicopter.climb).toBe(0);
    expect(vehicles.states.helicopter.speed).toBe(20);
  } finally { vehicles.dispose(); }
});

it('keeps vehicle labels decorative for camera-free counter-fire rays and player shots', () => {
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0,
    getContext: () => ({ fillRect() {}, fillText() {} }),
  }) });
  const scene = new THREE.Scene();
  const vehicles = createFpsVehicles(scene, [], { car: '', helicopter: '' });
  try {
    scene.updateMatrixWorld(true);
    const labels: THREE.Sprite[] = [];
    scene.traverse(object => { if (object instanceof THREE.Sprite) labels.push(object); });
    expect(labels).toHaveLength(2);
    for (const label of labels) {
      const position = label.getWorldPosition(new THREE.Vector3());
      const ray = new THREE.Raycaster(position.clone().add(new THREE.Vector3(0, 0, 10)), new THREE.Vector3(0, 0, -1));
      expect(ray.camera).toBeNull();
      expect(() => firstVisibleHit(ray, scene.children)).not.toThrow();
      expect(firstVisibleHit(ray, [label])).toBeUndefined();
      ray.camera = new THREE.PerspectiveCamera();
      expect(firstVisibleHit(ray, [label])).toBeUndefined();
    }
    // The actual car still obstructs fire: only its floating label is excluded.
    const car = vehicles.states.car;
    const bodyRay = new THREE.Raycaster(new THREE.Vector3(car.x, 1, car.z + 20), new THREE.Vector3(0, 0, -1));
    const hit = firstVisibleHit(bodyRay, [vehicles.models.car]);
    expect(hit).toBeDefined();
  } finally { vehicles.dispose(); }
});

it('preserves hull health and ammo through dismount, blocks wreck entry, and resets cleanly', () => {
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const scene = new THREE.Scene(), vehicles = createFpsVehicles(scene, [], { car: '', helicopter: '' });
  try {
    const spawn = { ...vehicles.states.car };
    expect(vehicles.interact(spawn)?.entered).toBe(true);
    vehicles.aim(new THREE.Vector3(spawn.x, 3, spawn.z - 50));
    expect(vehicles.fire()).not.toBeNull(); expect(vehicles.fire()).toBeNull();
    vehicles.damage('car', 180);
    const exit = vehicles.interact(spawn)!; expect(exit.entered).toBe(false);
    expect(vehicles.interact(exit)?.entered).toBe(true);
    expect(vehicles.mounted?.health).toBe(540); expect(vehicles.mounted?.ammo).toBe(239);
    vehicles.step(new Set(), .2); expect(vehicles.fire()).not.toBeNull();
    vehicles.damage('car', 1000); expect(vehicles.active).toBeNull();
    expect(vehicles.takeDestructions()).toMatchObject([{ kind: 'car', occupied: true }]);
    vehicles.damage('car', 1); expect(vehicles.takeDestructions()).toHaveLength(0);
    expect(vehicles.interact(spawn)).toBeNull();
    const wreck = vehicles.models.car.children[0] as THREE.Mesh, bent = wreck.scale.y;
    vehicles.reset(); expect(vehicles.states.car.health).toBe(720); expect(vehicles.states.car.ammo).toBe(240);
    expect(wreck.scale.y).toBeGreaterThan(bent); expect(vehicles.takeDestructions()).toHaveLength(0);
  } finally { vehicles.dispose(); }
  expect(scene.children).toHaveLength(0);
});

it('rotates gun direction to its aim point and excludes effects from collision', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const scene = new THREE.Scene(), vehicles = createFpsVehicles(scene, [], { car: '', helicopter: '' });
  try {
    vehicles.interact(vehicles.states.car); scene.updateMatrixWorld(true);
    const turret = vehicles.models.car.getObjectByName('vehicle-turret')!;
    const origin = turret.getWorldPosition(new THREE.Vector3());
    const desired = new THREE.Vector3(1, .1, 0).normalize();
    vehicles.aim(origin.clone().addScaledVector(desired, 40));
    const shot = vehicles.fire()!;
    expect(shot.direction.dot(desired)).toBeCloseTo(1, 5);
    vehicles.damage('helicopter', 10000); vehicles.step(new Set(), .05);
    expect(scene.children.filter(o => o.userData.fpsEffect)).toHaveLength(1);
    expect(vehicles.hitKind(vehicles.models.car.children[0])).toBe('car');
  } finally { vehicles.dispose(); }
});

it('dismounts onto a low pavement at its actual feet height', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const scene = new THREE.Scene();
  const pavement = { minX: -100, maxX: 100, minZ: -100, maxZ: 100, maxY: .2 };
  const vehicles = createFpsVehicles(scene, [pavement], { car: '', helicopter: '' }, { exitFloor: () => .2 });
  try {
    vehicles.interact(vehicles.states.car);
    vehicles.states.car.yaw = Math.PI / 4;
    const exit = vehicles.interact(vehicles.states.car);
    expect(exit).toMatchObject({ entered: false, y: .2 });
    expect(vehicles.active).toBeNull();
  } finally { vehicles.dispose(); }
});

it('keeps the rendered hull and mounted camera pose together between shared snapshots', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  let now = 0; vi.spyOn(performance, 'now').mockImplementation(() => now);
  const scene = new THREE.Scene(), vehicles = createFpsVehicles(scene, [], { car: '', helicopter: '' });
  const car = createSharedVehicle('car', { x: 0, z: 0, yaw: 0 }); car.occupants[2] = 'passenger';
  const air = createSharedVehicle('helicopter', { x: 40, z: 0, yaw: 0 });
  try {
    vehicles.adoptShared([car, air], 'passenger');
    now = 100; vehicles.adoptShared([{ ...car, z: -2, speed: 20 }, air], 'passenger');
    now = 150; vehicles.sharedStep(.05);
    expect(vehicles.states.car.z).toBe(-2);
    expect(vehicles.viewMounted?.z).toBeCloseTo(-1);
    expect(vehicles.models.car.position.z).toBeCloseTo(vehicles.viewMounted!.z);
    expect(vehicles.canUseFirearm).toBe(true); expect(vehicles.canFire).toBe(false);
    vehicles.reset(); expect(vehicles.viewMounted).toBeNull();
  } finally { vehicles.dispose(); }
});

it('drives the Humvee steering wheel and speedometer from actual movement, and resets both', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const vehicles = createFpsVehicles(new THREE.Scene(), [], { car: '', helicopter: '' });
  try {
    vehicles.interact(vehicles.states.car);
    const wheel = vehicles.models.car.getObjectByName('humvee-steering-wheel')!;
    const needle = vehicles.models.car.getObjectByName('humvee-speed-needle')!;
    const parked = needle.rotation.z;
    for (let i = 0; i < 20; i++) vehicles.step(new Set(['w', 'd']), .05);
    expect(wheel.rotation.z).toBeLessThan(-.05);
    expect(needle.rotation.z).toBeLessThan(parked);
    vehicles.reset();
    expect(needle.rotation.z).toBeCloseTo(parked);
    expect(wheel.rotation.z).toBeCloseTo(0);
  } finally { vehicles.dispose(); }
});


it.each(['car', 'helicopter'] as const)('despawns the local %s wreck, clears collision and effects, and restores it on reset', kind => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const scene = new THREE.Scene(), vehicles = createFpsVehicles(scene, [], { car: '', helicopter: '' });
  try {
    vehicles.damage(kind, 10000);
    const before = vehicles.footObstacles().length;
    vehicles.step(new Set(), WORLD_VEHICLES.despawnSeconds - 1);
    expect(vehicles.models[kind].visible).toBe(true);
    vehicles.step(new Set(), 1);
    expect(vehicles.models[kind].visible).toBe(false);
    expect(vehicles.states[kind].despawned).toBe(true);
    expect(vehicles.footObstacles()).toHaveLength(before - 1);
    expect(vehicles.nearest(vehicles.states[kind])).toBeUndefined();
    vehicles.damage(kind === 'car' ? 'helicopter' : 'car', 10000);
    vehicles.animateEffects(WORLD_VEHICLES.despawnSeconds + 1);
    vehicles.animateEffects(3);
    const effects = scene.children.find(o => o.userData.fpsEffect)!;
    expect(effects.children.some(o => o.visible)).toBe(false);
    expect(vehicles.models.car.visible).toBe(false);
    expect(vehicles.models.helicopter.visible).toBe(false);
    vehicles.reset();
    expect(vehicles.models[kind].visible).toBe(true);
    expect(vehicles.states[kind].despawned).toBe(false);
    expect(vehicles.footObstacles()).toHaveLength(before);
  } finally { vehicles.dispose(); }
});

it('uses authoritative shared despawns and restores a replacement in the same slot', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const vehicles = createFpsVehicles(new THREE.Scene(), [], { car: '', helicopter: '' });
  try {
    const car = createSharedVehicle('car', { x: 0, z: 0, yaw: 0 });
    const air = createSharedVehicle('helicopter', { x: 40, z: 0, yaw: 0 });
    vehicles.adoptShared([{ ...car, health: 0 }, air], 'self');
    vehicles.sharedStep(WORLD_VEHICLES.despawnSeconds + 1);
    expect(vehicles.models.car.visible).toBe(true); // Only authority owns the shared timer.
    vehicles.adoptShared([{ ...car, health: 0, despawned: true }, air], 'self');
    expect(vehicles.models.car.visible).toBe(false);
    expect(vehicles.footObstacles()).toHaveLength(1);
    vehicles.adoptShared([car, air], 'self');
    expect(vehicles.models.car.visible).toBe(true);
    expect(vehicles.footObstacles()).toHaveLength(2);
  } finally { vehicles.dispose(); }
});

it('jolts the rendered hull on a crash, keeps physical coordinates stable, and settles/reset without drift', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  let reduced = false;
  const spawns = { car: { x: 0, z: 2.4, yaw: 0 }, helicopter: { x: 30, z: 0, yaw: 0 } };
  const vehicles = createFpsVehicles(new THREE.Scene(), [{ minX: -10, maxX: 10, minZ: -5, maxZ: 0 }], { car: '', helicopter: '' }, { spawns, reducedMotion: () => reduced });
  try {
    vehicles.interact(vehicles.states.car); vehicles.states.car.speed = 19.5;
    vehicles.step(new Set(['w']), .05);
    expect(vehicles.models.car.rotation.x).toBeLessThan(-.02);
    expect(vehicles.states.car.y).toBe(.13); expect(vehicles.states.car.yaw).toBe(0);
    expect(Math.abs(vehicles.impactView.camera.pitch)).toBeGreaterThan(.005);
    reduced = true; vehicles.step(new Set(), .01);
    expect(vehicles.models.car.rotation.x).toBe(0); expect(vehicles.models.car.position.y).toBe(.13);
    expect(vehicles.impactView.camera.pitch).toBe(0);
    reduced = false;
    for (let i = 0; i < 100; i++) vehicles.step(new Set(), .02);
    expect(vehicles.models.car.rotation.x).toBe(0); expect(vehicles.models.car.position.y).toBe(.13);
    vehicles.reset(); expect(vehicles.impactView.camera.pitch).toBe(0);
  } finally { vehicles.dispose(); }
});

it('shows shared collisions once at rendered contact for passengers, skipping initial/replacement/travel receipts', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  let now = 0; vi.spyOn(performance, 'now').mockImplementation(() => now);
  const vehicles = createFpsVehicles(new THREE.Scene(), [], { car: '', helicopter: '' });
  const car = createSharedVehicle('car', { x: 0, z: 3, yaw: 0 }); car.occupants[2] = 'passenger';
  car.impact = { serial: 5, speed: 20, x: 0, y: 0, z: 1 };
  try {
    vehicles.adoptShared([car], 'passenger'); vehicles.sharedStep(.05);
    expect(vehicles.impactView.body.pitch).toBe(0);
    now = 100;
    const crash = { ...car, z: 2.35, impact: { ...car.impact, serial: 6 } };
    vehicles.adoptShared([crash], 'passenger'); vehicles.sharedStep(.05);
    expect(vehicles.impactView.body.pitch).toBe(0);
    now = 200; vehicles.sharedStep(.05);
    expect(vehicles.impactView.body.pitch).toBeLessThan(-.02);
    for (let i = 0; i < 40; i++) { now += 50; vehicles.adoptShared([crash], 'passenger'); vehicles.sharedStep(.05); }
    expect(vehicles.impactView.body.pitch).toBe(0);
    now += 100;
    vehicles.adoptShared([{ ...crash, x: 100, impact: { ...car.impact, serial: 7 } }], 'passenger'); vehicles.sharedStep(.05);
    expect(vehicles.impactView.body.pitch).toBe(0);
    vehicles.reset(); vehicles.restoreTravel(crash, 2); vehicles.step(new Set(), .05);
    expect(vehicles.impactView.body.pitch).toBe(0);
  } finally { vehicles.dispose(); }
});

it('lets a moving Humvee occupant bail out, reports injury once and brakes the empty hull over time', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const vehicles = createFpsVehicles(new THREE.Scene(), [], { car: '', helicopter: '' });
  try {
    vehicles.interact(vehicles.states.car);
    vehicles.states.car.speed = 10;
    const exit = vehicles.interact(vehicles.states.car)!;
    expect(exit).toMatchObject({ entered: false, exitDamage: 24.5 });
    expect(vehicles.active).toBeNull();
    expect(vehicles.states.car.speed).toBe(10);
    expect(vehicles.interact(exit)).toBeNull();
    const before = { ...vehicles.states.car };
    vehicles.step(new Set(['w']), .05);
    expect(Math.hypot(vehicles.states.car.x - before.x, vehicles.states.car.z - before.z)).toBeGreaterThan(0);
    expect(vehicles.states.car.speed).toBeGreaterThan(0);
    expect(vehicles.states.car.speed).toBeLessThan(10);
    for (let i = 0; i < 20; i++) vehicles.step(new Set(), .05);
    expect(vehicles.states.car.speed).toBeLessThan(.01);
  } finally { vehicles.dispose(); }
});

it('keeps a moving Humvee occupant seated when every exit is blocked', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const obstacles: { minX: number; maxX: number; minZ: number; maxZ: number }[] = [];
  const vehicles = createFpsVehicles(new THREE.Scene(), obstacles, { car: '', helicopter: '' });
  try {
    vehicles.interact(vehicles.states.car);
    vehicles.states.car.speed = 10;
    obstacles.push({ minX: -100, maxX: 100, minZ: -100, maxZ: 100 });
    expect(vehicles.interact(vehicles.states.car)).toBeNull();
    expect(vehicles.active).toBe('car');
    expect(vehicles.states.car.speed).toBe(10);
  } finally { vehicles.dispose(); }
});

it('changes an expired vehicle wrap once while preserving the vehicle and damage presentation', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const vehicles = createFpsVehicles(new THREE.Scene(), [], { car: 'paint-jungle', helicopter: 'paint-jungle' });
  try {
    const model = vehicles.models.car;
    const paints = new Set<THREE.MeshStandardMaterial>();
    model.traverse(node => {
      if (node instanceof THREE.Mesh) for (const material of Array.isArray(node.material) ? node.material : [node.material]) if (material instanceof THREE.MeshStandardMaterial && material.name === 'Vehicle paint') paints.add(material);
    });
    const material = [...paints][0], previous = material.map!;
    const dispose = vi.spyOn(previous, 'dispose');
    vehicles.damage('car', 100); const health = vehicles.states.car.health;
    vehicles.setSkins({ car: 'paint-issued', helicopter: 'paint-issued' });
    expect(vehicles.models.car).toBe(model); expect(vehicles.states.car.health).toBe(health);
    expect(material.map).not.toBe(previous); expect(dispose).toHaveBeenCalled();
    const replacement = material.map;
    vehicles.setSkins({ car: 'paint-issued', helicopter: 'paint-issued' });
    expect(material.map).toBe(replacement);
  } finally { vehicles.dispose(); }
});

it('throws chained blasts at the wreck and another when it crashes, once each', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const vehicles = createFpsVehicles(new THREE.Scene(), [], { car: '', helicopter: '' });
  try {
    const air = vehicles.states.helicopter; air.y = 30; air.speed = 20;
    vehicles.damage('helicopter', 9999);
    const first = vehicles.takeHullBlasts();
    expect(first).toHaveLength(1); expect(first[0].size).toBe(1.5); expect(first[0].drift.length()).toBeCloseTo(20);
    expect(vehicles.states.helicopter.speed).toBe(20);
    const later: number[] = []; let burns = 0;
    for (let t = 0; t < 8; t += .05) { vehicles.step(new Set(), .05); later.push(...vehicles.takeHullBlasts().map(b => b.size)); burns += vehicles.takeHullBurns().length; }
    expect(burns).toBeGreaterThan(30); // the trail, puffed closer together while it moves
    expect(later).toHaveLength(3); // two cook-offs, one crash; the small bounce after it is no crash
    expect(vehicles.states.helicopter.y).toBeCloseTo(.13);
    expect(vehicles.states.helicopter.z).toBeLessThan(air.z - 20);
    expect(vehicles.models.helicopter.getObjectByName('main-rotor')!.visible).toBe(false);
    vehicles.reset();
    expect(vehicles.takeHullBlasts()).toHaveLength(0);
    expect(vehicles.models.helicopter.getObjectByName('main-rotor')!.visible).toBe(true);
    expect(vehicles.models.helicopter.rotation.z).toBe(0);
  } finally { vehicles.dispose(); }
});
it('sees the same blasts from shared authority, and none for a wreck that was already there', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const vehicles = createFpsVehicles(new THREE.Scene(), [], { car: '', helicopter: '' });
  try {
    const car = createSharedVehicle('car', { x: 0, z: 0, yaw: 0 }), air = createSharedVehicle('helicopter', { x: 40, z: 0, yaw: 0 });
    const old = { ...air, health: 0, impact: { serial: 4, speed: 20, x: 0, y: 1, z: 0 } };
    vehicles.adoptShared([car, old], 'self'); vehicles.sharedStep(.05);
    expect(vehicles.takeHullBlasts()).toHaveLength(0);
    vehicles.adoptShared([{ ...car, health: 0, speed: 12 }, old], 'self');
    expect(vehicles.takeHullBlasts().map(b => b.size)).toEqual([1.15]);
    vehicles.adoptShared([{ ...car, health: 0, impact: { serial: 1, speed: 12, x: 0, y: 0, z: 1 } }, old], 'self'); vehicles.sharedStep(.05);
    expect(vehicles.takeHullBlasts().length).toBeGreaterThan(0);
  } finally { vehicles.dispose(); }
});
it('skips cook-offs and tumble under reduced motion', () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  const vehicles = createFpsVehicles(new THREE.Scene(), [], { car: '', helicopter: '' }, { reducedMotion: () => true });
  try {
    vehicles.damage('car', 9999); expect(vehicles.takeHullBlasts()).toHaveLength(1);
    for (let t = 0; t < 1; t += .05) vehicles.step(new Set(), .05);
    expect(vehicles.takeHullBlasts()).toHaveLength(0);
  } finally { vehicles.dispose(); }
});

it("draws the driver's own car where their controls have taken it, and everybody else's behind the host", () => {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) });
  let now = 0; vi.spyOn(performance, 'now').mockImplementation(() => now);
  const W = { forward: 1, steer: 0, brake: false }, air = createSharedVehicle('helicopter', { x: 40, z: 0, yaw: 0 });
  const vehicles = createFpsVehicles(new THREE.Scene(), [], { car: '', helicopter: '' }, { bounds: { minX: -200, maxX: 200, minZ: -200, maxZ: 200 } as never });
  let car = createSharedVehicle('car', { x: 0, z: 0, yaw: 0 }); car.occupants[0] = 'driver';
  try {
    vehicles.adoptShared([car, air], 'driver', { elapsed: 5, delay: 0 }); now = 16; vehicles.sharedStep(.016, W); now = 40; vehicles.sharedStep(.024, W);
    expect(vehicles.viewMounted!.speed).toBeGreaterThan(.3); expect(vehicles.models.car.position.z).toBeLessThan(0); expect(vehicles.felt!.speed).toBe(vehicles.viewMounted!.speed);
    expect(vehicles.states.car.z).toBe(0); expect(vehicles.driveError).toBe(0);
    // Up to speed, then out from behind the wheel: the hull is drawn on from where it was.
    for (let i = 1; i <= 40; i++) { now = 40 + i * 50; car = { ...car, ...driveVehicle(car, 1, 0, false, .05, []).state }; vehicles.adoptShared([car, air], 'driver', { elapsed: 5 + i * .05, delay: 0 }); vehicles.sharedStep(.05, W); }
    expect(Math.abs(vehicles.viewMounted!.z - car.z)).toBeLessThan(1.2);
    const at = vehicles.models.car.position.z; car = { ...car, occupants: [null, 'driver', null, null] };
    now += 5; vehicles.adoptShared([car, air], 'driver', { elapsed: 7.05, delay: 0 }); vehicles.sharedStep(.005);
    expect(vehicles.driveError).toBeNull(); expect(Math.abs(vehicles.models.car.position.z - at)).toBeLessThan(.3);
    // A wreck is the host's.
    car = { ...car, occupants: ['driver', null, null, null], health: 0 }; now += 50; vehicles.adoptShared([car, air], 'driver'); vehicles.sharedStep(.05, W); expect(vehicles.driveError).toBeNull();
  } finally { vehicles.dispose(); }
});
