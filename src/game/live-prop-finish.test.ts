import { expect, it } from 'vitest';
import * as THREE from 'three';
import { FINISH_KINDS, SURFACE_LOOKS } from './fps-surfaces';
import { hitFinish } from './fps-finish';
import { CAR_PAINTS } from './live-prop-machines';
import { propFinish } from './live-prop-finish';
import { LIVE_PROPS, type LivePropKind } from './live-props';

it('says what every live prop is made of', () => {
  for (const kind of Object.keys(LIVE_PROPS) as LivePropKind[]) { const { finish, colour } = propFinish({ kind, x: 0, y: 3, z: 0, yaw: 0 }, 2, 3.3); expect(FINISH_KINDS, kind).toContain(finish); expect(colour).toMatch(/^#[0-9a-f]{6}$/); }
});
it('breaks a car\'s windows, rings on its body and flakes its own paint', () => {
  const car = { kind: 'car' as const, x: 0, y: 2, z: 0, yaw: 0 };
  expect(propFinish(car, 2, 2.6)).toEqual({ finish: 'painted', colour: CAR_PAINTS[2] }); expect(SURFACE_LOOKS.painted.sound).toBe('metal');
  expect(propFinish(car, 2, 3.2).finish).toBe('glass'); expect(propFinish(car, 2, 3.47, 1).finish).toBe('painted');
});
it('is asked by the undrawn box a round stops on', () => {
  const box = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ visible: false })); box.userData.struckAs = (at: THREE.Vector3, normalY: number) => propFinish({ kind: 'vending', x: 0, y: 0, z: 0, yaw: 0 }, 0, at.y, normalY);
  const face = { a: 0, b: 1, c: 2, normal: new THREE.Vector3(), materialIndex: 0 };
  expect(hitFinish({ object: box, face, faceIndex: 0, point: new THREE.Vector3(0, 1.4, 0) }).finish).toBe('glass'); expect(hitFinish({ object: box, face, faceIndex: 0, point: new THREE.Vector3(0, .4, 0) }).finish).toBe('painted');
});
