import * as THREE from 'three';
import { BALLISTIC_SCALE } from './fps-ballistics';
import type { MuzzleDevice } from './weapon-accessories';

/**
 * Moving air that something in the scene has made, as distinct from the weather's wind
 * (`wind-gusts.ts`). Five kinds, and anything may add one:
 *
 * - **Downwash**, under a rotor. The air falls as a column; at the ground or the water it turns and
 *   runs outward as a sheet a few metres deep, fastest just outside the blades' reach and spent
 *   four or five rotor radii out. Climb and it mixes away before it lands; fly forward and it is
 *   weaker and trails behind, because the air now arriving left the rotor a moment ago.
 * - **A slipstream**, round a car, a lorry or a train: shouldered aside at the nose, dragged along
 *   beside and behind, and gone with the speed that made it.
 * - **A blast**, from a shell or a grenade: one gust outward behind a fast front.
 * - **A gun's jet**: the gas that leaves the muzzle behind the round, mostly forward. It reaches a
 *   metre or three, so a standing rifleman's is spent before the grass and a prone one's flattens it.
 * - **A round's wake**: the shake in what it passes within a hand's breadth or an arm's length of.
 *
 * One small set of uniforms per scene. Trees (`tree-wind.ts`), grass (`ground-cover.ts`) and water
 * (`water.ts`) read them in their shaders; mist and loose leaves (`airflow-effects.ts`) and Ultra's
 * wave simulation (`water-waves.ts`) read the same air here. In still air the shader loops run zero
 * times. Presentation only: nothing here moves a vehicle or a person, and reduced effects empty it.
 */
export const MAX_DOWNWASH = 4, MAX_SLIPSTREAMS = 3, MAX_BLASTS = 4, MAX_GUN_JETS = 3, MAX_SHOT_WAKES = 4;
/** Metres a second that a strength of 1 stands for: the sheet under a hovering helicopter. */
export const AIR_SPEED = 13;
/** Seconds a blast's gust lasts. */
export const BLAST_LIFE = 1.1;
/** The Falcon's disc and the height of its hub over the hull's datum, and an attack drone's four small rotors taken as one (m). */
export const FALCON_ROTOR = { radius: 5.2, hub: 3.22 } as const, DRONE_ROTOR = { radius: 1.1, hub: .06, power: .6 } as const;
/** The room each moving body takes: half its width and length, and its height (m). */
export const CAR_BODY = { width: 1.1, length: 2.4, height: 1.9 } as const, TRUCK_BODY = { width: 1.25, length: 3.6, height: 2.9 } as const;
/** Seconds a round's wake shakes what it passed. */
export const WAKE_LIFE = .6;
/** Speed of the air a hovering rotor draws through itself, m/s. */
const INDUCED = 11;
/** Rotor radii of height over which the wash still lands whole, and at which none of it does. */
const REACH = { full: 1.6, none: 5 } as const;
/** Road speeds, m/s, at which a body begins to drag the air, and drags all it can. */
const DRAG = { from: 4, full: 22 } as const;
/** Further from the viewer than this a source is not worth its place (m). */
const VIEW_REACH = 130, SHOT_VIEW = 45;

/** A turning rotor: its hub, its radius and `power`, 0 stopped to 1 flying. Speeds are worked out from the places a source has been. */
export interface RotorSource { id: string; x: number; y: number; z: number; radius: number; power: number }
/** Something driving or running on rails: the middle of its underside and the room it takes. */
export interface SlipstreamSource { id: string; x: number; y: number; z: number; width: number; length: number; height: number }

/** One rotor's wash as the shaders have it. */
export interface Downwash {
  /** Hub, and how strong the falling column is (0 to 1). */
  hub: THREE.Vector4;
  /** x, y: metres the wake trails in x and z for each metre it falls. z: height of the surface it meets. w: strength of the sheet running out along it. */
  flow: THREE.Vector4;
  radius: number;
}
interface Slipstream {
  /** Middle of the body's underside, and the strength of its drag. */
  body: THREE.Vector4;
  /** The way it is going (x, z), half its width, half its length. */
  shape: THREE.Vector4;
  /** Its height, and how far behind it the air still moves. */
  size: THREE.Vector2;
}
/** What one kind of round does to the air: its muzzle jet and the wake along its path. */
export interface RoundAir { /** How far the jet reaches (m), how hard it blows, and how much of it a compensator turns sideways. */ reach: number; strength: number; side: number; /** How near its path a leaf feels it pass (m), and how hard. */ wake: number; shake: number }
interface GunJet { key: string; at: THREE.Vector4; aim: THREE.Vector4 }
interface ShotWake { round: number; at: THREE.Vector4; line: THREE.Vector4; size: THREE.Vector3 }
interface Blast { /** Where, and seconds since. */ at: THREE.Vector4; /** How far it reaches, and how hard. */ size: THREE.Vector2; fresh: boolean }
interface Track { x: number; y: number; z: number; vx: number; vz: number; power: number; want: number; seen: boolean; near: number; rotor?: RotorSource; body?: SlipstreamSource; moved: boolean }
interface Field {
  downwash: Downwash[]; slipstreams: Slipstream[]; blasts: Blast[]; moving: { object: THREE.Object3D; body: SlipstreamSource; middle: THREE.Vector3 }[]; jets: GunJet[]; wakes: ShotWake[]; tracks: Map<string, Track>; reduced: boolean; eye: { x: number; y: number; z: number } | null;
  uniforms: Record<'airHubs' | 'airFlows' | 'airBodies' | 'airShapes' | 'airBlasts' | 'airGuns' | 'airAims' | 'airShots' | 'airLines', { value: THREE.Vector4[] }> & Record<'airBodySizes' | 'airBlastSizes', { value: THREE.Vector2[] }>
    & Record<'airRadii' | 'airGunSides', { value: number[] }> & { airShotSizes: { value: THREE.Vector3[] } } & Record<'airDownCount' | 'airBodyCount' | 'airBlastCount' | 'airGunCount' | 'airShotCount', { value: number }>;
}

const fours = (n: number) => Array.from({ length: n }, () => new THREE.Vector4()), twos = (n: number) => Array.from({ length: n }, () => new THREE.Vector2());
function createField(): Field {
  const hubs = fours(MAX_DOWNWASH), flows = fours(MAX_DOWNWASH), bodies = fours(MAX_SLIPSTREAMS), shapes = fours(MAX_SLIPSTREAMS), sizes = twos(MAX_SLIPSTREAMS), blasts = fours(MAX_BLASTS), blastSizes = twos(MAX_BLASTS);
  const guns = fours(MAX_GUN_JETS), aims = fours(MAX_GUN_JETS), shots = fours(MAX_SHOT_WAKES), lines = fours(MAX_SHOT_WAKES), shotSizes = shots.map(() => new THREE.Vector3());
  return {
    downwash: hubs.map((hub, i) => ({ hub, flow: flows[i], radius: 1 })), slipstreams: bodies.map((body, i) => ({ body, shape: shapes[i], size: sizes[i] })),
    blasts: blasts.map((at, i) => ({ at, size: blastSizes[i], fresh: false })), tracks: new Map(), moving: [], reduced: false, eye: null,
    jets: guns.map((at, i) => ({ key: '', at, aim: aims[i] })), wakes: shots.map((at, i) => ({ round: 0, at, line: lines[i], size: shotSizes[i] })),
    uniforms: {
      airHubs: { value: hubs }, airFlows: { value: flows }, airRadii: { value: hubs.map(() => 1) }, airDownCount: { value: 0 },
      airBodies: { value: bodies }, airShapes: { value: shapes }, airBodySizes: { value: sizes }, airBodyCount: { value: 0 },
      airBlasts: { value: blasts }, airBlastSizes: { value: blastSizes }, airBlastCount: { value: 0 },
      airGuns: { value: guns }, airAims: { value: aims }, airGunSides: { value: guns.map(() => 0) }, airGunCount: { value: 0 },
      airShots: { value: shots }, airLines: { value: lines }, airShotSizes: { value: shotSizes }, airShotCount: { value: 0 },
    },
  };
}
const fields = new WeakMap<THREE.Scene, Field>();
function airField(scene: THREE.Scene): Field {
  let field = fields.get(scene);
  if (!field) fields.set(scene, field = createField());
  return field;
}

const part = new THREE.Vector3();
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Air drawn through a rotor at a forward speed, as a share of the hover's: momentum theory for a lifting disc. */
export function inducedShare(speed: number) {
  const half = (speed / INDUCED) ** 2 / 2;
  return Math.sqrt(Math.sqrt(half * half + 1) - half);
}
/** How much of a rotor's wash is left when it reaches a surface this far below the hub. */
export const washLanding = (drop: number, radius: number = FALCON_ROTOR.radius) => drop <= 0 ? 0 : 1 - smooth(REACH.full, REACH.none, drop / radius);
/** How hard a body drags the air along at a speed, 0 to 1. */
export const slipstreamStrength = (speed: number) => smooth(DRAG.from, DRAG.full, speed);

function place(tracks: Map<string, Track>, key: string, s: { x: number; y: number; z: number }, want: number) {
  if (![s.x, s.y, s.z, want].every(Number.isFinite)) return;
  let track = tracks.get(key);
  if (!track) tracks.set(key, track = { x: s.x, y: s.y, z: s.z, vx: 0, vz: 0, power: 0, want: 0, seen: false, near: 0, moved: false });
  track.want = clamp(want, 0, 1); track.moved = true;
  return track;
}
/** Something in the scene that moves by itself, a train: it drags the air wherever it goes from now on, with the size it has now. */
export function registerSlipstream(scene: THREE.Scene, object: THREE.Object3D) {
  const { moving } = airField(scene); if (moving.some(m => m.object === object)) return;
  object.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(object); if (box.isEmpty()) return;
  const size = box.getSize(new THREE.Vector3()), middle = box.getCenter(new THREE.Vector3()).setY(box.min.y).sub(object.getWorldPosition(new THREE.Vector3()));
  moving.push({ object, middle, body: { id: `scene/${object.name || object.uuid}`, x: 0, y: 0, z: 0, width: Math.min(size.x, size.z) / 2, length: Math.max(size.x, size.z) / 2, height: size.y } });
}
/** Everything else moving the air this frame. A rotor left out spins down where it was; a body left out is gone. */
export function setAirSources(scene: THREE.Scene, rotors: readonly RotorSource[], bodies: readonly SlipstreamSource[] = []) {
  const { tracks } = airField(scene);
  for (const track of tracks.values()) track.want = 0;
  for (const s of rotors) if (s.power > 0) { const track = place(tracks, `rotor/${s.id}`, s, s.power); if (track) track.rotor = { ...s }; }
  for (const s of bodies) { const track = place(tracks, `body/${s.id}`, s, 1); if (track) track.body = { ...s }; }
}

/** Something burst at `point`: `reach` is how far its gust carries (m), `strength` 1 a hovering helicopter's wash and 2 or 3 a shell. */
export function airBlast(scene: THREE.Scene, point: { x: number; y: number; z: number }, reach: number, strength: number) {
  const field = airField(scene), count = field.uniforms.airBlastCount;
  if (field.reduced || !(reach > 0) || !(strength > 0)) return;
  // Full: the one nearest its end makes room.
  let slot = count.value;
  if (slot < MAX_BLASTS) count.value++;
  else { slot = 0; for (let i = 1; i < MAX_BLASTS; i++) if (field.blasts[i].at.w > field.blasts[slot].at.w) slot = i; }
  field.blasts[slot].at.set(point.x, point.y, point.z, 0); field.blasts[slot].size.set(reach, strength); field.blasts[slot].fresh = true;
}

/** Grams of powder behind a round, by bore in mm: what the blast at the muzzle is made of. */
const CHARGES: readonly (readonly [number, number])[] = [[5.56, 1.7], [5.8, 1.8], [7.62, 3], [9, .4], [10.36, 8.6], [12.7, 15], [20, 38]];
/**
 * The air one round moves, by its bore, its flight speed (as `BallisticSpec` has it) and what is on
 * the muzzle. A blast's reach goes with the cube root of its charge, so a .50 blows over three
 * times the ground a pistol does and not forty. A launcher's lobbed grenade has hardly any powder
 * behind it for its bore, and a suppressor lets the gas out slowly.
 */
export function roundAir(caliberMm: number, velocity: number, muzzle?: MuzzleDevice): RoundAir {
  const bore = caliberMm > 0 ? caliberMm : 5.56, near = CHARGES.reduce((best, entry) => Math.abs(entry[0] - bore) < Math.abs(best[0] - bore) ? entry : best);
  const speed = Number.isFinite(velocity) ? velocity / BALLISTIC_SCALE : 900, charge = near[1] * (.01 + .99 * smooth(80, 330, speed)) / 1.7, scale = Math.cbrt(charge);
  const quiet = muzzle === 'suppressor';
  return { reach: 1.9 * scale * (quiet ? .55 : 1), strength: Math.min(2.6, Math.sqrt(charge)) * (quiet ? .25 : 1), side: muzzle === 'compensator' ? .7 : 0, wake: .55 * scale, shake: Math.min(1.6, scale) * smooth(40, 340, speed) };
}
/** A gun fired. `key` is whose, so a burst is one jet blowing again and again and not a new one each round. */
export function gunBlast(scene: THREE.Scene, key: string, muzzle: { x: number; y: number; z: number }, direction: { x: number; y: number; z: number }, air: RoundAir) {
  const field = airField(scene), u = field.uniforms, count = u.airGunCount;
  if (field.reduced || !(air.strength > 0) || field.eye && Math.hypot(muzzle.x - field.eye.x, muzzle.y - field.eye.y, muzzle.z - field.eye.z) > SHOT_VIEW) return;
  let slot = -1;
  for (let i = 0; i < count.value; i++) if (field.jets[i].key === key) slot = i;
  if (slot < 0 && count.value < MAX_GUN_JETS) slot = count.value++;
  // Full: whichever has most nearly blown itself out makes room.
  if (slot < 0) { slot = 0; for (let i = 1; i < MAX_GUN_JETS; i++) if (field.jets[i].at.w < field.jets[slot].at.w) slot = i; }
  const jet = field.jets[slot]; jet.key = key;
  jet.at.set(muzzle.x, muzzle.y, muzzle.z, air.strength); jet.aim.set(direction.x, direction.y, direction.z, air.reach); u.airGunSides.value[slot] = air.side;
}
/** A round flew from `from` to `to` this frame. Call it for each step of its flight; `velocity` is the speed it flies at. */
export function shotPassed(scene: THREE.Scene, round: number, from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }, velocity: number, air: RoundAir) {
  const field = airField(scene), count = field.uniforms.airShotCount;
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, length = Math.hypot(dx, dy, dz);
  if (field.reduced || !(length > .01) || !(air.shake > 0)) return;
  for (let i = 0; i < count.value; i++) {
    const wake = field.wakes[i];
    // The same round, further on. It has hardly dropped, so its path is still a line.
    if (wake.round === round) { wake.line.w = Math.max(wake.line.w, Math.hypot(to.x - wake.at.x, to.y - wake.at.y, to.z - wake.at.z)); return; }
  }
  // Leaves this small are not seen shaking from far away.
  const { eye } = field;
  if (eye) {
    const along = clamp(((eye.x - from.x) * dx + (eye.y - from.y) * dy + (eye.z - from.z) * dz) / (length * length), 0, 1);
    if (Math.hypot(from.x + dx * along - eye.x, from.y + dy * along - eye.y, from.z + dz * along - eye.z) > SHOT_VIEW) return;
  }
  let slot = -1;
  // The next of a burst down nearly the same line shakes the same leaves again.
  for (let i = 0; i < count.value && slot < 0; i++) {
    const { at, line } = field.wakes[i];
    if (Math.hypot(at.x - from.x, at.y - from.y, at.z - from.z) < .4 && (line.x * dx + line.y * dy + line.z * dz) / length > .9998) slot = i;
  }
  if (slot < 0 && count.value < MAX_SHOT_WAKES) slot = count.value++;
  if (slot < 0) { slot = 0; for (let i = 1; i < MAX_SHOT_WAKES; i++) if (field.wakes[i].at.w > field.wakes[slot].at.w) slot = i; }
  const wake = field.wakes[slot]; wake.round = round;
  wake.at.set(from.x, from.y, from.z, 0); wake.line.set(dx / length, dy / length, dz / length, length); wake.size.set(Math.max(30, Number.isFinite(velocity) ? velocity : 700), air.wake, air.shake);
}

/**
 * Move the air on by a frame. `surface` is the highest thing under a point that is not above
 * `below`: ground, deck, roof or water. Only the few nearest the viewer of each kind are kept.
 */
export function advanceAirflow(scene: THREE.Scene, dt: number, eye: { x: number; y: number; z: number }, surface: (x: number, z: number, below: number) => number, reduced: boolean) {
  const field = airField(scene), { tracks, uniforms: u } = field;
  field.reduced = reduced; field.eye = { x: eye.x, y: eye.y, z: eye.z };
  if (reduced) { u.airDownCount.value = u.airBodyCount.value = u.airBlastCount.value = u.airGunCount.value = u.airShotCount.value = 0; tracks.clear(); return; }
  for (const { object, middle, body } of field.moving) {
    if (!object.visible || !object.parent) continue;
    object.getWorldPosition(part).add(middle); body.x = part.x; body.y = part.y; body.z = part.z;
    const track = place(tracks, `body/${body.id}`, body, 1); if (track) track.body = body;
  }
  const near: Track[] = [];
  for (const [id, track] of tracks) {
    const at = track.rotor ?? track.body!;
    if (track.moved && (dt > 0 || !track.seen)) {
      const moved = Math.hypot(at.x - track.x, at.z - track.z);
      if (track.seen && moved < Math.max(3, dt * 90)) {
        const ease = 1 - Math.exp(-dt * 5);
        track.vx += ((at.x - track.x) / dt - track.vx) * ease; track.vz += ((at.z - track.z) / dt - track.vz) * ease;
      } else track.vx = track.vz = 0; // First sight, or put down somewhere else.
      track.x = at.x; track.y = at.y; track.z = at.z; track.seen = true; track.moved = false;
    }
    // Blades and air both take a moment to get going, and to stop.
    track.power += (track.want - track.power) * (1 - Math.exp(-dt * (track.want > track.power ? 1.5 : 2.2)));
    if (track.want === 0 && (track.body || track.power < .02)) { tracks.delete(id); continue; }
    track.near = Math.hypot(track.x - eye.x, track.y - eye.y, track.z - eye.z);
    if (track.near < VIEW_REACH) near.push(track);
  }
  near.sort((a, b) => a.near - b.near);
  let down = 0, bodies = 0;
  for (const track of near) {
    const speed = Math.hypot(track.vx, track.vz);
    if (track.rotor) {
      const { radius } = track.rotor, floor = track.y - radius * REACH.none;
      if (down >= MAX_DOWNWASH) continue;
      const wash = field.downwash[down], { hub, flow } = wash, share = inducedShare(speed);
      // The wake speeds up as it narrows, to twice the speed it was drawn in at.
      const trail = Math.min(2.5, speed / (INDUCED * share * 1.7)) / Math.max(.01, speed), strength = track.power * track.power * share;
      flow.x = -track.vx * trail; flow.y = -track.vz * trail;
      const under = surface(track.x, track.z, track.y - .1), drop = Math.max(0, track.y - under);
      flow.z = under < floor ? under : surface(track.x + flow.x * drop, track.z + flow.y * drop, track.y - .1);
      flow.w = strength * washLanding(track.y - flow.z, radius);
      hub.set(track.x, track.y, track.z, strength); wash.radius = u.airRadii.value[down++] = radius;
    } else if (track.body && bodies < MAX_SLIPSTREAMS) {
      const strength = slipstreamStrength(speed); if (strength < .01) continue;
      const { body, shape, size } = field.slipstreams[bodies++], { width, length, height } = track.body;
      body.set(track.x, track.y, track.z, strength); shape.set(track.vx / speed, track.vz / speed, width, length);
      size.set(height, 3 + speed * .9);
    }
  }
  u.airDownCount.value = down; u.airBodyCount.value = bodies;
  let kept = 0;
  for (let i = 0; i < u.airBlastCount.value; i++) {
    const blast = field.blasts[i];
    // A frame's worth of its first moment is always seen, however slow the frame.
    blast.at.w += blast.at.w === 0 ? Math.min(dt, 1 / 60) : dt;
    if (blast.at.w >= BLAST_LIFE) continue;
    if (kept !== i) { const into = field.blasts[kept]; into.at.copy(blast.at); into.size.copy(blast.size); into.fresh = blast.fresh; blast.fresh = false; }
    kept++;
  }
  u.airBlastCount.value = kept;
  kept = 0;
  for (let i = 0; i < u.airGunCount.value; i++) {
    const jet = field.jets[i]; jet.at.w *= Math.exp(-dt * 8);
    if (jet.at.w < .02) continue;
    if (kept !== i) { const into = field.jets[kept]; into.key = jet.key; into.at.copy(jet.at); into.aim.copy(jet.aim); u.airGunSides.value[kept] = u.airGunSides.value[i]; }
    kept++;
  }
  u.airGunCount.value = kept; kept = 0;
  for (let i = 0; i < u.airShotCount.value; i++) {
    const wake = field.wakes[i]; wake.at.w += dt;
    // Its far end was passed later, and shakes as long.
    if (wake.at.w >= WAKE_LIFE + wake.line.w / wake.size.x) continue;
    if (kept !== i) { const into = field.wakes[kept]; into.round = wake.round; into.at.copy(wake.at); into.line.copy(wake.line); into.size.copy(wake.size); }
    kept++;
  }
  u.airShotCount.value = kept;
}

const NONE: readonly never[] = [];
/** The rotor washes live this frame, nearest first. The slots are reused: read them, do not keep them. */
export function downwashes(scene: THREE.Scene): readonly Downwash[] {
  const field = fields.get(scene), n = field?.uniforms.airDownCount.value ?? 0;
  return n ? field!.downwash.slice(0, n) : NONE;
}
/** Whether anything here is moving the air. */
export function airMoving(scene: THREE.Scene) {
  const u = fields.get(scene)?.uniforms;
  return !!u && u.airDownCount.value + u.airBodyCount.value + u.airBlastCount.value + u.airGunCount.value + u.airShotCount.value > 0;
}
/** What is moving the air this frame, by kind: for smokes and the review page. */
export function airCounts(scene: THREE.Scene) {
  const u = fields.get(scene)?.uniforms;
  return { washes: u?.airDownCount.value ?? 0, slipstreams: u?.airBodyCount.value ?? 0, blasts: u?.airBlastCount.value ?? 0, guns: u?.airGunCount.value ?? 0, shots: u?.airShotCount.value ?? 0 };
}
/** Every source as somewhere to look for leaves: a place and how far round it the air is stirred. */
export function airReaches(scene: THREE.Scene): { x: number; z: number; reach: number }[] {
  const field = fields.get(scene); if (!field) return [];
  const u = field.uniforms;
  return [...field.downwash.slice(0, u.airDownCount.value).map(d => ({ x: d.hub.x, z: d.hub.z, reach: d.radius * 5 })),
    ...field.slipstreams.slice(0, u.airBodyCount.value).map(s => ({ x: s.body.x, z: s.body.z, reach: s.shape.w + s.size.y }))];
}
/** Blasts since the last call, once each. */
export function takeBlasts(scene: THREE.Scene, each: (x: number, y: number, z: number, reach: number, strength: number) => void) {
  const field = fields.get(scene); if (!field) return;
  for (const { at, size, fresh } of field.blasts.slice(0, field.uniforms.airBlastCount.value)) if (fresh) each(at.x, at.y, at.z, size.x, size.y);
  for (const blast of field.blasts) blast.fresh = false;
}

/** Shared by plant materials, which keep these very objects. */
export const airUniforms = (scene: THREE.Scene) => ({ ...airField(scene).uniforms });
const idle = createField().uniforms;
/** A water material's own uniforms, still until `applyAirflow` points them at a scene. */
export const idleAirUniforms = () => Object.fromEntries(Object.entries(idle).map(([name, { value }]) => [name, { value }]));
export function applyAirflow(scene: THREE.Scene, material: THREE.ShaderMaterial) {
  if (!material.uniforms.airDownCount) return;
  for (const [name, { value }] of Object.entries(airField(scene).uniforms)) material.uniforms[name].value = value;
}

/**
 * Air under one rotor, in shares of `AIR_SPEED`: x and z outward from the middle of the wash, y
 * down. This and `slipstreamAt` are the shaders' `downAir` and `slipAir`; keep them in step.
 */
export function downwashAt({ hub, flow, radius }: Downwash, x: number, y: number, z: number, out: THREE.Vector3) {
  const drop = hub.y - y;
  if (drop < -radius * .2) return out.set(0, 0, 0);
  const ax = x - hub.x - flow.x * Math.max(0, drop), az = z - hub.z - flow.y * Math.max(0, drop);
  const away = Math.hypot(ax, az), r = away / radius, up = Math.max(0, y - flow.z) / radius;
  const column = hub.w * smooth(-.2, .2, drop / radius) * (1 - smooth(.75, 1.3, r)) * (1 - smooth(REACH.full, REACH.none, drop / radius));
  const sheet = flow.w * 2 * r / (1 + r * r) * (1 - smooth(2.6, 4.8, r)) * (1 - smooth(.4, 1.6, up)) * (1 - smooth(1, 3.5, flow.z - y));
  const push = (sheet + column * .35 * Math.min(1, r)) / Math.max(.05, away);
  return out.set(ax * push, -column * smooth(0, .5, up), az * push);
}
function slipstreamAt({ body, shape, size }: Slipstream, x: number, y: number, z: number, out: THREE.Vector3) {
  const rx = x - body.x, rz = z - body.z, along = rx * shape.x + rz * shape.y, side = rz * shape.x - rx * shape.y;
  const ahead = Math.max(0, along - shape.w), behind = Math.max(0, -along - shape.w), across = Math.abs(side) / (shape.z + .3 + behind * .1);
  const tall = body.w * (1 - smooth(.8, 1.9, (y - body.y) / size.x)) * (1 - smooth(1, 4, body.y - y));
  const drag = tall * (1 - smooth(.9, 2.6, across)) * (1 - smooth(0, 2.5, ahead)) * (1 - smooth(0, size.y, behind));
  const nose = tall * (1 - smooth(1, 3.2, across)) * (1 - smooth(0, 3.5, Math.abs(along - shape.w))) * Math.sign(side) * .8;
  return out.set(shape.x * drag - shape.y * nose, drag * .12, shape.y * drag + shape.x * nose);
}
/** Where a blast's front has got to, as a share of its reach. */
const blastFront = (age: number) => 1 - Math.exp(-age * 5);
function gunJetAt({ at, aim }: GunJet, side: number, x: number, y: number, z: number, out: THREE.Vector3) {
  out.set(x - at.x, y - at.y, z - at.z);
  const away = Math.max(.05, out.length()), ahead = (out.x * aim.x + out.y * aim.y + out.z * aim.z) / away;
  const forward = .3 + .7 * smooth(-.3, .9, ahead), lobe = forward + (Math.max(.3, 1 - Math.abs(ahead)) - forward) * side;
  const push = at.w * lobe * (1 - smooth(.1, 1, away / (aim.w * (.5 + .7 * lobe)))), lead = .8 * (1 - side);
  out.multiplyScalar(1 / away); out.x += aim.x * lead; out.y += aim.y * lead; out.z += aim.z * lead;
  return out.multiplyScalar(push / Math.max(.05, out.length()));
}
/** The strongest air anything gives here, in shares of `AIR_SPEED`. */
export function airAt(scene: THREE.Scene, x: number, y: number, z: number, out: THREE.Vector3) {
  out.set(0, 0, 0);
  const field = fields.get(scene); if (!field) return out;
  const u = field.uniforms, keep = () => { if (part.lengthSq() > out.lengthSq()) out.copy(part); };
  for (let i = 0; i < u.airDownCount.value; i++) { downwashAt(field.downwash[i], x, y, z, part); keep(); }
  for (let i = 0; i < u.airBodyCount.value; i++) { slipstreamAt(field.slipstreams[i], x, y, z, part); keep(); }
  for (let i = 0; i < u.airBlastCount.value; i++) {
    const { at, size } = field.blasts[i];
    part.set(x - at.x, y - at.y, z - at.z);
    const away = part.length(), share = away / size.x, front = blastFront(at.w);
    if (share > front) continue;
    part.multiplyScalar(size.y * (1 - share) * Math.exp(-at.w * 3.5) / Math.max(.3, away)); part.y = Math.abs(part.y) * .6 + size.y * .15 * (1 - share) * Math.exp(-at.w * 6); keep();
  }
  for (let i = 0; i < u.airGunCount.value; i++) { gunJetAt(field.jets[i], u.airGunSides.value[i], x, y, z, part); keep(); }
  return out;
}

export const airflowDeclarations = /* glsl */`
uniform int airDownCount, airBodyCount, airBlastCount;
uniform vec4 airHubs[${MAX_DOWNWASH}], airFlows[${MAX_DOWNWASH}];
uniform float airRadii[${MAX_DOWNWASH}];
uniform vec4 airBodies[${MAX_SLIPSTREAMS}], airShapes[${MAX_SLIPSTREAMS}];
uniform vec2 airBodySizes[${MAX_SLIPSTREAMS}];
uniform vec4 airBlasts[${MAX_BLASTS}];
uniform vec2 airBlastSizes[${MAX_BLASTS}];
uniform int airGunCount, airShotCount;
uniform vec4 airGuns[${MAX_GUN_JETS}], airAims[${MAX_GUN_JETS}];
uniform float airGunSides[${MAX_GUN_JETS}];
uniform vec4 airShots[${MAX_SHOT_WAKES}], airLines[${MAX_SHOT_WAKES}];
uniform vec3 airShotSizes[${MAX_SHOT_WAKES}];
// Where a point lies from the middle of a rotor's wash at its own height.
vec2 downAway(int i, vec3 point) {
  return point.xz - airHubs[i].xz - airFlows[i].xy * max(0.0, airHubs[i].y - point.y);
}
// Air under a rotor, in shares of the hover's: xz outward, y down (downwashAt in airflow.ts).
vec3 downAir(int i, vec3 point) {
  float size = airRadii[i], drop = (airHubs[i].y - point.y) / size;
  if (drop < -.2) return vec3(0.0);
  vec2 away = downAway(i, point);
  float reach = length(away), r = reach / size, up = max(0.0, point.y - airFlows[i].z) / size;
  float column = airHubs[i].w * smoothstep(-.2, .2, drop) * (1.0 - smoothstep(.75, 1.3, r)) * (1.0 - smoothstep(${REACH.full.toFixed(2)}, ${REACH.none.toFixed(2)}, drop));
  float sheet = airFlows[i].w * 2.0 * r / (1.0 + r * r) * (1.0 - smoothstep(2.6, 4.8, r)) * (1.0 - smoothstep(.4, 1.6, up)) * (1.0 - smoothstep(1.0, 3.5, airFlows[i].z - point.y));
  vec2 push = away / max(.05, reach) * (sheet + column * .35 * min(1.0, r));
  return vec3(push.x, -column * smoothstep(0.0, .5, up), push.y);
}
// Air round a moving body: aside at its nose, along beside and behind it (slipstreamAt).
vec3 slipAir(int i, vec3 point) {
  vec4 body = airBodies[i], shape = airShapes[i];
  vec2 rel = point.xz - body.xz;
  float along = dot(rel, shape.xy), side = rel.y * shape.x - rel.x * shape.y;
  float ahead = max(0.0, along - shape.w), behind = max(0.0, -along - shape.w), across = abs(side) / (shape.z + .3 + behind * .1);
  float tall = body.w * (1.0 - smoothstep(.8, 1.9, (point.y - body.y) / airBodySizes[i].x)) * (1.0 - smoothstep(1.0, 4.0, body.y - point.y));
  float drag = tall * (1.0 - smoothstep(.9, 2.6, across)) * (1.0 - smoothstep(0.0, 2.5, ahead)) * (1.0 - smoothstep(0.0, airBodySizes[i].y, behind));
  float nose = tall * (1.0 - smoothstep(1.0, 3.2, across)) * (1.0 - smoothstep(0.0, 3.5, abs(along - shape.w))) * sign(side) * .8;
  return vec3(shape.x * drag - shape.y * nose, drag * .12, shape.y * drag + shape.x * nose);
}
// Gas leaving a gun, forward, or half of it sideways through a compensator (gunJetAt).
vec3 gunAir(int i, vec3 point) {
  vec3 rel = point - airGuns[i].xyz, aim = airAims[i].xyz;
  float away = max(.05, length(rel)), ahead = dot(rel, aim) / away;
  float forward = .3 + .7 * smoothstep(-.3, .9, ahead), lobe = mix(forward, max(.3, 1.0 - abs(ahead)), airGunSides[i]);
  float push = airGuns[i].w * lobe * (1.0 - smoothstep(.1, 1.0, away / (airAims[i].w * (.5 + .7 * lobe))));
  vec3 way = rel / away + aim * .8 * (1.0 - airGunSides[i]);
  return way * push / max(.05, length(way));
}
// What a round shakes as it goes by: thrust off its line, then trembling back.
vec3 shotAir(int i, vec3 point) {
  vec3 rel = point - airShots[i].xyz;
  float along = clamp(dot(rel, airLines[i].xyz), 0.0, airLines[i].w), age = airShots[i].w - along / airShotSizes[i].x;
  vec3 off = rel - airLines[i].xyz * along;
  float away = length(off), level = airShotSizes[i].z * (1.0 - smoothstep(.15, 1.0, away / airShotSizes[i].y));
  if (age < 0.0 || level <= 0.0) return vec3(0.0);
  return (off / max(.03, away) * cos(age * 34.0) + airLines[i].xyz * .4) * level * exp(-age * 7.0);
}
// A plant in moving air: the whole of it leans, a crown pressed from above sinks and spreads, and
// its leaves thrash. Rooted, so nothing moves at the ground.
void blowTree(inout vec3 offset, vec3 air, float gust, vec3 point, vec4 root, float level, float flutter, float clock) {
  float leaf = min(1.0, flutter) * min(1.0, level * 1.4);
  offset.xz += air.xz * gust * level * level * min(root.w, 14.0) * .17;
  offset.y += min(0.0, air.y) * gust * leaf * 1.1;
  offset.xz += (point.xz - root.xz) * max(0.0, -air.y) * gust * leaf * .2;
  offset += vec3(sin(clock * 21.0 + dot(point, vec3(3.1, 1.7, 2.3))), .7 * sin(clock * 27.0 + dot(point, vec3(-2.3, 2.9, 1.9))),
                 cos(clock * 18.0 + dot(point, vec3(1.9, -2.7, 3.3)))) * length(air) * leaf * .2;
}
`;

/** Trees and shrubs, with the gusts rolling out through them. Adds to `treeOffset` from tree-wind.ts. Blasts reach plants as hits (foliage-disturbance.ts). */
export const airTreeSway = /* glsl */`
for (int i = 0; i < ${MAX_DOWNWASH}; i++) {
  if (i >= airDownCount) break;
  vec3 air = downAir(i, treePoint);
  if (dot(air, air) < .00002) continue;
  float airOut = length(downAway(i, treePoint));
  float gust = .74 + .26 * sin(airOut * .75 - foliageClock * 7.5 + treePhase) + .16 * sin(airOut * 1.9 - foliageClock * 13.0 + treePhase * 2.3);
  blowTree(treeOffset, air, gust, treePoint, treeRootHeight, treeLevel, treeFlutter, foliageClock);
}
for (int i = 0; i < ${MAX_SLIPSTREAMS}; i++) {
  if (i >= airBodyCount) break;
  vec3 air = slipAir(i, treePoint);
  if (dot(air, air) < .00002) continue;
  blowTree(treeOffset, air, .8 + .35 * sin(foliageClock * 9.0 + treePhase * 3.0), treePoint, treeRootHeight, treeLevel, treeFlutter, foliageClock);
}
for (int i = 0; i < ${MAX_GUN_JETS}; i++) {
  if (i >= airGunCount) break;
  vec3 air = gunAir(i, treePoint);
  // Too brief to lean a trunk: it slaps the leaves in front of it.
  treeOffset += air * min(1.0, treeFlutter) * min(1.0, treeLevel * 2.0) * (.13 + .05 * sin(foliageClock * 43.0 + dot(treePoint, vec3(3.1, 1.7, 2.3))));
}
for (int i = 0; i < ${MAX_SHOT_WAKES}; i++) {
  if (i >= airShotCount) break;
  treeOffset += shotAir(i, treePoint) * min(1.0, treeFlutter) * min(1.0, treeLevel * 2.0) * .09;
}
`;

/** Grass laid over by the same air, with gusts running through it in broken rings under a rotor. Adds to `grassLean` and `grassFlat`. */
export const airGrassLean = /* glsl */`
for (int i = 0; i < ${MAX_DOWNWASH}; i++) {
  if (i >= airDownCount) break;
  vec3 air = downAir(i, grassRoot);
  float push = length(air.xz);
  if (push < .004) continue;
  float ring = sin(length(downAway(i, grassRoot)) * 1.3 - foliageClock * 11.0 + 1.6 * sin(grassRoot.x * .7 + grassRoot.z * .5));
  float shiver = sin(foliageClock * 24.0 + grassRoot.x * 3.1 + grassRoot.z * 2.3);
  // The wash takes over from the weather's wind where it is strong.
  grassLean = grassLean * (1.0 - min(1.0, push)) + air.xz * (.8 + .3 * ring + .1 * shiver);
  grassFlat = max(grassFlat, min(.7, push * (.42 + .22 * ring)));
}
for (int i = 0; i < ${MAX_SLIPSTREAMS}; i++) {
  if (i >= airBodyCount) break;
  vec3 air = slipAir(i, grassRoot);
  float push = length(air.xz);
  if (push < .004) continue;
  grassLean = grassLean * (1.0 - min(1.0, push)) + air.xz * (.95 + .3 * sin(foliageClock * 17.0 + grassRoot.x * 2.1 + grassRoot.z * 1.7));
  grassFlat = max(grassFlat, min(.5, push * .4));
}
for (int i = 0; i < ${MAX_GUN_JETS}; i++) {
  if (i >= airGunCount) break;
  vec3 air = gunAir(i, grassRoot + vec3(0.0, .15, 0.0));
  float push = length(air.xz);
  if (push < .004) continue;
  grassLean = grassLean * (1.0 - min(1.0, push)) + air.xz * (1.1 + .25 * sin(foliageClock * 37.0 + grassRoot.x * 5.1 + grassRoot.z * 4.3));
  grassFlat = max(grassFlat, min(.75, push * .7));
}
for (int i = 0; i < ${MAX_SHOT_WAKES}; i++) {
  if (i >= airShotCount) break;
  grassLean += shotAir(i, grassRoot + vec3(0.0, .25, 0.0)).xz * .85;
}
`;
