import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';

/** Builds every district (or `DISTRICTS=sentosa,tuas`) from its code and again with its baked ground, and fails unless the two stand alike. */
/** Two millimetres, and a degree for the way a face points. */
const NEAR = .002, TURN = .02, SLIVER = .01;
const server = await createServer({ configFile: false, cacheDir: '.cache/baked-ground', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom' });
const meshes = scene => { const found = []; scene.traverse(o => { if (o.isMesh) found.push(o); }); return found; };
/** A triangle too thin to see faces whichever way the last digit of its corners says. */
const sliver = (at, v) => {
  const [a, b, c] = [0, 1, 2].map(k => [at.getX(v - v % 3 + k), at.getY(v - v % 3 + k), at.getZ(v - v % 3 + k)]), u = b.map((n, i) => n - a[i]), w = c.map((n, i) => n - a[i]);
  return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2 < SLIVER;
};
let failed = 0;
try {
  const [{ REGION_IDS }, { getRegion }, { keepPackedGround, takeCutGround }, { openGround, packGround }] = await Promise.all(['region-ids', 'regions', 'street-ground', 'ground-pack'].map(name => server.ssrLoadModule(`/src/game/${name}.ts`)));
  for (const id of process.env.DISTRICTS?.split(',') ?? REGION_IDS) {
    takeCutGround(); const made = getRegion(id).build(), packed = packGround(takeCutGround()), { pieces, places } = openGround(packed);
    keepPackedGround(pieces, places); const baked = getRegion(id).build();
    try {
      assert.equal(takeCutGround().pieces.size, 0, 'some of its ground was cut again');
      assert.deepEqual(baked.obstacles, made.obstacles, 'its colliders differ');
      assert.deepEqual(baked.scene.userData.traversalObstacles, made.scene.userData.traversalObstacles, 'what can be climbed differs');
      const a = meshes(baked.scene), b = meshes(made.scene); assert.deepEqual(a.map(m => m.name), b.map(m => m.name), 'its meshes differ');
      a.forEach((mesh, i) => { for (const [name, own] of Object.entries(mesh.geometry.attributes)) {
        const other = b[i].geometry.attributes[name]; assert.equal(own.array.length, other.array.length, `${mesh.name} ${name}: its length differs`);
        for (let n = 0; n < own.array.length; n++) if (Math.abs(own.array[n] - other.array[n]) > (name === 'normal' ? TURN : NEAR) && !(name === 'normal' && sliver(b[i].geometry.attributes.position, Math.floor(n / 3)))) assert.fail(`${mesh.name} ${name}: ${own.array[n]}, not ${other.array[n]}`);
      } });
      console.log(`${id}: ${pieces.length} pieces alike, ${Math.round(gzipSync(packed, { level: 9 }).length / 1024)} KiB`);
    } catch (error) { failed++; console.error(`${id}: ${error.message.split('\n')[0]}`); } finally { made.dispose(); baked.dispose(); }
  }
} finally { await server.close(); }
if (failed) process.exitCode = 1;
