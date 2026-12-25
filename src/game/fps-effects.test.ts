import { expect, it } from 'vitest';
import * as THREE from 'three';
import { createFpsEffects } from './fps-effects';
import { ISSUED_STYLE, patchStyle, resolveEffectStyle, type EffectStyle } from './fps-effect-styles';

/**
 * The effects layer builds scene objects; only drawing them needs a GPU, so
 * everything about which colour ends up on which instance is checkable here.
 */
const styled = (id: string, patch: Parameters<typeof patchStyle>[1]): EffectStyle => ({ ...patchStyle(ISSUED_STYLE, patch), id, name: id });
const RIFLE = styled('rifle', { flare: { core: '#ff0000', star: '#00ff00', cone: '#0000ff', light: '#ffff00' }, tracer: { colour: '#ff00ff', opacity: .5 }, brass: { colour: '#112233' }, ring: { surface: '#010203' } });
const SUPPORT = styled('support', { flare: { core: '#00ffff' }, tracer: { colour: '#123456' }, brass: { colour: '#aabbcc' }, ring: { surface: '#fedcba' } });

function rig(style?: EffectStyle) {
  const world = new THREE.Scene(), view = new THREE.Scene();
  const effects = createFpsEffects(world, view, { style });
  const camera = new THREE.PerspectiveCamera();
  // Stands in for the weapon's ejection port, in the viewmodel scene.
  const port = new THREE.Object3D(); port.position.set(.04, .16, .23); view.add(port);
  view.updateMatrixWorld(true);
  const mesh = (name: string) => effects.root.getObjectByName(name) as THREE.InstancedMesh;
  const colourAt = (name: string, index: number) => new THREE.Color().fromBufferAttribute(mesh(name).instanceColor!, index);
  return { effects, world, view, camera, port, mesh, colourAt };
}
const hex = (colour: THREE.Color) => '#' + colour.getHexString();
/**
 * A ring is drawn at its style's colour times its own fade, so comparing raw
 * values would be comparing brightness. Normalizing to the brightest channel
 * leaves only the tint, which is the part the style decides.
 */
const tint = (colour: THREE.Color) => {
  const peak = Math.max(colour.r, colour.g, colour.b, 1e-6);
  return [colour.r / peak, colour.g / peak, colour.b / peak];
};
const tintOf = (hexColour: string) => tint(new THREE.Color(hexColour));
const expectTint = (got: THREE.Color, want: string) =>
  tint(got).forEach((channel, i) => expect(channel).toBeCloseTo(tintOf(want)[i], 2));

it('starts in the style it is given and repaints the rig when it changes', () => {
  const { effects, view } = rig(RIFLE);
  const flare = effects.flare;
  const core = (flare.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
  expect(effects.style.id).toBe('rifle');
  expect(hex(core.color)).toBe('#ff0000');
  const light = view.children.find(o => o instanceof THREE.PointLight) as THREE.PointLight;
  expect(hex(light.color)).toBe('#ffff00');

  effects.setStyles([RIFLE, SUPPORT], 1);
  expect(effects.style.id).toBe('support');
  expect(hex(core.color)).toBe('#00ffff');
  effects.dispose();
});

it('keeps drawing a case in the colours of the weapon that ejected it', () => {
  const { effects, camera, port, colourAt } = rig(RIFLE);
  effects.setStyles([RIFLE, SUPPORT], 0);
  effects.fire({ recoil: .018, eject: port, camera });
  effects.update(1 / 60, camera, 0);
  expect(hex(colourAt('fps-brass', 0))).toBe('#112233');

  // Switch weapons and fire again: the first case keeps the rifle's brass and
  // the second arrives in the support weapon's, out of the same instanced draw.
  effects.setStyles([RIFLE, SUPPORT], 1);
  effects.fire({ recoil: .026, eject: port, camera });
  effects.update(1 / 60, camera, 0);
  expect(hex(colourAt('fps-brass', 0))).toBe('#112233');
  expect(hex(colourAt('fps-brass', 1))).toBe('#aabbcc');
  effects.dispose();
});

it('draws an impact in the style of the round that made it, not the weapon in hand', () => {
  const { effects, camera, colourAt } = rig(RIFLE);
  effects.setStyles([RIFLE, SUPPORT], 0);
  const point = new THREE.Vector3(0, 1, -3), normal = new THREE.Vector3(0, 0, 1);
  effects.impact(point, normal, 'surface', 1);
  effects.update(1 / 600, camera, 0);
  expectTint(colourAt('fps-impact-rings', 0), '#010203');

  effects.setStyles([RIFLE, SUPPORT], 1);
  // A round still in the air from the rifle lands after the swap, named explicitly.
  effects.impact(point, normal, 'surface', 1, 'rifle');
  effects.impact(point, normal, 'surface', 1);
  effects.update(1 / 600, camera, 0);
  expectTint(colourAt('fps-impact-rings', 1), '#010203');
  expectTint(colourAt('fps-impact-rings', 2), '#fedcba');
  effects.dispose();
});

it('falls back to the weapon in hand for a spawn it cannot place', () => {
  const { effects, camera, colourAt } = rig(RIFLE);
  // 'gone' was never declared to the layer, so it resolves to the current style.
  effects.impact(new THREE.Vector3(0, 1, -3), new THREE.Vector3(0, 0, 1), 'surface', 1, 'gone');
  effects.update(1 / 600, camera, 0);
  expectTint(colourAt('fps-impact-rings', 0), '#010203');
  effects.dispose();
});

it('flags its whole world tree so a gameplay ray can filter it out', () => {
  const { effects, world } = rig();
  expect(effects.root.userData.fpsEffect).toBe(true);
  expect(world.children.filter(o => !o.userData.fpsEffect)).toHaveLength(0);
  expect(effects.style.id).toBe(ISSUED_STYLE.id);
  effects.dispose();
  expect(world.children).toHaveLength(0);
});

it('keeps individual crater depth, width and smoke after a weapon switch', () => {
  const weak = styled('small', { impact: { holeRadius: .03, holeDepth: .003, smokeSize: .7 } });
  const strong = styled('large', { impact: { holeRadius: .07, holeDepth: .02, smokeSize: 2 } });
  const { effects, camera, mesh } = rig(weak);
  const point = new THREE.Vector3(0, 1, -3), normal = new THREE.Vector3(0, 0, 1);
  effects.setStyles([weak, strong], 1);
  effects.impact(point, normal, 'surface', 1, weak.id);
  effects.impact(point, normal, 'surface', 1, strong.id);
  effects.update(.08, camera);
  const holes = mesh('fps-scorches'), depth = holes.geometry.getAttribute('impactDepth');
  const a = new THREE.Matrix4(), b = new THREE.Matrix4();
  holes.getMatrixAt(0, a); holes.getMatrixAt(1, b);
  expect(new THREE.Vector3().setFromMatrixScale(b).x).toBeGreaterThan(new THREE.Vector3().setFromMatrixScale(a).x);
  expect(depth.getX(1)).toBeGreaterThan(depth.getX(0));
  const puff = mesh('fps-puffs'); puff.getMatrixAt(0, a); puff.getMatrixAt(3, b);
  expect(new THREE.Vector3().setFromMatrixScale(b).x).toBeGreaterThan(new THREE.Vector3().setFromMatrixScale(a).x);
  effects.setStyles([weak, strong], 0);
  const saved = depth.getX(1); effects.update(0, camera); expect(depth.getX(1)).toBe(saved);
  effects.reset(); expect(effects.counts.scorches).toBe(0);
  effects.dispose();
});

it('fades the splash plume and foam out instead of popping them', () => {
  const { effects, camera, mesh } = rig();
  effects.splash(new THREE.Vector3(0, 0, -4), new THREE.Vector3(0, -1, -1).normalize(), 1);
  const opacity = (name: string) => mesh(name).geometry.getAttribute('effectOpacity').getX(0);
  effects.update(.1, camera);
  const plume = opacity('fps-splash-column'), foam = opacity('fps-splash-foam');
  expect(plume).toBeGreaterThan(.3); expect(foam).toBeGreaterThan(.3);
  effects.update(.35, camera);
  expect(opacity('fps-splash-column')).toBeLessThan(plume); expect(opacity('fps-splash-column')).toBeGreaterThan(0);
  for (let t = 0; t < 1.5; t += .1) effects.update(.1, camera);
  expect(opacity('fps-splash-column')).toBe(0); expect(opacity('fps-splash-foam')).toBe(0);
  effects.dispose();
});

it('keeps smoke after the tracer passes, fades end-on views and clears it on reset', () => {
  const { effects, camera, mesh } = rig();
  const from = new THREE.Vector3(-6, 1, -8), to = new THREE.Vector3(6, 1, -8);
  effects.beam(from, to);
  effects.update(.04, camera);
  const wake = mesh('fps-shot-smoke');
  expect(effects.counts.shotSmoke).toBeGreaterThan(0);
  expect(wake.count).toBe(effects.counts.shotSmoke);
  const material = wake.material as THREE.MeshBasicMaterial;
  expect(material.blending).toBe(THREE.NormalBlending);
  expect(material.depthTest).toBe(true); expect(material.depthWrite).toBe(false);
  const opacity = () => wake.geometry.getAttribute('effectOpacity').getX(0);
  const sideOn = opacity(); expect(sideOn).toBeGreaterThan(0);
  effects.update(.03, camera);
  expect(effects.counts.shotSmoke).toBeGreaterThan(0);
  expect(effects.root.children.some(o => o instanceof THREE.Line && !(o instanceof THREE.LineSegments) && o.visible)).toBe(false);
  const m = new THREE.Matrix4(); wake.getMatrixAt(0, m);
  const center = new THREE.Vector3().setFromMatrixPosition(m);
  camera.position.copy(center).add(new THREE.Vector3(-5, 0, 0));
  effects.update(0, camera);
  expect(opacity()).toBeLessThan(sideOn * .3);
  expect([...wake.instanceMatrix.array].every(Number.isFinite)).toBe(true);
  effects.reset(); expect(effects.counts.shotSmoke).toBe(0); expect(wake.count).toBe(0);
  effects.smokeTrail(from, to, from.distanceTo(to)); effects.update(.04, camera);
  expect(wake.count).toBeGreaterThan(0);
  effects.update(2, camera); expect(wake.count).toBe(0);
  effects.dispose();
});

const burstRig = (skin: string, others: string[] = []) => {
  const styles = [skin, ...others].map(id => resolveEffectStyle({ variant: 'sar-issued', skin: id })), made = rig(styles[0]), socket = new THREE.Object3D(); made.view.add(socket); made.effects.attachMuzzle(socket); made.effects.setStyles(styles, 0);
  const fire = (x = .2) => { socket.position.set(x, 0, -1); made.view.updateMatrixWorld(true); made.effects.fire({ recoil: .02, camera: made.camera, eject: made.port }); made.effects.update(1 / 60, made.camera); };
  const particles = made.view.getObjectByName('fps-muzzle-particles') as THREE.Mesh<THREE.InstancedBufferGeometry>;
  return { ...made, styles, fire, particles };
};
it('throws moving fire out of the muzzle that burns away, and leaves nothing drawn after it', () => {
  const { effects, camera, fire, particles } = burstRig('skin-issued'), centre = particles.geometry.getAttribute('centre') as THREE.InstancedBufferAttribute, look = particles.geometry.getAttribute('look');
  // One quad of no size before the first shot, so its shader is ready.
  expect(particles.geometry.instanceCount).toBe(1); expect(particles.visible).toBe(true);
  fire(); const count = particles.geometry.instanceCount; expect(count).toBeGreaterThan(8);
  const before = Array.from(centre.array.slice(0, 3)); effects.update(1 / 60, camera); expect(Array.from(centre.array.slice(0, 3))).not.toEqual(before);
  for (let i = 0; i < count; i++) expect(look.getX(i)).toBeLessThan(3);
  for (let t = 0; t < 1.2; t += 1 / 60) effects.update(1 / 60, camera); expect(particles.visible).toBe(false);
});
it('lets a skin change its case and its tracer, and leaves whatever it does not name', () => {
  const { effects, camera, fire, styles, mesh } = burstRig('skin-candy', ['skin-jumper']), candy = mesh('fps-casing-candy'), brass = mesh('fps-brass'), shown = (m: THREE.InstancedMesh, i: number) => { const a = new THREE.Matrix4(); m.getMatrixAt(i, a); return a.determinant() !== 0; };
  fire(); expect(candy.count).toBe(1); expect(shown(brass, 0)).toBe(false);
  const lines = effects.root.children.filter((o): o is THREE.LineSegments => o instanceof THREE.LineSegments && !!(o.material as THREE.LineBasicMaterial).vertexColors && o.geometry.getAttribute('position').count === 120)[0];
  effects.beam(new THREE.Vector3(), new THREE.Vector3(0, 0, -60)); expect(lines.geometry.drawRange.count).toBe(120);
  const colour = lines.geometry.getAttribute('color'), base = (lines.material as THREE.LineBasicMaterial).color, white = new THREE.Color(styles[0].tracer.stripe!);
  expect(colour.getX(0)).toBe(1); expect(colour.getY(2) * base.g).toBeCloseTo(white.g, 4);
  // The jumper keeps its brass and has a plain streak; the stick already thrown stays a stick.
  effects.setStyles(styles, 1); fire(); expect(candy.count).toBe(1); expect(shown(brass, 1)).toBe(true);
  effects.beam(new THREE.Vector3(), new THREE.Vector3(0, 0, -60)); expect(lines.geometry.drawRange.count).toBe(2);
  effects.reset(); expect(candy.count).toBe(0); effects.update(1 / 60, camera); expect(candy.count).toBe(0);
});
