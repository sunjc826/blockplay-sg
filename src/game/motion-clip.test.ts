import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as THREE from 'three';
import { BOT_MOVES, INTRO_BEATS } from './bot-intro';
import { KEYED_MOTIONS } from './motion-poses';
import { arenaCharacterLook } from './character-looks';
import { CHARACTER_DIMENSIONS, createCharacterRig } from './character-rig';
import { CLIP, decodeMotionClip, motionClipTravel, sampleMotionClip, type MotionClip } from './motion-clip';
import { loadMotionClip, MOTION_CLIP_NAMES, motionClip, RECORDED_CLIP_NAMES } from './motion-library';

const listed: { name: string }[] = JSON.parse(readFileSync(new URL('../../scripts/motion/clips.json', import.meta.url), 'utf8'));
const all = async () => (await Promise.all(MOTION_CLIP_NAMES.map(loadMotionClip))) as MotionClip[];
/** Degrees the hips are turned off straight ahead in a frame. */
function heading(frame: Float32Array) {
  const ahead = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion(frame[CLIP.hipsTurn], frame[CLIP.hipsTurn + 1], frame[CLIP.hipsTurn + 2], frame[CLIP.hipsTurn + 3]));
  return Math.atan2(ahead.x, -ahead.z) * 180 / Math.PI;
}

it('ships the clips the build list names, and no intro asks for one that is not there', async () => {
  expect([...RECORDED_CLIP_NAMES]).toEqual(listed.map(clip => clip.name).sort());
  const clips = new Map((await all()).map(clip => [clip.name, clip]));
  for (const moves of Object.values(BOT_MOVES)) if (moves.walk) {
    // The intro opens a set time before the end of the walk, so the length is held to the file.
    expect(clips.get(moves.walk.clip)?.seconds, moves.walk.clip).toBeCloseTo(moves.walk.seconds, 1);
  }
  expect(motionClip('wave')).toBe(clips.get('wave')); expect(await loadMotionClip('no-such-clip')).toBeUndefined();
});

it('keeps every clip a body could be in: unit rotations, feet on the ground, hips within a leg of it', async () => {
  const frame = new Float32Array(CLIP.stride), D = CHARACTER_DIMENSIONS;
  for (const clip of await all()) for (let i = 0; i < clip.frames; i++) {
    sampleMotionClip(clip, i / clip.fps, frame);
    for (const at of [CLIP.hipsTurn, CLIP.spine, CLIP.chest, CLIP.neck, CLIP.head, CLIP.footTurnL, CLIP.footTurnR]) expect(Math.hypot(frame[at], frame[at + 1], frame[at + 2], frame[at + 3])).toBeCloseTo(1, 3);
    for (const at of [CLIP.elbowL, CLIP.elbowR, CLIP.kneeL, CLIP.kneeR]) expect(Math.hypot(frame[at], frame[at + 1], frame[at + 2])).toBeCloseTo(1, 3);
    for (const foot of [CLIP.footL, CLIP.footR]) {
      expect(frame[foot + 1], `${clip.name} ankle at ${i}`).toBeGreaterThan(D.ankle - .03);
      // The leg can reach its foot, give or take the stretch the solver straightens out.
      expect(Math.hypot(frame[foot] - frame[CLIP.hips], frame[foot + 1] - frame[CLIP.hips + 1], frame[foot + 2] - frame[CLIP.hips + 2]), `${clip.name} leg at ${i}`).toBeLessThan(D.thigh + D.shin + .16);
    }
    for (const hand of [CLIP.handL, CLIP.handR]) expect(Math.hypot(frame[hand], frame[hand + 1], frame[hand + 2]), `${clip.name} arm at ${i}`).toBeLessThan(D.upperArm + D.forearm + .12);
    expect(frame[CLIP.hips + 1]).toBeGreaterThan(.6); expect(frame[CLIP.hips + 1]).toBeLessThan(1.05);
  }
});

it('cuts a walk on to end stood on its mark and facing the camera, having come from behind it', async () => {
  const frame = new Float32Array(CLIP.stride);
  for (const clip of (await all()).filter(clip => clip.name.startsWith('walk-'))) {
    const start = motionClipTravel(clip, 0), end = motionClipTravel(clip, clip.seconds), near = motionClipTravel(clip, clip.seconds - .4);
    expect(Math.hypot(end.x, end.z), clip.name).toBeLessThan(.01);
    // -z is where the camera is: it starts on that side and walks away from it.
    expect(start.z, clip.name).toBeLessThan(-1.2);
    expect(Math.hypot(near.x - end.x, near.z - end.z) / .4, `${clip.name} still moving`).toBeLessThan(.35);
    expect(Math.abs(heading(sampleMotionClip(clip, clip.seconds, frame))), clip.name).toBeLessThan(1);
    expect(Math.abs(heading(sampleMotionClip(clip, 0, frame))), `${clip.name} starts with its back to the camera`).toBeGreaterThan(120);
  }
});

it('reads a clip between its frames, holds its ends, and refuses a file of another layout', () => {
  const words = new Int16Array(CLIP.stride * 3);
  for (let i = 0; i < 3; i++) { words[i * CLIP.stride] = i * 4000; for (const at of [CLIP.hipsTurn, CLIP.spine, CLIP.chest, CLIP.neck, CLIP.head, CLIP.footTurnL, CLIP.footTurnR]) words[i * CLIP.stride + at + 3] = 32767; }
  const data = btoa(String.fromCharCode(...new Uint8Array(words.buffer)));
  const clip = decodeMotionClip({ name: 'test', fps: 10, frames: 3, stride: CLIP.stride, data });
  expect(clip.seconds).toBeCloseTo(.2);
  expect(sampleMotionClip(clip, .05, new Float32Array(CLIP.stride))[0]).toBeCloseTo(.5);
  expect(sampleMotionClip(clip, -1, new Float32Array(CLIP.stride))[0]).toBe(0); expect(sampleMotionClip(clip, 9, new Float32Array(CLIP.stride))[0]).toBeCloseTo(2);
  expect(sampleMotionClip(clip, .25, new Float32Array(CLIP.stride), true)[0]).toBeCloseTo(.5);
  // An elbow with no direction recorded still comes out as one.
  expect(Math.hypot(...sampleMotionClip(clip, 0, new Float32Array(CLIP.stride)).slice(CLIP.elbowL, CLIP.elbowL + 3))).toBeCloseTo(1);
  expect(() => decodeMotionClip({ name: 'old', fps: 10, frames: 3, stride: 40, data })).toThrow(/40/);
  expect(() => decodeMotionClip({ name: 'short', fps: 10, frames: 4, stride: CLIP.stride, data })).toThrow(/bytes/);
});

it('has the figure follow a clip over its own root, feet where the clip puts them, and go back to its own stance after', async () => {
  const clip = (await loadMotionClip('walk-macho'))!, rig = createCharacterRig({ ...arenaCharacterLook({ bot: true, role: 'rifle' }), weapon: null }, 'clip');
  const frame = new Float32Array(CLIP.stride), ankle = new THREE.Vector3(), hips = new THREE.Vector3();
  for (let i = 0; i < 40; i++) rig.update(1 / 30, {});
  const rest = rig.joints.hips.position.clone(), restFoot = rig.joints.footL.getWorldPosition(new THREE.Vector3());
  for (let time = 0; time <= clip.seconds; time += 1 / 30) {
    rig.update(1 / 30, { motion: { clip, time } });
    if (time < 1) continue;
    sampleMotionClip(clip, time, frame); rig.root.updateWorldMatrix(true, true);
    // However far the walk travels, the hips stay over the root: the stage moves the root.
    rig.joints.hips.getWorldPosition(hips); expect(Math.hypot(hips.x, hips.z)).toBeLessThan(.002); expect(hips.y).toBeCloseTo(frame[CLIP.hips + 1], 2);
    for (const [joint, at] of [[rig.joints.footL, CLIP.footL], [rig.joints.footR, CLIP.footR]] as const) {
      joint.getWorldPosition(ankle);
      expect(ankle.distanceTo(new THREE.Vector3(frame[at] - frame[CLIP.hips], frame[at + 1], frame[at + 2] - frame[CLIP.hips + 2])), `ankle at ${time.toFixed(2)}`).toBeLessThan(.03);
    }
  }
  for (let i = 0; i < 60; i++) rig.update(1 / 30, {});
  rig.root.updateWorldMatrix(true, true);
  // Standing, its weight drifts from leg to leg, so the hips are near where they were and not on the spot.
  expect(rig.joints.hips.position.distanceTo(rest)).toBeLessThan(.08); expect(rig.joints.hips.position.y).toBeCloseTo(rest.y, 1); expect(rig.joints.footL.getWorldPosition(ankle).distanceTo(restFoot)).toBeLessThan(.08);
  // Somebody on the ground is not moved by a recording.
  rig.setDown(true); for (let i = 0; i < 60; i++) rig.update(1 / 30, { motion: { clip, time: 1 } });
  expect(rig.joints.hips.position.y).toBeLessThan(.7);
  rig.dispose();
});

it('bakes a keyed pose into a clip: standing at first, struck within a second, held and still breathing', () => {
  const frame = new Float32Array(CLIP.stride), later = new Float32Array(CLIP.stride);
  for (const name of Object.keys(KEYED_MOTIONS).filter(name => name.startsWith('pose-'))) {
    const clip = motionClip(name)!;
    expect(clip.seconds).toBeGreaterThan(INTRO_BEATS.end - INTRO_BEATS.side);
    sampleMotionClip(clip, 0, frame);
    expect(frame[CLIP.hips + 1]).toBeCloseTo(CHARACTER_DIMENSIONS.standingHips, 2); expect(frame[CLIP.handR + 1]).toBeLessThan(-.4);
    // A keyed pose says how the hands are turned; a recording does not.
    for (const at of [CLIP.handTurnL, CLIP.handTurnR]) expect(Math.hypot(frame[at], frame[at + 1], frame[at + 2], frame[at + 3])).toBeCloseTo(1, 4);
    sampleMotionClip(clip, 1.3, frame); sampleMotionClip(clip, 6, later);
    const moved = Math.hypot(frame[CLIP.handR] - later[CLIP.handR], frame[CLIP.handR + 1] - later[CLIP.handR + 1], frame[CLIP.handR + 2] - later[CLIP.handR + 2]);
    expect(moved, `${name} is held`).toBeLessThan(.02); expect(Math.abs(frame[CLIP.chest] - later[CLIP.chest]), `${name} breathes`).toBeGreaterThan(1e-4);
    for (const foot of [CLIP.footL, CLIP.footR]) expect(later[foot + 1]).toBeCloseTo(CHARACTER_DIMENSIONS.ankle, 3);
  }
  expect(sampleMotionClip(decodeMotionClip(JSON.parse(readFileSync(new URL('./motion/wave.json', import.meta.url), 'utf8'))), 1, frame)[CLIP.handTurnR + 3]).toBe(0);
});

it('lets a weapon hang for a pose made with empty hands, and turns the hands as the pose says', () => {
  const clip = motionClip('pose-folded')!, rig = createCharacterRig(arenaCharacterLook({ bot: true, role: 'rifle' }), 'pose');
  const frame = sampleMotionClip(clip, 3, new Float32Array(CLIP.stride)), wrist = new THREE.Vector3(), turned = new THREE.Quaternion(), chest = new THREE.Quaternion();
  for (let i = 0; i < 60; i++) rig.update(1 / 30, { aim: 1 });
  const shouldered = rig.weapon!.position.clone();
  for (let i = 0; i < 90; i++) rig.update(1 / 30, { aim: 1, motion: { clip, time: 3, hands: true } });
  rig.root.updateWorldMatrix(true, true);
  expect(rig.weapon!.position.distanceTo(shouldered)).toBeGreaterThan(.2); expect(rig.weapon!.position.y).toBeLessThan(0);
  for (const [hand, upper, at, turn] of [[rig.joints.handL, rig.joints.upperArmL, CLIP.handL, CLIP.handTurnL], [rig.joints.handR, rig.joints.upperArmR, CLIP.handR, CLIP.handTurnR]] as const) {
    // The wrist is where the pose puts it from the shoulder, in the chest's frame.
    rig.joints.chest.worldToLocal(hand.getWorldPosition(wrist)).sub(upper.position);
    expect(wrist.distanceTo(new THREE.Vector3(frame[at], frame[at + 1], frame[at + 2]))).toBeLessThan(.02);
    rig.joints.chest.getWorldQuaternion(chest).invert().multiply(hand.getWorldQuaternion(turned));
    expect(chest.angleTo(new THREE.Quaternion(frame[turn], frame[turn + 1], frame[turn + 2], frame[turn + 3]))).toBeLessThan(.05);
  }
  // Without `hands`, as on a recorded walk, the weapon stays in them.
  for (let i = 0; i < 90; i++) rig.update(1 / 30, { aim: 1, motion: { clip, time: 3 } });
  expect(rig.weapon!.position.distanceTo(shouldered)).toBeLessThan(.12);
  rig.dispose();
});

it('seats the interview on its stool: hips at the seat, feet on the ring, from the first frame', () => {
  const frame = new Float32Array(CLIP.stride), sits = Object.keys(KEYED_MOTIONS).filter(name => name.startsWith('sit-'));
  expect(sits).toEqual(['sit-talk', 'sit-forward', 'sit-closed']);
  for (const name of sits) {
    const clip = motionClip(name)!;
    expect(clip.seconds).toBeGreaterThan(INTRO_BEATS.tight - INTRO_BEATS.card);
    for (const time of [0, 1.5, 3, clip.seconds]) {
      sampleMotionClip(clip, time, frame);
      // The seat is at about two thirds of a metre and the hips ride just above it.
      expect(frame[CLIP.hips + 1], name).toBeGreaterThan(.68); expect(frame[CLIP.hips + 1], name).toBeLessThan(.76);
      for (const foot of [CLIP.footL, CLIP.footR]) { expect(frame[foot + 1]).toBeCloseTo(.3, 2); expect(frame[foot + 2]).toBeLessThan(-.1); }
    }
  }
  // Somebody talking moves their hands; somebody with their arms folded does not.
  const reach = (name: string) => { const clip = motionClip(name)!; let far = 0; const first = sampleMotionClip(clip, 0, new Float32Array(CLIP.stride)); for (let t = 0; t < 4; t += .1) { sampleMotionClip(clip, t, frame); far = Math.max(far, Math.hypot(frame[CLIP.handR] - first[CLIP.handR], frame[CLIP.handR + 1] - first[CLIP.handR + 1], frame[CLIP.handR + 2] - first[CLIP.handR + 2])); } return far; };
  expect(reach('sit-talk')).toBeGreaterThan(.25); expect(reach('sit-closed')).toBeLessThan(.02);
});
