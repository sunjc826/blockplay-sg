import * as THREE from 'three';

/** A part on a hinge, sprung back to where it rests. With `bounce` it rests
 * on a stop and can only lift off it, landing with that share of its speed. */
export interface Hinge { angle: number; speed: number }
export interface HingeSpec { frequency: number; damping: number; limit: number; bounce?: number }
/** Advance a hinge by `dt` seconds under an angular acceleration. It comes to rest at exactly zero. */
export function stepHinge(hinge: Hinge, dt: number, spec: HingeSpec, torque = 0) {
  if (!(dt > 0)) return hinge;
  const w = Math.PI * 2 * spec.frequency, steps = Math.min(10, Math.max(1, Math.ceil(dt * spec.frequency * 14))), h = dt / steps;
  for (let i = 0; i < steps; i++) {
    hinge.speed += (-w * w * hinge.angle - 2 * spec.damping * w * hinge.speed + torque) * h; hinge.angle += hinge.speed * h;
    if (spec.bounce !== undefined && hinge.angle < 0) { hinge.angle *= -spec.bounce; hinge.speed = Math.abs(hinge.speed) * spec.bounce; }
    if (Math.abs(hinge.angle) > spec.limit) { hinge.angle = Math.sign(hinge.angle) * spec.limit; hinge.speed *= -.3; }
  }
  if (!torque && Math.abs(hinge.angle) < 2e-4 && Math.abs(hinge.speed) < 2e-2) hinge.angle = hinge.speed = 0;
  return hinge;
}

/** What hangs or folds on a gun, and how freely. Angles in radians, kicks in radians a second. */
export const LOOSE_PARTS = {
  /** A folded carrying handle lifts off its stop and chatters back down. */
  handle: { frequency: 4.5, damping: .08, limit: .3, bounce: .55, kick: 5, inertia: 7 },
  /** Folded bipod legs drop a little from under the barrel and slap back. */
  leg: { frequency: 4.5, damping: .08, limit: .16, bounce: .55, kick: 2.6, inertia: 4 },
  /** A slack sling swings about the line between its two swivels, slowly. */
  sling: { frequency: 1.5, damping: .07, limit: .7, kick: 2, inertia: 9 },
  /** A sprung ejection-port cover: thrown open the first time the bolt moves, then shivering against its stop. */
  cover: { frequency: 8, damping: .2, limit: 3, bounce: .25, kick: 8, open: 2.7 },
  maxAcceleration: 140,
} as const;
const scatter = (i: number, n: number) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };

/** Guns whose charging handle (or slide) is fixed to the bolt and travels with it on every shot. */
export const RECIPROCATING: ReadonlySet<string> = new Set(['p30-inspired', 'ff-scar-l', 'ff-scar-h', 'ff-longwatch', 'g36-inspired', 'xm8-inspired']);
/** Where the bolt is `age` seconds after a shot, 0 to 1 of its travel: thrown back fast, run home slower. */
export function boltStroke(age: number, seconds = .07) {
  const t = age / seconds; if (!(t >= 0) || t >= 1) return 0;
  return t < .3 ? 1 - (1 - t / .3) ** 2 : .5 + .5 * Math.cos(Math.PI * (t - .3) / .7);
}

/**
 * The loose parts of a held gun: its folded carrying handle, its folded bipod
 * legs and a fitted canvas sling. A shot kicks each one and the gun's own
 * motion in the view swings them; left alone they settle where they were built.
 */
export function createLooseParts(model: THREE.Object3D, id: string) {
  const handles: { node: THREE.Object3D; rest: number; hinge: Hinge }[] = [];
  model.traverse(node => { if (node.name === `${id}__carry-handle`) handles.push({ node, rest: node.rotation.z, hinge: { angle: 0, speed: 0 } }); });
  // Measured back from fully open, so the open stop is the hinge's rest.
  const coverNode = model.getObjectByName(`${id}__dust-cover`), cover = { hinge: { angle: 0, speed: 0 }, open: false, rest: coverNode?.rotation.z ?? 0 };
  const poseCover = () => { if (coverNode) coverNode.rotation.z = cover.open ? cover.rest - LOOSE_PARTS.cover.open + cover.hinge.angle : cover.rest; };
  const legs = (['left', 'right'] as const).map(side => ({ side, node: undefined as THREE.Object3D | undefined, written: 0, hinge: { angle: 0, speed: 0 } }));
  let bipodRevision: unknown = {}, fittings: THREE.Object3D | undefined | null = null;
  const sling = { parts: [] as { node: THREE.Object3D; position: THREE.Vector3; quaternion: THREE.Quaternion }[], pivot: new THREE.Vector3(), axis: new THREE.Vector3(0, 0, 1), hinge: { angle: 0, speed: 0 } };
  const reference = new THREE.Vector3(), last = new THREE.Vector3(), drift = new THREE.Vector3(), lastDrift = new THREE.Vector3(), push = new THREE.Vector3();
  const inverse = new THREE.Matrix4(), turn = new THREE.Quaternion(), arm = new THREE.Vector3();
  let tracked = false, lastShot: number | undefined, shots = 0;

  function findLegs() {
    if (bipodRevision === model.userData.bipodRevision) return;
    bipodRevision = model.userData.bipodRevision;
    for (const leg of legs) { leg.node = model.getObjectByName(`${id}__bipod-${leg.side}-fold`); leg.written = leg.node?.rotation.x ?? 0; leg.hinge.angle = leg.hinge.speed = 0; }
  }
  function poseSling() {
    turn.setFromAxisAngle(sling.axis, sling.hinge.angle);
    for (const part of sling.parts) {
      part.node.position.copy(arm.subVectors(part.position, sling.pivot).applyQuaternion(turn).add(sling.pivot));
      part.node.quaternion.copy(turn).multiply(part.quaternion);
    }
  }
  function findSling() {
    const group = model.children.find(child => child.name === 'equipped-accessories');
    if (group === fittings) return;
    sling.hinge.angle = sling.hinge.speed = 0; if (sling.parts.length) poseSling();
    fittings = group; sling.parts.length = 0;
    const strap = group?.children.find(child => child.name.endsWith('-canvas-sling'));
    if (!(strap instanceof THREE.Mesh)) return;
    // The swivels are the strap's two ends: the hinge line runs between them.
    const at = strap.geometry.attributes.position as THREE.BufferAttribute, point = new THREE.Vector3();
    let minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < at.count; i++) { minZ = Math.min(minZ, at.getZ(i)); maxZ = Math.max(maxZ, at.getZ(i)); }
    const front = new THREE.Vector3(), rear = new THREE.Vector3(); let fronts = 0, rears = 0;
    for (let i = 0; i < at.count; i++) {
      point.fromBufferAttribute(at, i);
      if (point.z < minZ + .004) { front.add(point); fronts++; } else if (point.z > maxZ - .004) { rear.add(point); rears++; }
    }
    if (!fronts || !rears) return;
    strap.updateMatrix(); front.divideScalar(fronts).applyMatrix4(strap.matrix); rear.divideScalar(rears).applyMatrix4(strap.matrix);
    sling.pivot.copy(front); sling.axis.subVectors(rear, front).normalize();
    for (const node of group!.children) if (node.name.includes('-canvas-sling')) sling.parts.push({ node, position: node.position.clone(), quaternion: node.quaternion.clone() });
  }
  function rest() {
    for (const handle of handles) { handle.hinge.angle = handle.hinge.speed = 0; handle.node.rotation.z = handle.rest; }
    for (const leg of legs) {
      if (leg.node && leg.node.rotation.x === leg.written) leg.node.rotation.x -= leg.hinge.angle;
      leg.hinge.angle = leg.hinge.speed = 0; leg.written = leg.node?.rotation.x ?? 0;
    }
    if (sling.hinge.angle || sling.hinge.speed) { sling.hinge.angle = sling.hinge.speed = 0; poseSling(); }
    cover.hinge.angle = cover.hinge.speed = 0; poseCover();
    tracked = false;
  }

  return {
    /** Current lift of each part off its rest, in radians: for tests and the dev overlay. */
    get state() { return { handle: handles.reduce((most, handle) => Math.max(most, handle.hinge.angle), 0), legs: legs.map(leg => leg.hinge.angle), sling: sling.parts.length ? sling.hinge.angle : null,
      cover: coverNode ? { open: cover.open, angle: cover.hinge.angle } : null }; },
    /**
     * `shot` is a count that rises with each round fired; `bipod` is how far the legs are deployed.
     * Run it after the bipod has been posed. Without frame time everything lies at rest.
     */
    update(dt = 0, shot?: number, bipod = 0, boltBack = 0) {
      findLegs(); findSling();
      const fired = shot !== undefined && lastShot !== undefined && shot > lastShot; lastShot = shot;
      if (!(dt > 0)) { rest(); return; }
      dt = Math.min(dt, .05);
      // The gun's own motion in the view (recoil, sway, turn lag) reaches every part as inertia.
      model.updateWorldMatrix(true, false); inverse.copy(model.matrixWorld).invert();
      reference.set(0, .2, -.2).applyMatrix4(model.matrixWorld); push.set(0, 0, 0);
      if (tracked) {
        drift.subVectors(reference, last).divideScalar(dt);
        push.subVectors(lastDrift, drift).divideScalar(dt).clampLength(0, LOOSE_PARTS.maxAcceleration);
        const size = push.length(); if (size > 1e-9) push.transformDirection(inverse).multiplyScalar(size);
        lastDrift.copy(drift);
      } else lastDrift.set(0, 0, 0);
      last.copy(reference); tracked = true;
      if (fired) shots++;
      handles.forEach((handle, i) => {
        if (fired) handle.hinge.speed += LOOSE_PARTS.handle.kick * (.7 + .3 * scatter(i, shots));
        stepHinge(handle.hinge, dt, LOOSE_PARTS.handle, push.y * LOOSE_PARTS.handle.inertia);
        handle.node.rotation.z = handle.rest + handle.hinge.angle;
      });
      legs.forEach((leg, i) => {
        if (!leg.node) return;
        // The bipod poses its legs only as it moves: a changed angle means it has just done so.
        const base = leg.node.rotation.x === leg.written ? leg.written - leg.hinge.angle : leg.node.rotation.x;
        if (bipod > 0) leg.hinge.angle = leg.hinge.speed = 0;
        else {
          if (fired) leg.hinge.speed += LOOSE_PARTS.leg.kick * (.6 + .4 * scatter(i + 5, shots));
          stepHinge(leg.hinge, dt, LOOSE_PARTS.leg, -push.y * LOOSE_PARTS.leg.inertia);
        }
        leg.node.rotation.x = leg.written = base + leg.hinge.angle;
      });
      if (coverNode) {
        if ((fired || boltBack > .01) && !cover.open) { cover.open = true; cover.hinge.angle = LOOSE_PARTS.cover.open; cover.hinge.speed = 0; }
        else if (fired) cover.hinge.speed += LOOSE_PARTS.cover.kick * (.7 + .3 * scatter(17, shots));
        stepHinge(cover.hinge, dt, LOOSE_PARTS.cover); poseCover();
      }
      if (sling.parts.length) {
        if (fired) sling.hinge.speed += LOOSE_PARTS.sling.kick * (.35 + .65 * scatter(11, shots));
        stepHinge(sling.hinge, dt, LOOSE_PARTS.sling, push.x * LOOSE_PARTS.sling.inertia);
        poseSling();
      }
    },
    dispose() { rest(); cover.open = false; poseCover(); },
  };
}
