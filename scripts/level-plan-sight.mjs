// Sight rays through a level plan's massing, or through the district as built, to check what sees what
// before anything is built (docs/LEVEL-PLANS.md).
//   node --experimental-strip-types scripts/level-plan-sight.mjs <district> <plan-id|built> <commands...>
//   line x,y,z x,y,z   is there a clear line between two eye positions (y is the eye: floor + 1.6)
//   fan x,y,z          clear sight in 24 directions from a point, to 300 m, with the median
//   box cx,cz,width,depth,height[,baseY]   before any line or fan: stand a trial block in the scene
//   floor x,z          the height a person stands at there (plans only)
import { register } from 'node:module';
register('./ts-extension-hook.mjs', import.meta.url);
const THREE = await import('three');
const { getRegion } = await import('../src/game/regions.ts');
const { createSceneCover } = await import('../src/game/scene-cover.ts');
const [district, which, ...args] = process.argv.slice(2);
const usage = 'Use: level-plan-sight.mjs <district> <plan-id|built> line x,y,z x,y,z | fan x,y,z | floor x,z | box cx,cz,w,d,h[,base]';
if (!district || !which || !args.length) { console.error(usage); process.exit(1); }
const region = getRegion(district);
let scene, massing = null, world = null;
if (which === 'built') {
  const { accelerateInstancedRaycasts } = await import('../src/game/instanced-raycast.ts');
  world = region.build(); world.stamps?.forEach(stamp => { stamp.visible = false; }); scene = world.scene; scene.updateMatrixWorld(true); accelerateInstancedRaycasts(scene);
} else {
  const { plansFor } = await import('../src/plans/index.ts'), { buildPlanMassing } = await import('../src/game/level-plan-scene.ts');
  const plan = plansFor(district).find(p => p.id === which);
  if (!plan) { console.error(`No plan "${which}" for ${district}. Plans: ${plansFor(district).map(p => p.id).join(', ') || 'none'}`); process.exit(1); }
  scene = new THREE.Scene(); massing = buildPlanMassing(plan, region.bounds); scene.add(massing);
}
while (args[0] === 'box') {
  const [cx, cz, w, d, h, base = 0] = args[1].split(',').map(Number); args.splice(0, 2);
  const block = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); block.name = `TRIAL BLOCK ${cx},${cz}`; block.position.set(cx, base + h / 2, cz); scene.add(block);
}
scene.updateMatrixWorld(true);
const cover = createSceneCover(scene);
const numbers = (text, count) => { const values = String(text).split(',').map(Number); if (values.length !== count || !values.every(Number.isFinite)) throw new Error(`Bad point "${text}". ${usage}`); return values; };
const point = text => { const [x, y, z] = numbers(text, 3); return { x, y, z }; };
for (let i = 0; i < args.length;) {
  if (args[i] === 'line') {
    const a = point(args[i + 1]), b = point(args[i + 2]); i += 3;
    const d = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }, length = Math.hypot(d.x, d.y, d.z);
    const result = cover.probe([{ origin: a, direction: { x: d.x / length, y: d.y / length, z: d.z / length }, range: length }]);
    console.log(result.sight[0] >= length - .05 ? `line ${args[i - 2]} -> ${args[i - 1]}: CLEAR, ${length.toFixed(0)} m` : `line ${args[i - 2]} -> ${args[i - 1]}: BLOCKED after ${result.sight[0].toFixed(0)} m of ${length.toFixed(0)} m by ${result.struck[0]}`);
  } else if (args[i] === 'fan') {
    const a = point(args[i + 1]); i += 2;
    const result = cover.probe(Array.from({ length: 24 }, (_, n) => ({ origin: a, direction: { x: Math.sin(n * Math.PI / 12), y: 0, z: -Math.cos(n * Math.PI / 12) }, range: 300 })));
    console.log(`fan ${args[i - 1]} (bearing: metres clear, 300 = nothing in range; 0° is north, 90° east): ${result.sight.map((s, n) => `${n * 15}°:${s.toFixed(0)}`).join(' ')} | median ${[...result.sight].sort((p, q) => p - q)[12].toFixed(0)} m`);
  } else if (args[i] === 'floor') {
    if (!massing) throw new Error('floor works on a plan, not on the built district.');
    const { planFloor } = await import('../src/game/level-plan-scene.ts'), [x, z] = numbers(args[i + 1], 2); i += 2;
    console.log(`floor ${x},${z}: ${planFloor(massing, x, z).toFixed(2)} m, so eyes at ${(planFloor(massing, x, z) + 1.6).toFixed(2)} m`);
  } else throw new Error(usage);
}
world?.dispose?.();
