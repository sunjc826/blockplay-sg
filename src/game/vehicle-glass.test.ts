import * as THREE from 'three';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createGlassBackdrop, createVehicleGlass, glassPane, patchVehicleGlassShader, VEHICLE_GLASS } from './vehicle-glass';
import { buildVehicleModel } from './vehicle-models';

beforeEach(() => vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ fillRect() {}, fillText() {} }) }) }));
afterEach(() => vi.unstubAllGlobals());
const defines = (m: THREE.Material) => (m as unknown as { defines: Record<string, string> }).defines;

it('measures each vertex of a pane to its framed sides and ignores the open ones', () => {
  const pane = glassPane([[0, 0, 0], [2, 0, 0], [2, 1, 0], [0, 1, 0]], [true, false, true, true]);
  const rim = pane.getAttribute('glassRim');
  expect(rim.itemSize).toBe(4);
  // First corner: on the bottom and left sides, a metre under the top; the right side is open.
  expect([rim.getX(0), rim.getZ(0), rim.getW(0)]).toEqual([0, 1, 0]);
  expect(rim.getY(0)).toBeGreaterThan(100);
  // Opposite corner: on the top, a metre over the bottom and two from the left.
  expect([rim.getX(2), rim.getZ(2), rim.getW(2)]).toEqual([1, 0, 2]);
  expect(pane.getAttribute('normal').getZ(0)).toBeCloseTo(1);
});

it('finds every anchor it edits in three\'s standard shader', () => {
  const shader = { vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader, uniforms: {} as Record<string, THREE.IUniform> };
  patchVehicleGlassShader(shader);
  expect(shader.vertexShader).toContain('vGlassRim = glassRim;');
  expect(shader.fragmentShader).toContain('glassInward = glassSlope / glassSteep;');
  expect(shader.fragmentShader).toContain('gl_FragColor = vec4(glassLight');
  expect(shader.fragmentShader).not.toContain('#include <opaque_fragment>');
  // The straight-alpha result relies on three premultiplying it afterwards.
  expect(shader.fragmentShader).toContain('#include <premultiplied_alpha_fragment>');
  expect(Object.keys(shader.uniforms)).toEqual(['glassScene', 'glassViewport', 'glassReady']);
});

it('gives every pane of the car and the helicopter the tinted material and a rim', () => {
  for (const kind of ['car', 'helicopter'] as const) {
    const panes: THREE.Mesh[] = [];
    buildVehicleModel(kind).traverse(o => { if (o instanceof THREE.Mesh && /windscreen|rear-window|glazing/.test(o.name)) panes.push(o); });
    expect(panes.length).toBeGreaterThan(2);
    for (const pane of panes) {
      const material = pane.material as THREE.MeshStandardMaterial;
      expect(material.name).toBe('Vehicle glass');
      expect(material.opacity).toBe(VEHICLE_GLASS.tint);
      expect(material.premultipliedAlpha && material.transparent && !material.depthWrite).toBe(true);
      expect(defines(material)).toHaveProperty('GLASS_RIM');
      expect(pane.geometry.getAttribute('glassRim')).toBeDefined();
    }
  }
  expect(defines(createVehicleGlass({ rim: false }))).not.toHaveProperty('GLASS_RIM');
});

it('lets the rim read last frame\'s picture only between begin and end', () => {
  const shader = { vertexShader: '', fragmentShader: '', uniforms: {} as Record<string, THREE.IUniform> };
  patchVehicleGlassShader(shader);
  const copies: unknown[] = [];
  const renderer = { resetState() {}, initRenderTarget() {}, copyTextureToTexture(from: unknown) { copies.push(from); } } as unknown as THREE.WebGLRenderer;
  const backdrop = createGlassBackdrop(renderer), scene = new THREE.WebGLRenderTarget(64, 32), later = new THREE.WebGLRenderTarget(64, 32);
  backdrop.begin(scene);
  expect(shader.uniforms.glassReady.value).toBe(0); // Nothing kept yet.
  backdrop.end(); backdrop.keep(later, scene);
  backdrop.begin(scene);
  expect(shader.uniforms.glassReady.value).toBe(1);
  expect(shader.uniforms.glassScene.value).toBe(later.texture);
  expect(shader.uniforms.glassViewport.value.toArray()).toEqual([64, 32]);
  backdrop.end();
  expect(shader.uniforms.glassReady.value).toBe(0);
  // The scene buffer itself is copied, and only on a frame that drew a pane.
  backdrop.keep(scene, scene); expect(copies).toEqual([]);
  backdrop.begin(scene); expect(shader.uniforms.glassReady.value).toBe(0);
  const glass = createVehicleGlass(); (glass.onBeforeRender as () => void)();
  backdrop.keep(scene, scene); expect(copies).toEqual([scene.texture]);
  backdrop.begin(scene); expect(shader.uniforms.glassReady.value).toBe(1);
  backdrop.dispose(); expect(shader.uniforms.glassScene.value).toBeNull();
});
