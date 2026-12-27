import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { expect, it } from 'vitest';
import { namedBotLook } from './bot-looks';
import { arenaCharacterLook } from './character-looks';
import { FIGURE_JOINTS, figureTemplateFrom, setFigureTemplate } from './character-models';
import { createCharacterRig } from './character-rig';
import { KITE_COMMANDERS, KITE_OPERATORS } from './kite-operators';

const LEGS = ['thighL', 'shinL', 'thighR', 'shinR'].map(name => FIGURE_JOINTS.indexOf(name as typeof FIGURE_JOINTS[number]));
/** A mesh's corners that ride the legs, where they are drawn, by index. */
function legPoints(mesh: THREE.SkinnedMesh) {
  const p = mesh.geometry.getAttribute('position'), si = mesh.geometry.getAttribute('skinIndex'), sw = mesh.geometry.getAttribute('skinWeight'), out = new Map<number, THREE.Vector3>();
  for (let i = 0; i < p.count; i++) {
    let share = 0; for (let k = 0; k < 4; k++) if (LEGS.includes(si.getComponent(i, k))) share += sw.getComponent(i, k);
    if (share > .6 && p.getY(i) > .3 && p.getY(i) < .7) out.set(i, mesh.applyBoneTransform(i, new THREE.Vector3().fromBufferAttribute(p, i)));
  }
  return out;
}

it('keeps Black Kite\'s knee pads on their trousers however the knee bends', async () => {
  // Enough of a browser for the loader: the pictures on a model do not matter here.
  Object.assign(globalThis, { self: globalThis, createImageBitmap: async () => ({ width: 1, height: 1, close() {} }) });
  const plain = (['rifle', 'assault', 'sniper', 'tank'] as const).map(role => arenaCharacterLook({ id: `kite-${role}`, bot: true, faction: 'mercenaries', role, rank: 3 }));
  const named = [...KITE_OPERATORS, ...KITE_COMMANDERS].map(o => namedBotLook(o.name, arenaCharacterLook({ id: o.name, bot: true, faction: 'mercenaries', role: o.role, rank: 3 })));
  for (const look of new Map([...plain, ...named].map(look => [look.figure, look])).values()) {
    const id = look.figure!, file = readFileSync(`public/models/people/${id}.glb`);
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, '');
    setFigureTemplate(figureTemplateFrom(id, gltf.scene));
    for (const pose of [{ aim: 1 }, { aim: 1, crouch: 1 }, { aim: 0, velocity: { x: 0, z: -6 } }, { aim: 1, prone: true }]) {
      const rig = createCharacterRig(look, 'kite', { skinned: true }); for (let i = 0; i < 40; i++) rig.update(.04, pose);
      rig.root.updateMatrixWorld(true); rig.skinned!.skeleton.update();
      const pads = rig.root.getObjectByName('kite-sewn') as THREE.SkinnedMesh, suit = rig.root.getObjectByName('kite-figure-suit') as THREE.SkinnedMesh;
      pads.skeleton.update(); const cloth = legPoints(suit), worn = legPoints(pads);
      expect(worn.size, id).toBeGreaterThan(200);
      const index = suit.geometry.index!, faces: THREE.Triangle[] = [], near = new THREE.Vector3();
      for (let i = 0; i < index.count; i += 3) { const [a, b, c] = [0, 1, 2].map(k => cloth.get(index.getX(i + k))); if (a && b && c) faces.push(new THREE.Triangle(a, b, c)); }
      let gap = 0; for (const point of worn.values()) gap = Math.max(gap, Math.min(...faces.map(face => face.closestPointToPoint(point, near).distanceTo(point))));
      // The pad is 18 mm thick, and spans the folds under it.
      expect(gap, `${id} ${JSON.stringify(pose)}`).toBeLessThan(.03);
      rig.dispose();
    }
  }
}, 60_000);
