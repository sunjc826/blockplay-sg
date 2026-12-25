import { gzipSync } from 'node:zlib';
import { bakeNavigation } from './lib/bake-navigation.mjs';

/** What a production build works out once from the districts' own code: the walking graph of each, and the slow sums of building it. */
const ids = { 'virtual:navigation-assets': 'navigation', 'virtual:baked-maps': 'map' }, AT = '/@baked-map/';
export default function navigationBakePlugin() {
  let building = false, serving = false, districts = [], entries = { navigation: [], map: [] };
  return {
    name: 'blockplay-navigation-bake',
    configResolved(config) { building = config.command === 'build'; serving = !building && process.env.BAKED_MAPS === '1' && !process.env.VITEST; },
    resolveId(source) { if (ids[source]) return '\0' + source; },
    async buildStart() {
      entries = { navigation: [], map: [] };
      if (!building) return;
      const emit = (kind, district, name, source) => entries[kind].push(`${JSON.stringify(district)}:import.meta.ROLLUP_FILE_URL_${this.emitFile({ type: 'asset', name, source })}`);
      const report = await bakeNavigation({
        onMap: (district, source) => emit('navigation', district, `navigation-${district}.json`, source),
        onBaked: (district, source) => emit('map', district, `map-${district}.bin`, source),
      });
      this.info(`Baked ${report.maps.length} districts in ${(report.totalMs / 1000).toFixed(2)}s; ${(report.gzipBytes / 1024).toFixed(1)} KiB gzip total. Profile: .cache/navigation-bake/profile.json`);
    },
    /** Development builds districts from code. `BAKED_MAPS=1 pnpm dev` loads baked maps as the deployed game does, worked out from the code as it stands when one is asked for. */
    async configureServer(server) {
      if (!serving) return;
      districts = [...(await server.ssrLoadModule('/src/game/region-ids.ts')).REGION_IDS];
      server.middlewares.use(async (request, response, next) => {
        const district = request.url?.startsWith(AT) && request.url.slice(AT.length).replace(/\.bin.*$/, ''); if (!district || !districts.includes(district)) return next();
        try {
          const { beforePacking, packDistrict } = await server.ssrLoadModule('/scripts/lib/pack-district.ts'), { getRegion } = await server.ssrLoadModule('/src/game/regions.ts');
          beforePacking(district); const world = getRegion(district).build(), packed = packDistrict(district, world); world.dispose();
          response.setHeader('Content-Type', 'application/octet-stream'); response.setHeader('Cache-Control', 'no-store'); response.end(gzipSync(packed));
        } catch (error) { response.statusCode = 500; response.end(String(error)); }
      });
    },
    load(source) {
      const kind = ids[source.slice(1)]; if (!kind || source[0] !== '\0') return;
      if (serving && kind === 'map') return `export default ${JSON.stringify(Object.fromEntries(districts.map(id => [id, `${AT}${id}.bin`])))};`;
      return `export default {${entries[kind].join(',')}};`;
    },
  };
}
