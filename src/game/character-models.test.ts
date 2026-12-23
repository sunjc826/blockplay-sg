import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { arenaCharacterLook } from './character-looks';
import { addGrips, boneJoints, FIGURE_GRIPS, FIGURE_JOINTS, FIGURE_MODELS, figureGeometry, figureModelFor, figureTemplateFrom, measureFigure, NAMED_FIGURES, namedFigure, partKind, setFigureTemplate, splitForBending, type FigurePart, type FigureTemplate } from './character-models';
import { BOT_STYLES, namedBotLook } from './bot-looks';
import { BOT_PROFILES } from './bot-profiles';
import { createCharacterRig, FIGURE_FAR_DISTANCE, SKINNED_FIGURE_BOUNDS } from './character-rig';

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
    expect(partKind('Human.mindfront_patrol_cap')).toBe('hat');
    expect(partKind('Human.mindfront_fishing_hat_01')).toBe('hat');
    expect(partKind('headscarf Human.headscarf')).toBe('hat');
    expect(partKind('Human.long01')).toBe('hair');
    expect(partKind('Human.headset')).toBe('gear');
    expect(partKind('Human.helmetfittings')).toBe('gear');
    expect(partKind('Human.helmetband')).toBe('band');
    expect(partKind('Human.shell_highcut')).toBe('helmet');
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

  it('chooses a model per faction by seed and headwear, and none for factions without', () => {
    for (const [faction, set] of Object.entries(FIGURE_MODELS)) for (const [headwear, models] of Object.entries(set)) expect(models).toContain(figureModelFor(faction, 7, headwear));
    // A headwear a side has no model for falls back to its helmets.
    expect(FIGURE_MODELS['armed-forces'].helmet).toContain(figureModelFor('armed-forces', 3, 'cap'));
    expect(arenaCharacterLook({ bot: true, role: 'sniper', id: 'm', faction: 'mercenaries' }).figure).toBe('kite-boonie');
    expect(figureModelFor('civilians', 7)).toBeUndefined();
    expect(arenaCharacterLook({ bot: true, role: 'rifle', id: 'x', faction: 'mercenaries' }).figure).toMatch(/^kite-/);
    // The black-ops sides wear theirs, faces covered.
    expect(arenaCharacterLook({ bot: true, role: 'rifle', id: 'x', faction: 'freedom-force' }).figure).toMatch(/^ff-/);
    expect(arenaCharacterLook({ bot: true, role: 'tank', id: 'x', faction: 'collective-cops' }).figure).toMatch(/^cc-/);
  });

  it('dresses each side in its own kit: load vest for the forces, carrier for Black Kite, masks for the black-ops sides', () => {
    // The node names in each shipped model's glTF JSON chunk (the first chunk after the 12-byte header).
    const meshes = (id: string) => {
      const glb = readFileSync(`public/models/people/${id}.glb`), length = glb.readUInt32LE(12);
      return (JSON.parse(glb.subarray(20, 20 + length).toString('utf8')).nodes as { name: string }[]).map(node => node.name);
    };
    for (const id of Object.values(FIGURE_MODELS['armed-forces']).flat()) {
      expect(meshes(id).some(name => /load_vest$/.test(name)), id).toBe(true);
      expect(meshes(id).some(name => /load_vest_pouches/.test(name)), id).toBe(true);
      expect(meshes(id).some(name => /tactical_vest/.test(name)), id).toBe(false);
    }
    for (const id of Object.values(FIGURE_MODELS.mercenaries).flat()) expect(meshes(id).some(name => /tactical_vest/.test(name)), id).toBe(true);
    // The black-ops sides: faces fully covered, by balaclava and goggles or by visor and jaw guard.
    for (const id of FIGURE_MODELS['freedom-force'].helmet) expect(['balaclava', 'goggle_glasses', 'goggle_strap'].every(part => meshes(id).some(name => name.endsWith(part))), id).toBe(true);
    for (const id of FIGURE_MODELS['collective-cops'].helmet) expect(['balaclava', 'visor_glasses', 'helmet_jaw'].every(part => meshes(id).some(name => name.endsWith(part))), id).toBe(true);
    for (const id of [...FIGURE_MODELS['freedom-force'].helmet, ...FIGURE_MODELS['collective-cops'].helmet]) {
      expect(meshes(id).some(name => /eyebrow|eyelash|low-poly|short0/.test(name)), id).toBe(false);
    }
    expect(partKind('Human.balaclava balaclava')).toBe('mask');
    expect(partKind('Human.goggle_strap goggle_strap')).toBe('gear');
    expect(partKind('Human.visor_glasses visor_glasses')).toBe('glasses');
    expect(partKind('Human.helmet_jaw helmet_jaw')).toBe('helmet');
    expect(partKind('Human.load_vest')).toBe('vest');
    // Every model has its far version, lighter than itself.
    for (const id of [...Object.values(FIGURE_MODELS).flatMap(set => Object.values(set).flat()), ...NAMED_FIGURES.map(name => namedFigure(name)!)]) {
      const near = readFileSync(`public/models/people/${id}.glb`).length, far = readFileSync(`public/models/people/${id}-far.glb`).length;
      expect(far, id).toBeLessThan(near * .5);
    }
    expect(partKind('Human.load_vest_pouches load_vest_pouch')).toBe('vest');
  });

  it('gives every named bot its own model, tinted to its own complexion, and nobody else one', () => {
    expect([...NAMED_FIGURES].sort()).toEqual(Object.keys(BOT_STYLES).sort());
    const base = arenaCharacterLook({ bot: true, role: 'rifle', id: 'n', faction: 'armed-forces' });
    const badang = namedBotLook('Badang', base);
    expect(badang.figure).toBe('named-badang'); expect(badang.figureSkin).toBe(true);
    expect(namedFigure('Nobody')).toBeUndefined();
    expect(namedBotLook(undefined, base).figure).toBe(base.figure);
  });

  it('marks how much each skin vertex follows a hand, for gloves', () => {
    const scene = new THREE.Group(), skin = syntheticTemplate('hands').parts[0];
    const bones = FIGURE_JOINTS.map(name => { const bone = new THREE.Bone(); bone.name = name === 'handL' ? 'hand_l' : name === 'hips' ? 'pelvis' : name; return bone; });
    const mesh = new THREE.SkinnedMesh(skin.geometry.clone(), new THREE.MeshStandardMaterial({ name: 'Human.body' }));
    const si = mesh.geometry.getAttribute('skinIndex') as THREE.BufferAttribute, sw = mesh.geometry.getAttribute('skinWeight') as THREE.BufferAttribute;
    for (let i = 0; i < si.count; i++) { si.setXYZW(i, FIGURE_JOINTS.indexOf('handL'), 0, 0, 0); sw.setXYZW(i, i % 2 ? 1 : 0, i % 2 ? 0 : 1, 0, 0); }
    mesh.bind(new THREE.Skeleton(bones)); scene.add(mesh, bones[0]);
    const part = figureTemplateFrom('hands', scene).parts.find(p => p.kind === 'skin')!;
    const hand = part.geometry.getAttribute('figureHand');
    expect(hand.getX(1)).toBeCloseTo(1); expect(hand.getX(0)).toBeCloseTo(0);
  });

  it('carries what the look carries: shades, lanyard, towel, backpack and plates', () => {
    setFigureTemplate(syntheticTemplate('kit-figure'));
    const look = { ...arenaCharacterLook({ bot: true, role: 'rifle', id: 'kit', faction: 'armed-forces' }), figure: 'kit-figure',
      eyewear: '#c8a02a', lanyard: '#b3261e', towel: '#e8e2d0', backpack: '#3fae6b', plates: true, gloves: '#f4f0e4' };
    const rig = createCharacterRig(look, 'kit', { skinned: true });
    let kit = 0; rig.root.traverse(node => { if (node.name === 'kit-figure-kit') kit++; });
    // Lenses, bridge, two arms; two cords and a card with its stripe; a rolled towel; a backpack; two plates.
    expect(kit).toBe(4 + 4 + 1 + 1 + 2);
    // Black Kite add knee pads (a pad and its strap at each knee) and, wearing a helmet, its ridge.
    const kite = createCharacterRig({ ...look, uniform: 'contractor' }, 'kite', { skinned: true });
    let kiteKit = 0; kite.root.traverse(node => { if (node.name === 'kite-figure-kit') kiteKit++; });
    expect(kiteKit).toBe(kit + 4 + 1);
    kite.dispose();
    const plain = createCharacterRig({ ...look, eyewear: undefined, lanyard: undefined, towel: undefined, backpack: undefined, plates: false }, 'plain', { skinned: true });
    let none = 0; plain.root.traverse(node => { if (node.name === 'plain-figure-kit') none++; });
    expect(none).toBe(0);
    rig.dispose(); plain.dispose();
  });

  it('draws a loaded model on a skinned rig in place of the built body, which stays for shots', () => {
    setFigureTemplate(syntheticTemplate('test-figure'));
    const look = { ...arenaCharacterLook({ bot: true, role: 'rifle', id: 'model', faction: 'armed-forces' }), figure: 'test-figure' };
    const rig = createCharacterRig(look, 'model', { skinned: true });
    const meshes = rig.root.children.filter((child): child is THREE.SkinnedMesh => child instanceof THREE.SkinnedMesh);
    const figure = meshes.filter(mesh => mesh.name.includes('-figure-'));
    expect(figure.map(mesh => mesh.name.replace('model-figure-', ''))).toEqual(['suit', 'vest', 'helmet']);
    expect((rig.skinned!.material as THREE.Material).visible).toBe(false);
    expect(meshes.find(mesh => mesh.name === 'model-sewn')).toBeTruthy();
    // The model's own triangles never take a ray; the built body's do.
    const ray = new THREE.Raycaster(new THREE.Vector3(0, 1.3, -3), new THREE.Vector3(0, 0, 1));
    const hits = ray.intersectObject(rig.root, true);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every(hit => !hit.object.userData.figureSkin)).toBe(true);
    // The role band rides the head.
    expect(rig.joints.head.getObjectByName('model-figure-band')).toBeTruthy();
    // A person is lit as a person: everything drawn for the model keeps off the district look's surface variation.
    rig.root.traverse(node => { if (node.userData.figureSkin && node instanceof THREE.Mesh) expect((node.material as THREE.Material).userData.lookFigure).toBe(true); });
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

  it('draws a far model past a few dozen metres, and the near one closer', () => {
    const near = syntheticTemplate('lod-figure'), far = syntheticTemplate('lod-figure-far');
    setFigureTemplate({ ...near, far: far.parts });
    const look = { ...arenaCharacterLook({ bot: true, role: 'rifle', id: 'lod', faction: 'armed-forces' }), figure: 'lod-figure' };
    const rig = createCharacterRig(look, 'lod', { skinned: true });
    const lod = rig.root.getObjectByName('lod-figure-lod') as THREE.LOD;
    expect(lod).toBeInstanceOf(THREE.LOD);
    expect(lod.levels.map(level => level.distance)).toEqual([0, FIGURE_FAR_DISTANCE]);
    const [nearGroup, farGroup] = lod.levels.map(level => level.object);
    expect(nearGroup.children.map(mesh => mesh.name)).toEqual(['lod-figure-suit', 'lod-figure-vest', 'lod-figure-helmet']);
    expect(farGroup.children.map(mesh => mesh.name)).toEqual(['lod-figure-suit-far', 'lod-figure-vest-far', 'lod-figure-helmet-far']);
    // Both are the model's own: never shot, lit as people.
    for (const mesh of [...nearGroup.children, ...farGroup.children]) {
      expect(mesh.userData.figureSkin).toBe(true); expect(((mesh as THREE.Mesh).material as THREE.Material).userData.lookFigure).toBe(true);
    }
    const camera = new THREE.PerspectiveCamera(); rig.root.updateMatrixWorld(true);
    for (const [distance, nearShown] of [[5, true], [FIGURE_FAR_DISTANCE * 1.5, false], [10, true]] as const) {
      camera.position.set(0, 1.6, distance); camera.updateMatrixWorld(true); lod.update(camera);
      expect(nearGroup.visible).toBe(nearShown); expect(farGroup.visible).toBe(!nearShown);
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

  /** The rig's sewn badges, each vertex where it is drawn. */
  const sewnPoints = (rig: ReturnType<typeof createCharacterRig>) => {
    let mesh: THREE.SkinnedMesh | undefined; rig.root.traverse(node => { if (node.name.endsWith('-sewn')) mesh = node as THREE.SkinnedMesh; });
    rig.root.updateMatrixWorld(true); mesh!.skeleton.update();
    const p = mesh!.geometry.getAttribute('position');
    return Array.from({ length: p.count }, (_, i) => mesh!.applyBoneTransform(i, new THREE.Vector3().fromBufferAttribute(p, i)));
  };

  it('lays badges on the cloth, not off it at a guessed distance', () => {
    setFigureTemplate(syntheticTemplate('sewn-figure'));
    const look = { ...arenaCharacterLook({ bot: true, role: 'rifle', id: 'sewn', faction: 'armed-forces' }), figure: 'sewn-figure', plates: false, backpack: undefined };
    const rig = createCharacterRig(look, 'sewn', { skinned: true }), rest = rig.root.getObjectByName('sewn-sewn') as THREE.SkinnedMesh;
    const p = rest.geometry.getAttribute('position'); let front = 0, back = 0;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); if (Math.abs(x) > .15) continue;
      // The synthetic vest is a slab 17 cm deep either way.
      if (z < 0) front = Math.min(front, z); else back = Math.max(back, z);
    }
    expect(front).toBeLessThan(-.17); expect(front).toBeGreaterThan(-.18);
    expect(back).toBeGreaterThan(.17); expect(back).toBeLessThan(.18);
    rig.dispose();
  });

  it('lays a badge over a headscarf that falls on the chest, and hangs a lanyard outside it', () => {
    const plain = syntheticTemplate('no-scarf'), geometry = new THREE.BoxGeometry(.16, .4, .4, 2, 16, 2).translate(0, 1.45, 0), count = geometry.getAttribute('position').count;
    const chest = FIGURE_JOINTS.indexOf('chest'), indices = new Uint16Array(count * 4).fill(0), weights = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) { indices[i * 4] = chest; weights[i * 4] = 1; }
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4)); geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
    const parts = [...plain.parts, { kind: 'hat' as const, geometry, material: new THREE.MeshStandardMaterial() }];
    setFigureTemplate({ id: 'scarf-figure', parts, fit: measureFigure(parts) });
    // The neck is measured round the scarf, 16 cm across, not left at its default.
    expect(measureFigure(parts).neck.rx).toBeCloseTo(.08);
    const look = { ...arenaCharacterLook({ bot: true, role: 'rifle', id: 'scarf', faction: 'armed-forces' }), figure: 'scarf-figure', plates: false, backpack: undefined };
    const rig = createCharacterRig(look, 'scarf', { skinned: true }), sewn = rig.root.getObjectByName('scarf-sewn') as THREE.SkinnedMesh;
    const p = sewn.geometry.getAttribute('position'); let front = 0;
    for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < .05) front = Math.min(front, p.getZ(i));
    // The scarf stands 20 cm forward and the vest 17.
    expect(front).toBeLessThan(-.2);
    rig.dispose();
  });

  it('builds the named women as women, each in a headscarf of her own', () => {
    const people = JSON.parse(readFileSync('scripts/characters/named.json', 'utf8')) as { name: string; phenotype: { gender: number }; skin: string; headscarf?: string }[];
    // The profiles say who is a woman; the models once did not.
    const women = Object.entries(BOT_PROFILES).filter(([, profile]) => /^Mdm|^Nurul|\bbinte\b/.test(profile.realName)).map(([name]) => name);
    expect(women).toEqual(['Rajawali', 'Kancil']);
    for (const person of people) {
      const woman = women.some(name => namedFigure(name) === person.name);
      expect(person.phenotype.gender, person.name).toBe(woman ? 0 : 1); expect(/female/.test(person.skin), person.name).toBe(woman);
      expect(Boolean(person.headscarf), person.name).toBe(woman);
    }
    for (const name of women) for (const far of ['', '-far']) {
      const file = readFileSync(`public/models/people/${namedFigure(name)}${far}.glb`), json = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString('utf8')) as { nodes: { name: string }[] };
      expect(json.nodes.some(node => partKind(node.name) === 'hat' && /headscarf/.test(node.name)), `${name}${far}`).toBe(true);
    }
  });

  it('moves a badge with the cloth when the soldier moves', () => {
    setFigureTemplate(syntheticTemplate('moving-figure'));
    const look = { ...arenaCharacterLook({ bot: true, role: 'rifle', id: 'moving', faction: 'armed-forces' }), figure: 'moving-figure' };
    const rig = createCharacterRig(look, 'moving', { skinned: true }), before = sewnPoints(rig);
    for (let i = 0; i < 40; i++) rig.update(.05, { aim: 1, crouch: 1 });
    const after = sewnPoints(rig);
    expect(after.some((point, i) => point.distanceTo(before[i]) > .1)).toBe(true);
    for (const point of after) expect(SKINNED_FIGURE_BOUNDS.containsPoint(point)).toBe(true);
    rig.dispose();
  });

  it('hangs a slung rifle from a strap, and shows none while the rifle is in the hands', () => {
    setFigureTemplate(syntheticTemplate('sling-figure'));
    const look = { ...arenaCharacterLook({ bot: true, role: 'rifle', id: 'sling', faction: 'armed-forces' }), figure: 'sling-figure' };
    const rig = createCharacterRig(look, 'sling', { skinned: true }), strap = rig.root.getObjectByName('sling-figure-sling')!;
    for (let i = 0; i < 40; i++) rig.update(.05, { aim: 1 });
    expect(strap.visible).toBe(false);
    for (let i = 0; i < 40; i++) rig.update(.05, { aim: 0, carry: 'sling' });
    expect(strap.visible).toBe(true);
    for (let i = 0; i < 40; i++) rig.update(.05, { aim: 1 });
    expect(strap.visible).toBe(false);
    rig.dispose();
  });

  it('closes each hand by folding its fingers to the palm, and leaves the rest of the skin alone', () => {
    // The left hand hanging down in the file's frame, facing +z: palm inwards, thumb ahead.
    const bones: THREE.Bone[] = [], bone = (name: string, x: number, y: number, z: number) => { const made = new THREE.Bone(); made.name = name; made.position.set(x, y, z); made.updateMatrixWorld(true); bones.push(made); };
    for (const [side, sign] of [['l', 1], ['r', -1]] as const) {
      bone(`hand_${side}`, sign * .17, .88, 0);
      for (const [finger, z] of [['index', .04], ['middle', .015], ['ring', -.005], ['pinky', -.025]] as const) for (const [joint, y] of [[1, .78], [2, .75], [3, .73]] as const) bone(`${finger}_0${joint}_${side}`, sign * .165, y, z);
      for (const [joint, y, z] of [[1, .85, .03], [2, .84, .05], [3, .82, .07]] as const) bone(`thumb_0${joint}_${side}`, sign * .15, y, z);
    }
    const names = bones.map(item => item.name), at = ['middle_03_l', 'middle_03_r', 'hand_l'].map(name => names.indexOf(name));
    const source = new THREE.BufferGeometry();
    source.setAttribute('position', new THREE.Float32BufferAttribute([.165, .71, .015, -.165, .71, .015, .17, .87, 0], 3));
    source.setAttribute('normal', new THREE.Float32BufferAttribute([1, 0, 0, -1, 0, 0, 1, 0, 0], 3));
    source.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(at.flatMap(index => [index, 0, 0, 0]), 4));
    source.setAttribute('skinWeight', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4));
    const geometry = figureGeometry(source, names, new THREE.Matrix4());
    addGrips(geometry, source, bones);
    const [left, right] = [FIGURE_GRIPS.L, FIGURE_GRIPS.R].map(index => geometry.morphAttributes.position![index]);
    // In the figure's frame the left hand is at -x: its fingertip comes up and in towards the body, the right's likewise.
    expect(left.getX(0)).toBeGreaterThan(.02); expect(left.getY(0)).toBeGreaterThan(.02);
    expect(right.getX(1)).toBeLessThan(-.02); expect(right.getY(1)).toBeCloseTo(left.getY(0));
    // Each target closes one hand only, and the back of the hand stays.
    expect(left.getX(1)).toBe(0); expect(right.getX(0)).toBe(0); expect(left.getY(2)).toBe(0);
  });

  it('gives a long panel the points to bend, without changing its shape or opening a crack', () => {
    const flat = new THREE.PlaneGeometry(.2, .3), count = 4, chest = FIGURE_JOINTS.indexOf('chest'), spine = FIGURE_JOINTS.indexOf('spine');
    // The top two corners ride the chest, the bottom two the spine.
    flat.setAttribute('skinIndex', new THREE.Uint16BufferAttribute([chest, chest, spine, spine].flatMap(joint => [joint, 0, 0, 0]), 4));
    flat.setAttribute('skinWeight', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [1, 0, 0, 0]).flat(), 4));
    const split = splitForBending(flat), p = split.getAttribute('position'), index = split.index!, w = split.getAttribute('skinWeight');
    expect(p.count).toBeGreaterThan(count);
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let area = 0; const edges = new Map<string, number>();
    for (let i = 0; i < index.count; i += 3) {
      const corners = [0, 1, 2].map(k => index.getX(i + k)); [a, b, c].forEach((point, k) => point.fromBufferAttribute(p, corners[k]));
      const normal = b.clone().sub(a).cross(c.clone().sub(a)); area += normal.length() / 2; expect(normal.z).toBeGreaterThan(0);
      corners.forEach((v, k) => { const key = [v, corners[(k + 1) % 3]].sort((x, y) => x - y).join(); edges.set(key, (edges.get(key) ?? 0) + 1); });
    }
    expect(area).toBeCloseTo(.06);
    // Every edge used once lies on the panel's outline: no crack inside.
    for (const [key, uses] of edges) if (uses === 1) {
      const [u, v] = key.split(',').map(Number), side = (axis: 'getX' | 'getY', at: number) => Math.abs(Math.abs(p[axis](u)) - at) < 1e-6 && Math.abs(p[axis](u) - p[axis](v)) < 1e-6;
      expect(side('getX', .1) || side('getY', .15)).toBe(true);
    }
    for (let i = 0; i < w.count; i++) expect(w.getX(i) + w.getY(i) + w.getZ(i) + w.getW(i)).toBeCloseTo(1);
    // A part that moves as one is left as it was.
    const stiff = new THREE.PlaneGeometry(.2, .3); stiff.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Array(16).fill(0), 4)); stiff.setAttribute('skinWeight', flat.getAttribute('skinWeight'));
    expect(splitForBending(stiff).getAttribute('position').count).toBe(count);
  });
});
