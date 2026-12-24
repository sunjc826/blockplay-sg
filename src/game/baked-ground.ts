/**
 * The deployed game does not cut a district's street ground: the build has done it (scripts/navigation-bake-plugin.mjs),
 * and a district fetches the result before it is built. Everything else of a district is still built from its code, and so
 * is this in development and wherever the file cannot be had, which the console then says.
 */
import { openGround } from './ground-pack';
import type { RegionId } from './region-ids';
import { keepPackedGround } from './street-ground';

const LIMIT_MS = 8000;
let assets: Partial<Record<string, string>> = {}, deployed = false;
/** Where each district's file is; the game's own entries say (ground-assets.ts), and nothing else that builds a district has any. */
export function groundAssetsAt(files: typeof assets, live = import.meta.env.PROD) { assets = files; deployed = live; }
/** The same, for a worker to be told: it is bundled apart, and has no list of its own. */
export const groundAssets = () => ({ files: assets, live: deployed });
const coming = new Map<RegionId, Promise<void>>(), settled = new Set<RegionId>(), told = new Set<RegionId>();
/** Once a district, however often it is built. */
function tell(id: RegionId, why: string, error?: unknown) {
  if (told.has(id)) return; told.add(id);
  console.warn(`[baked map] ${id}: its street ground is being built from code instead, which takes longer. ${why}`, ...(error === undefined ? [] : [error]));
}
/** Whether a district can be built: its ground is here, or is not coming. */
export const bakedGroundSettled = (id: RegionId) => settled.has(id) || !assets[id] && !deployed;
/** Fetches a district's ground. Never fails: without it the ground is cut as the district is built. */
export function loadBakedGround(id: RegionId): Promise<void> {
  let load = coming.get(id);
  if (!load) {
    load = (async () => {
      const url = assets[id];
      if (!url) { if (deployed) tell(id, 'This version of the game has no baked file for it.'); return; }
      const response = await fetch(url, { signal: AbortSignal.timeout(LIMIT_MS) }); if (!response.ok) throw new Error(`The server answered ${response.status}`);
      const whole = await new Response(response.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), { pieces, places } = openGround(new Uint8Array(whole));
      keepPackedGround(pieces, places);
    })().catch(error => { tell(id, 'The baked file could not be loaded:', error); coming.delete(id); }).then(() => { settled.add(id); });
    coming.set(id, load);
  }
  return load;
}
/** Says so when a deployed district is built by something that did not fetch its ground first. */
export function noteGroundSource(id: RegionId) { if (deployed && !settled.has(id)) tell(id, 'It was built before the baked file was asked for.'); }
