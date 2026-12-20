import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { arenaCharacterLook } from './character-looks';
import { boneJoints, FIGURE_JOINTS, FIGURE_MODELS, figureGeometry, figureModelFor, measureFigure, partKind, setFigureTemplate, type FigurePart, type FigureTemplate } from './character-models';
import { createCharacterRig, SKINNED_FIGURE_BOUNDS } from './character-rig';

/** A stand-in model: a slab of "suit" weighted across the body, a "vest", and a "helmet" on the head. */
function syntheticTemplate(id: string): FigureTemplate {
  const part = (kind: FigurePart['kind'], w: number, h: number, d: number, y: number, joints: [number, number][]) => {
    const geometry = new THREE.BoxGeometry(w, h, d, 2, 6, 2).translate(0, y, 0), count = geometry.getAttribute('position').count;
    const indices = new Uint16Array(count * 4), weights = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) joints.forEach(([j, wt], k) => { indices[i * 4 + k] = j; weights[i * 4 + k] = wt; });
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    return { kind, geometry, material: new THREE.MeshStandardMaterial() };
  };
  const j = (name: typeof FIGURE_JOINTS[number]) => FIGURE_JOINTS.indexOf(name);
  const parts = [part('suit', .44, 1.5, .26, .85, [[j('hips'), .5], [j('chest'), .3], [j('upperArmL'), .2]]),
    part('vest', .38, .6, .34, 1.3, [[j('chest'), .7], [j('spine'), .3]]),
    part('helmet', .24, .16, .28, 1.68, [[j('head'), 1]])];
  return { id, parts, fit: measureFigure(parts) };
}

describe('figure models', () => {
  it('lists the joints in the order the rig builds them', () => {
    const rig = createCharacterRig(arenaCharacterLook({ bot: true, role: 'rifle', id: 'order' }), 'order', { skinned: true });
    expect(Object.keys(rig.joints)).toEqual([...FIGURE_JOINTS]);
    rig.dispose();
  });

  it('puts every MakeHuman game-engine bone on a joint, fingers on the hand and the mid back on both spine joints', () => {
    expect(boneJoints('pelvis')).toEqual([['hips', 1]]);
    expect(boneJoints('spine_02')).toEqual([['spine', .5], ['chest', .5]]);
    expect(boneJoints('clavicle_l')).toEqual([['chest', 1]]);
    expect(boneJoints('upperarm_l')).toEqual([['upperArmL', 1]]);
    expect(boneJoints('lowerarm_r')).toEqual([['forearmR', 1]]);
    expect(boneJoints('index_02_l')).toEqual([['handL', 1]]);
    expect(boneJoints('thumb_03_r')).toEqual([['handR', 1]]);
    expect(boneJoints('calf_r')).toEqual([['shinR', 1]]);
    expect(boneJoints('ball_l')).toEqual([['footL', 1]]);
    expect(partKind('Human.mindfront_tactical_vest_male')).toBe('vest');
    expect(partKind('Human.low-poly')).toBe('eyes');
    expect(partKind('Human.eyebrow001')).toBe('brows');
    expect(partKind('Human.male_casualsuit01')).toBe('suit');
    expect(partKind('Human.short04')).toBe('hair');
    expect(partKind('Human.body')).toBe('skin');
  });

  it('turns a model to face -z and sums its bones onto the joints, four at most and normalised', () => {
    const source = new THREE.BufferGeometry();
    source.setAttribute('position', new THREE.Float32BufferAttribute([.2, 1.4, .1, -.2, 1, -.1], 3));
    source.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 3));
    // Vertex 0: two finger bones and the hand (all the left hand), and the forearm. Vertex 1: the mid back alone.
    source.setAttribute('skinIndex', new THREE.Uint16BufferAttribute([0, 1, 2, 3, 4, 0, 0, 0], 4));
    source.setAttribute('skinWeight', new THREE.Float32BufferAttribute([.3, .2, .1, .4, 1, 0, 0, 0], 4));
    const out = figureGeometry(source, ['index_01_l', 'index_02_l', 'hand_l', 'lowerarm_l', 'spine_02'], new THREE.Matrix4());
    const p = out.getAttribute('position'), n = out.getAttribute('normal'), si = out.getAttribute('skinIndex'), sw = out.getAttribute('skinWeight');
    expect([p.getX(0), p.getY(0), p.getZ(0)].map(v => +v.toFixed(5))).toEqual([-.2, 1.4, -.1]);
    expect(n.getZ(0)).toBeCloseTo(-1);
    const weightsOf = (i: number) => Object.fromEntries([0, 1, 2, 3].filter(k => sw.getComponent(i, k) > 0).map(k => [FIGURE_JOINTS[si.getComponent(i, k)], +sw.getComponent(i, k).toFixed(3)]));
    expect(weightsOf(0)).toEqual({ handL: .6, forearmL: .4 });
    expect(weightsOf(1)).toEqual({ spine: .5, chest: .5 });
  });

  it('chooses a model per faction by seed, and none for factions without', () => {
    for (const [faction, models] of Object.entries(FIGURE_MODELS)) expect(models).toContain(figureModelFor(faction, 7));
    expect(figureModelFor('freedom-force', 7)).toBeUndefined();
    expect(arenaCharacterLook({ bot: true, role: 'rifle', id: 'x', faction: 'mercenaries' }).figure).toMatch(/^kite-/);
    expect(arenaCharacterLook({ bot: true, role: 'rifle', id: 'x', faction: 'freedom-force' }).figure).toBeUndefined();
  });

  it('draws a loaded model on a skinned rig in place of the built body, which stays for shots', () => {
    setFigureTemplate(syntheticTemplate('test-figure'));
    const look = { ...arenaCharacterLook({ bot: true, role: 'rifle', id: 'model', faction: 'armed-forces' }), figure: 'test-figure' };
    const rig = createCharacterRig(look, 'model', { skinned: true });
    const meshes = rig.root.children.filter((child): child is THREE.SkinnedMesh => child instanceof THREE.SkinnedMesh);
    const figure = meshes.filter(mesh => mesh.name.includes('-figure-'));
    expect(figure.map(mesh => mesh.name.replace('model-figure-', ''))).toEqual(['suit', 'vest', 'helmet']);
    expect((rig.skinned!.material as THREE.Material).visible).toBe(false);
    expect(meshes.find(mesh => mesh.name === 'model-marks')).toBeTruthy();
    // The model's own triangles never take a ray; the built body's do.
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 1.3, -3), new THREE.Vector3(0, 0, 1));
    const hits = ray.intersectObject(rig.root, true);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every(hit => !hit.object.userData.figureSkin)).toBe(true);
    // The role band rides the head.
    expect(rig.joints.head.getObjectByName('model-figure-band')).toBeTruthy();
    // Bound at rest: posed, the model moves with the joints and stays inside the figure's fixed bounds.
    for (let i = 0; i < 30; i++) rig.update(.05, { aim: 1, crouch: 1, velocity: { x: 0, z: -2 } });
    rig.root.updateMatrixWorld(true);
    const v = new THREE.Vector3();
    for (const mesh of figure) {
      mesh.skeleton.update();
      const p = mesh.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i += 7) { mesh.applyBoneTransform(i, v.fromBufferAttribute(p, i)); expect(SKINNED_FIGURE_BOUNDS.containsPoint(v)).toBe(true); }
    }
    rig.dispose();
  });

  it('keeps the built figure when the model has not loaded, or the rig is not skinned', () => {
    const look = { ...arenaCharacterLook({ bot: true, role: 'rifle', id: 'plain', faction: 'armed-forces' }), figure: 'never-loaded' };
    const waiting = createCharacterRig(look, 'waiting', { skinned: true });
    expect(waiting.root.children.some(child => child.name.includes('-figure-'))).toBe(false);
    expect((waiting.skinned!.material as THREE.Material).visible).toBe(true);
    setFigureTemplate(syntheticTemplate('test-figure'));
    const perJoint = createCharacterRig({ ...look, figure: 'test-figure' }, 'per-joint');
    let figureMeshes = 0; perJoint.root.traverse(node => { if (node.name.includes('-figure-')) figureMeshes++; });
    expect(figureMeshes).toBe(0);
    waiting.dispose(); perJoint.dispose();
  });
});
