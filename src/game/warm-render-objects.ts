import * as THREE from 'three';

/** Submit dormant renderables while loading, without spawning gameplay effects.
 * compileAsync alone leaves first-use program checks, uploads and driver pipelines
 * until the first draw. Restore every temporary change before the next paint. */
export function withWarmRenderObjects(roots: readonly THREE.Object3D[], draw: () => void) {
  const restore: (() => void)[] = [], visited = new Set<THREE.Object3D>();
  const ranges = new Set<THREE.BufferGeometry>();
  try {
    for (const root of roots) root.traverse(object => {
      if (visited.has(object)) return;
      visited.add(object);
      // Changing the light set would warm a different shader variant.
      if ((object as THREE.Light).isLight) return;
      const visible = object.visible, culled = object.frustumCulled;
      restore.push(() => { object.visible = visible; object.frustumCulled = culled; });
      object.visible = true; object.frustumCulled = false;
      const mesh = object as THREE.InstancedMesh;
      if (mesh.isInstancedMesh && mesh.count === 0 && mesh.instanceMatrix.count > 0) {
        restore.push(() => { mesh.count = 0; }); mesh.count = 1;
      }
      const geometry = (object as THREE.Mesh).geometry;
      if (geometry && geometry.drawRange.count === 0 && !ranges.has(geometry)) {
        ranges.add(geometry);
        const { start, count } = geometry.drawRange;
        restore.push(() => geometry.setDrawRange(start, count));
        geometry.setDrawRange(0, Infinity);
      }
    });
    draw();
  } finally {
    for (let i = restore.length - 1; i >= 0; i--) restore[i]();
  }
}

/**
 * Draws with every shadow caster under `root` inside the sun's frustum, whatever it covers. `renderer.compile`
 * builds no depth programs: three makes each on the frame a caster of its kind first falls inside the shadow
 * camera, and blocks on the link. The caller asks for the shadow pass (`shadowMap.needsUpdate`).
 */
export function withShadowCastersUnculled(root: THREE.Object3D, draw: () => void) {
  const culled: THREE.Object3D[] = [];
  try {
    root.traverse(object => { if (object.castShadow && object.frustumCulled) { culled.push(object); object.frustumCulled = false; } });
    draw();
  } finally {
    for (const object of culled) object.frustumCulled = true;
  }
}

/**
 * `renderer.compileAsync`, but one that always ends. Three's own reads each waiting material's program inside a
 * timer, and a material disposed in the meantime has none: the timer throws, nothing checks again, and the promise
 * never settles, which leaves the loading screen up for good. A material without a program has nothing left to
 * wait for. The limit is for a driver that never reports a program ready.
 */
export function compileSettled(renderer: THREE.WebGLRenderer, scene: THREE.Object3D, camera: THREE.Camera, limitMs = 60_000, target: THREE.Scene | null = null): Promise<void> {
  const materials = renderer.compile(scene, camera, target!) as unknown as Set<THREE.Material>, started = performance.now();
  return new Promise(resolve => {
    const check = () => {
      for (const material of materials) {
        const program = (renderer.properties.get(material) as { currentProgram?: { isReady(): boolean } }).currentProgram;
        if (!program || program.isReady()) materials.delete(material);
      }
      if (materials.size && performance.now() - started < limitMs) setTimeout(check, 10); else resolve();
    };
    // Asking is only free where the driver compiles in parallel; elsewhere give it a moment first.
    if (renderer.extensions.get('KHR_parallel_shader_compile') !== null) check(); else setTimeout(check, 10);
  });
}

/** The face three has a caster show the light, for the shadow map types this game uses. */
const LIT_FACE = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide } as const;
type Caster = THREE.Mesh & Partial<Pick<THREE.InstancedMesh, 'isInstancedMesh' | 'instanceColor'>> & Partial<Pick<THREE.SkinnedMesh, 'isSkinnedMesh'>>;
/** What decides the program a caster is drawn into the shadow map with. */
export function shadowKind(object: THREE.Object3D, material: THREE.Material) {
  const mesh = object as Caster, { map, alphaMap } = material as THREE.MeshStandardMaterial, morphs = mesh.geometry?.morphAttributes ?? {};
  return [mesh.customDepthMaterial?.uuid ?? '', material.shadowSide ?? LIT_FACE[material.side], map ? map.channel : '', alphaMap ? alphaMap.channel : '', material.alphaTest > 0, material.alphaToCoverage,
    !!mesh.isInstancedMesh, !!mesh.instanceColor, !!mesh.isSkinnedMesh, morphs.position?.length ?? 0, !!morphs.normal].join();
}
/**
 * What `renderer.compile` is given for the shadow pass, which it otherwise leaves out: one caster of every kind under
 * `root`, wearing the depth material three will draw it with. Without this each of their programs is made on the frame
 * its first caster is drawn, which waits for the link. It also cannot be left to a draw while loading: three has one
 * depth material for most casters and settles its program for whichever of them it meets first after a change of kind,
 * so which programs a draw makes depends on its order. Dispose of the materials once the programs are kept.
 */
export function shadowCompileSet(root: THREE.Object3D) {
  const set = new THREE.Object3D(), casters: THREE.Object3D[] = [], made: THREE.Material[] = [], seen = new Set<string>();
  root.traverse(object => {
    const mesh = object as Caster; if (!mesh.isMesh || !mesh.castShadow || !mesh.material) return;
    for (const material of [mesh.material].flat()) {
      const kind = shadowKind(mesh, material); if (seen.has(kind)) continue; seen.add(kind);
      let depth = mesh.customDepthMaterial as THREE.MeshDepthMaterial | undefined;
      if (!depth) made.push(depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
      const { map, alphaMap } = material as THREE.MeshStandardMaterial;
      // Three sets all of these on it just before it draws, so nothing is lost by setting them now. They are read as the program is asked for.
      const wear = { side: material.shadowSide ?? LIT_FACE[material.side], map: map ?? null, alphaMap: alphaMap ?? null, alphaTest: material.alphaToCoverage ? .5 : material.alphaTest };
      casters.push(Object.create(mesh, { material: { get() { return Object.assign(depth!, wear); } } }));
    }
  });
  set.traverse = callback => casters.forEach(callback);
  return { set, casters: casters as readonly THREE.Object3D[], dispose() { made.forEach(material => material.dispose()); } };
}
/** A scene as the shadow pass sees it: its lights, but neither its fog nor its reflections, each of which is part of a program's name. */
export const asShadowScene = (scene: THREE.Scene): THREE.Scene => Object.create(scene, { fog: { value: null }, environment: { value: null } });

/**
 * Asks three what it needs to know of a finished program: whether it linked, and what it takes. It asks on first use
 * otherwise, and the answer waits for all the driver has been given by then. Free for a program already asked about.
 */
export function readProgram(program: object) {
  const { getUniforms, getAttributes } = program as { getUniforms(): unknown; getAttributes(): unknown };
  getUniforms.call(program); getAttributes.call(program);
}

/**
 * The programs things were drawn with while `draw` ran, those of the sun's depth pass apart: its map is another kind of
 * target. Taken as each thing is drawn, because a depth material goes from one program to the next within a pass.
 */
export function programsDrawn(renderer: THREE.WebGLRenderer, draw: () => void) {
  const seen = new Set<object>(), shadows = new Set<object>(), direct = renderer.renderBufferDirect;
  renderer.renderBufferDirect = function (...drawn) {
    direct.apply(renderer, drawn);
    const program = (renderer.properties.get(drawn[3]) as { currentProgram?: object }).currentProgram;
    // Three gives no scene for a caster.
    if (program) (drawn[1] as THREE.Scene | null ? seen : shadows).add(program);
  };
  try { draw(); } finally { renderer.renderBufferDirect = direct; }
  return { seen, shadows };
}

/** Vertices first drawn together at most, for things whose material has been drawn before: what is left is their upload. */
const WARM_VERTICES = 40_000, WARM_OBJECTS = 40;
/** The layer first draws are made on, so that nothing else of the scene is drawn with them. */
const WARM_LAYER = 30;
type Drawn = THREE.Object3D & { material: THREE.Material | THREE.Material[]; geometry?: THREE.BufferGeometry };
/** Tells of each thing in turn whether it wears a material not met before on one laid out like it, which may cost a program. */
function dressing() {
  const seen = new Set<string>();
  return (drawn: Drawn) => {
    const mesh = drawn as unknown as THREE.InstancedMesh, layout = `${!!mesh.isInstancedMesh}${!!mesh.instanceColor}${!!(drawn as unknown as THREE.SkinnedMesh).isSkinnedMesh}${drawn.castShadow}${drawn.receiveShadow}${Object.keys(drawn.geometry?.attributes ?? {})}`;
    const fresh = [drawn.material].flat().map(material => material.uuid + layout).filter(key => !seen.has(key));
    fresh.forEach(key => seen.add(key)); return fresh.length > 0;
  };
}
/** One thing for each material and layout under a scene: all there is to compile. */
export function newlyDressed(scene: THREE.Object3D): THREE.Object3D[] {
  const found: THREE.Object3D[] = [], fresh = dressing();
  scene.traverse(object => { if ((object as Drawn).material && fresh(object as Drawn)) found.push(object); });
  return found;
}
/**
 * Everything drawable under a scene in groups small enough to draw for the first time within a frame of play: one
 * thing for each new material, which costs a program its first use and its pipeline, and the rest by size.
 */
export function warmBatches(scene: THREE.Object3D): THREE.Object3D[][] {
  const first: Drawn[][] = [], rest: Drawn[][] = [], fresh = dressing(), sizes = new Map<Drawn[], number>();
  scene.traverse(object => {
    const drawn = object as Drawn; if (!drawn.material) return;
    if (fresh(drawn)) { first.push([drawn]); return; }
    const size = drawn.geometry?.attributes.position?.count ?? 0, last = rest.at(-1);
    if (last && last.length < WARM_OBJECTS && sizes.get(last)! + size <= WARM_VERTICES) { last.push(drawn); sizes.set(last, sizes.get(last)! + size); }
    else { const batch = [drawn]; rest.push(batch); sizes.set(batch, size); }
  });
  return [...first, ...rest];
}
/** Draws with nothing of the scene in view but `shown` and the lights, wherever they are and whatever hides them. */
export function withOnlyDrawn(scene: THREE.Scene, view: THREE.Camera, shown: readonly THREE.Object3D[], draw: () => void) {
  const layers = new Map<THREE.Object3D, number>(), hidden = new Set<THREE.Object3D>(), mask = view.layers.mask, matrices = scene.matrixWorldAutoUpdate;
  const show = (object: THREE.Object3D) => { layers.set(object, object.layers.mask); object.layers.enable(WARM_LAYER); };
  shown.forEach(object => { show(object); for (let at = object.parent; at; at = at.parent) if (!at.visible) { hidden.add(at); at.visible = true; } });
  scene.traverseVisible(object => { if ((object as THREE.Light).isLight && !layers.has(object)) show(object); });
  view.layers.set(WARM_LAYER); scene.matrixWorldAutoUpdate = false;
  try { draw(); }
  finally { view.layers.mask = mask; scene.matrixWorldAutoUpdate = matrices; layers.forEach((was, object) => { object.layers.mask = was; }); hidden.forEach(object => { object.visible = false; }); }
}
