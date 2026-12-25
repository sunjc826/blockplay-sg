import * as THREE from 'three';
import { createViewmodelHand } from './fps-viewmodel-hand';
import { GESTURE_SECONDS, type GestureId } from './gestures';

/** The gesture this player is making, on their own screen. `up` is how far the hand is raised and the gun lowered. */
export interface GestureHold { id: GestureId | null; age: number; up: number }
export const createGestureHold = (): GestureHold => ({ id: null, age: 0, up: 0 });
export function startGesture(hold: GestureHold, id: GestureId) { hold.id = id; hold.age = 0; hold.up = Math.min(hold.up, .3); }
/** `going` is false once it has been ended; the hand goes down before it is forgotten. */
export function advanceGesture(hold: GestureHold, going: boolean, dt: number) {
  if (!hold.id) return;
  hold.age += dt;
  hold.up = going && hold.age < GESTURE_SECONDS[hold.id] ? Math.min(1, hold.up + dt / .24) : Math.max(0, hold.up - dt / .2);
  if (hold.up === 0) hold.id = null;
}
type V = readonly [number, number, number];
interface Held { at: V; fingers: V; thumb: V; grip: number }
/** For the right hand: the palm faces thumb × fingers. */
const POSES: Partial<Record<GestureId, Held>> = {
  wave: { at: [.2, -.05, -.5], fingers: [.05, 1, -.08], thumb: [-1, 0, .1], grip: .04 },
  thumbs: { at: [.13, -.12, -.5], fingers: [-.42, -.2, -.88], thumb: [-.15, .95, -.15], grip: .97 },
  salute: { at: [.24, .13, -.3], fingers: [-.9, .34, -.2], thumb: [-.1, .3, 1], grip: .03 },
};
const STOW: V = [.3, -.6, -.36], ease = (t: number) => t * t * (3 - 2 * t);
export function createGestureViewmodel(parent: THREE.Object3D) {
  const root = new THREE.Group(); root.name = 'gesture-hand'; root.visible = false; parent.add(root);
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [], material = (color: string) => { const m = new THREE.MeshStandardMaterial({ color, roughness: .8 }); materials.push(m); return m; };
  const hand = createViewmodelHand(false, { glove: material('#474b39'), pad: material('#202722'), sleeve: material('#626a50'),
    mesh: (into, geometry, m, x = 0, y = 0, z = 0) => { geometries.push(geometry); const o = new THREE.Mesh(geometry, m); o.position.set(x, y, z); into.add(o); return o; } });
  root.add(hand.group);
  const fingers = new THREE.Vector3(), thumb = new THREE.Vector3(), across = new THREE.Vector3(), up = new THREE.Vector3(), basis = new THREE.Matrix4();
  return {
    root,
    /** Poses the hand for this frame, or hides it. Returns how far down the gun is, 0 to 1. */
    update(hold: GestureHold, aspect = 1) {
      const pose = hold.id ? POSES[hold.id] : undefined, raised = ease(hold.up); root.visible = !!pose && hold.up > 0;
      if (!pose) return raised;
      const narrow = Math.min(1, Math.max(.4, aspect * .85)), swing = hold.id === 'wave' ? Math.sin(hold.age * 9) * raised : 0;
      hand.group.position.set((STOW[0] + (pose.at[0] - STOW[0]) * raised + swing * .035) * narrow, STOW[1] + (pose.at[1] - STOW[1]) * raised, STOW[2] + (pose.at[2] - STOW[2]) * raised);
      fingers.set(...pose.fingers); fingers.x += swing * .28; fingers.normalize(); thumb.set(...pose.thumb); thumb.addScaledVector(fingers, -thumb.dot(fingers)).normalize();
      across.copy(thumb).negate(); hand.group.quaternion.setFromRotationMatrix(basis.makeBasis(across, fingers, up.crossVectors(across, fingers)));
      hand.setGrip(pose.grip, 0, hold.id === 'thumbs' ? 1 : 0);
      return raised;
    },
    dispose() { root.removeFromParent(); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); },
  };
}
