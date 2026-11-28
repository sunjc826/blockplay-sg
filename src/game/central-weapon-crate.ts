import * as THREE from 'three';
import { mergeStaticParts } from './weapon-part-merge';

/** The central match reward. Its signal and reflective markings read from all four approaches. */
export function buildCentralWeaponCrate(tierColor: string) {
  const crate = new THREE.Group();
  crate.name = 'central-weapon-crate';
  const shell = new THREE.MeshStandardMaterial({ color: '#f47527', roughness: .67 });
  const frame = new THREE.MeshStandardMaterial({ color: '#263039', roughness: .78 });
  const webbing = new THREE.MeshStandardMaterial({ color: '#f5e9bd', roughness: .88 });
  const signal = new THREE.MeshBasicMaterial({ color: tierColor });
  function box(material: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    part.position.set(x, y, z);
    crate.add(part);
    return part;
  }

  box(frame, 0, .09, 0, 1.65, .18, 1.02);
  box(shell, 0, .51, 0, 1.56, .72, .94);
  box(frame, 0, .87, 0, 1.64, .08, 1.01);
  box(shell, 0, .96, 0, 1.61, .12, .98);
  for (const x of [-.52, .52]) {
    box(webbing, x, .59, 0, .13, .90, 1.03);
    for (const side of [-1, 1]) {
      box(frame, x, .69, side * .52, .19, .17, .035);
      box(webbing, x, .69, side * .54, .09, .045, .015);
    }
  }
  for (const side of [-1, 1]) {
    box(frame, 0, .47, side * .479, .62, .36, .024);
    // Two light bars form the same downward chevron on either broad face.
    for (const sign of [-1, 1]) {
      box(signal, sign * .10, .47, side * .50, .26, .07, .02).rotation.z = sign * .54;
    }
    box(frame, side * .79, .55, 0, .045, .18, .42);
    box(signal, side * .816, .55, 0, .015, .05, .28);
  }
  box(frame, 0, 1.05, 0, .39, .08, .32);
  box(signal, 0, 1.10, 0, .25, .035, .20);
  // An elevated diamond remains legible above low cover. Depth testing lets walls occlude it.
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(.29), signal);
  beacon.scale.y = 1.45;
  beacon.position.y = 2.25;
  crate.add(beacon);
  mergeStaticParts(crate);
  crate.traverse(node => { node.userData.fpsEffect = true; node.raycast = () => {}; });
  return crate;
}
