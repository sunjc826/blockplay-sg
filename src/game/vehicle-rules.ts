import { marinaPoint } from './marina-layout';
import { MARINA_BOUNDS, type Obstacle } from './marina-collision';
import { type RegionBounds, createRegionMovement, overlapsObstacle } from './region-collision';
import { hullContact, hullCorners, hullOverlaps, type HullPlace, type HullSize } from './vehicle-hull';
import { recordVehicleImpact } from './vehicle-impact';
import { VEHICLE_COMBAT } from './vehicle-combat';
import { DRAGON_BOAT_SPAWNS, MARINA_CAMP_DECKS, MARINA_WATER, canPaddle, isDragonBoat, type DragonBoatKind } from './marina-water';
export type MotorVehicleKind = 'car' | 'helicopter';
export type VehicleKind = MotorVehicleKind | DragonBoatKind;
export const VEHICLE_KINDS = ['car', 'helicopter', 'dragon-boat-red', 'dragon-boat-gold'] as const;
export const isVehicleKind = (value: unknown): value is VehicleKind => typeof value === 'string' && (VEHICLE_KINDS as readonly string[]).includes(value);
export type VehicleSpawns = Record<MotorVehicleKind, VehicleSpawn> & Partial<Record<DragonBoatKind, VehicleSpawn>>;
export const vehicleName = (kind: VehicleKind) => kind === 'car' ? 'Utility 01' : kind === 'helicopter' ? 'Falcon 01' : kind === 'dragon-boat-red' ? 'Red Dragon' : 'Golden Dragon';
export interface VehicleSpawn { x: number; z: number; yaw: number }
export type VehicleWorldBounds = RegionBounds;
/**
 * How far past the edge a hull may go where a road leads into the next district. The border is only some metres inside
 * the edge and is looked at once a frame, so in a slow frame, or while the crew's answer is awaited, a fast hull gets
 * past it; without this it would crash into the edge of a district it is already leaving.
 */
const WAY_OUT = 12;
function withinWorld(hull: { minX: number; maxX: number; minZ: number; maxZ: number }, bounds: VehicleWorldBounds) {
  if (hull.minX >= bounds.minX && hull.maxX <= bounds.maxX && hull.minZ >= bounds.minZ && hull.maxZ <= bounds.maxZ) return true;
  return !!bounds.ways?.some(({ axis, direction, at, halfWidth }) => {
    const [from, to, low, high] = axis === 'x' ? [hull.minZ, hull.maxZ, 'minX', 'maxX'] as const : [hull.minX, hull.maxX, 'minZ', 'maxZ'] as const;
    return from >= at - halfWidth && to <= at + halfWidth && hull[low] >= bounds[low] - (direction < 0 ? WAY_OUT : 0) && hull[high] <= bounds[high] + (direction > 0 ? WAY_OUT : 0);
  });
}
export interface VehicleImpact { serial: number; speed: number; x: number; y: number; z: number }
export interface VehicleState {
  despawned?: boolean;
  kind: VehicleKind;
  x: number; y: number; z: number; yaw: number; speed: number; climb: number;
  /** Sideways velocity in hull space, m/s; absent in older saved snapshots. */
  lateralSpeed?: number;
  /** Where the wheel or the pedals have got to, -1..1 (right positive); it follows the control with a short lag. */
  steering?: number;
  /** Collision-induced yaw rate, rad/s. */
  yawSpeed?: number;
  /** Most recent collision, retained for shared visual feedback. */
  impact?: VehicleImpact;
  health: number; ammo: number; weaponCooldown: number;
}
export interface FlightObstacle extends Obstacle { minY: number; maxY: number }
/** Impact speed is the inward velocity at contact, before the collision impulse. */
export interface VehicleMovement { state: VehicleState; blocked: boolean; impactSpeed: number }
export const VEHICLE_SPAWNS = { car: marinaPoint({ x: -48, z: 68, yaw: -Math.PI / 2 }), helicopter: marinaPoint({ x: -65, z: 69, yaw: 0 }) };
export const createVehicle = (kind: VehicleKind, spawn: VehicleSpawn = isDragonBoat(kind) ? DRAGON_BOAT_SPAWNS[kind] : VEHICLE_SPAWNS[kind]): VehicleState => ({ kind, despawned: false, ...spawn, y: isDragonBoat(kind) ? MARINA_WATER.surface : .13, speed: 0, lateralSpeed: 0, steering: 0, yawSpeed: 0, climb: 0, health: VEHICLE_COMBAT[kind].health, ammo: VEHICLE_COMBAT[kind].ammo, weaponCooldown: 0 });
const damp = (a: number, b: number, rate: number, dt: number) => b + (a - b) * Math.exp(-rate * dt);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
/** Half the width and half the length of each hull. */
export const hullSize = (kind: VehicleKind): HullSize => isDragonBoat(kind) ? { width: .95, length: 4.5 } : kind === 'car' ? { width: 1.25, length: 2.35 } : { width: 1.35, length: 3.8 };
/** What a hull keeps others out of: its true outline, turned as it is turned, inside the box that holds it. */
export function vehicleBounds(v: Pick<VehicleState, 'kind' | 'x' | 'z' | 'yaw'>): Obstacle {
  const { width, length } = hullSize(v.kind);
  const x = Math.abs(Math.cos(v.yaw)) * width + Math.abs(Math.sin(v.yaw)) * length;
  const z = Math.abs(Math.sin(v.yaw)) * width + Math.abs(Math.cos(v.yaw)) * length;
  const box = { minX: v.x - x, maxX: v.x + x, minZ: v.z - z, maxZ: v.z + z };
  return isDragonBoat(v.kind) ? box : { ...box, footprint: hullCorners(v, hullSize(v.kind)) };
}
/** Total horizontal motion, including a post-impact skid. */
export const vehicleSpeed = (v: VehicleState) => Math.hypot(v.speed, v.lateralSpeed ?? 0);
export function stopVehicle(v: VehicleState) { v.speed = v.climb = v.lateralSpeed = v.yawSpeed = v.steering = 0; }
const toward = (from: number, to: number, step: number) => from + clamp(to - from, -step, step);
/**
 * Handling. A hull keeps the momentum it has: steering turns the body, and the
 * tyres or the rotor disc then pull the velocity round after it, so a hard turn
 * runs a little wide instead of pivoting on the spot.
 */
export const CAR_HANDLING = {
  topSpeed: 20, reverseSpeed: 7,
  /** Pull is strongest off the line and fades towards top speed. */
  launch: 13, topEndPull: 5, reversePull: 9,
  /** Throttle against the direction of travel is the foot brake. */
  footBrake: 22,
  /** The handbrake locks the wheels: it slows less than the foot brake, and a sideways slide only as fast as `handSlide`. */
  handBrake: 11, handSlide: 8,
  /** Lifting off: a constant drag plus a share of the speed, per second. */
  rollingDrag: 1.2, engineBraking: .45,
  /** Seconds-inverse for the wheel to follow the control, and to centre again. */
  steerIn: 4.5, steerOut: 7,
  /** Tightest circle at a crawl, the fastest the hull may swing, and the cornering force the driver can ask for. */
  turnRadius: 5.6, maxYawRate: 1.7, cornering: 18,
  /** Small slips recover at this rate; a real slide is held back by friction alone. */
  grip: 9, friction: 22,
} as const;
/**
 * The ground a car will drive on. A slope steeper than `grade` (rise over run) stops it, but a step no taller
 * than `kerb` is ridden over, a wheel at a time, when the ground past it is no steeper than `grade` for a
 * wheelbase: a kerb, not a flight of steps or a bank cut into short rises. Mounting one costs `scrub` metres a
 * second for every metre it rises.
 */
export const CAR_GROUND = { grade: .25, kerb: .3, run: 2.9, scrub: 6 } as const;
export const HELICOPTER_HANDLING = {
  cruise: 20, boost: 30, response: 1.8,
  pedalIn: 3.5, pedalOut: 5,
  /** Pedal turn in the hover, and the banked turn at full speed. */
  hoverYawRate: 1.6, cruiseYawRate: .8,
  /** How quickly a turn drags the flight path round to the nose. */
  sideslip: 3.2,
} as const;
/** Yaw rate a driver gets from a wheel position at a road speed, rad/s; positive turns right. */
export function carYawRate(steering: number, speed: number) {
  const pace = Math.abs(speed), h = CAR_HANDLING;
  return steering * Math.sign(speed) * Math.min(pace / h.turnRadius, h.maxYawRate, h.cornering / Math.max(pace, 1e-6));
}

/** Advance to the contact surface rather than leaving a substep-sized gap. */
function contactFraction(clear: (fraction: number) => boolean) {
  if (clear(1)) return 1;
  let lo = 0, hi = 1;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2;
    if (clear(mid)) lo = mid; else hi = mid;
  }
  return lo;
}

/** Keep tangent momentum; only the velocity into a surface receives an impulse. */
function horizontalMotion(v: VehicleState, yaw: number, speed: number, lateral: number, yawSpeed: number, dt: number,
  clear: (x: number, z: number) => boolean, gradeClear: (x: number, z: number, nx: number, nz: number) => boolean = () => true,
  /** The way out of whatever solid thing a hull standing here would be in, at any angle; without it, walls run along x or z. */
  surfaceAt: (x: number, z: number) => { x: number; z: number } | null = () => null) {
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  let vx = -sin * speed + cos * lateral, vz = -cos * speed - sin * lateral;
  let { x, z } = v;
  // The hardest touch on each surface met: a second wall in a corner adds to the first, more of the same wall does not.
  const hits: { nx: number; nz: number; approach: number; change: number }[] = [];
  let blocked = false;
  const steps = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / .25));
  /** Take the velocity into a surface facing (nx, nz), give a little of it back, and leave the rest alone. */
  const strike = (nx: number, nz: number) => {
    const approach = -(vx * nx + vz * nz);
    const restitution = approach > 2.5 ? (v.kind === 'car' ? .22 : .16) : 0, change = approach * (1 + restitution);
    vx += nx * change; vz += nz * change;
    const same = hits.find(h => h.nx * nx + h.nz * nz > .7);
    if (!same) hits.push({ nx, nz, approach, change }); else if (approach > same.approach) Object.assign(same, { nx, nz, approach, change });
    // A corner leading into a wall gives the hull a turn away from the impact.
    // Symmetric, head-on contacts have no lever arm and do not invent a spin.
    const front = -sin * nx - cos * nz, side = cos * nx - sin * nz;
    const { width, length } = hullSize(v.kind);
    const support = (n: number) => Math.abs(n) < 1e-5 ? 0 : -Math.sign(n);
    const rx = -sin * length * support(front) + cos * width * support(side);
    const rz = -cos * length * support(front) - sin * width * support(side);
    if (approach > 2.5) yawSpeed = clamp(yawSpeed + (rz * nx - rx * nz) * change * .045, -1.2, 1.2);
    blocked = true;
  };
  for (let i = 0; i < steps; i++) {
    // Straight on to the first surface, then along it with what is left of the step.
    let left = dt / steps;
    for (let slides = 0; slides < 3 && left > 1e-9; slides++) {
      const dx = vx * left, dz = vz * left;
      if (!dx && !dz) { left = 0; break; }
      const fraction = contactFraction(t => clear(x + dx * t, z + dz * t) && gradeClear(x, z, x + dx * t, z + dz * t));
      x += dx * fraction; z += dz * fraction; left *= 1 - fraction;
      if (fraction === 1) break;
      const surface = surfaceAt(x + dx * .001, z + dz * .001);
      if (!surface || vx * surface.x + vz * surface.z >= 0) break;
      strike(surface.x, surface.z);
    }
    if (left <= 1e-9) continue;
    // The edge of the district, a bank or a wall with no angle of its own: one axis at a time.
    const dx = vx * left;
    if (dx !== 0) {
      const fraction = contactFraction(t => clear(x + dx * t, z) && gradeClear(x, z, x + dx * t, z));
      x += dx * fraction;
      if (fraction < 1) strike(-Math.sign(vx), 0);
    }
    const dz = vz * left;
    if (dz !== 0) {
      const fraction = contactFraction(t => clear(x, z + dz * t) && gradeClear(x, z, x, z + dz * t));
      z += dz * fraction;
      if (fraction < 1) strike(0, -Math.sign(vz));
    }
  }
  const impulseX = hits.reduce((sum, h) => sum + h.nx * h.change, 0), impulseZ = hits.reduce((sum, h) => sum + h.nz * h.change, 0);
  return { x, z, speed: (-sin * vx - cos * vz) || 0, lateralSpeed: (cos * vx - sin * vz) || 0, yawSpeed, blocked, impulse: { x: impulseX, y: 0, z: impulseZ }, impactSpeed: Math.hypot(...hits.map(h => h.approach)) };
}

/** What a hull could touch this tick, so that the many questions asked of it are not asked of the whole district. */
function obstaclesNear(v: VehicleState, size: HullSize, dt: number, obstacles: readonly Obstacle[]) {
  // It can gain or be thrown a little on top of the speed it has.
  const reach = Math.hypot(size.width, size.length) + (vehicleSpeed(v) + 5) * dt + EASE_LIMIT + .1;
  return obstacles.filter(o => o.minX < v.x + reach && o.maxX > v.x - reach && o.minZ < v.z + reach && o.maxZ > v.z - reach);
}
/** The way out of the solid thing a hull is deepest in, or null when it is in none. */
function surfaceAt(at: HullPlace, size: HullSize, obstacles: readonly Obstacle[], level: (o: Obstacle) => boolean) {
  let found: ReturnType<typeof hullContact> = null;
  for (const o of obstacles) { const contact = level(o) ? hullContact(o, at, size) : null; if (contact && (!found || contact.depth > found.depth)) found = contact; }
  return found;
}
/** How far a turning hull may be shifted, in one step, to keep clear of what its corners swing into. */
const EASE_LIMIT = .3;
function easeOut(at: HullPlace, size: HullSize, obstacles: readonly Obstacle[], level: (o: Obstacle) => boolean) {
  let { x, z } = at;
  for (let i = 0; i < 4; i++) {
    const surface = surfaceAt({ ...at, x, z }, size, obstacles, level);
    if (!surface) return { x, z };
    x += surface.x * (surface.depth + 1e-4); z += surface.z * (surface.depth + 1e-4);
    if (Math.hypot(x - at.x, z - at.z) > EASE_LIMIT) return null;
  }
  return surfaceAt({ ...at, x, z }, size, obstacles, level) ? null : { x, z };
}

export function driveVehicle(v: VehicleState, forward: number, steer: number, brake: boolean, dt: number, obstacles: readonly Obstacle[], bounds: VehicleWorldBounds = MARINA_BOUNDS): VehicleMovement {
  if (v.health <= 0) return { state: { ...v, speed: 0, lateralSpeed: 0, yawSpeed: 0, steering: 0, climb: 0 }, blocked: false, impactSpeed: 0 };
  dt = clamp(dt, 0, .05);
  if (dt === 0) return { state: { ...v }, blocked: false, impactSpeed: 0 };
  const h = CAR_HANDLING;
  forward = clamp(forward, -1, 1); steer = clamp(steer, -1, 1);
  let speed: number;
  const footBrake = h.footBrake * Math.abs(forward) * dt;
  if (brake) speed = toward(v.speed, 0, h.handBrake * dt);
  // Rolling the wrong way, and more than this tick's braking can stop. Slower than that, the throttle has it: a trace of
  // backward speed, left after a bounce, must not hold the brake on for good.
  else if (forward && forward * v.speed < 0 && Math.abs(v.speed) > footBrake) speed = toward(v.speed, 0, footBrake);
  else if (forward > 0) speed = Math.min(Math.max(v.speed, h.topSpeed), v.speed + forward * (h.launch + (h.topEndPull - h.launch) * clamp(v.speed / h.topSpeed, 0, 1)) * dt);
  else if (forward < 0) speed = Math.max(Math.min(v.speed, -h.reverseSpeed), v.speed + forward * h.reversePull * dt);
  else speed = toward(damp(v.speed, 0, h.engineBraking, dt), 0, h.rollingDrag * dt);
  // Tyres: a small slip is taken up at once, a slide only as fast as friction allows.
  const slip = v.lateralSpeed ?? 0;
  const lateral = brake ? toward(slip, 0, h.handSlide * dt) : toward(slip, 0, Math.min(Math.abs(slip) * (1 - Math.exp(-h.grip * dt)), h.friction * dt));
  // Sliding uses up some of the top speed.
  const reach = Math.sqrt(Math.max(0, h.topSpeed ** 2 - lateral ** 2));
  speed = clamp(speed, -reach, reach);
  const yawSpeed = damp(v.yawSpeed ?? 0, 0, 5, dt);
  let steering = toward(v.steering ?? 0, steer, (steer && steer * (v.steering ?? 0) >= 0 ? h.steerIn : h.steerOut) * dt);
  if (Math.abs(steering) < 1e-6) steering = 0;
  let steerYaw = v.yaw - carYawRate(steering, speed) * dt;
  let yaw = steerYaw + yawSpeed * dt;
  const size = hullSize('car'), near = obstaclesNear(v, size, dt, obstacles);
  const levelAt = (x: number, z: number) => { const ground = bounds.groundHeight?.(x, z) ?? 0; return (o: Obstacle) => ground + .13 < (o.maxY ?? Infinity) && ground + 2.7 > (o.minY ?? 0); };
  const clear = (x: number, z: number, heading = yaw) => {
    const at = { x, z, yaw: heading }, level = levelAt(x, z);
    return withinWorld(vehicleBounds({ kind: 'car', ...at }), bounds) && !near.some(o => level(o) && hullOverlaps(o, at, size));
  };
  let { x: fromX, z: fromZ } = v;
  if (!clear(v.x, v.z)) {
    // The turn swings a corner into something: the hull is eased off it, as tyres would let it, or does not turn.
    const eased = easeOut({ x: v.x, z: v.z, yaw }, size, near, levelAt(v.x, v.z));
    if (eased && clear(eased.x, eased.z)) { fromX = eased.x; fromZ = eased.z; } else yaw = steerYaw = v.yaw;
  }
  // Neither the wheel nor a collision spin rotates the hull's world-space momentum;
  // the tyres bring it round on the following frames.
  const turn = yaw - v.yaw;
  const along = speed * Math.cos(turn) - lateral * Math.sin(turn);
  const across = lateral * Math.cos(turn) + speed * Math.sin(turn);
  const ground = bounds.groundHeight, g = CAR_GROUND;
  const gradeClear = (x: number, z: number, nx: number, nz: number) => {
    if (!ground) return true;
    const run = Math.hypot(nx - x, nz - z), from = ground(x, z), to = ground(nx, nz);
    if (Math.abs(to - from) <= run * g.grade + 1e-5) return true;
    if (Math.abs(to - from) > g.kerb || run < 1e-9) return false;
    const past = ground(nx + (nx - x) / run * g.run, nz + (nz - z) / run * g.run);
    return Math.abs(past - to) <= g.run * g.grade + 1e-5;
  };
  const motion = horizontalMotion({ ...v, x: fromX, z: fromZ }, yaw, along, across, yawSpeed, dt, clear, gradeClear,
    (x, z) => surfaceAt({ x, z, yaw }, size, near, levelAt(x, z)));
  const { blocked, impactSpeed, impulse, ...next } = motion;
  // Whatever the car rose this tick beyond what the grade allows, it rode over as a kerb.
  const mounted = ground ? ground(next.x, next.z) - ground(v.x, v.z) - Math.hypot(next.x - v.x, next.z - v.z) * g.grade : 0;
  if (mounted > 1e-5) next.speed = toward(next.speed, 0, mounted * g.scrub);
  const state = { ...v, ...next, yaw, steering, y: (ground?.(next.x, next.z) ?? 0) + .13 };
  recordVehicleImpact(state, impactSpeed, impulse);
  return { state, blocked, impactSpeed };
}
/** How a dead hull sheds the speed it had: the air hardly slows it, the ground stops it within a few seconds. */
const WRECK_MOTION = { car: { friction: 8, drag: .12, spinDamp: 3, height: 2.7 }, helicopter: { friction: 13, drag: .25, spinDamp: 3.5, height: 3.7 } } as const;
const WRECK_MAX_SPEED = 30, WRECK_STEP = .45, WRECK_BOUNCE = .18;
/** Nothing left to move, so callers can skip building a collider list. */
export function wreckAtRest(v: VehicleState, bounds: VehicleWorldBounds = MARINA_BOUNDS) {
  return !vehicleSpeed(v) && !v.yawSpeed && !v.climb && v.y <= Math.max(.13, (bounds.groundHeight?.(v.x, v.z) ?? 0) + .13) + 1e-3;
}
/** A destroyed hull coasts on what it was doing, falls, bounces once and skids out; hard contacts leave an impact receipt. */
export function stepVehicleWreck(v: VehicleState, dt: number, obstacles: readonly Obstacle[], bounds: VehicleWorldBounds = MARINA_BOUNDS): VehicleMovement {
  dt = clamp(dt, 0, .05);
  if (dt === 0 || isDragonBoat(v.kind) || wreckAtRest(v, bounds)) return { state: v, blocked: false, impactSpeed: 0 };
  const tune = WRECK_MOTION[v.kind];
  const floorAt = (x: number, z: number, y: number) => obstacles.reduce((top, o) => o.maxY !== undefined && o.maxY <= y + WRECK_STEP && overlapsObstacle(o, x, z, 0) ? Math.max(top, o.maxY) : top, Math.max(.13, (bounds.groundHeight?.(x, z) ?? 0) + .13));
  const grounded = v.climb <= 0 && v.y <= floorAt(v.x, v.z, v.y) + .02;
  const total = vehicleSpeed(v), kept = grounded ? Math.max(0, total - tune.friction * dt) : total * Math.exp(-tune.drag * dt);
  const share = total > 1e-3 ? Math.min(kept, WRECK_MAX_SPEED) / total : 0;
  const yawSpeed = damp(v.yawSpeed ?? 0, 0, grounded ? tune.spinDamp : .2, dt);
  const size = hullSize(v.kind), near = obstaclesNear(v, size, dt, obstacles), level = (o: Obstacle) => v.y + WRECK_STEP < (o.maxY ?? Infinity) && v.y + tune.height > (o.minY ?? 0);
  const clear = (x: number, z: number, heading: number) => {
    const at = { x, z, yaw: heading };
    return withinWorld(vehicleBounds({ kind: v.kind, ...at }), bounds) && (bounds.groundHeight?.(x, z) ?? 0) + .13 <= v.y + WRECK_STEP &&
      !near.some(o => level(o) && hullOverlaps(o, at, size));
  };
  // A spin that would swing the hull into something stops, not the momentum.
  const turn = clear(v.x, v.z, v.yaw + yawSpeed * dt) ? yawSpeed * dt : 0, yaw = v.yaw + turn;
  const speed = v.speed * share, lateral = (v.lateralSpeed ?? 0) * share;
  const along = speed * Math.cos(turn) - lateral * Math.sin(turn), across = lateral * Math.cos(turn) + speed * Math.sin(turn);
  const { blocked, impactSpeed, impulse, ...next } = horizontalMotion(v, yaw, along, across, turn ? yawSpeed : 0, dt, (x, z) => clear(x, z, yaw), undefined, (x, z) => surfaceAt({ x, z, yaw }, size, near, level));
  let climb = v.climb - 9.8 * dt, y = Math.min(120, v.y + climb * dt), impactY = 0, impulseY = 0;
  const floor = floorAt(next.x, next.z, Math.max(v.y, y));
  if (y <= floor || grounded && y - floor < .25) {
    impactY = Math.max(0, -climb); climb = impactY > 6 ? impactY * WRECK_BOUNCE : 0; impulseY = climb + impactY; y = floor;
  }
  const totalImpact = Math.hypot(impactSpeed, impactY), state = { ...v, ...next, yaw, y, climb };
  recordVehicleImpact(state, totalImpact, { ...impulse, y: impulseY });
  return { state, blocked, impactSpeed: totalImpact };
}
export function canFly(x: number, y: number, z: number, obstacles: readonly FlightObstacle[], bounds: VehicleWorldBounds = MARINA_BOUNDS) {
  const r = 2.5;
  if (!withinWorld({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r }, bounds) || y < (bounds.groundHeight?.(x,z)??0)+.13 || y > 120) return false;
  return !obstacles.some(o => y < o.maxY && y + 3.7 > o.minY && x + r > o.minX && x - r < o.maxX && z + r > o.minZ && z - r < o.maxZ && (!o.footprint || overlapsObstacle(o,x,z,r)));
}
export function flyVehicle(v: VehicleState, forward: number, steer: number, lift: number, boost: boolean, dt: number, obstacles: readonly FlightObstacle[], bounds: VehicleWorldBounds = MARINA_BOUNDS): VehicleMovement {
  if (v.health <= 0) return { state: { ...v, speed: 0, lateralSpeed: 0, yawSpeed: 0, climb: 0 }, blocked: false, impactSpeed: 0 };
  dt = clamp(dt, 0, .05);
  if (dt === 0) return { state: { ...v }, blocked: false, impactSpeed: 0 };
  const h = HELICOPTER_HANDLING;
  forward = clamp(forward, -1, 1); steer = clamp(steer, -1, 1);
  const speed = damp(v.speed, forward * (boost ? h.boost : h.cruise), h.response, dt);
  let climb = damp(v.climb, lift * 5, 3, dt), y = v.y, impactY = 0, impulseY = 0, blockedY = false;
  let steering = toward(v.steering ?? 0, steer, (steer && steer * (v.steering ?? 0) >= 0 ? h.pedalIn : h.pedalOut) * dt);
  if (Math.abs(steering) < 1e-6) steering = 0;
  // Quick on the pedals in the hover, a wider banked turn at speed.
  const yawRate = steering * (h.hoverYawRate + (h.cruiseYawRate - h.hoverYawRate) * clamp(Math.abs(v.speed) / h.boost, 0, 1));
  const yawSpeed = damp(v.yawSpeed ?? 0, 0, 4, dt), yaw = v.yaw - yawRate * dt + yawSpeed * dt;
  // The nose leads and the flight path follows: the airframe carries its momentum through a turn.
  const turn = yaw - v.yaw, lateral = damp(v.lateralSpeed ?? 0, 0, h.sideslip, dt);
  const along = speed * Math.cos(turn) - lateral * Math.sin(turn), across = lateral * Math.cos(turn) + speed * Math.sin(turn);
  const verticalSteps = Math.max(1, Math.ceil(Math.abs(climb * dt) / .25));
  for (let i = 0; i < verticalSteps; i++) {
    const dy = climb * dt / verticalSteps;
    const fraction = contactFraction(t => canFly(v.x, y + dy * t, v.z, obstacles, bounds));
    y += dy * fraction;
    if (fraction < 1) {
      blockedY = true;
      const incoming = climb;
      climb = Math.abs(climb) > 3 ? -climb * .12 : 0;
      if (Math.abs(incoming) > impactY) impulseY = climb - incoming;
      impactY = Math.max(impactY, Math.abs(incoming));
      // Exact ground contact keeps ordinary landings on the terrain datum.
      const ground = (bounds.groundHeight?.(v.x, v.z) ?? 0) + .13;
      if (dy < 0 && Math.abs(y - ground) < 1e-4) y = ground;
      if (dy > 0 && Math.abs(y - 120) < 1e-4) y = 120;
    }
  }
  const motion = horizontalMotion(v, yaw, along, across, yawSpeed, dt, (x, z) => canFly(x, y, z, obstacles, bounds));
  const { blocked, impactSpeed, impulse, ...next } = motion;
  const totalImpact = Math.hypot(impactSpeed, impactY), state = { ...v, ...next, y, yaw, climb, steering };
  recordVehicleImpact(state, totalImpact, { ...impulse, y: impulseY });
  return { state, blocked: blocked || blockedY, impactSpeed: totalImpact };
}
/** Feet height at a place infantry can stand; null means no safe support/headroom. */
export type VehicleExitFloor = (x: number, z: number) => number | null;
export function vehicleExit(v: VehicleState, obstacles: readonly Obstacle[], bounds: VehicleWorldBounds = MARINA_BOUNDS, floor: VehicleExitFloor = () => 0) {
  if (isDragonBoat(v.kind)) {
    if (vehicleSpeed(v) > .8 || v.despawned) return null;
    const movement = createRegionMovement(bounds), hull = vehicleBounds(v), c = Math.cos(v.yaw), s = Math.sin(v.yaw);
    const offsets = [0,-.9,.9,-1.8,1.8];
    const candidates = MARINA_CAMP_DECKS.filter(d=>d.id!=='camp').flatMap(d => offsets.flatMap(dx=>offsets.map(dz=>({ x: clamp(v.x+dx, d.minX + .5, d.maxX - .5), z: clamp(v.z+dz, d.minZ + .5, d.maxZ - .5) }))))
      .sort((a,b) => Math.hypot(a.x-v.x,a.z-v.z)-Math.hypot(b.x-v.x,b.z-v.z));
    for (const p of candidates) {
      const dx = p.x-v.x, dz = p.z-v.z, side = Math.abs(c*dx-s*dz), along = Math.abs(s*dx+c*dz);
      // Only step across a short mooring gap, never teleport over the campsite.
      if (side > 2.8 || along > 5.8 || Math.hypot(Math.max(0,side-.95),Math.max(0,along-4.5)) > 1.8) continue;
      const y = floor(p.x,p.z);
      if (y !== null && movement.canOccupy(p.x,p.z,.38,obstacles.filter(o => y < (o.maxY ?? Infinity)-1e-5)) && movement.canOccupy(p.x,p.z,.38,[hull])) return { ...p,y };
    }
    return null;
  }
  if (v.kind === 'helicopter' && (vehicleSpeed(v) > 2 || v.y > (bounds.groundHeight?.(v.x,v.z)??0)+.3 || Math.abs(v.climb) > .5)) return null;
  const radius = .38, hull = vehicleBounds(v), size = hullSize(v.kind), nominal = v.kind === 'car' ? 3.2 : 4.3;
  const movement = createRegionMovement(bounds);
  const clear = (x: number, y: number, z: number) => movement.canOccupy(x, z, radius, obstacles.filter(o => y < (o.maxY ?? Infinity) - 1e-5));
  // Keep the door-side preference, then inspect the rest of the perimeter.
  const angles = [Math.PI / 2, -Math.PI / 2, Math.PI, 0, ...Array.from({ length: 32 }, (_, i) => i * Math.PI / 16)];
  for (const angle of angles) {
    const dx = -Math.sin(v.yaw + angle), dz = -Math.cos(v.yaw + angle);
    // Just past the hull's own side or end, whichever this way meets first. Infantry is a square lined up with the
    // world, so against a hull parked diagonally it reaches as far as its corner.
    const reach = radius * (Math.abs(Math.cos(v.yaw)) + Math.abs(Math.sin(v.yaw)));
    const edge = Math.min((size.width + reach) / Math.max(Math.abs(Math.sin(angle)), 1e-8),
      (size.length + reach) / Math.max(Math.abs(Math.cos(angle)), 1e-8)) + .06;
    for (const distance of [Math.max(nominal, edge), edge, Math.max(nominal, edge) + .8]) {
      const x = v.x + dx * distance, z = v.z + dz * distance, y = floor(x, z);
      if (y === null || !clear(x, y, z) || !movement.canOccupy(x, z, radius, [hull])) continue;
      // A clear endpoint beyond a wall is not an exit. Check the path out of
      // the cab too, using infantry support rather than driving projections.
      let reachable = true;
      for (let d = 0; d < distance; d += .2) {
        const px = v.x + dx * d, pz = v.z + dz * d, py = floor(px, pz);
        if (py === null || !clear(px, py, pz)) { reachable = false; break; }
      }
      if (reachable) return { x, y, z };
    }
  }
  return null;
}

/** Paddle at natural cadence; extra occupied paddler seats improve acceleration. */
export function paddleVehicle(v: VehicleState, forward: number, steer: number, brake: boolean, dt: number, paddlers = 0, otherHulls: readonly Obstacle[] = []): VehicleMovement {
  dt = clamp(dt, 0, .05);
  if (v.health <= 0 || v.despawned) return { state: { ...v, speed: 0 }, blocked: false, impactSpeed: 0 };
  let speed = brake ? damp(v.speed, 0, 5, dt) : forward ? clamp(v.speed + forward * (1.2 + clamp(paddlers,0,3)*.4) * dt, -1.6, 5) : damp(v.speed, 0, .45, dt);
  const yaw = v.yaw - steer * (.32 + Math.min(Math.abs(speed),5)*.07) * dt;
  const heading = canPaddle(v.x,v.z,yaw,otherHulls) ? yaw : v.yaw;
  let x = v.x, z = v.z, blocked = heading !== yaw;
  const steps = Math.max(1,Math.ceil(Math.abs(speed)*dt/.08));
  for (let i=0;i<steps;i++) {
    const nx=x-Math.sin(heading)*speed*dt/steps,nz=z-Math.cos(heading)*speed*dt/steps;
    if (!canPaddle(nx,nz,heading,otherHulls)) { speed=0; blocked=true; break; }
    x=nx;z=nz;
  }
  return { state: { ...v,x,z,y:MARINA_WATER.surface,yaw:heading,speed,lateralSpeed:0,yawSpeed:0,climb:0 },blocked,impactSpeed:0 };
}
