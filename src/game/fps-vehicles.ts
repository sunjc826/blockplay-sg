import { takeAllSteps } from './district-standby';
import { animateDragonBoat } from './dragon-boat-model';
import type { WaterBoat } from './boat-wake';
import { namedObject } from './named-object';
import { isDragonBoat } from './marina-water';
import { createVehicleImpactMotion, createEmptyImpactPose } from './vehicle-impact';
import { WORLD_VEHICLES } from './world-vehicles';
import { createCarSuspension, CAR_WHEELS } from './vehicle-suspension';
import { createVehiclePresentation } from './vehicle-presentation';
import { createDrivePrediction, createHostClock, type DriveControls } from './vehicle-prediction';
import { createVehicleLean } from './vehicle-lean';
import { verticalVehicleObstacles } from './vertical-vehicle-obstacles';
import { getWalkSurfaces, getTraversalObstacles } from './vertical-routes';
import { VEHICLE_SEATS, seatOf, gunnerId, vehicleGunRay, type SharedVehicle } from './vehicle-seats';
import * as THREE from 'three';
import { besideHull } from './vehicle-hull';
import { createShotPacer } from './vehicle-shot-pacer';
import { createGunKick, swingGun } from './vehicle-gun';
import { RUN_OVER, damageVehicle, fireVehicleWeapon, VEHICLE_COMBAT, vehicleCollisionDamage, vehicleDamageStage, vehicleExitDamage } from './vehicle-combat';
import { createVehicleEffects, vehicleDamageVisual } from './vehicle-effects';
import { createWreckMotion, type HullBlast, type HullBurn } from './vehicle-wreck-motion';
import { disposeModel } from './armory-visuals';
import { buildVehicleModel, vehiclePaint } from './vehicle-models';
import { updateHumveeInstruments } from './humvee-cabin';
import { updateHelicopterDashboard } from './helicopter-dashboard';
import { VEHICLE_KINDS, hullSize, vehicleName, paddleVehicle, createVehicle, vehicleSpeed, stopVehicle, driveVehicle, flyVehicle, stepVehicleWreck, wreckAtRest, vehicleBounds, vehicleExit, VEHICLE_SPAWNS, type FlightObstacle, type VehicleKind, type VehicleSpawns, type VehicleSpawn, type MotorVehicleKind, type VehicleState, type VehicleWorldBounds, type VehicleExitFloor } from './vehicle-rules';
import { MARINA_BOUNDS, type Obstacle } from './marina-collision';
import { sceneFlightObstacles } from './flight-obstacles';

/** The vehicles' models one at a time, to hand to `createFpsVehicles`: together they are a visible pause. */
export function* vehicleModelSteps(skins: Record<MotorVehicleKind, string>) {
  const models = {} as Record<VehicleKind, ReturnType<typeof buildVehicleModel>>;
  for (const kind of VEHICLE_KINDS) { models[kind] = buildVehicleModel(kind, isDragonBoat(kind) ? undefined : skins[kind]); yield 'vehicle'; }
  return models;
}
export function createFpsVehicles(scene: THREE.Scene, obstacles: Obstacle[], skins: Record<MotorVehicleKind, string>, options: { models?: Record<VehicleKind, ReturnType<typeof buildVehicleModel>>; enabled?: boolean; spawns?: VehicleSpawns; bounds?: VehicleWorldBounds; deriveFlightObstacles?: boolean; exitFloor?: VehicleExitFloor; reducedMotion?: () => boolean } = {}) {
  const spawns: VehicleSpawns = options.spawns ?? { car: VEHICLE_SPAWNS.car, helicopter: VEHICLE_SPAWNS.helicopter };
  const keyed = <T>(make: (kind: VehicleKind) => T) => Object.fromEntries(VEHICLE_KINDS.map(kind=>[kind,make(kind)])) as Record<VehicleKind,T>;
  const freshState = (kind: VehicleKind): VehicleState => ({ ...createVehicle(kind,spawns[kind]), despawned: options.enabled === false || !spawns[kind] });
  const bounds: VehicleWorldBounds = options.bounds ?? MARINA_BOUNDS;
  const drivingObstacles = verticalVehicleObstacles({ bounds, surfaces: getWalkSurfaces(scene), traversalObstacles: getTraversalObstacles(scene) });
  const sceneObstacles = options.deriveFlightObstacles ? sceneFlightObstacles(scene) : null;
  // Vehicles are the simulation's own bodies, hit by its rules; none of this group is cover (see scene-cover).
  // That holds for the dragon boats and the helipad too, which carry no `vehicleKind` of their own.
  const root = new THREE.Group(); root.userData.coverApart = true; scene.add(root);
  const states = keyed(freshState);
  const waterBoats: WaterBoat[] = VEHICLE_KINDS.filter(isDragonBoat).filter(kind=>spawns[kind]).map(id=>({
    id, x: 0, z: 0, yaw: 0, speed: 0, active: false, revision: 0, wakeBlend: 0,
  }));
  if (waterBoats.length) scene.userData.waterBoats = waterBoats;
  for(const v of Object.values(states))if(!isDragonBoat(v.kind))v.y=(bounds.groundHeight?.(v.x,v.z)??0)+.13;
  const currentSkins = { ...skins };
  const models = options.models ?? takeAllSteps(vehicleModelSteps(skins));
  root.add(...Object.values(models));
  const effects = createVehicleEffects(scene);
  const damageVisuals = keyed(kind=>vehicleDamageVisual(models[kind]));
  const destruction: { kind: VehicleKind; point: THREE.Vector3; occupied: boolean }[] = [];
  const wreckTime = keyed(()=>0);
  const wrecks = { car: createWreckMotion('car', options.reducedMotion), helicopter: createWreckMotion('helicopter', options.reducedMotion) };
  const hullBlasts: HullBlast[] = [], hullBurns: HullBurn[] = [];
  let rotorSpinning = false;
  function ignite(kind: VehicleKind, v: VehicleState) {
    if (isDragonBoat(kind)) return;
    hullBlasts.push(...wrecks[kind as MotorVehicleKind].ignite(v, kind === 'helicopter' && rotorSpinning ? 34 : 0));
  }
  const kicks = { car: createGunKick('car'), helicopter: createGunKick('helicopter') };
  /** The gun this player holds, swung here as the host will swing it, and what it is being swung to. */
  let held: { gunYaw: number; gunPitch: number } | null = null, mark: { x: number; y: number; z: number } | null = null, insideHull = false;
  const impacts = keyed(()=>createVehicleImpactMotion());
  const lean = { car: createVehicleLean('car'), helicopter: createVehicleLean('helicopter') };
  const suspension = createCarSuspension();
  function damage(kind: VehicleKind, amount: number) {
    if (states[kind].despawned) return;
    if (damageVehicle(states[kind], amount)) {
      const v = states[kind], point = new THREE.Vector3(v.x, v.y + 1.3, v.z);
      destruction.push({ kind, point, occupied: active === kind }); ignite(kind, v);
      if (active === kind) active = null;
      notice = `${vehicleName(kind)} destroyed`; noticeTime = 4;
    }
    sync(0);
  }
  function hitKind(object: THREE.Object3D): VehicleKind | undefined {
    for (let o: THREE.Object3D | null = object; o; o = o.parent) {
      for(const kind of VEHICLE_KINDS) if(o===models[kind]) return kind;
    }
  }
  function aim(point: THREE.Vector3) {
    if (!active || isDragonBoat(active)) return;
    if (shared) { mark = { x: point.x, y: point.y, z: point.z }; return; }
    const model = models[active], turret = model.getObjectByName('vehicle-turret')!;
    const local = model.worldToLocal(point.clone()).sub(turret.position).normalize();
    const elevation = THREE.MathUtils.clamp(Math.asin(local.y), active === 'car' ? -.26 : -1.05, .65);
    const heading = Math.atan2(-local.x, -local.z);
    turret.rotation.set(elevation, heading, 0, 'YXZ'); model.updateMatrixWorld(true);
  }
  function fire() {
    if (!active || !canFire() || !fireVehicleWeapon(states[active])) return null;
    const kind = active, muzzle = models[kind].getObjectByName('vehicle-muzzle')!;
    const origin = muzzle.getWorldPosition(new THREE.Vector3());
    const direction = new THREE.Vector3(0, 0, -1).transformDirection(muzzle.matrixWorld);
    kicks[kind as MotorVehicleKind].shot(models[kind].getObjectByName('vehicle-turret')!.rotation.y);
    return { kind, origin, base: muzzle.parent!.getWorldPosition(new THREE.Vector3()), direction, ...VEHICLE_COMBAT[kind] };
  }
  let active: VehicleKind | null = null, notice = '', noticeTime = 0;
  let shared: SharedVehicle[] | null = null, selfId = '', localSeat = 0;
  const sharedShots = keyed(()=>0), pacers = keyed(kind=>createShotPacer(VEHICLE_COMBAT[kind].interval));
  const presentation = keyed(()=>createVehiclePresentation());
  const visual = keyed(kind=>({...states[kind]}));
  /** The car this player drives, moved by their own controls at once and put right by the host's answers. */
  let wallsNear: Obstacle[] = [];
  const driving = createDrivePrediction((v, input, dt) => ({ ...v, ...driveVehicle(v, input?.forward ?? 0, input?.steer ?? 0, input?.brake ?? true, dt, wallsNear, bounds).state })), hostClock = createHostClock();
  const atWheel = () => { const at = shared && seatOf(shared, selfId); return !!at && at.seat === 0 && at.vehicle.kind === 'car' && at.vehicle.health > 0 && !at.vehicle.despawned; };
  /** Where a shared hull is drawn now. */
  function present(kind: VehicleKind, now: number) {
    const v = Object.assign(visual[kind], presentation[kind].sample(now) ?? states[kind]);
    if (kind === 'car') driving.place(v as SharedVehicle, now);
  }
  /** Drives the player's own car on to `now`, or leaves it to the host's word when somebody else has the wheel. */
  function driveOwn(input: DriveControls | undefined, now: number) {
    if (!atWheel()) { if (driving.active) { driving.release(); driving.rebase((presentation.car.sample(now) ?? states.car) as SharedVehicle); } return; }
    // Further than it can go in the time that may have to be driven over again.
    const reach = 25, v = visual.car, near = (o: Obstacle) => o.minX < v.x + reach && o.maxX > v.x - reach && o.minZ < v.z + reach && o.maxZ > v.z - reach;
    wallsNear = [...footObstacles('car').filter(near), ...drivingObstacles.filter(near)];
    driving.advance(input, now);
  }
  let lastSnapshot: SharedVehicle[] | null = null;
  const seat = () => shared ? seatOf(shared, selfId)?.seat ?? null : active ? localSeat : null;
  const canFire = () => !!active && !isDragonBoat(active) && (shared ? gunnerId(shared.find(v => v.kind === active)!) === selfId : localSeat < 2);
  const pad = new THREE.Mesh(new THREE.RingGeometry(5.7, 5.88, 48), new THREE.MeshBasicMaterial({ color: '#d1cfaa', side: THREE.DoubleSide }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(spawns.helicopter.x, .145, spawns.helicopter.z); root.add(pad);
  const paint = new THREE.MeshBasicMaterial({ color: '#d1cfaa' });
  for (const [x, z, w, d] of [[-1, 0, .28, 2.6], [1, 0, .28, 2.6], [0, 0, 2, .28]]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w, .012, d), paint); stripe.position.set(pad.position.x + x, .145, pad.position.z + z); root.add(stripe);
  }
  const labels: Record<VehicleKind, THREE.Sprite> = {} as Record<VehicleKind, THREE.Sprite>;
  for (const kind of VEHICLE_KINDS) {
    if(!spawns[kind]) continue;
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 96;
    const ctx = canvas.getContext('2d')!; ctx.fillStyle = '#15231fdd'; ctx.fillRect(0, 0, 512, 96); ctx.fillStyle = '#ebdfb4'; ctx.font = 'bold 32px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`${vehicleName(kind).toUpperCase()} · ${isDragonBoat(kind) ? 'PADDLE' : kind === 'car' ? 'DRIVE' : 'PILOT'}`, 256, 61);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false })); sprite.scale.set(4.5, .85, 1); labels[kind] = sprite; root.add(sprite);
    // Floating labels are UI, not cover. Sprite raycasts also require a camera,
    // which target-to-player counter-fire rays intentionally do not have.
    sprite.raycast = () => {};
  }
  function footObstacles(except?: VehicleKind) {
    return [...obstacles, ...VEHICLE_KINDS.filter(kind => kind !== except && !states[kind].despawned && states[kind].y < (bounds.groundHeight?.(states[kind].x,states[kind].z)??0)+2).map(kind => vehicleBounds(states[kind]))];
  }
  function airObstacles(includeCar = true): FlightObstacle[] {
    return [
      ...obstacles.map(o => ({ ...o, minY: o.minY??0, maxY: o.maxY ?? 2.5 })),
      ...getTraversalObstacles(scene),
      ...(sceneObstacles ?? [
      { minX: -56, maxX: -24, minZ: 69, maxZ: 83, minY: 4.8, maxY: 6.9 },
      { minX: 140, maxX: 163, minZ: -108, maxZ: 78, minY: 108, maxY: 114 },
      { minX: 21, maxX: 90, minZ: -103, maxZ: -93, minY: 0, maxY: 6.5 },
      { minX: 229, maxX: 286, minZ: -281, maxZ: -253, minY: 0, maxY: 67 },
      ]),
      ...(includeCar && !states.car.despawned ? [{ ...vehicleBounds(states.car), minY: states.car.y, maxY: states.car.y+2.7 }] : []),
    ];
  }
  function nearest(player: { x: number; z: number }) {
    const kinds = VEHICLE_KINDS.filter(kind => (!isDragonBoat(kind) || (()=>{const exit=vehicleExit(states[kind],footObstacles(kind),bounds,options.exitFloor);return exit && Math.hypot(player.x-exit.x,player.z-exit.z)<2;})()) && !states[kind].despawned && states[kind].health > 0 && states[kind].y < (bounds.groundHeight?.(states[kind].x,states[kind].z)??0)+.4 && vehicleSpeed(states[kind]) <= 2 && (!shared || shared.find(v => v.kind === kind)?.occupants.includes(null)));
    return kinds.sort((a, b) => distance(player, a) - distance(player, b)).find(kind => distance(player, kind) <= (kind === 'car' ? 4.5 : 6));
  }
  function distance(player: { x: number; z: number }, kind: VehicleKind) { return states[kind].despawned ? Infinity : Math.hypot(player.x - states[kind].x, player.z - states[kind].z); }
  function interact(player: { x: number; z: number }) {
    if (active) {
      const point = vehicleExit(states[active], footObstacles(active), bounds, options.exitFloor);
      if (!point) { notice = isDragonBoat(active) ? 'Slow to a stop beside a landing to disembark.' : active === 'helicopter' ? 'Land on clear ground and slow down to exit.' : 'Leave clear ground beside the car to exit.'; noticeTime = 3; return null; }
      const exitDamage = vehicleExitDamage(states[active]);
      if (active === 'helicopter') stopVehicle(states[active]);
      active = null; notice = ''; return { ...point, entered: false, yaw: 0, exitDamage };
    }
    const kind = nearest(player);
    if (!kind) { notice = 'Approach a parked vehicle or a boat landing to board.'; noticeTime = 3; return null; }
    active = kind; localSeat = 0; notice = ''; return { x: states[kind].x, y: states[kind].y-.13, z: states[kind].z, entered: true, yaw: states[kind].yaw, exitDamage: 0 };
  }
  const gunWay = new THREE.Vector3(), hullTurn = new THREE.Quaternion();
  /** The way the gun points in the world, whoever is swinging it. */
  function gunPointing(kind: VehicleKind) { const gun = kind === active && held ? held : visual[kind] as SharedVehicle; return gunWay.set(-Math.sin(gun.gunYaw) * Math.cos(gun.gunPitch), Math.sin(gun.gunPitch), -Math.cos(gun.gunYaw) * Math.cos(gun.gunPitch)); }
  /** Points the gun where its rounds go, however the hull under it leans, and puts it back on its mount by its last round. */
  function poseGun(kind: VehicleKind, model: THREE.Object3D, v: VehicleState, kick: { back: number; climb: number }) {
    const turret = namedObject(model, 'vehicle-turret')!; turret.userData.rest ??= turret.position.clone();
    if (shared) { const way = gunPointing(kind).applyQuaternion(hullTurn.copy(model.quaternion).invert()); turret.rotation.set(Math.asin(Math.max(-1, Math.min(1, way.y))), Math.atan2(-way.x, -way.z), 0, 'YXZ'); }
    turret.position.copy(turret.userData.rest as THREE.Vector3); if (v.health <= 0 || !kick.back) return;
    const { x: pitch, y: heading } = turret.rotation, flat = Math.cos(pitch) * kick.back;
    turret.position.x += Math.sin(heading) * flat; turret.position.y -= Math.sin(pitch) * kick.back; turret.position.z += Math.cos(heading) * flat;
    if (shared) turret.rotation.x += kick.climb;
  }
  function sync(dt: number) {
    for (const kind of VEHICLE_KINDS) {
      const v = shared ? visual[kind] : states[kind], model = models[kind], previousYaw = model.rotation.y; model.position.set(v.x, v.y, v.z); model.rotation.y = v.yaw;
      if (v.health > 0 && !states[kind].despawned) impacts[kind].accept(v.impact, v.yaw);
      else impacts[kind].reset(v.impact?.serial ?? 0);
      impacts[kind].advance(dt);
      const jolt = impacts[kind].sample(options.reducedMotion?.()).body;
      const wreck = isDragonBoat(kind) ? null : wrecks[kind as MotorVehicleKind].pose;
      model.position.y += jolt.heave + (wreck?.lift ?? 0);
      model.visible = !states[kind].despawned;
      if(labels[kind]) {labels[kind].position.set(v.x, v.y + (isDragonBoat(kind) ? 2.5 : kind === 'car' ? 3.3 : 4.4), v.z); labels[kind].visible = !states[kind].despawned && active !== kind && v.health > 0;}
      damageVisuals[kind](vehicleDamageStage(states[kind]));
      const kick = isDragonBoat(kind) ? null : kicks[kind as MotorVehicleKind].sample(options.reducedMotion?.());
      // Seen from inside, the hull keeps still under fire: the view shakes instead, which leaves the aim alone.
      const rock = kick && v.health > 0 && !(insideHull && active === kind) ? kick : null;
      if(isDragonBoat(kind)) {
        const source = waterBoats.find(boat=>boat.id===kind);
        if (source) Object.assign(source,{x:v.x,z:v.z,yaw:v.yaw,speed:v.speed,active:v.health>0&&!states[kind].despawned});
        animateDragonBoat(model,v.health>0?v.speed:0,dt,options.reducedMotion?.(),source?.wakeBlend??0);
      }
      else if (kind === 'car') {
        const still=v.health<=0||!!options.reducedMotion?.(), ride=suspension.advance(v,bounds.groundHeight??(()=>0),dt,still);lean.car.advance(v,dt,still);
        model.position.y += ride.heave;
        model.rotation.set(ride.pitch + lean.car.pitch + jolt.pitch + (rock?.pitch ?? 0) + (wreck?.pitch ?? 0),v.yaw,ride.roll + lean.car.roll + jolt.roll + (rock?.roll ?? 0) + (wreck?.roll ?? 0),'YXZ');
        model.traverse(o => {
          if (o.name !== 'vehicle-wheel') return;
          o.rotation.x -= v.speed * dt / .51;
          // Each wheel reaches for its own ground; a wreck's stay where the model has them.
          o.userData.rest ??= o.position.y;
          const corner = CAR_WHEELS.findIndex(([x, z]) => Math.sign(x) === Math.sign(o.position.x) && Math.sign(z) === Math.sign(o.position.z));
          o.position.y = o.userData.rest + (v.health > 0 && corner >= 0 ? ride.wheels[corner] : 0);
        });
        updateHumveeInstruments(model, v.speed, dt > 0 ? Math.atan2(Math.sin(v.yaw - previousYaw), Math.cos(v.yaw - previousYaw)) / dt : 0, dt);
      }
      else {
        lean.helicopter.advance(v, dt, v.health <= 0 || !!options.reducedMotion?.());
        model.rotation.set(lean.helicopter.pitch + jolt.pitch + (wreck?.pitch ?? 0), v.yaw, lean.helicopter.roll + jolt.roll + (wreck?.roll ?? 0), 'YXZ');
        updateHelicopterDashboard(model, states.helicopter);
        const rotor = namedObject(model, 'main-rotor')!, tail = namedObject(model, 'tail-rotor')!;
        rotorSpinning = active === kind || !!shared?.find(v => v.kind === kind)?.occupants[0];
        if (rotorSpinning) { rotor.rotation.y += dt * 34; tail.rotation.x += dt * 51; }
        else if (wreck?.rotorRate) { rotor.rotation.y += dt * wreck.rotorRate; tail.rotation.x += dt * wreck.rotorRate * 1.5; }
        rotor.visible = tail.visible = !wreck?.rotorLost;
      }
      if (kick) poseGun(kind, model, v, kick);
    }
  }
  function advanceWrecks(dt: number) {
    for (const kind of VEHICLE_KINDS) {
      const v = states[kind];
      wreckTime[kind] = v.health <= 0 ? wreckTime[kind] + dt : 0;
      if (v.health <= 0 && wreckTime[kind] >= WORLD_VEHICLES.despawnSeconds) v.despawned = true;
      if (v.despawned) continue;
      if (v.health <= 0 && !isDragonBoat(kind) && !wreckAtRest(v, bounds)) {
        // A wreck coasts into the same walls it drove among and falls onto the highest support beneath it, never through a roof.
        const solid = kind === 'car' ? vehicleSpeed(v) > .01 ? [...footObstacles('car'), ...drivingObstacles] : airObstacles(false) : airObstacles();
        states[kind] = stepVehicleWreck(v, dt, solid, bounds).state;
      }
    }
  }
  function animateWrecks(dt: number) {
    for (const kind of ['car', 'helicopter'] as const) {
      hullBlasts.push(...wrecks[kind].advance(states[kind], dt));
      const burn = wrecks[kind].burn(states[kind], dt); if (burn) hullBurns.push(burn);
    }
    if (hullBlasts.length > 12) hullBlasts.splice(0, hullBlasts.length - 12);
    if (hullBurns.length > 12) hullBurns.splice(0, hullBurns.length - 12);
  }
  function step(keys: ReadonlySet<string>, dt: number) {
    noticeTime = Math.max(0, noticeTime - dt); if (!noticeTime) notice = '';
    for (const kind of VEHICLE_KINDS) {
      states[kind].weaponCooldown = Math.max(0, states[kind].weaponCooldown - dt);
    }
    kicks.car.advance(dt); kicks.helicopter.advance(dt);
    advanceWrecks(dt); animateWrecks(dt);
    effects.step(dt, Object.values(states));
    // An abandoned Humvee brakes over time instead of freezing at the exit point.
    if ((active !== 'car' || localSeat !== 0) && !states.car.despawned && states.car.health > 0 && vehicleSpeed(states.car) > .001) {
      const result = driveVehicle(states.car, 0, 0, true, dt, [...footObstacles('car'), ...drivingObstacles], bounds);
      states.car = result.state;
      const collisionDamage = vehicleCollisionDamage(result.impactSpeed);
      if (collisionDamage > 0) damage('car', collisionDamage);
    }
    for(const kind of VEHICLE_KINDS) if(isDragonBoat(kind) && !states[kind].despawned && (active!==kind || localSeat!==0)) states[kind]=paddleVehicle(states[kind],0,0,false,dt,0,Object.values(states).filter(v=>v.kind!==kind&&!v.despawned).map(vehicleBounds)).state;
    if (!active || localSeat !== 0) { sync(dt); return 0; }
    const forward = Number(keys.has('w') || keys.has('arrowup')) - Number(keys.has('s') || keys.has('arrowdown'));
    const steer = Number(keys.has('d') || keys.has('arrowright')) - Number(keys.has('a') || keys.has('arrowleft'));
    const kind = active, beforeYaw = states[kind].yaw;
    const result = isDragonBoat(active) ? paddleVehicle(states[active],forward,steer,keys.has(' '),dt,0,Object.values(states).filter(v=>v.kind!==active&&!v.despawned).map(vehicleBounds)) : active === 'car' ? driveVehicle(states.car, forward, steer, keys.has(' '), dt, [...footObstacles('car'), ...drivingObstacles], bounds) : flyVehicle(states.helicopter, forward, steer, Number(keys.has(' ')) - Number(keys.has('c') || keys.has('control')), keys.has('shift'), dt, airObstacles(), bounds);
    states[active] = result.state;
    if (result.blocked) { notice = isDragonBoat(active) ? 'Water route blocked · reverse or steer clear' : active === 'car' ? 'Route blocked · reverse or steer clear' : 'Airframe clearance · move away from the obstacle'; noticeTime = .5; }
    const collisionDamage = vehicleCollisionDamage(result.impactSpeed);
    if (collisionDamage > 0) damage(kind, collisionDamage);
    sync(dt); return states[kind].yaw - beforeYaw;
  }
  sync(0);
  return {
    /** Where somebody on foot gets to this frame when a car has been driven onto them: off to a side with room. Null when none has. */
    pushedAside(at: { x: number; z: number }, feet: number, dt: number, room: (x: number, z: number) => boolean) {
      const v = states.car; if (v.despawned || Math.abs(feet - v.y) > 1.6) return null;
      const place = besideHull(v, hullSize('car'), at).find(p => room(p.x, p.z)); if (!place) return null;
      const d = Math.hypot(place.x - at.x, place.z - at.z), share = d > 0 ? Math.min(1, Math.max(RUN_OVER.aside, vehicleSpeed(v)) * dt / d) : 1;
      return { x: at.x + (place.x - at.x) * share, z: at.z + (place.z - at.z) * share };
    },
    root, models, states, footObstacles, interact, step, damage, hitKind, aim, fire, nearest, drivingObstacles,
    /** Stands an unoccupied hull, whole and rearmed, at a parking place. */
    station(kind: MotorVehicleKind, spawn: VehicleSpawn) {
      if (active === kind) return;
      states[kind] = { ...createVehicle(kind, spawn), y: (bounds.groundHeight?.(spawn.x, spawn.z) ?? 0) + .13 };
      if (kind === 'car') driving.reset(); impacts[kind].reset(); lean[kind].reset(); wrecks[kind].reset(); wreckTime[kind] = 0; kicks[kind].reset(); sync(0);
    },
    setSkins(next: Record<MotorVehicleKind, string>) {
      for (const kind of ['car', 'helicopter'] as const) {
        if (next[kind] === currentSkins[kind]) continue;
        const fresh = vehiclePaint(next[kind]), updated = new Set<THREE.MeshStandardMaterial>();
        models[kind].traverse(node => {
          if (!(node instanceof THREE.Mesh)) return;
          for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
            if (!(material instanceof THREE.MeshStandardMaterial) || material.name !== 'Vehicle paint' || updated.has(material)) continue;
            updated.add(material); material.map?.dispose(); material.map = fresh.map; material.needsUpdate = true;
          }
        });
        fresh.dispose(); currentSkins[kind] = next[kind];
      }
    },
    flightObstacles: () => airObstacles(false),
    restoreTravel(state: VehicleState, seatIndex: number) {
      states[state.kind] = structuredClone(state); impacts[state.kind].reset(state.impact?.serial ?? 0); active = state.kind; localSeat = seatIndex; sync(0);
    },
    omit(kinds: readonly VehicleKind[]) { for (const kind of kinds) states[kind].despawned = true; sync(0); },
    get seat() { return seat(); },
    get canFire() { return canFire(); },
    /** Whether the player is looking out from inside. */
    set inside(inside: boolean) { insideHull = inside; },
    /** The line the gun being ridden behind points along, from its mount; its kick is not in it. */
    gunLine() {
      const kind = active!, turret = namedObject(models[kind], 'vehicle-turret')!;
      return { origin: turret.getWorldPosition(new THREE.Vector3()), direction: shared ? gunPointing(kind).clone() : new THREE.Vector3(0, 0, -1).transformDirection(turret.matrixWorld) };
    },
    /** The end of a gun's barrel as it is drawn. */
    muzzle(kind: VehicleKind) { return namedObject(models[kind], 'vehicle-muzzle')!; },
    turret(kind: VehicleKind) { return namedObject(models[kind], 'vehicle-turret')!; },
    get canUseFirearm() { return active !== null && (seat() ?? 0) >= 2; },
    get viewStates() { return shared ? Object.values(visual) : Object.values(states); },
    get impactView() { return active ? impacts[active].sample(options.reducedMotion?.()) : createEmptyImpactPose(); },
    get viewMounted() { return active ? shared ? visual[active] : states[active] : null; },
    switchSeat() { if (active && !shared) { localSeat = (localSeat + 1) % 4; stopVehicle(states[active]); } },
    setNotice(message: string) { notice = message; noticeTime = 3; },
    /** `time`: the host's clock as these were true, and how long this player's controls take to show in them. */
    adoptShared(next: SharedVehicle[], id: string, time?: { elapsed: number; delay: number }) {
      const first = shared === null, fresh = next !== lastSnapshot, at = performance.now() / 1000; shared = next; selfId = id; lastSnapshot = next;
      const shots: { kind: VehicleKind; origin: THREE.Vector3; end: THREE.Vector3 }[] = [];
      for (const kind of VEHICLE_KINDS) if (!next.some(v => v.kind === kind)) states[kind].despawned = true;
      for (const v of next) {
        if (first || states[v.kind].despawned || v.health > 0 && states[v.kind].health <= 0 ||
          Math.hypot(v.x - states[v.kind].x, v.y - states[v.kind].y, v.z - states[v.kind].z) > 30)
          { impacts[v.kind].reset(v.impact?.serial ?? 0); if (v.kind === 'car') driving.reset(); }
        if (first && !isDragonBoat(v.kind)) wrecks[v.kind as MotorVehicleKind].baseline(v);
        if (!first && states[v.kind].health > 0 && v.health <= 0) ignite(v.kind, v);
        if (first || v.health <= 0) pacers[v.kind].reset(); else if (v.shotEnd) pacers[v.kind].add(v.shots - sharedShots[v.kind]);
        if (v.shotEnd && pacers[v.kind].due(at)) {
          kicks[v.kind as MotorVehicleKind].shot(v.gunYaw - v.yaw); const ray = vehicleGunRay({ ...v });
          shots.push({ kind: v.kind, origin: new THREE.Vector3(ray.origin.x, ray.origin.y, ray.origin.z), end: new THREE.Vector3(v.shotEnd.x, v.shotEnd.y, v.shotEnd.z) });
        }
        sharedShots[v.kind] = v.shots; Object.assign(states[v.kind], v);
        if (fresh) { presentation[v.kind].accept(v, at); if (v.kind === 'car' && atWheel()) driving.accept(v, time ? hostClock.at(time.elapsed, at) - time.delay : at); }
        present(v.kind, at);
      }
      active = seatOf(next, id)?.vehicle.kind ?? null; sync(0); return shots;
    },
    /** `input`: what the player asks of the car they drive; none while their controls are not being taken. */
    sharedStep(dt: number, input?: DriveControls) {
      const now = performance.now() / 1000;
      noticeTime = Math.max(0, noticeTime - dt); if (!noticeTime) notice = '';
      kicks.car.advance(dt); kicks.helicopter.advance(dt);
      driveOwn(input, now); for (const kind of VEHICLE_KINDS) present(kind, now);
      if (active && !isDragonBoat(active) && canFire()) {
        const v = visual[active] as SharedVehicle; held ??= { gunYaw: v.gunYaw, gunPitch: v.gunPitch };
        if (mark) { const gun = { ...v, ...held }; swingGun(gun, mark, dt); held = { gunYaw: gun.gunYaw, gunPitch: gun.gunPitch }; }
      } else held = mark = null;
      animateWrecks(dt); effects.step(dt, Object.values(states)); sync(dt);
    },
    animateEffects(dt: number) { advanceWrecks(dt); animateWrecks(dt); effects.step(dt, Object.values(states)); sync(0); },
    takeDestructions() { return destruction.splice(0); },
    /** Explosions for the combat renderer: the hull going up, its cook-offs and any hard crash. */
    takeHullBlasts() { return hullBlasts.splice(0); },
    takeHullBurns() { return hullBurns.splice(0); },
    /** True while someone is flying the helicopter: its rotor is turning, and moving the air. */
    get rotorTurning() { return rotorSpinning && states.helicopter.health > 0 && !states.helicopter.despawned; },
    get active() { return active; },
    get mounted() { return active ? states[active] : null; },
    /** The hull as its rider feels it: what the driver's own controls have already done to it, else the host's word. */
    get felt() { return active ? driving.active ? visual[active] : states[active] : null; },
    /** Every motor vehicle in one piece, as it is drawn, with whether somebody has its controls. */
    traffic() {
      return (['car', 'helicopter'] as const).filter(kind => !states[kind].despawned && states[kind].health > 0).map(kind => ({ kind, v: shared ? visual[kind] : states[kind], mine: active === kind,
        crewed: shared ? !!shared.find(v => v.kind === kind)?.occupants[0] : active === kind }));
    },
    /** How far the car this player drives is drawn from where it is reckoned to be, in metres; null when they drive none. */
    get driveError() { return driving.active ? driving.error : null; },
    hud(player: { x: number; z: number }, names: Record<string, string> = {}) {
      const near = nearest(player);
      const viewed = active ?? near;
      const nearLabel = near && isDragonBoat(near) ? `Board ${vehicleName(near)}` : near && shared?.find(v => v.kind === near)?.occupants[0] ? `Board ${vehicleName(near)}` : near === 'car' ? 'Drive Utility 01' : 'Pilot Falcon 01';
      return { vehicleSeat: seat(), vehicleCanFire: canFire(), vehicleSeats: active ? VEHICLE_SEATS.map((label, index) => { const occupant = shared?.find(v => v.kind === active)?.occupants[index] ?? (!shared && index === localSeat ? 'you' : null); return { label: isDragonBoat(active!) ? index===0?'Steerer':`Paddler ${index}` : active === 'helicopter' && index === 0 ? 'Pilot' : label, name: occupant ? names[occupant] ?? 'You' : 'Empty', occupied: occupant !== null, self: occupant === selfId || occupant === 'you' }; }) : [], vehicleHealth: viewed ? states[viewed].health : 0, vehicleMaxHealth: viewed ? VEHICLE_COMBAT[viewed].health : 0, vehicleAmmo: viewed ? states[viewed].ammo : 0, vehicleAmmoMax: viewed ? VEHICLE_COMBAT[viewed].ammo : 0, vehicleWeapon: viewed ? VEHICLE_COMBAT[viewed].name : '', vehicleDamage: viewed ? vehicleDamageStage(states[viewed]) : 'intact', vehicle: active || 'on-foot' as const, vehicleHeading: active ? states[active].yaw : 0, vehicleClimb: active ? states[active].climb : 0, vehiclePitch: active === 'helicopter' ? models.helicopter.rotation.x : 0, vehicleSpeed: active ? vehicleSpeed(states[active]) * 3.6 : 0, altitude: active ? Math.max(0, states[active].y - .13) : 0,
        interact: active ? `E · ${isDragonBoat(active) ? 'Disembark' : 'Exit'} ${vehicleName(active)}` : near ? `E · ${nearLabel} · ${Math.ceil(states[near].health)} HP` : '', vehicleNotice: notice,
        carDistance: distance(player, 'car'), helicopterDistance: distance(player, 'helicopter') };
    },
    reset() { for (const boat of waterBoats) { boat.revision++; boat.wakeBlend=0; } impacts.car.reset(); impacts.helicopter.reset(); lean.car.reset(); lean.helicopter.reset(); suspension.reset(); driving.reset(); hostClock.reset(); active = null; shared = null; lastSnapshot = null; presentation.car.reset(); presentation.helicopter.reset(); selfId = ''; localSeat = 0; sharedShots.car = sharedShots.helicopter = 0; notice = ''; noticeTime = 0; destruction.length = 0; hullBlasts.length = hullBurns.length = 0; wrecks.car.reset(); wrecks.helicopter.reset(); rotorSpinning = false; wreckTime.car = wreckTime.helicopter = 0; effects.reset(); held = mark = null; kicks.car.reset(); kicks.helicopter.reset(); for (const model of Object.values(models)) model.getObjectByName('vehicle-turret')!.rotation.set(0, 0, 0); for(const kind of VEHICLE_KINDS){states[kind]=freshState(kind);impacts[kind].reset();presentation[kind].reset();wreckTime[kind]=sharedShots[kind]=0;pacers[kind].reset();} for(const v of Object.values(states))if(!isDragonBoat(v.kind))v.y=(bounds.groundHeight?.(v.x,v.z)??0)+.13; models.helicopter.rotation.x = 0; models.car.getObjectByName('humvee-steering-wheel')!.rotation.z = 0; sync(0); },
    dispose() { if (scene.userData.waterBoats===waterBoats) delete scene.userData.waterBoats; effects.dispose(); root.removeFromParent(); disposeModel(root); Object.values(labels).forEach(sprite => { sprite.material.map?.dispose(); sprite.material.dispose(); }); },
  };
}
