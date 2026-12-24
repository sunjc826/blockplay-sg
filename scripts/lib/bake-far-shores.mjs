import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createServer } from 'vite';

const place = new URL('../../src/game/far-shores/', import.meta.url);
/** What a stored shore was baked from, or nothing when there is none that can be read. */
const printIn = async file => {
  try { const bytes = gunzipSync(await readFile(file)); return JSON.parse(bytes.subarray(8, 8 + bytes.readUInt32LE(0)).toString()).print; } catch { return undefined; }
};
/** Bakes the shores whose district has changed since, or `all`, into src/game/far-shores/, and says how each went. */
export async function bakeFarShores({ all = false, log = console.log } = {}) {
  const server = await createServer({ configFile: false, cacheDir: '.cache/far-shores', optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom' });
  const changed = [];
  try {
    const { bakeFarShore } = await server.ssrLoadModule('/scripts/lib/far-shore-world.ts'), { FAR_SHORES } = await server.ssrLoadModule('/src/game/far-shores.ts');
    await mkdir(place, { recursive: true });
    for (const id of Object.keys(FAR_SHORES)) {
      const start = performance.now(), file = new URL(`${id}.bin`, place), baked = bakeFarShore(id, all ? undefined : await printIn(file)), took = `${((performance.now() - start) / 1000).toFixed(1)}s`;
      if (!baked) { log(`[far shores] ${id}: unchanged, ${took}`); continue; }
      await writeFile(file, baked.file); changed.push(id);
      log(`[far shores] ${id}: baked, ${took}`, baked.report);
    }
  } finally { await server.close(); }
  return changed;
}
