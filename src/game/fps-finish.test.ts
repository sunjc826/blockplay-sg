import { expect, it } from 'vitest';
import * as THREE from 'three';
import { hitFinish, struckColour } from './fps-finish';
import { hitSurface } from './fps-surfaces';

const mesh = (color: string, extra: THREE.MeshStandardMaterialParameters = {}, name = '') => { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color, roughness: .76, ...extra })); m.name = name; return m; };
const face = { a: 0, b: 1, c: 2, normal: new THREE.Vector3(), materialIndex: 0 };
const read = (object: THREE.Mesh, normalY = 0, instanceId?: number) => hitFinish({ object, face, faceIndex: 0, instanceId }, normalY).finish;

it('tells apart what the districts build out of one plain material', () => {
  // Shophouse walls, an HDB grey, a terracotta roof, a tower's glass, a container and a shutter, as the maps colour them.
  for (const wall of ['#e8e0cf', '#d9b86a', '#9fb4c6', '#e4ded0', '#b23a2c']) expect(read(mesh(wall)), wall).toBe('plaster');
  expect(read(mesh('#aaa99f'))).toBe('concrete');
  expect(read(mesh('#b4654a'), .8)).toBe('brick'); expect(read(mesh('#9a5a44'))).toBe('brick');
  expect(read(mesh('#5f8798', { metalness: .42, roughness: .18 }))).toBe('glass'); expect(read(mesh('#6287ab', { metalness: .08, roughness: .3 }))).toBe('glass');
  expect(read(mesh('#2f6b78', { roughness: .58 }))).toBe('painted'); expect(read(mesh('#5d676c', { metalness: .4, roughness: .5 }))).toBe('painted');
  expect(read(mesh('#a6afb2', { metalness: .7, roughness: .24 }))).toBe('metal');
  expect(read(mesh('#8d979b', { metalness: .4, roughness: .5, transparent: true, opacity: .38 }))).toBe('metal');
});
it('reads the ground by what it is laid with', () => {
  expect(read(mesh('#565c5f', { roughness: .9 }), 1)).toBe('asphalt'); expect(read(mesh('#b6b5af', { roughness: .88 }), 1)).toBe('stone');
  // Tuas's grass is too dull for the seven kinds, which call it concrete.
  expect(hitSurface({ object: mesh('#829767'), face, faceIndex: 0 }, 1)).toBe('concrete'); expect(read(mesh('#829767'), 1)).toBe('turf');
  expect(read(mesh('#d8cda6', { roughness: .9 }), 1)).toBe('sand'); expect(read(mesh('#e6dcc2'), 1)).toBe('stone');
  const bare = mesh('#7a6249', { roughness: .96 }); bare.userData.terrain = true; expect(read(bare, 1)).toBe('dirt');
});
it('separates a trunk from a plank and leaves bodies alone', () => {
  // A trunk is painted by corner and matt, just as a hill is.
  expect(read(mesh('#7b6148'))).toBe('wood'); const trunk = mesh('#56432f', { vertexColors: true, roughness: .92 }); (trunk.material as THREE.Material).name = 'tree bark wood'; expect(read(trunk)).toBe('bark');
  const figure = new THREE.Group(), limb = mesh('#b0b8bb', { metalness: .9 }); figure.userData.impactSurface = 'flesh'; figure.add(limb);
  expect(hitFinish({ object: limb, face, faceIndex: 0 })).toEqual({ kind: 'flesh', finish: 'flesh' });
});
it('reads the colour of a copy and of a corner, not the white box they are made from', () => {
  const copies = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ roughness: .82 }), 2);
  copies.setColorAt(0, new THREE.Color('#d9b86a')); copies.setColorAt(1, new THREE.Color('#b4654a'));
  expect(read(copies, 0, 0)).toBe('plaster'); expect(read(copies, 0, 1)).toBe('brick');
  expect(hitFinish({ object: copies, face, faceIndex: 0, instanceId: 0 }).colour).toBe('#d9b86a');
  const hill = mesh('#ffffff', { vertexColors: true, roughness: .96 }), count = hill.geometry.getAttribute('position').count;
  const paint = (hex: string) => { const c = new THREE.Color(hex); hill.geometry.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => c.toArray()).flat(), 3)); };
  paint('#7d9661'); expect(read(hill, .9)).toBe('turf'); expect(read(hill, .3)).toBe('turf'); paint('#7a6249'); expect(read(hill, .9)).toBe('dirt'); paint('#aaa99f'); expect(read(hill, .2)).toBe('concrete');
});
it('sheds leaves from plants only', () => {
  expect(read(mesh('#42653b', { roughness: .9 }))).toBe('foliage');
  // A green container in Tuas and a jade shutter in Katong, which the seven kinds call leaves.
  for (const [colour, roughness, finish] of [['#4f7a45', .58, 'painted'], ['#2f6b52', .76, 'plaster']] as const) {
    expect(hitSurface({ object: mesh(colour, { roughness }), face, faceIndex: 0 })).toBe('foliage'); expect(read(mesh(colour, { roughness }))).toBe(finish);
  }
  expect(read(mesh('#a8563a', { roughness: .58 }))).toBe('painted'); expect(read(mesh('#39464a'))).toBe('painted');
  const shop = mesh('#39464a'); (shop.material as THREE.Material).userData.nightShopWindow = ['kopitiam']; expect(read(shop)).toBe('glass');
});
it('does not take a picture\'s white backing for the colour of the wall', () => {
  const poster = mesh('#ffffff', { map: new THREE.Texture() }), colour = new THREE.Color();
  expect(struckColour({ object: poster, face, faceIndex: 0 }, colour)).toBe(false);
  expect(hitFinish({ object: poster, face, faceIndex: 0 }).colour).toBeUndefined();
});
