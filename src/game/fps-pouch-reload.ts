import * as THREE from 'three';
import { aimForearm, dressReachArm, reachCuff, reachWrist } from './hand-model';
import { RELOAD_POINTS, reloadLength } from './fps-rules';
import { POUCH_INSERT_START, smoothStep } from './fps-weapon-motion';
import { reloadDrive } from './fps-reload-energy';
import { copyLoadedMagazine } from './magazine-ammo';

export interface PouchReloadSource {
  model: THREE.Object3D;
  /** Converts the body's world into the foreground camera's projection. */
  worldToView: THREE.Matrix4;
  shoulder: THREE.Vector3;
}
export type PouchReloadPhase = 'reach' | 'grip' | 'extract' | 'carry' | 'insert' | 'return';
const Y = new THREE.Vector3(0, 1, 0);
const ease = (time: number, start: number, end: number) => smoothStep((time - start) / (end - start));
export function localBounds(object: THREE.Object3D) {
  object.updateWorldMatrix(true, true);
  const result = new THREE.Box3(), inverse = object.matrixWorld.clone().invert();
  object.traverse(node => {
    if (!(node instanceof THREE.Mesh)) return;
    if (node.userData.pouchDecoration) return;
    // Ignore the root's visibility (a taken pouch is hidden), but exclude
    // inactive weapon configurations from the physical container's bounds.
    for (let part: THREE.Object3D | null = node; part && part !== object; part = part.parent) if (!part.visible) return;
    let box: THREE.Box3 | null;
    if (node instanceof THREE.InstancedMesh) { node.computeBoundingBox(); box = node.boundingBox; }
    else { node.geometry.computeBoundingBox(); box = node.geometry.boundingBox; }
    if (box && !box.isEmpty()) result.union(box.clone().applyMatrix4(inverse.clone().multiply(node.matrixWorld)));
  });
  return result;
}
// What the hand carries is steered by the pouch's plain box, stretched to the size of the one it becomes; a copy of the gun's own is drawn in its place. One that leans in its well has to be
// measured along its own length: an upright box round it would be far too deep. Radians, foot forward (docs/ARMORY.md, "The SAR 21's shape and hold").
const LEAN: Readonly<Record<string, number>> = { 'sar21-inspired__magazine': .236 };
/** `localBounds` of a magazine stood upright from its lean, centred on the same point of it as the box `upright` turned back. */
function leaningBounds(magazine: THREE.Object3D, upright: THREE.Quaternion) {
  magazine.updateWorldMatrix(true, true);
  const box = new THREE.Box3(), toMagazine = magazine.matrixWorld.clone().invert(), matrix = new THREE.Matrix4(), point = new THREE.Vector3();
  magazine.traverse(node => {
    if (!(node instanceof THREE.Mesh) || node instanceof THREE.InstancedMesh) return;
    matrix.multiplyMatrices(toMagazine, node.matrixWorld);
    const at = node.geometry.getAttribute('position');
    for (let i = 0; i < at.count; i++) box.expandByPoint(point.fromBufferAttribute(at, i).applyMatrix4(matrix).applyQuaternion(upright));
  });
  return box;
}
const pose = new THREE.Quaternion().setFromEuler(new THREE.Euler(.12, -.18, -.22));

/** Park the gun to the right while the support hand works on the carrier. */
export function pouchWeaponOffset(progress: number | null, empty: boolean) {
  const time = (progress ?? 0) * reloadLength(empty);
  const weight = ease(time, .30, .40) * (1 - ease(time, .74, .90));
  return { x: .105 * weight, y: .025 * weight, z: .025 * weight, yaw: -.12 * weight, roll: .12 * weight };
}

/** A separate, body-sourced magazine follows the palm, rather than sliding the
 * gun's seated mesh toward an approximate pouch position. Geometry is borrowed
 * from the body; this object owns only its two arm meshes. */
export function createPouchReload(model: THREE.Object3D, hand: THREE.Object3D, magazine: THREE.Object3D | undefined, sleeve: THREE.Material) {
  const root = new THREE.Group(); root.name = 'pouch-reload'; model.add(root);
  const geometry: THREE.BufferGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);
  const upper = new THREE.Mesh(geometry, sleeve), forearm = new THREE.Mesh(geometry, sleeve);
  upper.name = 'reload-upper-arm'; forearm.name = 'reload-forearm'; root.add(upper, forearm);
  let source: THREE.Object3D | undefined, carried: THREE.Object3D | undefined, fresh: ReturnType<typeof copyLoadedMagazine> | undefined;
  const freshSize = new THREE.Vector3(), freshCentre = new THREE.Vector3(), freshTurn = new THREE.Quaternion();
  const sourceCentre = new THREE.Vector3(), sourceSize = new THREE.Vector3();
  const sourceMatrix = new THREE.Matrix4(), inverse = new THREE.Matrix4();
  const sourcePosition = new THREE.Vector3(), sourceRotation = new THREE.Quaternion(), sourceScale = new THREE.Vector3();
  const from = new THREE.Vector3(), lift = new THREE.Vector3(), to = new THREE.Vector3(), lead = new THREE.Vector3(), control = new THREE.Vector3();
  const centre = new THREE.Vector3(), scale = new THREE.Vector3(), rotation = new THREE.Quaternion(), targetRotation = new THREE.Quaternion();
  const grip = new THREE.Vector3(), shoulder = new THREE.Vector3(), wrist = new THREE.Vector3(), elbow = new THREE.Vector3(), direction = new THREE.Vector3(), pole = new THREE.Vector3(), worldElbow = new THREE.Vector3(), cuff = new THREE.Vector3();
  const magazineBounds = magazine ? localBounds(magazine) : new THREE.Box3();
  const wellCentre = magazineBounds.getCenter(new THREE.Vector3()), wellSize = magazineBounds.getSize(new THREE.Vector3());
  const lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), magazine && LEAN[magazine.name] || 0), upright = lean.clone().invert(), leans = lean.x !== 0;
  let leaning: THREE.Box3 | undefined;
  const wellPosition = magazine?.position.clone() ?? new THREE.Vector3(), wellRotation = magazine?.quaternion.clone() ?? new THREE.Quaternion();
  const wellMatrix = new THREE.Matrix4(), targetSize = new THREE.Vector3(), targetScale = new THREE.Vector3();
  const carriedMapping = new THREE.Matrix4(), fit = new THREE.Vector3();
  let debug: { phase: PouchReloadPhase; hand: number[]; magazine: number[] | null; source: number[]; sourceVisible: boolean } | null = null;
  function segment(mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, radius: number) {
    const delta = b.clone().sub(a);
    mesh.position.copy(a).add(b).multiplyScalar(.5);
    mesh.scale.set(radius, delta.length(), radius);
    mesh.quaternion.setFromUnitVectors(Y, delta.normalize());
  }
  function hide() { root.visible = false; if (carried) carried.visible = false; if (fresh) fresh.copy.visible = false; debug = null; }
  function updateArm(input?: PouchReloadSource, force = false) {
    if (!input || !root.visible && !force) return false;
    root.visible = true; dressReachArm(upper, forearm);
    model.updateWorldMatrix(true, false); inverse.copy(model.matrixWorld).invert();
    shoulder.copy(input.shoulder).applyMatrix4(input.worldToView);
    hand.updateWorldMatrix(true, false); reachWrist(wrist, [0, -.05, .01]).applyMatrix4(hand.matrixWorld);
    direction.copy(wrist).sub(shoulder); const distance = Math.max(.001, direction.length()); direction.divideScalar(distance);
    const upperLength = Math.max(.31, distance * .54), lowerLength = Math.max(.28, distance * .50);
    const along = (upperLength ** 2 - lowerLength ** 2 + distance ** 2) / (2 * distance);
    const bend = Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2));
    pole.set(-1, -.3, .4).addScaledVector(direction, -new THREE.Vector3(-1, -.3, .4).dot(direction)).normalize();
    elbow.copy(shoulder).addScaledVector(direction, along).addScaledVector(pole, bend);
    worldElbow.copy(elbow); reachCuff(cuff, wrist, elbow);
    shoulder.applyMatrix4(inverse); elbow.applyMatrix4(inverse); cuff.applyMatrix4(inverse);
    const parentScale = model.getWorldScale(new THREE.Vector3()).x;
    segment(upper, shoulder, elbow, .043 / parentScale); segment(forearm, elbow, cuff, .034 / parentScale);
    return true;
  }
  hide();
  return {
    get debug() { return debug; },
    updateArm,
    /** Bends the wrist to the arm last drawn: `stub` is the hand's own forearm, hidden meanwhile. */
    aimWrist(stub: THREE.Object3D) { aimForearm(stub, worldElbow); },
    /** Map a point on the authored box to the actual box being carried. Bounds
     * mapping handles the rig's differently sized box and the foreground scale. */
    magazineMatrix(target: THREE.Matrix4) {
      if (!carried?.visible || !root.visible) return false;
      model.updateWorldMatrix(true, false); carried.updateWorldMatrix(true, false);
      fit.copy(sourceSize).divide(wellSize);
      carriedMapping.makeTranslation(sourceCentre.x, sourceCentre.y, sourceCentre.z)
        .multiply(new THREE.Matrix4().makeScale(fit.x, fit.y, fit.z))
        .multiply(new THREE.Matrix4().makeTranslation(-wellCentre.x, -wellCentre.y, -wellCentre.z));
      target.copy(model.matrixWorld).invert().multiply(carried.matrixWorld).multiply(carriedMapping);
      return true;
    },
    update(time: number, pending: boolean, input?: PouchReloadSource, options?: { mountMatrix?: THREE.Matrix4; deferArm?: boolean }) {
      hide();
      if (!input || !magazine || time < RELOAD_POINTS.out || time >= .84) return false;
      if (time < RELOAD_POINTS.take) { fresh?.dispose(); fresh = undefined; }
      const originalHand = hand.position.clone(), originalRotation = hand.quaternion.clone();
      model.updateWorldMatrix(true, false); inverse.copy(model.matrixWorld).invert();
      input.model.updateWorldMatrix(true, false);
      sourceMatrix.multiplyMatrices(input.worldToView, input.model.matrixWorld);
      sourceMatrix.decompose(sourcePosition, sourceRotation, sourceScale);
      if (time <= RELOAD_POINTS.take || source !== input.model) {
        // Every vertex is read for a leaning one, so once a pouch rather than once a frame.
        const bounds = !leans ? localBounds(magazine) : source === input.model && leaning || (leaning = leaningBounds(magazine, upright));
        bounds.getCenter(wellCentre).applyQuaternion(lean); bounds.getSize(wellSize);
      }
      if (source !== input.model) {
        carried?.removeFromParent(); source = input.model;
        carried = source.clone(true); carried.name = 'reload-carried-magazine'; root.add(carried);
        // The moving belt replaces the rig's folded belt/raised handle cue.
        // Those decorations remain on the original stowed container.
        // A magazine's box is only the guide for the copy drawn in its place.
        carried.traverse(node => { if (!options?.mountMatrix) node.layers.mask = 0; else if (node.userData.pouchDecoration) node.visible = false; });
        // Authored gun meshes often have identity transforms and offset vertices.
        // Align physical bounds, never assume that a mesh's origin is its grip.
        const bounds = localBounds(source); bounds.getCenter(sourceCentre); bounds.getSize(sourceSize);
      }
      from.copy(sourceCentre).applyMatrix4(sourceMatrix);
      if (options?.mountMatrix) wellMatrix.copy(options.mountMatrix); else wellMatrix.compose(wellPosition, wellRotation, magazine.scale);
      wellMatrix.premultiply(model.matrixWorld);
      to.copy(wellCentre).applyMatrix4(wellMatrix);
      wellMatrix.decompose(sourcePosition, targetRotation, targetScale); targetSize.copy(wellSize).multiply(targetScale); targetRotation.multiply(lean);
      const up = Y.clone().transformDirection(sourceMatrix);
      lift.copy(from).addScaledVector(up, .15).add(new THREE.Vector3(0, 0, -.035));
      const gunUp = Y.clone().applyQuaternion(lean).transformDirection(model.matrixWorld);
      lead.copy(to).addScaledVector(gunUp, -.09);
      control.copy(lift).lerp(lead, .5); control.x -= .09; control.z -= .10;
      const extract = reloadDrive((time - RELOAD_POINTS.take) / (.56 - RELOAD_POINTS.take));
      const travel = ease(time, .56, POUCH_INSERT_START);
      const insertionEnd = options?.mountMatrix ? RELOAD_POINTS.seat : .70;
      const insert = reloadDrive((time - POUCH_INSERT_START) / (insertionEnd - POUCH_INSERT_START));
      if (time < .56) centre.copy(from).lerp(lift, extract);
      else if (time < POUCH_INSERT_START) centre.copy(lift).multiplyScalar((1 - travel) ** 2).addScaledVector(control, 2 * (1 - travel) * travel).addScaledVector(lead, travel ** 2);
      else centre.copy(lead).lerp(to, insert);
      // Looking down puts the chest very close to the eye. Carry the extracted
      // magazine clear of the near plane, without moving its initial pickup pose.
      if (centre.z > -.30) centre.z = THREE.MathUtils.lerp(centre.z, -.30, extract * (1 - insert));
      rotation.copy(sourceRotation).slerp(targetRotation, travel);
      // Exact bounds fit keeps attached parts continuous when the carried
      // container hands over to the mounted one, including large ammo boxes.
      const fitScale = targetSize.clone().divide(sourceSize);
      scale.copy(sourceScale).lerp(fitScale, insert);
      const grasp = new THREE.Vector3(-sourceSize.x * .5, sourceSize.y * .12, sourceSize.z * .15).multiply(scale).applyQuaternion(rotation);
      grip.copy(centre).add(grasp);
      // Reach and close around the source before its inventory transfer occurs.
      const reach = ease(time, RELOAD_POINTS.out, .445), returning = ease(time, RELOAD_POINTS.seat, .84);
      hand.position.copy(grip).applyMatrix4(inverse);
      hand.position.lerp(originalHand, time >= RELOAD_POINTS.seat ? returning : 1 - reach);
      hand.quaternion.copy(model.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(rotation).multiply(pose);
      hand.quaternion.slerp(originalRotation, time >= RELOAD_POINTS.seat ? returning : 1 - reach);
      // The magazine is guided home first. Open the palm, pull below its base,
      // then strike it at the .74 seat event. Keep the physical container still:
      // the hand, not the magazine, winds up for the slap. Belt boxes instead use
      // their existing box/tray/cover choreography.
      if (!options?.mountMatrix && time >= .70) {
        const tapUp = Y.clone().applyQuaternion(targetRotation);
        const palm = to.clone().addScaledVector(tapUp, -targetSize.y * .5 - .022);
        const wind = ease(time, .70, .72), strike = reloadDrive((time - .72) / .02);
        const recovery = ease(time, .76, .84);
        const tap = grip.clone().lerp(palm.clone().addScaledVector(tapUp, -.085 * (1 - strike)), wind);
        hand.position.copy(tap).applyMatrix4(inverse).lerp(originalHand, recovery);
        const palmRotation = model.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(targetRotation)
          .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, -.2)));
        hand.quaternion.slerp(palmRotation, wind).slerp(originalRotation, recovery);
      }
      root.visible = true; carried!.visible = pending && time >= RELOAD_POINTS.take && time < RELOAD_POINTS.seat;
      if (carried!.visible) {
        // Put the exact pouch visual in the same projected pose at pickup, then
        // extract it vertically, swing clear of the carrier and align the feed.
        const matrix = new THREE.Matrix4().compose(centre.clone().sub(sourceCentre.clone().multiply(scale).applyQuaternion(rotation)), rotation, scale);
        matrix.premultiply(inverse); matrix.decompose(carried!.position, carried!.quaternion, carried!.scale);
        magazine.visible = false;
        // A belt box is drawn by its own reload. Any other magazine is seen as itself, full, and never stretched: as tall as the
        // pouch's at the start, and its own size by the time it is lined up.
        if (!options?.mountMatrix) {
          if (!fresh) {
            fresh = copyLoadedMagazine(model, magazine); fresh.copy.name = 'reload-fresh-magazine'; root.add(fresh.copy);
          }
          const size = THREE.MathUtils.lerp(sourceSize.y * sourceScale.y / targetSize.y, 1, travel);
          freshSize.copy(targetScale).multiplyScalar(size); freshTurn.copy(rotation).multiply(upright);
          freshCentre.copy(wellCentre).multiply(freshSize).applyQuaternion(freshTurn);
          matrix.compose(freshCentre.negate().add(centre), freshTurn, freshSize).premultiply(inverse);
          matrix.decompose(fresh.copy.position, fresh.copy.quaternion, fresh.copy.scale); fresh.copy.visible = true;
        }
      }
      // A connected two-segment sleeve follows the wrist all the way down to
      // the selected upper, lower or side pouch, including crouch and prone.
      if (!options?.deferArm) updateArm(input);
      const phase: PouchReloadPhase = time < .445 ? 'reach' : time < RELOAD_POINTS.take ? 'grip' : time < .56 ? 'extract' : time < POUCH_INSERT_START ? 'carry' : time < RELOAD_POINTS.seat ? 'insert' : 'return';
      debug = { phase, hand: hand.getWorldPosition(new THREE.Vector3()).toArray(), magazine: carried!.visible ? centre.toArray() : null, source: from.toArray(), sourceVisible: input.model.visible };
      return true;
    },
    dispose() { fresh?.dispose(); carried?.removeFromParent(); root.removeFromParent(); geometry.dispose(); },
  };
}
