import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';

/** Builds every district (or `DISTRICTS=sentosa,tuas`) from its code and again with its baked map, and fails unless the two stand alike. */
/** Two millimetres, and a degree for the way a face points. */
const NEAR = .002, TURN = .02, SLIVER = .01;
const server = await createServer({ configFile: false, cacheDir: '.cache/baked-maps', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom' });
const meshes = scene => { const found = []; scene.traverse(o => { if (o.isMesh) found.push(o); }); return found; };
/** A triangle too thin to see faces whichever way the last digit of its corners says. */
const sliver = (at, v) => {
  const [a, b, c] = [0, 1, 2].map(k => [at.getX(v - v % 3 + k), at.getY(v - v % 3 + k), at.getZ(v - v % 3 + k)]), u = b.map((n, i) => n - a[i]), w = c.map((n, i) => n - a[i]);
  return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2 < SLIVER;
};
let failed = 0;
try {
  const [{ REGION_IDS }, { getRegion }, { keepPackedGround, takeCutGround }, { openMap }, { keepAnswers, takeAnswers }, { createNightExposure }] = await Promise.all(['region-ids', 'regions', 'street-ground', 'map-pack', 'baked-answers', 'night-exposure'].map(name => server.ssrLoadModule(`/src/game/${name}.ts`)));
  const { beforePacking, packDistrict } = await server.ssrLoadModule('/scripts/lib/pack-district.ts');
  /** The shade a district is lit with, as the engine makes it. */
  const shadeOf = (id, world) => { world.stamps.forEach(stamp => { stamp.visible = false; }); return createNightExposure(world.scene, {}, getRegion(id).bounds.groundHeight); };
  for (const id of process.env.DISTRICTS?.split(',') ?? REGION_IDS) {
    beforePacking(id); const made = getRegion(id).build(), packed = packDistrict(id, made), { pieces, places, answers } = openMap(packed), shade = shadeOf(id, made); shade.finishDay();
    const told = [], warn = console.warn; console.warn = text => told.push(text);
    keepPackedGround(pieces, places); keepAnswers(id, answers); const baked = getRegion(id).build(), stored = shadeOf(id, baked); console.warn = warn;
    try {
      assert.equal(takeCutGround().pieces.size, 0, 'some of its ground was cut again'); assert.deepEqual(told, [], told[0]);
      assert.equal(takeAnswers(id).cuts, answers.cuts, 'its overlapping surfaces were looked for again'); assert.ok(stored.dayReady, 'its shade was worked out again');
      assert.ok(Buffer.from(stored.field.data.buffer).equals(Buffer.from(shade.field.data.buffer)), 'its shade differs');
      assert.deepEqual(baked.obstacles, made.obstacles, 'its colliders differ');
      assert.deepEqual(baked.scene.userData.traversalObstacles, made.scene.userData.traversalObstacles, 'what can be climbed differs');
      const a = meshes(baked.scene), b = meshes(made.scene); assert.deepEqual(a.map(m => m.name), b.map(m => m.name), 'its meshes differ');
      a.forEach((mesh, i) => { for (const [name, own] of Object.entries(mesh.geometry.attributes)) {
        const other = b[i].geometry.attributes[name]; assert.equal(own.array.length, other.array.length, `${mesh.name} ${name}: its length differs`);
        for (let n = 0; n < own.array.length; n++) if (Math.abs(own.array[n] - other.array[n]) > (name === 'normal' ? TURN : NEAR) && !(name === 'normal' && sliver(b[i].geometry.attributes.position, Math.floor(n / 3)))) assert.fail(`${mesh.name} ${name}: ${own.array[n]}, not ${other.array[n]}`);
      } });
      console.log(`${id}: ${pieces.length} pieces, ${answers.cuts.parts.length} cut surfaces and its shade alike, ${Math.round(gzipSync(packed, { level: 9 }).length / 1024)} KiB`);
    } catch (error) { failed++; console.error(`${id}: ${error.message.split('\n')[0]}`); } finally { made.dispose(); baked.dispose(); }
  }
} finally { await server.close(); }
if (failed) process.exitCode = 1;
