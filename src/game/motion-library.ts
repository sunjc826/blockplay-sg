/**
 * The clips the figure can play, by name: recordings cut from motion capture (motion-clip, one small file each,
 * fetched when first asked for) and poses keyed by hand (motion-poses, baked when first asked for).
 */
import { decodeMotionClip, type MotionClip, type MotionClipFile } from './motion-clip';
import { bakeKeyedMotion, KEYED_MOTIONS } from './motion-poses';

const files = import.meta.glob<MotionClipFile>('./motion/*.json', { import: 'default' });
const loaded = new Map<string, MotionClip>(), loading = new Map<string, Promise<MotionClip | undefined>>();
/** The recordings that ship, by name. */
export const RECORDED_CLIP_NAMES: readonly string[] = Object.keys(files).map(path => path.slice('./motion/'.length, -'.json'.length)).sort();
/** Every clip there is. */
export const MOTION_CLIP_NAMES: readonly string[] = [...RECORDED_CLIP_NAMES, ...Object.keys(KEYED_MOTIONS)].sort();
/** A clip that is ready now, or undefined: for code that draws every frame and cannot wait. Keyed poses always are. */
export function motionClip(name: string): MotionClip | undefined {
  const ready = loaded.get(name);
  if (ready || !Object.hasOwn(KEYED_MOTIONS, name)) return ready;
  const baked = bakeKeyedMotion(name, KEYED_MOTIONS[name]); loaded.set(name, baked); return baked;
}
/** Fetches a clip. Unknown names give undefined. */
export function loadMotionClip(name: string): Promise<MotionClip | undefined> {
  const ready = motionClip(name);
  if (ready) return Promise.resolve(ready);
  let pending = loading.get(name);
  if (!pending) {
    const file = files[`./motion/${name}.json`];
    pending = file ? file().then(json => { const clip = decodeMotionClip(json); loaded.set(name, clip); return clip; }) : Promise.resolve(undefined);
    loading.set(name, pending);
  }
  return pending;
}
