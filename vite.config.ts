/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import { configDefaults } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
// @ts-expect-error Node-only build helper; it has no declaration file.
import serviceWorker from './scripts/service-worker-plugin.mjs';
// @ts-expect-error Node-only build helper; it has no declaration file.
import navigationBake from './scripts/navigation-bake-plugin.mjs';
// @ts-expect-error Node-only build helper; it has no declaration file.
import farShores from './scripts/far-shore-plugin.mjs';

export default defineConfig(({ mode }) => {
  const buildHash = createHash('sha256');
  buildHash.update(readFileSync('pnpm-lock.yaml'));
  for (const path of readdirSync('src', { recursive: true }).map(String).filter(path => /\.(ts|tsx|json)$/.test(path) && !path.includes('.test.')).sort()) buildHash.update(path).update(readFileSync(`src/${path}`));
  // Explicitly expose only this browser credential, never all unprefixed env vars.
  // Static capture scripts continue to read VITE_GOOGLE_MAPS_API_KEY directly.
  const demo = loadEnv(mode, process.cwd(), 'GOOGLE_MAPS_DEMO_API_KEY').GOOGLE_MAPS_DEMO_API_KEY?.trim();
  return {
  // Avoid a dev-server reload (and a lost recording) the first time a clip is exported.
  optimizeDeps: { include: ['mediabunny'] },
  plugins: [react(), navigationBake(), farShores(), serviceWorker()],
  test: { setupFiles: ['src/test-event-loop-yield.ts'], exclude: [...configDefaults.exclude, 'projects/**'] },
  server: { proxy: { '/api/ai': 'http://127.0.0.1:3001', '/api/adventure': 'http://127.0.0.1:3001', '^/api/((level|asset)-review|level-plans|account)': {
    target: 'http://127.0.0.1:8787', changeOrigin: true,
    configure(proxy) { proxy.on('proxyReq', (outgoing, request) => {
      // The local Worker sees port 8787. Translate only a same-origin Vite
      // request; keep foreign origins intact so the API still rejects them.
      if (request.headers.origin === `http://${request.headers.host}`) outgoing.setHeader('Origin', 'http://127.0.0.1:8787');
    }); },
  }, '/api/rooms': { target: 'http://127.0.0.1:8787', ws: true } } },
  define: { 'import.meta.env.VITE_ROOM_BUILD': JSON.stringify(buildHash.digest('hex').slice(0, 16)), ...(mode === 'sites' || mode === 'cloudflare'
    ? { 'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify(mode === 'sites' ? '' : demo || '') }
    : demo ? { 'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify(demo) } : {}) },
  // The simulation worker (src/game/sim-worker.ts) is a module worker, and shares its chunks' format.
  worker: { format: 'es' },
  build: {
    rollupOptions: {
      output: { manualChunks: { three: ['three'] } },
    },
  },
  };
});
