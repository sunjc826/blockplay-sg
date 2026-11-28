import * as THREE from 'three';
import { WHITE_HORSE } from './mobility-aids';

function workshop() {
  const root = new THREE.Group();
  const materials = new Map<number, THREE.MeshStandardMaterial>();
  function shape(parent: THREE.Group, geometry: THREE.BufferGeometry, color: number, x: number, y: number, z: number) {
    let material = materials.get(color);
    if (!material) { material = new THREE.MeshStandardMaterial({ color, roughness: .86, flatShading: true }); materials.set(color, material); }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh);
    return mesh;
  }
  function oval(parent: THREE.Group, color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const part = shape(parent, new THREE.SphereGeometry(1, 10, 8), color, x, y, z);
    part.scale.set(w, h, d); return part;
  }
  return { root, shape, oval };
}

/** Model faces local -Z so the bridle follows the rider's heading. */
export function buildWhiteHorse() {
  const { root, oval, shape } = workshop();
  root.name = 'White Horse';
  // The mount has no damage model and must not intercept the rider's own gameplay rays.
  root.userData.fpsEffect = true;
  const coat = 0xe9e7dc, mane = 0xc4beac, leather = 0x593826, hoof = 0x484239;
  oval(root, coat, 0, 1.25, .04, .39, .48, .94);
  oval(root, coat, 0, 1.57, -.65, .26, .64, .33).rotation.x = -.45;
  oval(root, mane, 0, 1.78, -.52, .095, .5, .16).rotation.x = -.42;
  oval(root, coat, 0, 1.99, -.99, .21, .25, .43).rotation.x = -.36;
  oval(root, 0xb8afa0, 0, 1.88, -1.29, .16, .15, .19);
  oval(root, mane, 0, .99, .93, .12, .48, .15).rotation.x = -.26;
  oval(root, 0x344f50, 0, 1.59, .03, .402, .17, .44);
  oval(root, leather, 0, 1.69, .05, .32, .14, .35);
  for (const side of [-1, 1]) {
    oval(root, coat, side * .12, 2.26, -.88, .069, .17, .075).rotation.z = -side * .18;
    oval(root, 0x24221e, side * .193, 2.05, -1.06, .026, .036, .042);
    oval(root, leather, side * .202, 1.94, -.99, .017, .026, .31).rotation.x = -.3;
    oval(root, leather, side * .24, 1.77, -.63, .017, .018, .51).rotation.x = -.25;
    oval(root, leather, side * .35, 1.36, .07, .035, .27, .04);
    shape(root, new THREE.TorusGeometry(.078, .014, 5, 10), 0xa5a49c, side * .36, 1.12, .07).rotation.y = Math.PI / 2;
  }
  const legs: THREE.Group[] = [];
  for (const fore of [-1, 1]) for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(side * .245, 1.18, fore * .56); root.add(leg); legs.push(leg);
    oval(leg, coat, 0, -.24, 0, .12, .36, .17);
    oval(leg, coat, 0, -.74, .02, .075, .35, .086);
    oval(leg, hoof, 0, -1.09, -.01, .082, .084, .12);
  }
  let phase = 0;
  return { root, update(speed: number, dt: number) {
    phase += dt * Math.min(14, 2 + speed * 1.3);
    legs.forEach((leg, i) => { leg.rotation.x = Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * Math.min(.58, speed * .09); });
  } };
}

export function mobilityModel(id: string) {
  if (id === WHITE_HORSE) return buildWhiteHorse().root;
  const { root, oval, shape } = workshop();
  const olive = 0x566044, black = 0x323633, alloy = 0x89928c;
  const ring = (x: number, y: number, radius: number, color: number) => shape(root, new THREE.TorusGeometry(radius, .022, 6, 24), color, x, y, 0);
  const rail = (x: number, y: number, h: number) => shape(root, new THREE.BoxGeometry(.04, h, .055), alloy, x, y, 0);
  if (id === 'aid-kneepads' || id === 'aid-low-profile') {
    for (const x of [-.14, .14]) {
      ring(x, 0, .105, black); oval(root, olive, x, 0, .03, .107, .14, .047);
      oval(root, black, x, 0, .061, .083, .107, .034);
      if (id === 'aid-low-profile') oval(root, olive, x, .22, .03, .075, .087, .04);
    }
  } else if (id === 'aid-sling' || id === 'aid-snap-fit') {
    const loop = ring(0, 0, .2, olive); loop.scale.set(.53, 1.35, 1); loop.rotation.z = -.42;
    shape(root, new THREE.BoxGeometry(.073, .045, .04), alloy, .15, .11, .008);
    if (id === 'aid-snap-fit') oval(root, black, -.13, -.12, .02, .08, .14, .047);
  } else {
    const frame = id === 'aid-one-trip' || id === 'aid-kaki';
    if (frame) rail(0, -.14, .29).rotation.z = Math.PI / 2;
    for (const side of [-1, 1]) {
      const strap = ring(side * .1, .06, .12, olive); strap.scale.set(.65, 1.45, 1); strap.rotation.y = side * .46;
      if (frame) rail(side * .13, 0, .46);
      if (id === 'aid-harness' || id === 'aid-one-trip') oval(root, olive, side * .11, -.12, .035, .10, .105, .063);
      if (id === 'aid-kaki') {
        rail(side * .17, -.35, .47); oval(root, black, side * .17, -.56, 0, .062, .063, .05);
        rail(side * .17, -.73, .31); rail(side * .23, .05, .29).rotation.z = side * .28;
      }
    }
    const belt = ring(0, -.12, .15, black); belt.scale.z = .55; belt.rotation.x = Math.PI / 2;
  }
  return root;
}
