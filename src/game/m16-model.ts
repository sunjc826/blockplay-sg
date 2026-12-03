import * as THREE from 'three';
import { createModelKit } from './supply-model-kit';
import { mergeStaticParts } from './weapon-part-merge';

/** A low-poly silhouette shared by the store, carried weapon and HUD artwork. */
export function buildM16() {
  const id = 'm16-inspired';
  const { root, material, mesh, box, cylinder } = createModelKit(id);
  const steel = material('#454b4e', .55, .65), furniture = material('#333932', .85), dark = material('#222726', .8);
  steel.name = 'Metal anodised'; furniture.name = 'Polymer'; dark.name = 'Dark metal';
  const profile = (points: [number, number][], width: number, finish: THREE.Material, parent = root) => {
    const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
    geo.rotateY(-Math.PI / 2);
    geo.translate(width / 2, 0, 0);
    return mesh(parent, geo, finish);
  };
  // The sloping stock, tapered fore-end and open carry handle define the side view.
  profile([[.13,.212],[.405,.202],[.414,.103],[.382,.099],[.22,.145],[.13,.165]], .055, furniture);
  box(root, .059, .108, .014, dark, 0, .153, .41).rotation.x = -.085;
  box(root, .057, .062, .25, steel, 0, .18, .035).name = id + '__receiver';
  profile([[.16,.153],[.092,.153],[.071,.125],[.112,.048],[.152,.055],[.126,.126]], .038, furniture);
  box(root, .022, .010, .093, steel, 0, .118, .043);
  box(root, .023, .032, .011, steel, 0, .134, .004);
  const magazine = new THREE.Group();
  magazine.name = id + '__magazine'; magazine.position.set(0, .16, -.047); root.add(magazine);
  profile([[.034,0],[.036,-.067],[.023,-.138],[-.047,-.132],[-.032,-.063],[-.033,0]], .034, steel, magazine);
  for (const z of [-.018, .002, .021]) box(magazine, .036, .076, .004, dark, 0, -.079, z).rotation.x = .12;
  const barrel = (front: number, back: number, length: number, finish: THREE.Material, z: number) => {
    cylinder(root, back, front, length, finish, 0, .188, z, 12).rotation.x = Math.PI / 2;
  };
  barrel(.013, .014, .22, steel, -.465);
  barrel(.029, .049, .29, furniture, -.231);
  for (let i = 0; i < 7; i++) {
    const radius = .046 - i * .0022;
    barrel(radius, radius + .001, .009, dark, -.113 - i * .032);
  }
  barrel(.019, .019, .043, dark, -.568);
  profile([[.137,.21],[.112,.21],[.093,.262],[.123,.272]], .041, steel);
  profile([[-.072,.21],[-.094,.21],[-.069,.272],[-.044,.261]], .041, steel);
  box(root, .042, .016, .199, steel, 0, .266, .027);
  mesh(root, new THREE.TorusGeometry(.018, .0045, 8, 20), dark, 0, .297, .115).name = id + '__rear-sight';
  box(root, .022, .018, .017, dark, 0, .278, .115);
  profile([[-.343,.19],[-.361,.19],[-.397,.264],[-.386,.27]], .018, steel);
  box(root, .018, .083, .016, steel, 0, .23, -.391);
  box(root, .007, .033, .008, dark, 0, .2795, -.391).name = id + '__front-sight';
  box(root, .063, .012, .017, dark, 0, .216, .142).name = id + '__charging-handle';
  // Ejection port on the right of the receiver, and its sprung cover: shut until
  // the first shot throws it open, hinged along the port's lower edge.
  box(root, .002, .017, .05, dark, .0288, .19, .016);
  const cover = new THREE.Group(); cover.name = id + '__dust-cover'; cover.position.set(.0302, .1805, .016); root.add(cover);
  box(cover, .0022, .02, .054, steel, 0, .0098, 0); box(cover, .0034, .004, .02, dark, .0006, .017, 0);
  for (const [name, x, y, z] of [['muzzle', 0, .188, -.59], ['eject', .031, .185, .016]] as const) {
    const node = new THREE.Object3D(); node.name = id + '__socket_' + name; node.position.set(x, y, z); root.add(node);
  }
  root.userData.weaponHands = { right: [.024, .095, .12], support: [-.033, .154, -.22], magazine: [-.025, .075, -.047] };
  mergeStaticParts(root);
  return root;
}
