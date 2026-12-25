/**
 * The slow sums of building a district are done once, by a production build (scripts/navigation-bake-plugin.mjs): its street
 * ground's cuts, the shade of its buildings, and which of two surfaces in one plane is cut. A district fetches them before it
 * is built. Everything else of it is still built from its code, and so are these in development and wherever the file cannot
 * be had, which the console then says.
 */
import { keepAnswers, tellBuilt } from './baked-answers';
import { openMap } from './map-pack';
import type { RegionId } from './region-ids';
import { keepPackedGround } from './street-ground';

const LIMIT_MS = 8000;
let assets: Partial<Record<string, string>> = {}, deployed = false;
/** Where each district's file is; the game's own entries say (baked-map-assets.ts), and nothing else that builds a district has any. */
export function bakedMapsAt(files: typeof assets, live = import.meta.env.PROD) { assets = files; deployed = live; }
/** The same, for a worker to be told: it is bundled apart, and has no list of its own. */
export const bakedMaps = () => ({ files: assets, live: deployed });
const coming = new Map<RegionId, Promise<void>>(), settled = new Set<RegionId>();
const tell = (id: RegionId, why: string, error?: unknown) => tellBuilt(id, 'all of it', why, error);
/** Whether a district can be built: its file is here, or is not coming. */
export const bakedMapSettled = (id: RegionId) => settled.has(id) || !assets[id] && !deployed;
/** Fetches a district's file. Never fails: without it the sums are done as the district is built. */
export function loadBakedMap(id: RegionId): Promise<void> {
  let load = coming.get(id);
  if (!load) {
    load = (async () => {
      const url = assets[id];
      if (!url) { if (deployed) tell(id, 'This version of the game has no baked file for it.'); return; }
      const response = await fetch(url, { signal: AbortSignal.timeout(LIMIT_MS) }); if (!response.ok) throw new Error(`The server answered ${response.status}`);
      const whole = await new Response(response.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), { pieces, places, answers } = openMap(new Uint8Array(whole));
      keepPackedGround(pieces, places); keepAnswers(id, answers);
    })().catch(error => { tell(id, 'The baked file could not be loaded:', error); coming.delete(id); }).then(() => { settled.add(id); });
    coming.set(id, load);
  }
  return load;
}
/** Says so when a deployed district is built by something that did not fetch its file first. */
export function noteMapSource(id: RegionId) { if (deployed && !settled.has(id)) tell(id, 'It was built before the baked file was asked for.'); }
