import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SFX_GROUPS } from './sfx-bank';
import { VEHICLE_KINDS } from './vehicle-rules';
import { BOARDING_GLIDE_REACH, boardingCues, boardingCuesBetween, boardingGlideSeconds, createBoardingGlide } from './vehicle-boarding';

const view = (x: number, yaw = 0) => ({ position: new THREE.Vector3(x, 1.6, 0), quaternion: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)) });
const place = (camera: THREE.Camera, x: number, yaw = 0) => { camera.position.set(x, 1.6, 0); camera.rotation.set(0, yaw, 0); };

describe('boarding glide', () => {
  it('starts at the old view, moves steadily to the new one and then lets go', () => {
    const glide = createBoardingGlide(), camera = new THREE.PerspectiveCamera();
    place(camera, 4, 1);
    expect(glide.begin(view(0), camera.position)).toBe(true);
    glide.apply(camera, 0);
    expect(camera.position.x).toBeCloseTo(0); expect(camera.rotation.y).toBeCloseTo(0);
    let last = 0;
    for (let t = 0; t < 1 && glide.active; t += 1 / 60) {
      place(camera, 4, 1); glide.apply(camera, 1 / 60);
      expect(camera.position.x).toBeGreaterThanOrEqual(last); last = camera.position.x;
    }
    expect(glide.active).toBe(false);
    expect(last).toBe(4);
    place(camera, 9); glide.apply(camera, 1 / 60);
    expect(camera.position.x).toBe(9);
  });
  it('follows a seat that moves while the view is on its way', () => {
    const glide = createBoardingGlide(), camera = new THREE.PerspectiveCamera();
    place(camera, 2); glide.begin(view(0), camera.position);
    place(camera, 12); glide.apply(camera, boardingGlideSeconds(2) / 2);
    expect(camera.position.x).toBeCloseTo(6);
  });
  it('is brief, and leaves a respawn or a district change as a cut', () => {
    expect(boardingGlideSeconds(0)).toBeGreaterThan(.2);
    expect(boardingGlideSeconds(BOARDING_GLIDE_REACH)).toBeLessThan(.5);
    const glide = createBoardingGlide(), camera = new THREE.PerspectiveCamera();
    place(camera, BOARDING_GLIDE_REACH + 1);
    expect(glide.begin(view(0), camera.position)).toBe(false);
    glide.apply(camera, 1 / 60);
    expect(camera.position.x).toBe(BOARDING_GLIDE_REACH + 1);
  });
});

describe('boarding sounds', () => {
  it('uses recorded groups, each once, finished within the glide', () => {
    for (const kind of VEHICLE_KINDS) for (const entered of [true, false]) {
      const cues = boardingCues(kind, entered), heard: string[] = [];
      for (let t = 0; t < 1; t += 1 / 30) heard.push(...boardingCuesBetween(cues, t, t + 1 / 30).map(cue => cue.group));
      expect(heard).toEqual(cues.map(cue => cue.group));
      for (const cue of cues) { expect(SFX_GROUPS).toContain(cue.group); expect(cue.at).toBeLessThan(.3); }
    }
  });
  it('shuts the door after climbing in and opens it before stepping out', () => {
    expect(boardingCues('car', true).map(cue => cue.group)).toEqual(['combat-step-metal', 'world-vehicle-door']);
    expect(boardingCues('car', false)[0].group).toBe('world-vehicle-door');
    expect(boardingCues('helicopter', true)[1].rate).toBeLessThan(1);
  });
  it('gives a dragon boat wood and a paddle, never a door', () => {
    for (const entered of [true, false]) expect(boardingCues('dragon-boat-red', entered).map(cue => cue.group)).not.toContain('world-vehicle-door');
    expect(boardingCues('dragon-boat-gold', true).map(cue => cue.group)).toEqual(['combat-step-wood', 'world-paddle']);
  });
});
