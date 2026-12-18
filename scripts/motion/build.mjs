// Cuts the game's motion clips (src/game/motion/*.json) from motion capture, as scripts/motion/clips.json lists them.
//   node scripts/motion/build.mjs [name ...]      all of them, or only the ones named
// Needs Blender (BLENDER, default the macOS app) and the capture files (MOCAP_DIR, default ~/Documents/mocap-cmu/bvh),
// which are not in the repository: docs/MOTION.md says where they come from.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const blender = process.env.BLENDER || '/Applications/Blender.app/Contents/MacOS/Blender';
const mocap = process.env.MOCAP_DIR || path.join(os.homedir(), 'Documents/mocap-cmu/bvh');
const out = process.env.MOTION_OUT || path.join(root, 'src/game/motion');
const clips = JSON.parse(fs.readFileSync(path.join(root, 'scripts/motion/clips.json'), 'utf8'));
const wanted = process.argv.slice(2), unknown = wanted.filter(name => !clips.some(clip => clip.name === name));
if (unknown.length) { console.error(`No such clip: ${unknown.join(', ')}`); process.exit(1); }
let failed = 0;
for (const clip of clips) {
  if (wanted.length && !wanted.includes(clip.name)) continue;
  const args = ['-b', '--factory-startup', '--python', path.join(root, 'scripts/motion/bvh-to-clip.py'), '--', path.join(mocap, `${clip.source}.bvh`), path.join(out, `${clip.name}.json`), '--name', clip.name];
  if (clip.from !== undefined) args.push('--from', String(clip.from));
  if (clip.to !== undefined) args.push('--to', String(clip.to));
  if (clip.origin) args.push('--origin', clip.origin);
  if (clip.face) args.push('--face', clip.face);
  if (clip.mirror) args.push('--mirror');
  const run = spawnSync(blender, args, { encoding: 'utf8' });
  const line = run.stdout.split('\n').find(text => text.startsWith('CLIP '));
  if (line) console.log(line); else { failed++; console.error(`FAILED ${clip.name}\n${run.stdout.split('\n').slice(-12).join('\n')}\n${run.stderr}`); }
}
process.exit(failed ? 1 : 0);
