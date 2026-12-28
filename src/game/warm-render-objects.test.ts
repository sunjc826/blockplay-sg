import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { asShadowScene, compileSettled, programsDrawn, shadowCompileSet, withShadowCastersUnculled, withWarmRenderObjects } from './warm-render-objects';

it.each([false, true])('submits dormant renderables and restores state, including on error: %s', fail => {
  const root = new THREE.Group(); root.visible = false;
  const geometry = new THREE.PlaneGeometry(); geometry.setDrawRange(4, 0);
  const pool = new THREE.InstancedMesh(geometry, new THREE.MeshBasicMaterial(), 3);
  pool.count = 0; pool.visible = false;
  const other = new THREE.Mesh(geometry, pool.material);
  const light = new THREE.PointLight(); light.visible = false;
  root.add(pool, other, light);
  const before = Array.from(pool.instanceMatrix.array);
  const run = () => withWarmRenderObjects([root, pool], () => {
    expect(root.visible && pool.visible && other.visible).toBe(true);
    expect(pool.count).toBe(1); expect(pool.frustumCulled).toBe(false);
    expect(geometry.drawRange).toEqual({ start: 0, count: Infinity });
    expect(light.visible).toBe(false);
    if (fail) throw new Error('render failed');
  });
  if (fail) expect(run).toThrow('render failed'); else run();
  expect(root.visible || pool.visible).toBe(false);
  expect(other.visible).toBe(true); expect(light.visible).toBe(false);
  expect(pool.count).toBe(0); expect(pool.frustumCulled).toBe(true);
  expect(geometry.drawRange).toEqual({ start: 4, count: 0 });
  expect(Array.from(pool.instanceMatrix.array)).toEqual(before);
});

describe('compileSettled', () => {
  const fake = (programs: Map<object, { isReady(): boolean } | undefined>) => ({
    compile: () => new Set(programs.keys()), extensions: { get: () => ({}) },
    properties: { get: (material: object) => ({ currentProgram: programs.get(material) }) },
  }) as unknown as THREE.WebGLRenderer;
  it('waits for each program, and no longer for a material disposed meanwhile', async () => {
    vi.useFakeTimers();
    try {
      let ready = false; const kept = {}, disposed = {};
      const programs = new Map<object, { isReady(): boolean } | undefined>([[kept, { isReady: () => ready }], [disposed, { isReady: () => false }]]);
      let settled = false; void compileSettled(fake(programs), new THREE.Scene(), new THREE.PerspectiveCamera()).then(() => { settled = true; });
      await vi.advanceTimersByTimeAsync(50); expect(settled).toBe(false);
      // Three drops a disposed material's properties; its own compileAsync throws here and never settles.
      programs.set(disposed, undefined); await vi.advanceTimersByTimeAsync(50); expect(settled).toBe(false);
      ready = true; await vi.advanceTimersByTimeAsync(50); expect(settled).toBe(true);
    } finally { vi.useRealTimers(); }
  });
  it('gives up on a program that never reports ready', async () => {
    vi.useFakeTimers();
    try {
      let settled = false; void compileSettled(fake(new Map([[{}, { isReady: () => false }]])), new THREE.Scene(), new THREE.PerspectiveCamera(), 500).then(() => { settled = true; });
      await vi.advanceTimersByTimeAsync(400); expect(settled).toBe(false);
      await vi.advanceTimersByTimeAsync(200); expect(settled).toBe(true);
    } finally { vi.useRealTimers(); }
  });
});

it.each([false, true])('draws with every shadow caster unculled and restores culling, including on error: %s', fail => {
  const scene = new THREE.Scene(), caster = new THREE.Mesh(), plain = new THREE.Mesh(), already = new THREE.Mesh();
  caster.castShadow = already.castShadow = true; already.frustumCulled = false; scene.add(caster, plain, already);
  const draw = vi.fn(() => {
    expect([caster.frustumCulled, plain.frustumCulled, already.frustumCulled]).toEqual([false, true, false]);
    if (fail) throw Error('lost context');
  });
  if (fail) expect(() => withShadowCastersUnculled(scene, draw)).toThrow('lost context'); else withShadowCastersUnculled(scene, draw);
  expect(draw).toHaveBeenCalledOnce();
  expect([caster.frustumCulled, plain.frustumCulled, already.frustumCulled]).toEqual([true, true, false]);
});

describe('the shadow pass, compiled ahead', () => {
  const box = new THREE.BoxGeometry(), caster = (material: THREE.Material, make: (g: THREE.BufferGeometry, m: THREE.Material) => THREE.Mesh = (g, m) => new THREE.Mesh(g, m)) => { const mesh = make(box, material); mesh.castShadow = true; return mesh; };
  const worn = (root: THREE.Object3D) => {
    const compiled = shadowCompileSet(root), seen: { object: THREE.Mesh; side: number; map: unknown; type: string }[] = [];
    compiled.set.traverse(object => { const m = (object as THREE.Mesh).material as THREE.MeshDepthMaterial; seen.push({ object: object as THREE.Mesh, side: m.side, map: m.map, type: m.type }); });
    return { compiled, seen };
  };
  it('takes one caster of each kind, in the material three draws its shadow with', () => {
    const root = new THREE.Group(), map = new THREE.Texture();
    root.add(caster(new THREE.MeshStandardMaterial()), caster(new THREE.MeshStandardMaterial({ color: 'red' })), caster(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide })),
      caster(new THREE.MeshStandardMaterial({ map })), caster(new THREE.MeshStandardMaterial(), (g, m) => new THREE.InstancedMesh(g, m, 2)), new THREE.Mesh(box, new THREE.MeshStandardMaterial({ side: THREE.BackSide })));
    const { compiled, seen } = worn(root);
    // The red one is the first one's kind, and the last casts nothing.
    expect(compiled.casters.length).toBe(4); expect(seen.every(s => s.type === 'MeshDepthMaterial')).toBe(true);
    expect(seen.map(s => s.side)).toEqual([THREE.BackSide, THREE.DoubleSide, THREE.BackSide, THREE.BackSide]);
    expect(seen.map(s => s.map)).toEqual([null, null, map, null]);
    expect((seen[3].object as THREE.InstancedMesh).isInstancedMesh).toBe(true);
  });
  it('uses a caster its own depth material where it has one, and leaves the caster as it was', () => {
    const material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), mesh = caster(material), own = new THREE.MeshDepthMaterial(); mesh.customDepthMaterial = own;
    const compiled = shadowCompileSet(mesh); let used: unknown; compiled.set.traverse(object => { used = (object as THREE.Mesh).material; });
    expect(used).toBe(own); expect(own.side).toBe(THREE.DoubleSide); expect(mesh.material).toBe(material);
    const disposed = vi.fn(); own.addEventListener('dispose', disposed); compiled.dispose(); expect(disposed).not.toHaveBeenCalled();
  });
  it('shows the shadow pass a scene without fog or reflections, and leaves the scene its own', () => {
    const scene = new THREE.Scene(), fog = new THREE.Fog('white'); scene.fog = fog; scene.environment = new THREE.Texture();
    const shown = asShadowScene(scene);
    expect(shown.isScene).toBe(true); expect(shown.fog).toBeNull(); expect(shown.environment).toBeNull(); expect(shown.children).toBe(scene.children); expect(scene.fog).toBe(fog);
  });
});

describe('the programs a draw used', () => {
  it('are told as each thing is drawn, the sun\u2019s depth pass apart, and the renderer is left as it was', () => {
    const wall = new THREE.MeshStandardMaterial(), depth = new THREE.MeshDepthMaterial(), current = new Map<THREE.Material, object>(), programs = { wall: {}, plain: {}, leaf: {} };
    const direct = vi.fn(), renderer = { renderBufferDirect: direct, properties: { get: (material: THREE.Material) => ({ currentProgram: current.get(material) }) } } as unknown as THREE.WebGLRenderer;
    const draw = (scene: THREE.Scene | null, material: THREE.Material, program: object) => { direct.mockImplementationOnce(() => { current.set(material, program); }); renderer.renderBufferDirect(null as never, scene as never, null as never, material, null as never, null as never); };
    // One depth material goes through two programs within the pass.
    const { seen, shadows } = programsDrawn(renderer, () => { draw(null, depth, programs.plain); draw(null, depth, programs.leaf); draw(new THREE.Scene(), wall, programs.wall); });
    expect([...seen]).toEqual([programs.wall]); expect([...shadows]).toEqual([programs.plain, programs.leaf]);
    expect(renderer.renderBufferDirect).toBe(direct);
    expect(() => programsDrawn(renderer, () => { throw new Error('lost'); })).toThrow('lost'); expect(renderer.renderBufferDirect).toBe(direct);
  });
});
