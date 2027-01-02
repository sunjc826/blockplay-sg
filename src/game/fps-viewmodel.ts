import { FPS_WEAPONS, reloadLength } from './fps-rules';
import { namedObject } from './named-object';
import * as THREE from 'three';
import { weaponHands } from './weapon-hands';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { RifleAction } from './weapon-action';
import { actionSide, boltCycleMotion, catchHand, catchPress as openCatchPress, cockingHandRelease, handleSide, LOCKS_OPEN, magazineThrow, pistolMagazineFlick, readyBeats, READY_SECONDS, readyClock, reloadMotion, readyMotion, slapRack, smoothStep, type ReloadStyle } from './fps-weapon-motion';
import { createPouchReload, localBounds, type PouchReloadSource } from './fps-pouch-reload';
import { getWeaponSight } from './weapon-optics';
import { createBipodMotion, type BipodMotionInput } from './weapon-bipod';
import { MACHINE_GUN_LAYOUT } from './machine-gun-layout';
import { ENEMY_WEAPON_LAYOUT, isEnemyWeaponId } from './enemy-weapon-layout';
import { buildFinger, buildThumb, forearmGeometry, gloveArmourGeometry, palmGeometry } from './fps-viewmodel-hand';
import { HandModel } from './hand-model';
import { updateMagazineAmmo } from './magazine-ammo';
import { fitBoxWindow, fitMagazineLook } from './magazine-look';
import { BOXED, chamberBeats, handFacing as facing, inspectLook, magazineBeats, type HandPose, type InspectState } from './weapon-inspect';
import { beltPouchTime, createBeltReload } from './fps-belt-reload';
import { boltStroke, createLooseParts, RECIPROCATING } from './loose-parts';

/** Metres of sleeve behind each gun hand's wrist. */
const FOREARM = .62;
/** The hands are built small and scaled to life size: a glove about 78 mm across the palm. */
const HAND = 1.25;
/** How far the pistol's hammer stands back when cocked, and its trigger travels, in radians. */
const HAMMER_COCKED = .85, TRIGGER_PULL = .30;
/** Where the left elbow is when its hand hangs clear of the gun, from the eye: below the picture. */
const ELBOW = new THREE.Vector3(-.30, -.62, -.25);
/**
 * The left hand on a cocking handle that stands out to the left (the MP5's): where the palm is from the handle, how it is turned,
 * and each finger's bend. Hooked over it, raised open above it, landing on it, and carried past it.
 */
const HOOK_HAND = { at: new THREE.Vector3(-.048, -.018, .008), turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(-.75, 0, -.75)), curl: [.5, .55, .7, .8] };
const RAISED_HAND = { at: new THREE.Vector3(-.070, .070, .026), turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(-.2, -1.2, -.4)) };
const SLAP_HAND = { at: new THREE.Vector3(-.045, .020, .026), turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(-.7, -.2, -.9)), past: new THREE.Vector3(-.030, -.040, .012) };
const LET_GO_TURN = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.7, -.3, -.7));
/** How far down its well a magazine is drawn before it is held up to be looked at, in metres. */
const DRAWN_CLEAR = .12;
/** Lightweight rigid hand poses; no extra render target or skinning. */
export function createWeaponHandling(model: THREE.Group, index: number) {
  const additions = new THREE.Group(); additions.name = 'fps-handling'; model.add(additions);
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [];
  const material = (color: string, roughness = .8, metalness = .05) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); materials.push(m); return m;
  };
  const glove = material('#474b39'), pad = material('#202722'), sleeve = material('#626a50'), steel = material('#202627', .38, .65);
  const mesh = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    geometries.push(geometry); const object = new THREE.Mesh(geometry, m); object.position.set(x, y, z); parent.add(object); return object;
  };
  const box = (parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, m = glove) =>
    mesh(parent, new RoundedBoxGeometry(w, h, d, 1, .004), m, x, y, z);
  // The animation drives each `grip-finger-N` about x, as it did when a finger was
  // one rigid piece; `curlFingers` turns that into a knuckle and two joints that
  // close towards the palm (−z), so a held grip reads as fingers wrapped round it.
  const models: HandModel[] = [];
  const jointed = new Map<THREE.Object3D, { joint: THREE.Group; bend: THREE.Group; mid: THREE.Group; tip: THREE.Group }[]>();
  const hand = (left: boolean) => {
    const group = new THREE.Group(); group.name = left ? 'reload-hand-left' : 'reload-hand-right'; additions.add(group);
    // Scaled about the palm's face, so the face stays where every authored pose puts it.
    // The palm stays the hand's first child; the rest goes in `shape`.
    const palm = mesh(group, palmGeometry(.062, .077, .044, left ? 1 : -1), glove, 0, 0, .022 * (HAND - 1)); palm.scale.setScalar(HAND);
    const shape = new THREE.Group(); shape.scale.copy(palm.scale); shape.position.copy(palm.position); group.add(shape);
    const plain: THREE.Object3D[] = [palm], built: typeof mesh = (...of) => { const part = mesh(...of); plain.push(part); return part; };
    built(shape, gloveArmourGeometry(.062, .077, .044, -.05, .005, .024), pad);
    jointed.set(group, [0, 1, 2, 3].map(i => {
      const joint = new THREE.Group(); joint.name = `grip-finger-${i}`; joint.position.set(-.023 + i * .015, .025, -.005); shape.add(joint);
      const bend = new THREE.Group(); joint.add(bend);
      // The thumb is at −x on the right hand and +x on the left, so the first finger is at that end.
      const order = left ? 3 - i : i;
      return { joint, bend, ...buildFinger(bend, built, glove, [.058, .064, .06, .048][order], [.0064, .0064, .0062, .0058][order]) };
    }));
    const thumb = new THREE.Group(); thumb.name = 'grip-thumb'; thumb.position.set(left ? .035 : -.035, -.002, -.014); thumb.rotation.z = left ? -.55 : .55; shape.add(thumb);
    const thumbTip = buildThumb(thumb, built, glove, .052, .0092);
    // Long enough that the elbow end stays out of frame through a reload or an inspect.
    const forearm = new THREE.Group(); forearm.position.set(0, -.0531, .0059); shape.add(forearm); forearm.rotation.x = -.28; forearm.name = 'hand-forearm-stub';
    built(forearm, forearmGeometry(FOREARM, .024, .04), sleeve);
    // The modelled hand takes over the drawing once it has loaded, following these joints.
    const fingers = jointed.get(group)!.map(({ joint, bend, mid, tip }) => ({ knuckle: [joint, bend], mid, tip }));
    const model = new HandModel(left, { fingers: left ? fingers.reverse() : fingers, thumb, thumbTip, arm: forearm, plain }); group.add(model); models.push(model);
    return group;
  };
  const curlFingers = (group: THREE.Object3D, clasp = 0, trigger = 0, tight = 0) => jointed.get(group)!.forEach(({ joint, bend, mid, tip }, i) => {
    // `trigger` straightens the first finger of the firing hand along the frame; `tight` closes the hand right round a thin handle.
    const drive = joint.rotation.x, closed = Math.min(1.05, Math.max(-.12, .6 + drive * (drive >= 0 ? .6 : 1.4)) + tight * .45) - (i === 0 ? trigger * .42 : 0);
    // Clasping the pistol's slide, the drive is already the knuckle's own angle.
    bend.rotation.x = THREE.MathUtils.lerp(-closed * .95 - drive, 0, clasp);
    mid.rotation.x = THREE.MathUtils.lerp(-closed * 1.25, -.22, clasp); tip.rotation.x = THREE.MathUtils.lerp(-closed * .7, -.12, clasp);
  });
  const right = hand(false), left = hand(true);
  curlFingers(right); curlFingers(left);
  const id = FPS_WEAPONS[index].id, { right: gripAt, support, magazine: magazineGrip } = weaponHands(index, model);
  const enemy = isEnemyWeaponId(id) ? ENEMY_WEAPON_LAYOUT[id] : undefined;
  right.position.copy(gripAt); right.rotation.set(-.20, .12, -.12);
  const magazine = model.getObjectByName(`${id}__magazine`);
  const pistol = id === 'p30-inspired';
  // Palm spans the slide: finger rows run along its length and curl down its
  // right side; the thumb closes on the left. Local -Z is the palm underside.
  const pistolGripRotation = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
  const pistolThumbHome = left.getObjectByName('grip-thumb')!.position.clone();
  const pistolSlide = pistol ? model.children.filter(part => ['slide', 'slide-serration', 'front-sight', 'rear-sight', 'sight-dot'].some(name => part.name === `${id}__${name}`))
    .map(part => ({ part, z: part.position.z })) : [];
  // The pistol's barrel drops at the breech as the slide leaves it; its hammer is cocked by the slide and its trigger goes with the finger.
  const pistolBarrel = pistol ? model.getObjectByName(`${id}__barrel`) : undefined, hammer = pistol ? model.getObjectByName(`${id}__hammer`) : undefined, triggerPart = pistol ? model.getObjectByName(`${id}__trigger`) : undefined;
  const openRelease = LOCKS_OPEN.get(id), locksOpen = openRelease !== undefined, tugged = openRelease === 'tug';
  // A rifle whose bolt shows in its port, and the lever that swings out to the hand where it has one.
  const action = model.userData.action as RifleAction | undefined, bolt = model.getObjectByName(`${id}__bolt`), lever = model.getObjectByName(`${id}__charging-lever`);
  const follower = model.getObjectByName(`${id}__follower`), portRound = model.getObjectByName(`${id}__port-round`);
  const strokeLength = action?.stroke ?? (index === 2 ? .035 : .075), lockShare = action ? action.lock / action.stroke : .8;
  const catchAt = new THREE.Vector3(...action?.catch?.at ?? [0, 0, 0]), catchTurn = new THREE.Quaternion().setFromEuler(new THREE.Euler(...action?.catch?.turn ?? [0, 0, 0]));
  /** `press` is the finger on the trigger; `cocked` lasts until the gun is put away, when it is decocked. */
  let cocked = false, press = 0;
  const manualBolt = FPS_WEAPONS[index].action === 'bolt';
  const rightCharges = FPS_WEAPONS[index].feed === 'belt' || manualBolt;
  const releaseFlick = FPS_WEAPONS[index].feed !== 'belt' && FPS_WEAPONS[index].feed !== 'drum';
  const flickStart = new THREE.Vector3(), flickOut = new THREE.Vector3(), flickArc = new THREE.Vector3();
  const flickRotation = new THREE.Quaternion(), flickTurn = new THREE.Quaternion();
  const supportRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.15, -.2, .32));
  /** The handle hooks up into a notch: a hand hooks its fingers over it, and on spawning slaps it down. */
  const hooks = action?.hook, slapTarget = new THREE.Vector3();
  const rightHome = right.position.clone(), rightRotation = right.quaternion.clone();
  // Everything above and below moves the hands in the frames they were first built in: an upright
  // block beside the grip. At rest that is not a grip, so `holdGrip` turns each resting hand to wrap
  // what it holds, and lets go of that as the hand leaves for a reload, where the old frames still hold.
  const probe = (from: THREE.Vector3, towards: THREE.Vector3, far: number) => {
    model.updateWorldMatrix(true, true);
    const inverse = new THREE.Matrix4().copy(model.matrixWorld).invert();
    const ray = new THREE.Raycaster(from.clone().applyMatrix4(model.matrixWorld), towards.clone().transformDirection(model.matrixWorld), 0, far);
    const shown = (object: THREE.Object3D) => { for (let o: THREE.Object3D | null = object; o && o !== model; o = o.parent) if (!o.visible || o === additions) return false; return true; };
    return ray.intersectObject(model, true).filter(hit => shown(hit.object)).map(hit => hit.point.applyMatrix4(inverse));
  };
  /** Palm against the flank of an upright grip at `centre`, fingers forward round its front; `side` is the hand's side of it. */
  const besideGrip = (centre: THREE.Vector3, side: number, clear = 0, fit: { rise?: number; reach?: number; fingers?: THREE.Vector3; arm?: THREE.Vector3; thumb?: number } = {}) => {
    const flank = probe(new THREE.Vector3(centre.x + side * .16, centre.y, centre.z), new THREE.Vector3(-side, 0, 0), .3)[0];
    const face = flank && Math.abs(flank.x - centre.x) < .05 ? flank.x : centre.x - side * .011;
    const fronts = probe(new THREE.Vector3(face - side * .012, centre.y, centre.z - .14), new THREE.Vector3(0, 0, 1), .15).filter(point => point.z <= centre.z + .004);
    const strap = fronts.length ? fronts[fronts.length - 1].z : centre.z - .022;
    return { position: new THREE.Vector3(face + side * (.02 + clear), centre.y + (fit.rise ?? 0), THREE.MathUtils.clamp(strap + .027 * HAND, centre.z - .02, centre.z + .04) - (fit.reach ?? 0)),
      rotation: facing(fit.fingers ?? new THREE.Vector3(0, -.15, -1), new THREE.Vector3(-side, 0, 0)), arm: (fit.arm ?? new THREE.Vector3(side * .28, -.42, .86)).normalize(), thumb: fit.thumb ?? -.5 };
  };
  /** Palm up under the fore-end at `centre`, coming in from the left, fingers up its far side. */
  const underForeEnd = (centre: THREE.Vector3) => {
    const under = probe(new THREE.Vector3(0, centre.y - .22, centre.z), new THREE.Vector3(0, 1, 0), .3).find(point => point.y > centre.y - .1 && point.y < centre.y + .05);
    const palm = new THREE.Vector3(Math.sin(.45), Math.cos(.45), 0), across = new THREE.Vector3(Math.cos(.45), -Math.sin(.45), 0);
    return { position: new THREE.Vector3(0, under?.y ?? centre.y - .015, centre.z).addScaledVector(palm, -.021),
      rotation: facing(across.multiplyScalar(Math.cos(.6)).add(new THREE.Vector3(0, 0, -Math.sin(.6))), palm), arm: new THREE.Vector3(-.45, -.5, .74).normalize(), thumb: -.2 };
  };
  const twoGrips = pistol || index === 4;
  const holds = new Map<THREE.Object3D, { home: THREE.Vector3; homeRotation: THREE.Quaternion; move: THREE.Vector3; turn: THREE.Quaternion; arm: THREE.Quaternion; thumb: number }>();
  const hold = (hand: THREE.Object3D, home: THREE.Vector3, homeRotation: THREE.Quaternion, grip: ReturnType<typeof besideGrip>) => {
    const rotation = grip.rotation, local = grip.arm.clone().applyQuaternion(rotation.clone().invert());
    holds.set(hand, { home: home.clone(), homeRotation: homeRotation.clone(), move: grip.position.sub(home), turn: homeRotation.clone().invert().multiply(rotation),
      arm: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), local), thumb: grip.thumb });
  };
  // On the pistol the firing hand sits high under the tang, and the other wraps over its fingers from a
  // little ahead and below. Both arms splay wide of the line of sight, so the hands are not hidden behind them.
  hold(right, rightHome, rightRotation, besideGrip(rightHome, 1, 0, pistol ? { rise: .019, arm: new THREE.Vector3(.42, -.78, .46) } : {}));
  hold(left, support, supportRotation, !twoGrips ? underForeEnd(support) : besideGrip(support, -1, pistol ? .008 : 0,
    pistol ? { rise: .01, reach: .016, fingers: new THREE.Vector3(0, -.24, -1), arm: new THREE.Vector3(-.52, -.74, .43) } : {}));
  const still = new THREE.Quaternion(), slack = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.28, 0, 0));
  /** How firmly `hand` is on its grip (1 at rest, 0 once it has left), after settling it there by that much. */
  const holdGrip = (hand: THREE.Object3D) => {
    const grip = holds.get(hand)!;
    const held = (1 - smoothStep(hand.position.distanceTo(grip.home) / .06)) * (1 - smoothStep(hand.quaternion.angleTo(grip.homeRotation) / .6));
    hand.position.addScaledVector(grip.move, held); hand.quaternion.multiply(still.identity().slerp(grip.turn, held));
    namedObject(hand, 'hand-forearm-stub')!.quaternion.copy(slack).slerp(grip.arm, held);
    namedObject(hand, 'grip-thumb')!.rotation.x = grip.thumb * held;
    return held;
  };
  holdGrip(right); holdGrip(left);
  const chargeTarget = new THREE.Vector3(), chargeWaypoint = new THREE.Vector3();
  const chargeRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.15, -1.4, .02));
  // Released from a top handle: fingers up and out, palm to the camera, forearm
  // dropping away off the gun. On the gun, whose pose at that moment this allows for.
  const flickTopHandle = new THREE.Vector3(-.07, .055, .13);
  const topHandleOpenPalm = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.198, -0.364, -0.631));
  const magazineScale = magazine?.scale.clone();
  const magazineHome = magazine?.position.clone() ?? new THREE.Vector3();
  const magazineRotation = magazine?.rotation.clone() ?? new THREE.Euler();
  const magazineCentre = magazine ? localBounds(magazine).getCenter(new THREE.Vector3()) : new THREE.Vector3();
  // A pistol magazine leaves along its own raked well; a rifle's is pulled straight down.
  const stripAxis = new THREE.Vector3(0, 1, 0); if (pistol) stripAxis.applyEuler(magazineRotation);
  const rightThumbHome = right.getObjectByName('grip-thumb')!.position.clone();
  const throwLean = new THREE.Vector3(), throwSeated = new THREE.Vector3(), viewToParent = new THREE.Matrix3(), parentInverse = new THREE.Matrix4();
  /** A view-space move as the same move in this node's parent, whatever the gun is doing. */
  const fromView = (node: THREE.Object3D, move: readonly [number, number, number], target: THREE.Vector3) => {
    node.parent!.updateWorldMatrix(true, false);
    return target.set(move[0], move[1], move[2]).applyMatrix3(viewToParent.setFromMatrix4(parentInverse.copy(node.parent!.matrixWorld).invert()));
  };
  // Animated control is decorative; gameplay ammunition remains owned by weapon rules.
  const authoredControl = index >= 3 ? model.getObjectByName(`${FPS_WEAPONS[index].id}__charging-handle`) : undefined;
  const control = authoredControl ?? box(additions, .023, .014, .025, index ? -.031 : .049, index ? .2161 : .257, index ? -.019 : .10, steel);
  if (!authoredControl) control.name = `${id}__charging-handle`;
  if (pistol) {
    // A hidden slide-top anchor replaces the decorative rifle-style side lever.
    control.position.set(0, .2120, .030); control.visible = false;
  }
  // The SAR 21 cocks like a FAMAS: a lever on the receiver top, under the optic
  // bridge between its legs, run back along a slot towards the rear leg.
  const side = handleSide(FPS_WEAPONS[index].id);
  // The QBZ-95's hook, under its carrying handle, is modelled where it belongs.
  if (side === 'top' && index === 0) {
    control.scale.set(.6, 1.55, .9); control.position.set(0, .2495, -.038);
    box(additions, .007, .002, .105, 0, .2411, .002, pad);
  }
  // Belt-fed guns use the right hand on their right-side handle. Other guns
  // retain their support-hand pose, including the SAR's top lever.
  const grip = pistol ? { x: .011, y: .022, turn: 0 } : side === 'top' ? { x: -.052, y: .004, turn: 1.77 } : hooks !== undefined ? { x: HOOK_HAND.at.x, y: HOOK_HAND.at.y, turn: 0 } : side === 'left' ? { x: -.036, y: -.012, turn: -1.2 } : lever ? { x: .052, y: -.004, turn: -1.2 } : { x: .035, y: .01, turn: -1.2 };
  if (index >= 3 && !authoredControl) control.position.set(index === 4 ? .095 : .063, FPS_WEAPONS[index].sightHeight - .07, .04);
  const cover = index >= 3 ? model.getObjectByName(`${FPS_WEAPONS[index].id}__feed-cover`) : undefined;
  const belt = index >= 3 ? model.getObjectByName(`${FPS_WEAPONS[index].id}__feed-belt`) : undefined;
  const hangs = !rightCharges && releaseFlick && (pistol || side === 'left'), armDown = new THREE.Vector3(0, -1, 0), armTo = new THREE.Vector3(), armTurn = new THREE.Quaternion();
  const controlZ = control.position.z, controlRoll = control.rotation.z;
  // A handle fixed to the bolt, or a pistol's slide, is thrown back by every shot.
  // A bolt worked by hand stays shut until it is, and an open bolt waits at the back while there is a round for it.
  const waitsOpen = FPS_WEAPONS[index].bolt === 'open' && !!bolt, launcherBolt = model.getObjectByName(`${id}__launcher-bolt`), launcherBoltZ = launcherBolt?.position.z ?? 0;
  const reciprocates = !manualBolt && (RECIPROCATING.has(FPS_WEAPONS[index].id) || !!bolt), cycleSeconds = Math.min(.075, FPS_WEAPONS[index].interval * .8);
  let shotAge = Infinity, lastShot: number | undefined;
  const bipod = createBipodMotion(model, FPS_WEAPONS[index].id), looseParts = createLooseParts(model, FPS_WEAPONS[index].id);
  const pouchReload = createPouchReload(model, left, magazine, sleeve);
  // What K shows with Shift or Alt (`weapon-inspect.ts`).
  const magazineShown = inspectLook(id === 'ultimax-inspired' && model.getObjectByName(`${id}__magazine-body`) ? BOXED : id, 'magazine'), chamberShown = inspectLook(id, 'chamber'), magazineTop = !magazineShown || cover ? undefined : fitMagazineLook(model, id), boxWindow = magazineShown && cover ? fitBoxWindow(model, id) : undefined;
  const magazineHand = magazineShown && boxWindow ? { ...magazineShown.hand, at: magazineShown.hand.at.clone() } : magazineShown?.hand;
  /** The firing hand works the bolt itself. */
  const rightDraws = manualBolt || !!launcherBolt && id.endsWith('-launcher'), hatch = model.getObjectByName(`${id}__port-hatch`);
  const chamberRound = chamberShown && !cover && !waitsOpen && (launcherBolt && rightDraws ? mesh(model, new THREE.CapsuleGeometry(.0100, .050, 6, 20).rotateX(Math.PI / 2), material('#c99a4a', .35, .7)) : portRound instanceof THREE.Mesh ? new THREE.Mesh(portRound.geometry, portRound.material) : mesh(model, new THREE.CylinderGeometry(.0048, .0048, .024, 18).rotateX(Math.PI / 2), material('#c99a4a', .35, .7)));
  const chamberHome = new THREE.Vector3(...chamberShown?.round ?? [0, 0, 0]);
  if (portRound) chamberHome.add(portRound.position); else if (pistol) chamberHome.z += model.getObjectByName(`${id}__socket_eject`)?.position.z ?? 0;
  if (chamberRound) { chamberRound.name = `${id}__chamber-round`; chamberRound.visible = false; chamberRound.position.copy(chamberHome); model.add(chamberRound); }
  // The belt as it lies across the tray, under the cover.
  const trayRounds: THREE.Object3D[] = [], latchAt = new THREE.Vector3();
  const latch = cover?.getObjectByName(`${id}__cover-latch`), latchHome = latch ? localBounds(latch).getCenter(new THREE.Vector3()).applyMatrix4(latch.matrix) : new THREE.Vector3(0, .02, .22);
  if (belt && chamberShown) {
    const laid = belt.children.filter(round => round.name.endsWith('__belt-round')), last = laid[laid.length - 1], pitch = last ? last.position.distanceTo(laid[laid.length - 2].position) : 1;
    for (let x = (last?.position.x ?? 1) + pitch; x < pitch * .6; x += pitch) { const round = last.clone(true); round.name = `${id}__tray-round`; round.position.x = x; round.position.y += chamberShown.round[1]; round.visible = false; belt.add(round); trayRounds.unshift(round); }
  }
  const handAt = new THREE.Vector3(), handTurn = new THREE.Quaternion();
  /** The left hand, `share` of the way from wherever it is to `pose` on the thing at `at`, turned with it. */
  const leftTo = (pose: HandPose, at: THREE.Vector3, turn: THREE.Quaternion | undefined, share: number) => {
    handAt.copy(pose.at); handTurn.copy(pose.turn); if (turn) { handAt.applyQuaternion(turn); handTurn.premultiply(turn); }
    left.position.lerp(handAt.add(at), share); left.position.x -= .05 * Math.sin(Math.PI * share); left.quaternion.slerp(handTurn, share);
    for (let finger = 0; finger < 4; finger++) { const joint = namedObject(left, `grip-finger-${finger}`)!; joint.rotation.x = THREE.MathUtils.lerp(joint.rotation.x, pose.curl[finger], share); joint.rotation.z *= 1 - share; }
    const thumb = namedObject(left, 'grip-thumb')!; thumb.rotation.z = THREE.MathUtils.lerp(thumb.rotation.z, pose.thumb, share); thumb.rotation.x *= 1 - share;
    const arm = namedObject(left, 'hand-forearm-stub')!; arm.parent!.updateWorldMatrix(true, false); parentInverse.copy(arm.parent!.matrixWorld).invert();
    armTo.copy(ELBOW).applyMatrix4(parentInverse).sub(arm.position).normalize(); arm.quaternion.slerp(armTurn.setFromUnitVectors(armDown, armTo), share);
  };
  const beltReload = magazine && belt && cover ? createBeltReload(model, magazine, belt, cover, left) : undefined;
  return {
    get boltCycle() { return manualBolt ? { travel: control.position.z - controlZ, lift: control.rotation.z - controlRoll } : null; },
    get reloadReach() { return pouchReload.debug; },
    get beltAmmo() { return beltReload?.ammo ?? null; },
    /** 0 at a shot, 1 once the belt has pulled the next round into the tray. */
    get beltFeed() { return beltReload?.feed ?? null; },
    /** How far the belt's loosest round has been shaken from rest, in metres. */
    get beltSway() { return beltReload?.sway ?? null; },
    get beltReload() { return beltReload?.debug ?? null; },
    /** How far the carrying handle, folded bipod legs and sling are off their rest, in radians. */
    get looseParts() { return looseParts.state; },
    /** How far back the charging handle or slide stands from its seat, in metres. */
    get actionTravel() { return control.position.z - controlZ; },
    /** How far back the bolt stands, where it is not the handle that shows it. */
    get boltTravel() { return bolt ? bolt.position.z : control.position.z - controlZ; },
    get bipodDeployment() { return bipod.progress; },
    resetBipod: bipod.reset,
    /** Takes the support hand off the weapon, while the left hand is busy with something else. */
    setSupportHand(on: boolean) { left.visible = on; },
    get aimHeight() { return getWeaponSight(model)?.aimHeight ?? FPS_WEAPONS[index].sightHeight; },
    get aimDepth() { return getWeaponSight(model)?.aimDepth ?? enemy?.aimDepth ?? (index === 2 ? -.52 : index === 3 ? MACHINE_GUN_LAYOUT['mag-inspired'].aimDepth : index === 4 ? MACHINE_GUN_LAYOUT['cis50-inspired'].aimDepth : -.36); },
    update(progress: number | null, empty: boolean, bipodInput?: BipodMotionInput, ready?: number, reload?: { source?: PouchReloadSource; magazineOut: boolean; pending: boolean; capacity: number; baseCapacity?: number; saved: number }, ammunition?: { rounds: number; capacity: number; cycle?: number; dt?: number; shot?: number; /** Nothing in the chamber: an action that locks open stands back. */ open?: boolean; /** The trigger is held. */ trigger?: boolean }, reloadStyle: ReloadStyle = 'improved', inspect?: InspectState) {
      if (ammunition) updateMagazineAmmo(model, ammunition.rounds, ammunition.capacity);
      bipod.update(bipodInput); looseParts.update(ammunition?.dt, ammunition?.shot, bipod.progress, bolt?.position.z);
      const motionProgress = progress ?? (reload?.magazineOut ? reload.saved : 0);
      // The spawn rack reuses the reload's poses, but has only the one form.
      const style = ready === undefined ? reloadStyle : 'improved', improved = style === 'improved';
      const motion = ready === undefined ? reloadMotion(motionProgress, empty, actionSide(id), style) : readyMotion(ready, side, readyBeats(id));
      const slap = hooks !== undefined && ready !== undefined ? slapRack(ready * READY_SECONDS) : undefined;
      // Belt boxes lift off rather than being thrown, and only a running reload throws.
      const running = improved && magazine && !beltReload && ready === undefined && progress !== null;
      const thrown = running && !pistol ? magazineThrow(motionProgress * reloadLength(empty)) : undefined;
      const flicked = running && pistol ? pistolMagazineFlick(motionProgress * reloadLength(empty)) : undefined;
      const flying = flicked ?? thrown;
      if (magazine) {
        magazine.position.copy(magazineHome); magazine.position.y -= motion.magazineDrop;
        magazine.rotation.copy(magazineRotation); magazine.rotation.z += motion.magazineDrop * -.35;
        magazine.visible = reload?.magazineOut && !reload.pending ? false : motion.magazineVisible;
        if (flying?.active) {
          // Spin about the magazine's own middle: authored origins are often on the gun.
          magazine.rotation.set(magazineRotation.x + flying.spin[0], magazineRotation.y + flying.spin[1], magazineRotation.z + flying.spin[2]);
          throwSeated.copy(magazineCentre).multiply(magazine.scale);
          throwLean.copy(throwSeated).applyEuler(magazineRotation).sub(throwSeated.applyEuler(magazine.rotation));
          magazine.position.copy(magazineHome).add(throwLean).add(fromView(magazine, flying.flown, throwSeated));
          magazine.position.addScaledVector(stripAxis, -flying.strip);
        }
      }
      left.position.copy(support).lerp(magazineGrip, motion.handToMagazine);
      if (thrown?.active) {
        left.position.add(fromView(left, thrown.hand, throwSeated).multiplyScalar(1 - thrown.handHome));
        left.position.y -= THREE.MathUtils.lerp(thrown.strip, motion.magazineDrop, thrown.handHome);
      } else if (flicked) {
        left.position.add(fromView(left, flicked.handAway, throwSeated));
        left.position.y -= motion.magazineDrop * motion.handToMagazine * flicked.handFollow;
      } else left.position.y -= motion.magazineDrop * motion.handToMagazine;
      const leftToHandle = rightCharges || slap ? 0 : motion.handToHandle;
      left.rotation.set(-.15 + motion.handToMagazine * .3, -.2 + leftToHandle * grip.turn, .32 - motion.handToMagazine * .35 - leftToHandle * .3);
      if (hooks !== undefined && leftToHandle > 0) left.quaternion.slerp(HOOK_HAND.turn, leftToHandle);
      if (thrown?.active) { left.rotation.x -= thrown.open * .5; left.rotation.z += thrown.open * .5; }
      const looking = inspect && inspect.share > 0 && !reload?.magazineOut && progress === null && ready === undefined ? inspect : undefined;
      // Left open by the last round, or waiting open for the next, there is nothing to draw: the gun is only turned to show it.
      const chamber = looking?.look === 'chamber' && chamberShown ? chamberBeats(looking.progress, waitsOpen ? ammunition?.rounds !== 0 : locksOpen && !!ammunition?.open) : undefined;
      const cycle = manualBolt && progress === null && ready === undefined && ammunition?.cycle !== undefined ? boltCycleMotion(ammunition.cycle)
        : rightDraws && chamber ? { hand: chamber.leave * looking!.share, lift: chamber.lift * looking!.share, travel: chamber.draw * looking!.share * chamberShown!.draw / strokeLength } : undefined;
      // Left open, the slide stands where a shot throws it, a little short of where a hand can draw it.
      const held = locksOpen && ready === undefined, standing = progress !== null ? (empty ? motion.action : 0) : ammunition?.open ? 1 : 0;
      const stroke = (cycle?.travel ?? slap?.travel ?? (held ? standing * (lockShare + motion.tug * (1 - lockShare)) : motion.action)) * strokeLength;
      if (ammunition?.shot !== undefined && lastShot !== undefined && ammunition.shot > lastShot) shotAge = 0; else shotAge += ammunition?.dt ?? Infinity;
      lastShot = ammunition?.shot;
      const thrownBack = reciprocates && progress === null && ready === undefined ? boltStroke(shotAge, cycleSeconds) * strokeLength * lockShare : 0;
      // The last round throws it back from home, and it stays there.
      const lastRound = held && standing > 0 && shotAge < cycleSeconds * .3, boltBack = held && standing > 0 ? (lastRound ? thrownBack - stroke : 0) : thrownBack;
      const cockTime = ready === undefined ? (empty && progress !== null && (!locksOpen || tugged) ? motionProgress * reloadLength(empty) : 0)
        : slap ? 0 : readyClock(ready);
      const flick = cockingHandRelease(releaseFlick ? cockTime : 0, style), topFlick = improved && side === 'top', flung = improved ? flick.open : 0;
      const releaseGrip = ready === undefined && empty && progress !== null && (!locksOpen || tugged) ? smoothStep((motionProgress * reloadLength(empty) - 1.15) / .03) : 0;
      // Let the action fly forward independently of the hand that released it.
      const handStroke = releaseGrip > 0 && !cycle ? Math.max(stroke, strokeLength * releaseGrip) : stroke;
      if (progress !== null || ready !== undefined) {
        chargeTarget.set(control.position.x + grip.x, control.position.y + grip.y, controlZ + .01 + handStroke);
        if (pistol && leftToHandle > 0) {
          // Move clear of the frame first, rise outside the slide, then lower
          // a flat palm onto its top. A diagonal reach would cut through it.
          chargeWaypoint.set(-.105, chargeTarget.y + .065, chargeTarget.z);
          if (leftToHandle < .28) left.position.x = THREE.MathUtils.lerp(left.position.x, chargeWaypoint.x, smoothStep(leftToHandle / .28));
          else if (leftToHandle < .68) {
            left.position.x = chargeWaypoint.x;
            left.position.lerp(chargeWaypoint, smoothStep((leftToHandle - .28) / .40));
          } else left.position.copy(chargeWaypoint).lerp(chargeTarget, smoothStep((leftToHandle - .68) / .32));
          left.quaternion.slerp(pistolGripRotation, smoothStep((leftToHandle - .28) / .40));
        } else {
          left.position.lerp(chargeTarget, leftToHandle);
          // From the magazine to a handle up on the left, round the outside of the gun.
          if (hooks !== undefined) left.position.x -= .05 * Math.sin(Math.PI * leftToHandle);
        }
      }
      if (slap) {
        const back = controlZ + strokeLength, to = (at: THREE.Vector3, z: number) => slapTarget.set(control.position.x, control.position.y, z).add(at);
        left.position.lerp(to(HOOK_HAND.at, controlZ + Math.max(slap.raise > 0 ? 1 : 0, slap.travel) * strokeLength), slap.reach); left.position.x -= .03 * Math.sin(Math.PI * slap.reach);
        left.quaternion.slerp(HOOK_HAND.turn, slap.reach);
        left.position.lerp(to(RAISED_HAND.at, back), slap.raise); left.quaternion.slerp(RAISED_HAND.turn, slap.raise);
        left.position.lerp(to(SLAP_HAND.at, back), slap.strike).addScaledVector(SLAP_HAND.past, slap.follow); left.quaternion.slerp(SLAP_HAND.turn, slap.strike);
        left.position.lerp(support, slap.home); left.position.x -= .05 * Math.sin(Math.PI * slap.home); left.quaternion.slerp(supportRotation, slap.home);
      }
      // To a catch on the left of the receiver, round the outside of the gun both ways.
      const atCatch = action?.catch && locksOpen && empty && progress !== null && ready === undefined ? catchHand(motionProgress * reloadLength(true), openRelease!) : undefined;
      if (atCatch && atCatch.reach > 0) {
        left.position.lerp(chargeTarget.copy(catchAt), atCatch.reach); left.position.x -= atCatch.off * atCatch.reach + .05 * Math.sin(Math.PI * atCatch.reach);
        left.quaternion.slerp(catchTurn, atCatch.reach);
      }
      right.position.copy(rightHome); right.quaternion.copy(rightRotation);
      const rightToHandle = cycle?.hand ?? (rightCharges && (progress !== null || ready !== undefined) ? motion.handToHandle : 0);
      if (rightToHandle > 0) {
        chargeTarget.set(control.position.x + grip.x, control.position.y + grip.y, controlZ + .01 + handStroke);
        if (chamber && chamberShown?.knob) {
          const [kx, ky] = chamberShown.knob, up = cycle!.lift! * .9;
          chargeTarget.set(control.position.x + kx * Math.cos(up) - ky * Math.sin(up), control.position.y + kx * Math.sin(up) + ky * Math.cos(up), controlZ + handStroke).add(chamberShown.hand.at);
        }
        // Clear the receiver sideways before raising the hand. Reverse the
        // same outside path on the way back to the firing grip.
        chargeWaypoint.set(chargeTarget.x + .06, rightHome.y, rightHome.z);
        if (rightToHandle < .4) right.position.lerp(chargeWaypoint, smoothStep(rightToHandle / .4));
        else right.position.copy(chargeWaypoint).lerp(chargeTarget, smoothStep((rightToHandle - .4) / .6));
        right.quaternion.slerp(chamber && chamberShown?.knob ? chamberShown.hand.turn : chargeRotation, rightToHandle);
      }
      if (flick.active) {
        const hand = rightCharges ? right : left, home = rightCharges ? rightHome : support;
        const homeRotation = rightCharges ? rightRotation : supportRotation;
        const outward = pistol || side !== 'right' ? -1 : 1;
        flickStart.set(control.position.x + grip.x, control.position.y + grip.y, controlZ + .01 + strokeLength);
        // Jerk back from the rear stop as the fingers open; no forward escort of
        // the handle. The lateral/upward clearance keeps the hand off the gun.
        // A side handle's forearm points at the camera, so it stays out to the side.
        if (topFlick) flickOut.copy(flickStart).add(flickTopHandle);
        else flickOut.copy(flickStart).add(new THREE.Vector3(outward * (pistol ? .15 : .105), .045, .045));
        if (flick.returnToGrip === 0) hand.position.copy(flickStart).lerp(flickOut, flick.clear);
        else {
          // Keep the wrist outside the receiver while moving toward its grip.
          flickArc.set(flickOut.x + outward * .035, home.y + .075, home.z);
          const t = flick.returnToGrip;
          hand.position.copy(flickOut).multiplyScalar((1 - t) ** 2)
            .addScaledVector(flickArc, 2 * (1 - t) * t).addScaledVector(home, t * t);
        }
        if (pistol) flickRotation.copy(pistolGripRotation);
        else if (rightCharges) flickRotation.copy(chargeRotation);
        else if (hooks !== undefined) flickRotation.copy(HOOK_HAND.turn);
        else flickRotation.setFromEuler(new THREE.Euler(-.15, -.2 + grip.turn, .02));
        if (topFlick) flickTurn.copy(topHandleOpenPalm);
        else if (hooks !== undefined) flickTurn.copy(LET_GO_TURN);
        else {
          flickTurn.setFromEuler(new THREE.Euler(-.25, outward * .35, outward * .7));
          flickTurn.premultiply(flickRotation);
        }
        hand.quaternion.copy(flickRotation).slerp(flickTurn, flick.clear).slerp(homeRotation, flick.returnToGrip);
      }
      // The stub ends in mid-air, which only shows once the hand lets go and hangs
      // away from the gun. Run it out of the frame for as long as that lasts.
      const stretchArm = (hand: THREE.Object3D, out: number) => { namedObject(hand, 'hand-forearm-stub')!.scale.y = 1 + out * .14; };
      const throwArm = thrown?.active ? thrown.armOut : flicked?.handOut ?? 0;
      stretchArm(left, Math.max(throwArm, topFlick ? flick.open : 0));
      // The pistol is held up on one arm for this reload, with nothing in front of the stub's cut end.
      if (pistol) stretchArm(right, improved && ready === undefined && progress !== null ? smoothStep(motion.y / .08) : 0);
      for (let finger = 0; finger < 4; finger++) namedObject(right, `grip-finger-${finger}`)!.rotation.x = rightToHandle * (1 - Math.max(releaseGrip, rightCharges ? flick.open : 0)) * 1.07 - (rightCharges ? flung * .45 : 0);
      const rightThumb = namedObject(right, 'grip-thumb')!, catchPress = flicked?.press ?? 0, slideCatch = openRelease === 'thumb' && empty && progress !== null && ready === undefined ? openCatchPress(motionProgress * reloadLength(true)) : 0;
      rightThumb.rotation.z = .55 + rightToHandle * .35 - (rightCharges ? flick.open * .35 : 0) - catchPress * .45 - slideCatch * .10;
      // Forward from behind the slide onto the catch ahead of it.
      rightThumb.position.set(rightThumbHome.x + catchPress * .012, rightThumbHome.y + slideCatch * .015, rightThumbHome.z - slideCatch * .010);
      if (magazine) {
        magazine.userData.loadedCapacity = reload?.capacity ?? FPS_WEAPONS[index].capacity;
        if (reload && magazineScale) magazine.scale.y = magazineScale.y * Math.max(.75, Math.min(1.4, reload.capacity / (reload.baseCapacity ?? FPS_WEAPONS[index].capacity)));
      }
      const time = motionProgress * reloadLength(empty);
      const beltActive = ready === undefined && (progress !== null || reload?.magazineOut === true || (reload?.saved ?? 0) > 0);
      const beltTime = (progress ?? reload?.saved ?? 0) * reloadLength(empty);
      beltReload?.prepare(beltTime, beltActive, reload, ammunition, empty);
      const reaching = pouchReload.update(ready === undefined ? beltReload ? beltPouchTime(beltTime) : time : 0,
        reload?.pending === true, reload?.source, beltReload ? { mountMatrix: beltReload.mountMatrix, deferArm: true } : undefined);
      beltReload?.update(pouchReload);
      const connected = beltReload && beltActive ? pouchReload.updateArm(reload?.source, true) : reaching;
      const stub = namedObject(left, 'hand-forearm-stub'); if (stub) stub.visible = !connected;
      let closed = beltReload && beltActive ? beltReload.grip : reaching ? smoothStep((time - .425) / .045) * (1 - smoothStep((time - .76) / .08)) : .35;
      if (leftToHandle > 0 && !reaching) closed = THREE.MathUtils.lerp(closed, .95 * (1 - releaseGrip), leftToHandle);
      if (reaching && !beltReload && time >= .70) closed *= 1 - smoothStep((time - .70) / .02) * (1 - smoothStep((time - .78) / .06));
      if (!rightCharges) closed *= 1 - flick.open;
      if (thrown?.active) closed = THREE.MathUtils.lerp(closed, .95, thrown.clamp) * (1 - thrown.open);
      // Past straight: a palm thrown open, not just a grip relaxed.
      const splay = Math.max(rightCharges ? 0 : flung, thrown?.active ? thrown.open : 0, openRelease === 'slap' ? atCatch?.reach ?? 0 : 0) * .45;
      for (let finger = 0; finger < 4; finger++) {
        const joint = namedObject(left, `grip-finger-${finger}`)!;
        joint.rotation.x = .12 + closed * .95 - splay; joint.rotation.z = (1.5 - finger) * .32 * splay;
        if (slap) {
          // Hooked over the handle, then thrown flat for the slap, then round the fore-end again.
          const off = slap.reach * (1 - slap.home); joint.rotation.x = THREE.MathUtils.lerp(joint.rotation.x, THREE.MathUtils.lerp(HOOK_HAND.curl[finger], -.45, slap.raise), off); joint.rotation.z = (1.5 - finger) * .08 * slap.raise * off;
        } else if (hooks !== undefined) joint.rotation.x = THREE.MathUtils.lerp(joint.rotation.x, HOOK_HAND.curl[finger], leftToHandle * (1 - releaseGrip));
      }
      const thumb = namedObject(left, 'grip-thumb')!;
      thumb.rotation.z = -.55 - closed * .35 + splay;
      const handling = slap ? slap.reach * (1 - slap.home) : hooks !== undefined ? leftToHandle : 0;
      if (slap) thumb.rotation.z = THREE.MathUtils.lerp(thumb.rotation.z, -.9, handling);
      const clasp = pistol ? leftToHandle * (1 - flick.clear) : 0;
      if (pistol) {
        for (let finger = 0; finger < 4; finger++) {
          const joint = namedObject(left, `grip-finger-${finger}`)!;
          joint.rotation.x = THREE.MathUtils.lerp(joint.rotation.x, -1.1, clasp);
        }
        thumb.position.copy(pistolThumbHome).lerp(new THREE.Vector3(.02, -.064, -.025), clasp);
        thumb.rotation.z *= 1 - clasp;
        const back = stroke + boltBack, drawn = Math.min(1, back / (strokeLength * .8));
        pistolSlide.forEach(({ part, z }) => { part.position.z = z + back; });
        if (pistolBarrel) pistolBarrel.rotation.x = .026 * smoothStep(drawn / .35);
        // A gun just drawn is fired double action, from a hammer that is down. The slide cocks it, pressing it a little past where it stays.
        const fired = shotAge === 0;
        if (ammunition?.shot === undefined) { cocked = false; press = 0; }
        if (drawn > .5) cocked = true;
        const pulled = ammunition?.trigger === true && progress === null && ready === undefined;
        press = fired ? 1 : THREE.MathUtils.clamp(press + (pulled ? 1 : -1) * Math.min(ammunition?.dt ?? 1, .05) / (pulled ? .03 : .07), 0, 1);
        if (hammer) hammer.rotation.x = HAMMER_COCKED * Math.max(fired ? 0 : cocked ? 1 : 0, drawn * 1.1);
        // Cocked, the trigger already stands part of the way back.
        if (triggerPart) triggerPart.rotation.x = -TRIGGER_PULL * Math.max(press, cocked ? .4 : 0);
      }
      // The CIS 50's spade grips are thin, and fired with the thumbs: every finger closes right round them.
      const rightHeld = holdGrip(right), leftHeld = holdGrip(left), spade = index === 4;
      if (connected && stub) pouchReload.aimWrist(stub);
      else if (stub && hangs && Math.max(flung, handling) > 0) {
        // Thrown off a handle on the left, the forearm would point out to the side and show where it ends. It goes back to the elbow instead.
        stub.parent!.updateWorldMatrix(true, false); parentInverse.copy(stub.parent!.matrixWorld).invert();
        armTo.copy(ELBOW).applyMatrix4(parentInverse).sub(stub.position).normalize();
        stub.quaternion.slerp(armTurn.setFromUnitVectors(armDown, armTo), Math.max(flung, handling));
      }
      curlFingers(right, 0, spade ? 0 : rightHeld * (1 - press * .95), spade ? rightHeld : 0); curlFingers(left, clasp, 0, spade ? leftHeld : 0);
      // The bolt goes with the handle that is fixed to it, and back without one that only hooks it.
      const handleStays = action?.handle === false && ready === undefined && (locksOpen && hooks === undefined || progress === null);
      control.position.z = controlZ + (handleStays ? 0 : stroke + boltBack);
      if (bolt) bolt.position.z = hooks === undefined ? stroke + boltBack : Math.min(stroke + boltBack, action!.lock);
      if (bolt && waitsOpen) {
        // Drawn back by the handle and held there; a shot lets it run forward and throws it back, and the last one leaves it shut.
        const racked = ready !== undefined || progress !== null && empty, back = action!.lock, shut = racked ? cockTime < 1.15 : progress === null && !reload?.magazineOut && ammunition?.rounds === 0;
        bolt.position.z = shut ? racked ? Math.min(stroke, back) : shotAge < cycleSeconds * .3 ? back - thrownBack : 0 : Math.max(0, back - (racked ? 0 : thrownBack));
      }
      if (launcherBolt) launcherBolt.position.z = launcherBoltZ + (rightDraws ? stroke : 0);
      if (hatch) hatch.rotation.z = 0;
      if (lever) lever.rotation.y = -Math.PI / 2 * (releaseFlick ? smoothStep(leftToHandle / .8) : 0);
      if (bolt && follower && portRound) {
        // What the open bolt uncovers: the old magazine's follower until it goes, and the new one's top round once it is in.
        const clear = bolt.position.z > .02, seated = magazine?.visible === true && !(thrown?.active) && motion.magazineDrop < .004;
        follower.visible = clear && seated && (progress === null ? ammunition?.rounds === 0 : time < .16);
        portRound.visible = clear && seated && !follower.visible;
      }
      const checking = looking?.look === 'magazine' && magazine && magazineShown ? magazineBeats(looking.progress) : undefined;
      if (looking && checking && magazine) {
        // Down its own well, then up to the eye in the hand that holds it by the foot.
        const lift = checking.lift * looking.share, out = checking.strip * looking.share;
        if (magazineShown!.held) { magazine.position.addScaledVector(stripAxis, -DRAWN_CLEAR * out).lerp(magazineShown!.held, lift); magazine.quaternion.slerp(magazineShown!.turn, lift); }
        if (boxWindow) magazineHand!.at.y = boxWindow.foot * magazine.scale.y + magazineShown!.hand.at.y;
        leftTo(magazineHand!, magazine.position, magazine.quaternion, checking.reach * looking.share);
        if (follower && portRound && out > .02) follower.visible = portRound.visible = false;
      }
      boxWindow?.update(ammunition?.rounds ?? 0, ammunition?.capacity ?? 1);
      magazineTop?.update(ammunition?.rounds ?? 0, ammunition?.capacity ?? 1, !!checking && checking.strip * looking!.share > .02);
      if (chamberRound) chamberRound.visible = false;
      for (const round of trayRounds) round.visible = false;
      if (looking && chamber && chamberShown && cover) {
        // Lifted by its catch, with the hand on it all the way.
        const lift = chamber.draw * looking.share;
        cover.rotateX(-chamberShown.draw * lift); cover.updateMatrix(); latchAt.copy(latchHome).applyMatrix4(cover.matrix);
        leftTo(chamberShown.hand, latchAt, cover.quaternion, chamber.leave * looking.share);
        trayRounds.forEach((round, i) => { round.visible = lift > .03 && (ammunition?.rounds ?? 0) > i; });
      } else if (looking && chamber && chamberShown) {
        const beats = chamber, back = beats.draw * looking.share * chamberShown.draw, reach = beats.reach * looking.share;
        if (hatch) hatch.rotation.z = -2.1 * smoothStep(back / .012);
        if (!rightDraws) { pistolSlide.forEach(({ part }) => { part.position.z += back; }); control.position.z += back; if (bolt) bolt.position.z += back; }
        if (pistolBarrel && back > 0) pistolBarrel.rotation.x = .026 * smoothStep(back / (strokeLength * .28));
        if (lever) lever.rotation.y = Math.PI / 2 * smoothStep(reach / .8);
        if (chamberRound) { chamberRound.visible = (launcherBolt && rightDraws ? ammunition?.rounds !== 0 : !ammunition?.open) && back > .003; chamberRound.position.z = chamberHome.z + (launcherBolt && rightDraws ? 0 : back); }
        if (!rightDraws) leftTo(chamberShown.hand, control.position, undefined, reach);
      }
      if (looking && looking.look !== 'over') curlFingers(left, clasp);
      // A bolt handle on the right turns up; the MP5's, on the left, up into its notch.
      control.rotation.z = controlRoll + (cycle?.lift ?? (manualBolt ? motion.action : 0)) * .9 - (slap?.lift ?? 0) * (hooks ?? 0);
    },
    dispose() {
      if (bolt) bolt.position.z = 0; if (launcherBolt) launcherBolt.position.z = launcherBoltZ; if (hatch) hatch.rotation.z = 0; trayRounds.forEach(round => round.removeFromParent()); if (lever) lever.rotation.y = 0; for (const part of [follower, portRound]) if (part) part.visible = false;
      pistolSlide.forEach(({ part, z }) => { part.position.z = z; }); for (const part of [pistolBarrel, hammer, triggerPart]) if (part) part.rotation.x = 0;
      magazineTop?.dispose(); boxWindow?.dispose(); if (chamberRound) chamberRound.removeFromParent(); pouchReload.dispose(); beltReload?.dispose(); looseParts.dispose(); bipod.reset(); control.position.z = controlZ; control.rotation.z = controlRoll;
      models.forEach(m => m.dispose()); additions.removeFromParent(); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); },
  };
}
