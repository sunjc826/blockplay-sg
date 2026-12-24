import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { disposeModel, dressCarriedWeapon } from './armory-visuals';
import { createProfile, resolveLoadout } from './armory-state';
import { FPS_WEAPONS } from './fps-rules';
import { createWeaponHandling } from './fps-viewmodel';
import { createViewmodelHand } from './fps-viewmodel-hand';
import { HAND_FINGERS, HandModel, handTemplateFrom, setHandTemplate } from './hand-model';
import { buildServiceWeapon } from './service-weapon-models';

/** The shipped model's own skeleton under stand-in cloth: its meshes are compressed and its textures need a browser. */
function shippedHand() {
  const file = readFileSync('public/models/hands/glove.glb');
  const json = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString('utf8')) as {
    nodes: { name: string; translation?: number[]; rotation?: number[]; children?: number[] }[]; skins: { joints: number[] }[]; meshes: { name: string }[] };
  const bones = json.nodes.map(node => { const bone = new THREE.Bone(); bone.name = node.name; bone.position.fromArray(node.translation ?? [0, 0, 0]); bone.quaternion.fromArray(node.rotation ?? [0, 0, 0, 1]); return bone; });
  json.nodes.forEach((node, i) => node.children?.forEach(child => bones[i].add(bones[child])));
  const scene = new THREE.Group(), joints = json.skins[0].joints.map(i => bones[i]);
  scene.add(bones.find(bone => bone.name === 'hand')!); scene.updateMatrixWorld(true);
  for (const name of ['glove', 'sleeve']) {
    const geometry = new THREE.CylinderGeometry(.04, .05, .58, 8, 12).translate(0, -.33, 0), count = geometry.getAttribute('position').count;
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(count * 4), 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Float32Array.from({ length: count * 4 }, (_, i) => i % 4 ? 0 : 1), 4));
    const mesh = new THREE.SkinnedMesh(geometry, new THREE.MeshStandardMaterial()); mesh.name = name; scene.add(mesh); mesh.bind(new THREE.Skeleton(joints));
  }
  return { template: handTemplateFrom(scene), names: json.nodes.map(node => node.name) };
}
const kit = () => {
  const material = new THREE.MeshStandardMaterial();
  return { glove: material, pad: material, sleeve: material, mesh(into: THREE.Object3D, geometry: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) { const mesh = new THREE.Mesh(geometry, m); mesh.position.set(x, y, z); into.add(mesh); return mesh; } };
};
const drawn = (root: THREE.Object3D) => { const names: string[] = []; root.traverseVisible(node => { if ((node as THREE.Mesh).isMesh) names.push(node.name); }); return names; };
const at = (root: THREE.Object3D, name: string, along = 0) => root.getObjectByName(`hand-model-${name}`)!.localToWorld(new THREE.Vector3(0, along, 0));

describe('the modelled first-person hand', () => {
  afterEach(() => setHandTemplate(null));

  it('ships every joint the game bends', () => {
    const { names } = shippedHand();
    for (const joint of ['hand', 'arm', ...[...HAND_FINGERS, 'thumb'].flatMap(finger => [1, 2, 3].map(i => `${finger}_${i}`))]) expect(names).toContain(joint);
  });

  it('leaves the plain hand drawn until the model is there, then takes over, even if something shows the plain one again', () => {
    const hand = createViewmodelHand(true, kit());
    hand.group.updateMatrixWorld(true);
    expect(drawn(hand.group).length).toBeGreaterThan(10);
    setHandTemplate(shippedHand().template);
    hand.group.updateMatrixWorld(true);
    expect(drawn(hand.group).sort()).toEqual(['hand-model-glove', 'hand-model-sleeve']);
    hand.group.traverse(node => { node.visible = true; });
    hand.group.updateMatrixWorld(true);
    expect(drawn(hand.group).sort()).toEqual(['hand-model-glove', 'hand-model-sleeve']);
    hand.arm.visible = false; hand.group.updateMatrixWorld(true);
    expect(drawn(hand.group)).toEqual(['hand-model-glove']);
  });

  it('mirrors one hand into the other', () => {
    setHandTemplate(shippedHand().template);
    const left = createViewmodelHand(true, kit()), right = createViewmodelHand(false, kit());
    for (const hand of [left, right]) { hand.setGrip(.6, .5); hand.arm.rotation.set(.2, 0, hand === left ? .4 : -.4); hand.group.updateMatrixWorld(true); }
    for (const [joint, along] of [['index_3', .02], ['pinky_3', .02], ['thumb_3', .02], ['arm', -.4]] as const) {
      const a = at(left.group, joint, along), b = at(right.group, joint, along);
      expect(a.x).toBeCloseTo(-b.x, 5); expect(a.y).toBeCloseTo(b.y, 5); expect(a.z).toBeCloseTo(b.z, 5);
    }
    // The thumb is on the inner side: +x on the left hand.
    expect(at(left.group, 'thumb_2').x).toBeGreaterThan(at(left.group, 'pinky_1').x);
  });

  it('brings the thumb onto the first finger in a pinch, and not in an open hand', () => {
    setHandTemplate(shippedHand().template);
    const hand = createViewmodelHand(true, kit()), gap = () => { hand.group.updateMatrixWorld(true); return at(hand.group, 'thumb_3', .019).distanceTo(at(hand.group, 'index_3', .018)); };
    // Two gloved fingertips are each about 8 mm through from bone to pad.
    for (const closed of [.2, .4, .8]) { hand.setGrip(closed, 1); expect(gap()).toBeGreaterThan(.011); expect(gap()).toBeLessThan(.021); }
    hand.setGrip(0); expect(gap()).toBeGreaterThan(.05);
  });

  it('keeps the shared glove and sleeve when a viewmodel that wears them is thrown away', () => {
    const { template } = shippedHand(); setHandTemplate(template);
    let lost = 0; for (const thing of [template.glove.geometry, template.glove.material, template.sleeve.geometry, template.sleeve.material]) (thing as THREE.EventDispatcher<{ dispose: object }>).addEventListener('dispose', () => lost++);
    const hand = createViewmodelHand(true, kit()); hand.group.updateMatrixWorld(true); disposeModel(hand.group);
    expect(lost).toBe(0);
  });

  it('keeps its own camouflage when the gun it holds is dressed again, as after a pickup or a respawn', () => {
    setHandTemplate(shippedHand().template);
    const index = FPS_WEAPONS.findIndex(spec => spec.id === 'p30-inspired'), gun = buildServiceWeapon('p30-inspired')!, handling = createWeaponHandling(gun, index); gun.updateMatrixWorld(true);
    const worn = () => { const found: THREE.Material[] = []; gun.traverse(o => { if (o instanceof THREE.Mesh && /^hand-model-/.test(o.name)) found.push(o.material as THREE.Material); }); return found; };
    const before = worn(), prints = before.map(m => m.onBeforeCompile); expect(before.length).toBeGreaterThan(0);
    const undress = dressCarriedWeapon(gun, resolveLoadout(createProfile()).weapons[0]);
    expect(worn()).toEqual(before); worn().forEach((m, i) => { expect(m).toBe(before[i]); expect(m.onBeforeCompile).toBe(prints[i]); });
    undress(); handling.dispose();
  });
  it('follows the gun hands through a reload', () => {
    setHandTemplate(shippedHand().template);
    const index = FPS_WEAPONS.findIndex(spec => spec.id === 'p30-inspired'), model = buildServiceWeapon('p30-inspired')!, handling = createWeaponHandling(model, index);
    handling.update(null, false); model.updateMatrixWorld(true);
    const hands = ['left', 'right'].map(side => model.getObjectByName(`reload-hand-${side}`)!);
    for (const hand of hands) {
      const shown = hand.children.find(child => child instanceof HandModel) as HandModel;
      expect(shown.shown).toBe(true); expect(drawn(hand).sort()).toEqual(['hand-model-glove', 'hand-model-sleeve']);
      // Held, the fingers are wrapped round: the tips have come back towards the palm.
      expect(at(shown, 'middle_3', .02).distanceTo(at(shown, 'middle_1'))).toBeLessThan(.075);
    }
    const before = at(hands[0], 'middle_3');
    handling.update(.3, false); model.updateMatrixWorld(true);
    expect(at(hands[0], 'middle_3').distanceTo(before)).toBeGreaterThan(.05);
    handling.dispose();
  });
});
