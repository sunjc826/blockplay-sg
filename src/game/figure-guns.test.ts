import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createCharacterRig } from './character-rig';
import { createFigureGuns, lightGun, type FigureGuns } from './figure-guns';
import { FPS_WEAPONS } from './fps-rules';
import { buildServiceWeapon } from './service-weapon-models';
import { DEFAULT_VARIANTS } from './weapon-family-ids';

/** Asks for a gun and waits for it. */
const finished = (guns: FigureGuns, variant: string, skin?: string) => { let gun = guns.find(variant, skin); while (gun === undefined && guns.work()); return gun ?? guns.find(variant, skin); };
const triangles = (root: THREE.Object3D) => { let n = 0; root.traverse(o => { if (o instanceof THREE.Mesh) n += (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3; }); return n; };
/** The two loaded models are files; every other family is built in code. */
const FAMILIES = FPS_WEAPONS.map((_, family) => family).filter(family => family > 1);

describe('the guns other people are seen holding', () => {
  it('are far lighter than the ones in the player\'s hands, and the same size', () => {
    for (const family of FAMILIES) {
      const root = buildServiceWeapon(FPS_WEAPONS[family].id)!, full = triangles(root), near = lightGun(root, 'near'), far = lightGun(root, 'far'), id = FPS_WEAPONS[family].id;
      const size = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); return g.boundingBox!.getSize(new THREE.Vector3()); }, box = new THREE.Box3(); root.updateMatrixWorld(true); root.traverseVisible(o => { if (o instanceof THREE.Mesh) box.expandByObject(o); }); const whole = box.getSize(new THREE.Vector3());
      const count = (g: THREE.BufferGeometry) => g.getAttribute('position').count / 3;
      expect(count(near), id).toBeLessThan(Math.min(5000, full)); expect(count(far), id).toBeLessThan(count(near) * .7);
      expect(Math.abs(size(near).z - whole.z), id).toBeLessThan(.03); expect(Math.abs(size(near).y - whole.y), id).toBeLessThan(.02);
      for (const value of near.getAttribute('position').array) if (!Number.isFinite(value)) throw new Error(`${id} has a broken point`);
    }
  });
  it('are made once, shared, and only for things that are guns', () => {
    const guns = createFigureGuns(family => family > 1 ? buildServiceWeapon(FPS_WEAPONS[family].id) : null);
    // Put in hand when first asked for, however often it is asked for, and made a step at a time.
    expect(guns.find('m16-service')).toBeUndefined(); expect(guns.find('m16-service')).toBeUndefined(); let steps = 1; while (guns.work()) { steps++; expect(guns.size).toBe(0); } expect(steps).toBeGreaterThan(4); expect(guns.size).toBe(1);
    const gun = guns.find('m16-service'); expect(gun).toBeTruthy(); expect(guns.find('m16-service')).toBe(gun); expect(guns.find('m16-service', 'no-such-skin')).toBe(gun); expect(guns.work()).toBe(false);
    expect(guns.find('rig-ilbv')).toBeNull(); expect(guns.find('no-such-gun')).toBeNull();
    // Its model has not loaded: nothing to make yet, and asked again later.
    expect(guns.find('sar-issued')).toBeUndefined(); expect(guns.work()).toBe(false); guns.dispose(); expect(guns.size).toBe(0);
  });
  it('leave the model as it was, even when stopped half way', () => {
    const root = buildServiceWeapon('m16-inspired')!, before = root.children.length, material = (root.children.find(c => c instanceof THREE.Mesh) as THREE.Mesh).material, guns = createFigureGuns(() => root);
    guns.find('m16-service'); guns.work(); guns.work(); guns.work(); expect(root.children.length).toBeGreaterThan(before); guns.dispose(); expect(root.children).toHaveLength(before); expect((root.children.find(c => c instanceof THREE.Mesh) as THREE.Mesh).material).toBe(material);
  });
  it('are within reach of both hands, butt to the shoulder', () => {
    const guns = createFigureGuns(family => family > 1 ? buildServiceWeapon(FPS_WEAPONS[family].id) : null);
    for (const family of FAMILIES) {
      const gun = finished(guns, DEFAULT_VARIANTS[family]); if (!gun || FPS_WEAPONS[family].requiresMount) continue;
      const rig = createCharacterRig({ skin: '#a87', hair: '#222', top: '#454', bottom: '#343', shoes: '#111', weapon: 'rifle' }, 'holder', { skinned: true }), id = FPS_WEAPONS[family].id; rig.hold(gun);
      for (let i = 0; i < 30; i++) rig.update(1 / 30, { velocity: { x: 0, z: 0 }, aim: 1 }); rig.root.updateMatrixWorld(true);
      const inGun = (joint: THREE.Object3D) => rig.weapon!.worldToLocal(joint.getWorldPosition(new THREE.Vector3()));
      // A wrist is a palm's length from what the palm is on.
      expect(inGun(rig.joints.handR).distanceTo(gun.grip), id).toBeLessThan(.13); expect(inGun(rig.joints.handL).distanceTo(gun.support), id).toBeLessThan(.13);
      expect(rig.weapon!.worldToLocal(rig.muzzle!.getWorldPosition(new THREE.Vector3())).distanceTo(gun.muzzle), id).toBeLessThan(1e-6);
      rig.dispose();
    }
  });
  it('take the place of the plain gun without another draw, and give it back', () => {
    const guns = createFigureGuns(family => buildServiceWeapon(FPS_WEAPONS[family].id)), gun = finished(guns, 'm16-service')!, rig = createCharacterRig({ skin: '#a87', hair: '#222', top: '#454', bottom: '#343', shoes: '#111', weapon: 'rifle' }, 'holder', { skinned: true });
    const drawn = () => rig.weapon!.children.filter(child => child instanceof THREE.Mesh && child.visible) as THREE.Mesh[], plain = drawn(); expect(plain).toHaveLength(1);
    rig.hold(gun); expect(drawn()).toHaveLength(1); expect(drawn()[0].geometry).toBe(gun.near); rig.hold(gun, true); expect(drawn()[0].geometry).toBe(gun.far);
    rig.hold(null); expect(drawn()).toEqual(plain);
    // The rig going does not take a gun others hold with it.
    let gone = false; gun.near.addEventListener('dispose', () => { gone = true; }); rig.hold(gun); rig.dispose(); expect(gone).toBe(false);
  });
});
