import * as THREE from 'three';
import type { RangeMotorPool } from './range-field';

/** Painted ground at each of a practice range's parking places: a ringed H for the helicopter, a bay for the Humvee. Paint only; nothing here is solid or stops a shot. */
export function createRangeMotorPools(scene: THREE.Scene, pools: readonly RangeMotorPool[], ground: (x: number, z: number) => number) {
  const root = new THREE.Group(); root.name = 'range-motor-pools'; root.userData.coverApart = true; scene.add(root);
  const paint = new THREE.MeshBasicMaterial({ color: '#d1cfaa', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const ring = new THREE.RingGeometry(5.7, 5.88, 48).rotateX(-Math.PI / 2), stripe = new THREE.BoxGeometry(1, .012, 1);
  function mark(parent: THREE.Object3D, geometry: THREE.BufferGeometry, x: number, z: number, w = 1, d = 1) {
    const mesh = new THREE.Mesh(geometry, paint); mesh.position.set(x, 0, z); mesh.scale.set(w, 1, d); mesh.raycast = () => {}; parent.add(mesh);
  }
  for (const pool of pools) {
    if (pool.helicopter) {
      const pad = new THREE.Group(); pad.position.set(pool.helicopter.x, ground(pool.helicopter.x, pool.helicopter.z) + .06, pool.helicopter.z); root.add(pad);
      mark(pad, ring, 0, 0); mark(pad, stripe, -1, 0, .28, 2.6); mark(pad, stripe, 1, 0, .28, 2.6); mark(pad, stripe, 0, 0, 2, .28);
    }
    if (pool.car) {
      const bay = new THREE.Group(); bay.position.set(pool.car.x, ground(pool.car.x, pool.car.z) + .06, pool.car.z); bay.rotation.y = pool.car.yaw; root.add(bay);
      for (const x of [-1.9, 1.9]) mark(bay, stripe, x, 0, .14, 6.4);
      for (const z of [-3.2, 3.2]) for (const x of [-1.5, 1.5]) mark(bay, stripe, x, z, .8, .14);
    }
  }
  return { root, dispose() { root.removeFromParent(); ring.dispose(); stripe.dispose(); paint.dispose(); } };
}
