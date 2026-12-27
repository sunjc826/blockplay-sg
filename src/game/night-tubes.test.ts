import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { shownTube } from './bot-night';
import { arenaCharacterLook } from './character-looks';
import { FIGURE_MODELS, FIGURE_REST, NAMED_FIGURES, figureTemplateFrom, namedFigure, setFigureTemplate, type FigureTemplate } from './character-models';
import { createCharacterRig } from './character-rig';
import { KITE_COMMANDERS, KITE_OPERATORS, kiteFigure } from './kite-operators';
import { tubeFit, tubesWorn, withoutFoldedTubes } from './night-tubes';

const IDS = [...Object.values(FIGURE_MODELS).flatMap(set => Object.values(set).flat()), ...NAMED_FIGURES.map(name => namedFigure(name)!), ...[...KITE_OPERATORS, ...KITE_COMMANDERS].map(({ name }) => kiteFigure(name))];
const templates = new Map<string, FigureTemplate>();
beforeAll(async () => {
  // Enough of a browser for the loader: the pictures on a model do not matter here.
  Object.assign(globalThis, { self: globalThis, createImageBitmap: async () => ({ width: 1, height: 1, close() {} }) });
  for (const id of IDS) {
    const file = readFileSync(`public/models/people/${id}.glb`);
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer, '');
    templates.set(id, figureTemplateFrom(id, gltf.scene));
  }
}, 60_000);
const bounds = (geometry: THREE.BufferGeometry) => new THREE.Box3().setFromBufferAttribute(geometry.getAttribute('position') as THREE.BufferAttribute);

describe('night vision on a soldier', () => {
  it('puts the lenses in front of the eyes on every head there is, covered faces too', () => {
    for (const [id, template] of templates) for (const generation of [1, 2, 3] as const) {
      const fit = tubeFit(template, generation), lens = bounds(fit.glow), all = bounds(fit.device), middle = (lens.min.y + lens.max.y) / 2 - FIGURE_REST.headY;
      expect(middle, id).toBeGreaterThan(.03); expect(middle, id).toBeLessThan(.055);
      expect(lens.max.z, id).toBeLessThan(template.fit.eyes.z);
      expect(all.min.z, id).toBeGreaterThan(-.32);
      expect(Array.from(fit.device.getAttribute('position').array).every(Number.isFinite), id).toBe(true);
      // One eye for the first, both for the others.
      expect(lens.min.x < -.02 && lens.max.x > .02, id).toBe(generation > 1);
    }
  });
  it('goes round the head on a strap where there is no helmet to hang from', () => {
    for (const [id, template] of templates)
      expect(bounds(tubeFit(template, 1).device).max.z > .07, id).toBe(!template.parts.some(part => part.kind === 'helmet'));
  });
  it('is fitted once to each head', () => {
    const template = templates.get('af-malay')!;
    expect(tubeFit(template, 2)).toBe(tubeFit(template, 2));
  });
  it('takes the folded pair off a Freedom Force helmet and leaves every other alone', () => {
    const lost = (id: string) => templates.get(id)!.parts.filter(part => part.kind === 'gear').reduce((sum, part) => sum + (part.geometry.index!.count - withoutFoldedTubes(part).index!.count) / 3, 0);
    expect(lost('ff-a')).toBe(100); expect(lost('ff-b')).toBe(100); expect(lost('kite-nightjar')).toBe(100);
    for (const id of ['kite-a', 'kite-b', 'kite-hornbill', 'kite-boonie', 'kite-koel']) expect(lost(id), id).toBe(0);
  });
  it('comes on over the eyes in place of sunglasses, cannot be hit, and comes off again', () => {
    const template = templates.get('af-malay')!; setFigureTemplate(template);
    const look = { ...arenaCharacterLook({ bot: true, role: 'assault', id: 'tubes', rank: 3 }), figure: 'af-malay' }, rig = createCharacterRig(look, 'tubes', { skinned: true });
    const shades = () => rig.joints.head.children.filter(child => child.name.endsWith('-figure-kit') && child.visible).length, tubes = () => { const found: THREE.Mesh[] = []; rig.root.traverse(node => { if (node.name.includes('-tube-') && node.visible) found.push(node as THREE.Mesh); }); return found; };
    const before = shades(); expect(before).toBeGreaterThan(0); expect(tubes()).toHaveLength(0);
    expect(rig.wearTube(1)).toBe(true); expect(rig.wearTube(1)).toBe(false);
    expect(tubes()).toHaveLength(2); expect(shades()).toBe(before - 4);
    for (const mesh of tubes()) { const hits: THREE.Intersection[] = []; mesh.raycast(new THREE.Raycaster(new THREE.Vector3(0, 1.62, -2), new THREE.Vector3(0, 0, 1)), hits); expect(hits).toHaveLength(0); }
    expect(rig.wearTube(3)).toBe(true); expect(tubes()).toHaveLength(2);
    expect(rig.wearTube(0)).toBe(true); expect(tubes()).toHaveLength(0); expect(shades()).toBe(before);
    rig.dispose();
  });
  it('does nothing to a figure drawn without a model', () => {
    const rig = createCharacterRig({ ...arenaCharacterLook({ bot: true, role: 'assault', id: 'plain' }), figure: undefined }, 'plain', { skinned: true });
    expect(rig.wearTube(3)).toBe(false); rig.dispose();
  });
  it('comes down after dark and does not flicker at dusk', () => {
    expect(tubesWorn(0, false)).toBe(false); expect(tubesWorn(1, false)).toBe(true);
    expect(tubesWorn(.45, false)).toBe(false); expect(tubesWorn(.45, true)).toBe(true); expect(tubesWorn(.2, true)).toBe(false);
  });
  it('shows on each soldier what he sees by', () => {
    const bot = { bot: true, role: 'assault' };
    expect(shownTube({ ...bot, rank: 2 })).toBe(0); expect(shownTube({ ...bot, rank: 3 })).toBe(1);
    expect(shownTube({ ...bot, rank: 3, talent: 1 })).toBe(2); expect(shownTube({ ...bot, rank: 3, talent: 4 })).toBe(3); expect(shownTube({ ...bot, rank: 1, talent: 0 })).toBe(0);
    expect(shownTube({ ...bot, role: 'elite-gunner' })).toBe(3); expect(shownTube({ bot: false, role: 'player', rank: 3 })).toBe(0);
    for (const operator of KITE_OPERATORS) expect(shownTube({ ...bot, operator: operator.name })).toBe(2);
    for (const commander of KITE_COMMANDERS) expect(shownTube({ ...bot, operator: commander.name })).toBe(3);
  });
});
