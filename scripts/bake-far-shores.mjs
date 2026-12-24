// Bakes what each district across the water looks like from the other (src/game/far-shore.ts) into src/game/far-shore-data.ts.
import { writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
const server = await createServer({ configFile: false, cacheDir: '.cache/far-shores', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom' });
try {
  const { bakeFarShore } = await server.ssrLoadModule('/scripts/lib/far-shore-world.ts'), lines = [];
  for (const id of ['harbourfront', 'sentosa']) { const { data, report } = bakeFarShore(id); console.log(id, report); lines.push(`  ${id}: '${data}',`); }
  await writeFile(new URL('../src/game/far-shore-data.ts', import.meta.url), `// Written by \`pnpm bake:far-shores\`; not by hand.\nimport type { FarShoreId } from './far-shores';\n/** The far shores as stored (far-shore-format.ts). */\nexport const FAR_SHORE_DATA: Record<FarShoreId, string> = {\n${lines.join('\n')}\n};\n`);
} finally { await server.close(); }
