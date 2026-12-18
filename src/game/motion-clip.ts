/**
 * Recorded movement for the figure (character-rig): a clip made from motion
 * capture by scripts/motion/bvh-to-clip.py. A frame is not a set of joint
 * angles. It is what the rig's formulas would otherwise make up — where the
 * hips are, how the trunk and head are turned, where each hand and foot goes
 * and which way the elbows and knees bend — and the rig's own limb solvers do
 * the rest, so a clip fits any build and any kit.
 *
 * Everything is in the body's frame: y up, -z ahead, metres, the feet's ground
 * at y = 0. A clip that travels carries its travel in the hips and the feet.
 */
export interface MotionClipFile { name: string; fps: number; frames: number; stride: number; data: string; source?: string; range?: number[]; mirrored?: boolean; travel?: number[] }
export interface MotionClip { name: string; fps: number; frames: number; seconds: number; data: Float32Array }

/**
 * The numbers in a frame. Rotations are quaternions (x, y, z, w): the hips' in the body's frame, each of the others in
 * its parent joint's. A hand is its wrist, from the shoulder, in the chest's frame, then the way the elbow sticks out.
 * A foot is its ankle in the body's frame, the way the knee sticks out in the hips' frame, and how the foot is turned
 * in the body's frame.
 */
export const CLIP = {
  stride: 55,
  hips: 0, hipsTurn: 3, spine: 7, chest: 11, neck: 15, head: 19,
  handL: 23, elbowL: 26, handR: 29, elbowR: 32,
  footL: 35, kneeL: 38, footTurnL: 41, footR: 45, kneeR: 48, footTurnR: 51,
} as const;
const QUATS = [CLIP.hipsTurn, CLIP.spine, CLIP.chest, CLIP.neck, CLIP.head, CLIP.footTurnL, CLIP.footTurnR] as const;
const UNITS = [CLIP.elbowL, CLIP.elbowR, CLIP.kneeL, CLIP.kneeR] as const;
/** What each stored sixteen-bit number is divided by. */
const SCALE = (() => {
  const scale = new Float32Array(CLIP.stride).fill(4000);
  for (const at of QUATS) scale.fill(32767, at, at + 4);
  for (const at of UNITS) scale.fill(32767, at, at + 3);
  return scale;
})();

export function decodeMotionClip(file: MotionClipFile): MotionClip {
  if (file.stride !== CLIP.stride) throw new Error(`Motion clip ${file.name} has frames of ${file.stride} numbers; this build reads ${CLIP.stride}`);
  const text = atob(file.data);
  if (text.length !== file.frames * CLIP.stride * 2 || file.frames < 1) throw new Error(`Motion clip ${file.name} is ${text.length} bytes for ${file.frames} frames`);
  const data = new Float32Array(file.frames * CLIP.stride);
  for (let i = 0; i < data.length; i++) {
    const word = text.charCodeAt(i * 2) | text.charCodeAt(i * 2 + 1) << 8;
    data[i] = (word > 32767 ? word - 65536 : word) / SCALE[i % CLIP.stride];
  }
  return { name: file.name, fps: file.fps, frames: file.frames, seconds: (file.frames - 1) / file.fps, data };
}

/**
 * The clip at `time` seconds, between its two nearest frames, into `out` (a frame's worth of numbers). Before the
 * start it is the first frame and past the end the last, unless `loop`.
 */
export function sampleMotionClip(clip: MotionClip, time: number, out: Float32Array, loop = false): Float32Array {
  const span = clip.seconds;
  let t = Number.isFinite(time) ? time : 0;
  t = span <= 0 ? 0 : loop ? (t % span + span) % span : Math.max(0, Math.min(span, t));
  const at = t * clip.fps, first = Math.min(clip.frames - 1, Math.floor(at)), second = Math.min(clip.frames - 1, first + 1), k = at - first;
  const a = first * CLIP.stride, b = second * CLIP.stride, data = clip.data;
  for (let i = 0; i < CLIP.stride; i++) out[i] = data[a + i] + (data[b + i] - data[a + i]) * k;
  // The exporter keeps neighbouring rotations on the same side, so a straight blend then a normalise is the short way.
  for (const q of QUATS) normalise(out, q, 4);
  for (const u of UNITS) normalise(out, u, 3);
  return out;
}
function normalise(values: Float32Array, at: number, count: number) {
  let sum = 0;
  for (let i = 0; i < count; i++) sum += values[at + i] * values[at + i];
  const length = Math.sqrt(sum);
  if (length > 1e-6) for (let i = 0; i < count; i++) values[at + i] /= length;
  else { values.fill(0, at, at + count); values[at + count - 1] = 1; }
}

/**
 * Where over the ground the clip has the figure at `time`: its hips, in the clip's own frame. The rig keeps a figure
 * over its root whatever the clip does, so whoever owns the root moves it by this. A walk cut to end on its mark ends at 0, 0.
 */
export function motionClipTravel(clip: MotionClip, time: number, scratch = new Float32Array(CLIP.stride)) {
  const now = sampleMotionClip(clip, time, scratch);
  return { x: now[CLIP.hips], z: now[CLIP.hips + 2] };
}

const files = import.meta.glob<MotionClipFile>('./motion/*.json', { import: 'default' });
const loaded = new Map<string, MotionClip>(), loading = new Map<string, Promise<MotionClip | undefined>>();
/** The clips that ship, by name. */
export const MOTION_CLIP_NAMES: readonly string[] = Object.keys(files).map(path => path.slice('./motion/'.length, -'.json'.length)).sort();
/** A clip that has been fetched already, or undefined: for code that draws every frame and cannot wait. */
export const motionClip = (name: string) => loaded.get(name);
/** Fetches a clip. Each is its own small file, so only the ones played are downloaded. Unknown names give undefined. */
export function loadMotionClip(name: string): Promise<MotionClip | undefined> {
  const ready = loaded.get(name);
  if (ready) return Promise.resolve(ready);
  let pending = loading.get(name);
  if (!pending) {
    const file = files[`./motion/${name}.json`];
    pending = file ? file().then(json => { const clip = decodeMotionClip(json); loaded.set(name, clip); return clip; }) : Promise.resolve(undefined);
    loading.set(name, pending);
  }
  return pending;
}
