import * as THREE from 'three';
import { mergeStaticParts } from './weapon-part-merge';

/** The central match reward. Each moving assembly keeps its own pivot after batching. */
export function buildCentralWeaponCrate(tierColor: string) {
  const crate = new THREE.Group();
  crate.name = 'central-weapon-crate';
  const shell = new THREE.MeshStandardMaterial({ color: '#f47527', roughness: .67 });
  const frame = new THREE.MeshStandardMaterial({ color: '#263039', roughness: .78 });
  const webbing = new THREE.MeshStandardMaterial({ color: '#f5e9bd', roughness: .88 });
  const padding = new THREE.MeshStandardMaterial({ color: '#8c9790', roughness: .95 });
  const signal = new THREE.MeshBasicMaterial({ color: tierColor });
  function box(material: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, parent = crate) {
    const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }

  box(frame, 0, .09, 0, 1.65, .18, 1.02);
  for (const side of [-1, 1]) {
    box(shell, 0, .51, side * .44, 1.56, .72, .06);
    box(shell, side * .75, .51, 0, .06, .72, .82);
    box(frame, 0, .87, side * .47, 1.64, .08, .07);
    box(frame, side * .785, .87, 0, .07, .08, .87);
    box(frame, 0, .47, side * .479, .62, .36, .024);
    for (const sign of [-1, 1]) {
      box(signal, sign * .10, .47, side * .50, .26, .07, .02).rotation.z = sign * .54;
    }
    box(frame, side * .79, .55, 0, .045, .18, .42);
    box(signal, side * .816, .55, 0, .015, .05, .28);
  }

  const lid = new THREE.Group();
  lid.name = 'crate-lid';
  lid.position.set(0, .91, -.49);
  crate.add(lid);
  box(shell, 0, .05, .49, 1.61, .12, .98, lid);
  box(frame, 0, -.025, .49, 1.42, .035, .79, lid);
  box(frame, 0, .14, .49, .39, .08, .32, lid);
  box(signal, 0, .19, .49, .25, .035, .20, lid);

  const latches: THREE.Group[] = [];
  for (const x of [-.52, .52]) {
    box(webbing, x, .12, .49, .13, .024, 1.01, lid);
    for (const side of [-1, 1]) {
      box(webbing, x, .51, side * .48, .13, .74, .035);
      box(webbing, x, .05, .49 + side * .497, .13, .12, .025, lid);
    }
    const latch = new THREE.Group();
    latch.position.set(x, .76, .515);
    crate.add(latch);
    box(frame, 0, .08, 0, .19, .20, .045, latch);
    box(webbing, 0, .09, .03, .09, .045, .015, latch);
    latches.push(latch);
  }

  const tray = new THREE.Group();
  tray.name = 'crate-retrieval-tray';
  tray.position.y = .55;
  crate.add(tray);
  box(frame, 0, 0, 0, 1.39, .07, .76, tray);
  box(padding, 0, .047, 0, 1.35, .024, .72, tray);
  const display = new THREE.Group();
  display.name = 'crate-weapon';
  display.visible = false;
  tray.add(display);

  function mountWeapon(model: THREE.Group) {
    // Muzzle along the long edge, tipped toward the open lid so the profile reads from standing height.
    model.rotation.set(.38, Math.PI / 2, -Math.PI / 2);
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3();
    model.traverseVisible(node => {
      if (!(node instanceof THREE.Mesh)) return;
      if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
      bounds.union(node.geometry.boundingBox!.clone().applyMatrix4(node.matrixWorld));
    });
    const size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3());
    const scale = Math.min(1, 1.31 / size.x, .23 / size.y, .68 / size.z);
    display.scale.setScalar(scale);
    display.position.set(-center.x * scale, .06 - bounds.min.y * scale, -center.z * scale);
    model.traverse(node => { node.userData.fpsEffect = true; node.raycast = () => {}; });
    display.add(model);
  }

  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(.29), signal);
  beacon.scale.y = 1.45;
  beacon.position.y = 2.25;
  crate.add(beacon);
  mergeStaticParts(crate);
  crate.traverse(node => { node.userData.fpsEffect = true; node.raycast = () => {}; });

  let shown: number | undefined;
  function updateClaim(progress: number, dt: number) {
    // Smooth the steps between host snapshots; an interrupted claim runs the sequence in reverse.
    if (progress === shown) return;
    const previous = shown ?? progress;
    shown = THREE.MathUtils.damp(previous, progress, progress > previous ? 18 : 10, dt);
    if (Math.abs(shown - progress) < .001) shown = progress;
    display.visible = shown > .12;
    const release = THREE.MathUtils.smoothstep(shown, 0, .17);
    for (const latch of latches) latch.rotation.x = release * 1.15;
    lid.rotation.x = -1.86 * THREE.MathUtils.smoothstep(shown, .12, .73);
    tray.position.y = .55 + .43 * THREE.MathUtils.smoothstep(shown, .55, .94);
  }
  return { root: crate, updateClaim, mountWeapon };
}
