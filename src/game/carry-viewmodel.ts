import * as THREE from 'three';
import { createViewmodelHand } from './fps-viewmodel-hand';
import { STOCK_SIZE, type StockModels } from './stock-models';
import { isHeavy, type StockKind } from './stock-take';

/** Something heavy in both the player's arms (stock-take). `up` is how far it is raised and the gun lowered. */
export interface CarryHold { kind: StockKind | null; up: number }
export const createCarryHold = (): CarryHold => ({ kind: null, up: 0 });
/** `kind` is what they have in their arms now, or nothing once it is on its way to the ground. */
export function advanceCarry(hold: CarryHold, kind: StockKind | undefined, dt: number) {
  const held = isHeavy(kind);
  if (held) hold.kind = kind!;
  hold.up = held ? Math.min(1, hold.up + dt / .3) : Math.max(0, hold.up - dt / .16);
  if (hold.up === 0) hold.kind = null;
}
/** Where the eye's height is above each one's top, and how far up it the hands take hold. */
const HOLD = { generator: { under: .2, grip: .45 }, durians: { under: .13, grip: .23 } } as Partial<Record<StockKind, { under: number; grip: number }>>;
const ease = (t: number) => t * t * (3 - 2 * t);
const FINGERS = new THREE.Vector3(0, -.34, -1).normalize(), THUMB = new THREE.Vector3(0, 1, -.34).normalize();

/** The thing itself, seen over the top of it, with a hand on either side. */
export function createCarryViewmodel(parent: THREE.Object3D, models: StockModels) {
  const root = new THREE.Group(), load = new THREE.Group(); root.name = 'carry-hands'; root.visible = false; root.add(load); parent.add(root);
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [], material = (color: string) => { const m = new THREE.MeshStandardMaterial({ color, roughness: .8 }); materials.push(m); return m; };
  const kit = { glove: material('#474b39'), pad: material('#202722'), sleeve: material('#626a50'),
    mesh: (into: THREE.Object3D, geometry: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { geometries.push(geometry); const o = new THREE.Mesh(geometry, m); o.position.set(x, y, z); into.add(o); return o; } };
  const hands = ([-1, 1] as const).map(side => {
    const hand = createViewmodelHand(side < 0, kit), across = THUMB.clone().multiplyScalar(-side);
    hand.group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, FINGERS, new THREE.Vector3().crossVectors(across, FINGERS)));
    hand.setGrip(.42, 0, 0); load.add(hand.group); return { side, hand };
  });
  let shown: StockKind, mesh: THREE.Mesh | undefined;
  function take(kind: StockKind) {
    mesh?.removeFromParent(); shown = kind; mesh = models.create(kind); mesh.castShadow = mesh.receiveShadow = false; load.add(mesh);
    const [w] = STOCK_SIZE[kind];
    for (const { side, hand } of hands) hand.group.position.set(side * (w / 2 + .022), HOLD[kind]?.grip ?? .2, -.02);
  }
  // Something is in them from the start, so that its shader is built with everything else's.
  take('generator');
  return {
    root,
    /** Poses it for this frame, or hides it. Returns how far down the gun is, 0 to 1. `stride` runs with the walk. */
    update(hold: CarryHold, stride = 0, pace = 0, aspect = 1) {
      root.visible = hold.up > 0 && !!hold.kind; if (!root.visible) return 0;
      if (shown !== hold.kind) take(hold.kind!);
      const raised = ease(hold.up), narrow = Math.min(1, Math.max(.55, aspect * .8)), h = STOCK_SIZE[shown][1];
      load.scale.setScalar(narrow);
      load.position.set(Math.sin(stride) * .014 * pace, -(HOLD[shown]?.under ?? .2) - h * narrow - (1 - raised) * .5 - Math.abs(Math.cos(stride)) * .016 * pace, -.62 + (1 - raised) * .1);
      load.rotation.set(.1 + (1 - raised) * .5, Math.sin(stride) * .012 * pace, Math.sin(stride) * .02 * pace);
      return raised;
    },
    dispose() { root.removeFromParent(); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); },
  };
}
