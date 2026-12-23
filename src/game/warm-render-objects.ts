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
export function compileSettled(renderer: THREE.WebGLRenderer, scene: THREE.Object3D, camera: THREE.Camera, limitMs = 60_000): Promise<void> {
  const materials = renderer.compile(scene, camera) as unknown as Set<THREE.Material>, started = performance.now();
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

/** Vertices first drawn together at most, for things whose material has been drawn before: what is left is their upload. */
const WARM_VERTICES = 40_000, WARM_OBJECTS = 40;
/** The layer first draws are made on, so that nothing else of the scene is drawn with them. */
const WARM_LAYER = 30;
type Drawn = THREE.Object3D & { material: THREE.Material | THREE.Material[]; geometry?: THREE.BufferGeometry };
/**
 * Everything drawable under a scene in groups small enough to draw for the first time within a frame of play: one
 * thing for each new material, which costs a program its first use and its pipeline, and the rest by size.
 */
export function warmBatches(scene: THREE.Object3D): THREE.Object3D[][] {
  const first: Drawn[][] = [], rest: Drawn[][] = [], seen = new Set<string>(), sizes = new Map<Drawn[], number>();
  scene.traverse(object => {
    const drawn = object as Drawn; if (!drawn.material) return;
    const mesh = drawn as unknown as THREE.InstancedMesh, layout = `${!!mesh.isInstancedMesh}${!!mesh.instanceColor}${!!(drawn as unknown as THREE.SkinnedMesh).isSkinnedMesh}${drawn.castShadow}${drawn.receiveShadow}${Object.keys(drawn.geometry?.attributes ?? {})}`;
    const fresh = (Array.isArray(drawn.material) ? drawn.material : [drawn.material]).map(material => material.uuid + layout).filter(key => !seen.has(key));
    if (fresh.length) { fresh.forEach(key => seen.add(key)); first.push([drawn]); return; }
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
