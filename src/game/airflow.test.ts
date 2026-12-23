import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { advanceAirflow, airAt, airBlast, airMoving, airUniforms, applyAirflow, BLAST_LIFE, CAR_BODY, downwashes, FALCON_ROTOR, gunBlast, inducedShare, MAX_DOWNWASH, MAX_GUN_JETS, MAX_SHOT_WAKES, registerSlipstream, roundAir, setAirSources, shotPassed, slipstreamStrength, takeBlasts, washLanding, WAKE_LIFE, type RotorSource, type SlipstreamSource } from './airflow';
import { createAirflowEffects } from './airflow-effects';
import { muzzleBallistics } from './fps-ballistics';
import { foliageUniforms } from './foliage-disturbance';
import { createWaterMaterial } from './water';

const eye = { x: 0, y: 2, z: 10 }, ground = () => 0, air = new THREE.Vector3();
const falcon = (y: number, x = 0, id = 'falcon', power = 1): RotorSource => ({ id, x, y: y + FALCON_ROTOR.hub, z: 0, radius: FALCON_ROTOR.radius, power });
const car = (z: number): SlipstreamSource => ({ id: 'car', x: 0, y: 0, z, ...CAR_BODY });
function settle(scene: THREE.Scene, rotors: RotorSource[], seconds = 4) {
  for (let t = 0; t < seconds; t += .05) { setAirSources(scene, rotors); advanceAirflow(scene, .05, eye, ground, false); }
}
const at = (scene: THREE.Scene, x: number, y: number, z: number) => airAt(scene, x, y, z, air).clone();

describe('downwash', () => {
  it('falls under the disc, runs outward along the ground and is spent a few radii out', () => {
    const scene = new THREE.Scene(); settle(scene, [falcon(4)]);
    const under = at(scene, 1, 5, 0), out = at(scene, 6, .3, 0), far = at(scene, 27, .3, 0);
    expect(under.y).toBeLessThan(-.5); expect(out.x).toBeGreaterThan(.5); expect(Math.abs(out.z)).toBeLessThan(.01); expect(far.length()).toBe(0);
    expect(at(scene, -6, .3, 0).x).toBeCloseTo(-out.x, 5);
  });
  it('weakens with height until none of it lands', () => {
    expect(washLanding(5)).toBe(1); expect(washLanding(16)).toBeLessThan(.8); expect(washLanding(40)).toBe(0);
    const low = new THREE.Scene(), high = new THREE.Scene(); settle(low, [falcon(4)]); settle(high, [falcon(30)]);
    expect(at(high, 6, .3, 0).length()).toBe(0); expect(at(low, 6, .3, 0).length()).toBeGreaterThan(.5);
  });
  it('is weaker at speed and trails behind the helicopter', () => {
    expect(inducedShare(0)).toBe(1); expect(inducedShare(20)).toBeLessThan(.6);
    const scene = new THREE.Scene();
    for (let i = 0; i < 80; i++) { setAirSources(scene, [falcon(5, i)]); advanceAirflow(scene, .05, { x: i, y: 2, z: 0 }, ground, false); }
    const [wash] = downwashes(scene);
    expect(wash.hub.w).toBeLessThan(.7); expect(wash.flow.x).toBeLessThan(-.5); expect(Math.abs(wash.flow.y)).toBeLessThan(1e-6);
  });
  it('spins up and down, keeps only the nearest rotors, and a small rotor reaches less', () => {
    const scene = new THREE.Scene(); setAirSources(scene, [falcon(4)]); advanceAirflow(scene, .05, eye, ground, false);
    expect(downwashes(scene)[0].hub.w).toBeLessThan(.1);
    settle(scene, Array.from({ length: 6 }, (_, i) => falcon(4, i * 12, `r${i}`)));
    expect(downwashes(scene)).toHaveLength(MAX_DOWNWASH); expect(downwashes(scene)[0].hub.x).toBe(0);
    settle(scene, [], .3); expect(airMoving(scene)).toBe(true);
    settle(scene, [], 6); expect(airMoving(scene)).toBe(false);
    settle(scene, [{ id: 'drone', x: 0, y: 6, z: 0, radius: 1.1, power: .6 }]); expect(at(scene, 1.2, .2, 0).length()).toBe(0);
    settle(scene, [{ id: 'drone', x: 0, y: 1.5, z: 0, radius: 1.1, power: .6 }]); expect(at(scene, 1.2, .2, 0).length()).toBeGreaterThan(.1);
  });
});

describe('slipstreams', () => {
  const drive = (speed: number) => {
    const scene = new THREE.Scene(); let z = 0;
    for (let i = 0; i < 60; i++) { z -= speed * .05; setAirSources(scene, [], [car(z)]); advanceAirflow(scene, .05, { x: 0, y: 2, z }, ground, false); }
    return { scene, z };
  };
  it('drags air along behind something fast, pushes it aside at the nose and leaves a slow one alone', () => {
    expect(slipstreamStrength(3)).toBe(0); expect(slipstreamStrength(25)).toBe(1);
    const { scene, z } = drive(20);
    expect(at(scene, 0, .3, z + 5).z).toBeLessThan(-.4);
    expect(at(scene, 1.8, .3, z - CAR_BODY.length).x).toBeGreaterThan(.2); expect(at(scene, -1.8, .3, z - CAR_BODY.length).x).toBeLessThan(-.2);
    expect(at(scene, 9, .3, z).length()).toBe(0);
    expect(airMoving(drive(2).scene)).toBe(false);
  });
  it('follows a train of the scene from wherever its cars were built in it', () => {
    const scene = new THREE.Scene(), train = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 40)); train.name = 'test-train';
    body.position.set(23, 3, 0); train.add(body); scene.add(train); registerSlipstream(scene, train); registerSlipstream(scene, train);
    for (let i = 0; i < 60; i++) { train.position.z += .8; setAirSources(scene, []); advanceAirflow(scene, .05, { x: 23, y: 2, z: train.position.z }, ground, false); }
    expect(airUniforms(scene).airBodyCount.value).toBe(1);
    expect(at(scene, 25.4, 2, train.position.z).z).toBeGreaterThan(.4); expect(at(scene, 0, 2, train.position.z).length()).toBe(0);
  });
});

describe('gunfire', () => {
  const rifle = muzzleBallistics(970).velocity;
  /** How hard the grass a metre ahead of a gun held this high is blown. */
  const grass = (height: number, round: ReturnType<typeof roundAir>) => {
    const scene = new THREE.Scene(); advanceAirflow(scene, .016, eye, ground, false);
    gunBlast(scene, 'self', { x: 0, y: height, z: 0 }, { x: 0, y: 0, z: -1 }, round); const blown = at(scene, 0, .15, -1); return Math.hypot(blown.x, blown.z);
  };
  it('blows the grass flat from prone, less from a crouch and hardly at all standing', () => {
    const round = roundAir(5.56, rifle), prone = grass(.3, round), crouched = grass(.9, round), standing = grass(1.5, round);
    expect(prone).toBeGreaterThan(.4); expect(crouched).toBeLessThan(prone * .7); expect(crouched).toBeGreaterThan(.02); expect(standing).toBeLessThan(prone * .25);
  });
  it('goes by the round, and by what is on the muzzle', () => {
    const pistol = roundAir(9, muzzleBallistics(480).velocity), five = roundAir(5.56, rifle), seven = roundAir(7.62, muzzleBallistics(840).velocity), fifty = roundAir(12.7, muzzleBallistics(890).velocity);
    for (const [less, more] of [[pistol, five], [five, seven], [seven, fifty]]) for (const key of ['reach', 'strength', 'wake', 'shake'] as const) expect(less[key]).toBeLessThan(more[key]);
    expect(grass(1.5, fifty)).toBeGreaterThan(grass(1.5, five) + .2);
    expect(grass(.3, roundAir(5.56, rifle, 'suppressor'))).toBeLessThan(grass(.3, five) * .4);
    // A lobbed grenade has a wide bore and next to no powder.
    expect(roundAir(20, 70).strength).toBeLessThan(five.strength);
    const beside = (round: ReturnType<typeof roundAir>) => { const scene = new THREE.Scene(); advanceAirflow(scene, .016, eye, ground, false); gunBlast(scene, 'a', { x: 0, y: .3, z: 0 }, { x: 0, y: 0, z: -1 }, round); return at(scene, 1, .3, 0).length(); };
    expect(beside(roundAir(5.56, rifle, 'compensator'))).toBeGreaterThan(beside(five) * 1.2);
  });
  it('is one jet to a gun however fast it fires, gone soon after, and not kept for the far side of the map', () => {
    const scene = new THREE.Scene(), u = airUniforms(scene), round = roundAir(5.56, rifle); advanceAirflow(scene, .016, eye, ground, false);
    for (let i = 0; i < 10; i++) gunBlast(scene, 'self', { x: 0, y: .3, z: 0 }, { x: 0, y: 0, z: -1 }, round);
    expect(u.airGunCount.value).toBe(1);
    for (let i = 0; i < 8; i++) gunBlast(scene, `bot-${i}`, { x: i, y: .3, z: 0 }, { x: 0, y: 0, z: -1 }, round);
    expect(u.airGunCount.value).toBe(MAX_GUN_JETS);
    for (let i = 0; i < 40; i++) advanceAirflow(scene, .025, eye, ground, false);
    expect(u.airGunCount.value).toBe(0);
    gunBlast(scene, 'far', { x: 300, y: .3, z: 0 }, { x: 0, y: 0, z: -1 }, round); expect(u.airGunCount.value).toBe(0);
  });
  it('leaves one wake along a round\'s whole flight, and shares it with the next of a burst', () => {
    const scene = new THREE.Scene(), u = airUniforms(scene), round = roundAir(5.56, rifle); advanceAirflow(scene, .016, eye, ground, false);
    const fly = (id: number, x = 0) => { for (let i = 0; i < 4; i++) shotPassed(scene, id, { x, y: .4, z: -i * 10 }, { x, y: .4, z: -(i + 1) * 10 }, rifle, round); };
    fly(1); expect(u.airShotCount.value).toBe(1); expect(u.airLines.value[0].w).toBeCloseTo(40);
    fly(2); expect(u.airShotCount.value).toBe(1);
    for (let i = 3; i < 12; i++) fly(i, i * 2);
    expect(u.airShotCount.value).toBe(MAX_SHOT_WAKES);
    for (let t = 0; t < WAKE_LIFE + .2; t += .05) advanceAirflow(scene, .05, eye, ground, false);
    expect(u.airShotCount.value).toBe(0);
    shotPassed(scene, 99, { x: 200, y: 1, z: 0 }, { x: 200, y: 1, z: -9 }, rifle, round); expect(u.airShotCount.value).toBe(0);
  });
});

it('sends a blast out behind its front, hands it over once and lets it die', () => {
  const scene = new THREE.Scene(), seen: number[][] = []; advanceAirflow(scene, .016, eye, ground, false);
  airBlast(scene, { x: 0, y: 0, z: 0 }, 16, 2); advanceAirflow(scene, .016, eye, ground, false);
  expect(at(scene, 12, .2, 0).length()).toBe(0);
  for (let i = 0; i < 12; i++) advanceAirflow(scene, .025, eye, ground, false);
  expect(at(scene, 8, .2, 0).x).toBeGreaterThan(.1);
  takeBlasts(scene, (...blast) => seen.push(blast)); takeBlasts(scene, (...blast) => seen.push(blast));
  expect(seen).toEqual([[0, 0, 0, 16, 2]]);
  for (let t = 0; t < BLAST_LIFE; t += .05) advanceAirflow(scene, .05, eye, ground, false);
  expect(airMoving(scene)).toBe(false);
});

it('gives plants and water the same air, and none of it under reduced effects', () => {
  const scene = new THREE.Scene(), water = createWaterMaterial({ sun: new THREE.Vector3(0, 1, 0), sky: '#ffffff' } as Parameters<typeof createWaterMaterial>[0]); settle(scene, [falcon(4)]);
  expect(water.uniforms.airDownCount.value).toBe(0);
  applyAirflow(scene, water);
  expect(water.uniforms.airHubs.value).toBe(foliageUniforms(scene).airHubs.value); expect(water.uniforms.airDownCount.value).toBe(1);
  advanceAirflow(scene, .05, eye, ground, true); applyAirflow(scene, water);
  airBlast(scene, { x: 0, y: 0, z: 0 }, 16, 2); gunBlast(scene, 'self', { x: 0, y: .3, z: 0 }, { x: 0, y: 0, z: -1 }, roundAir(5.56, 727));
  expect(airMoving(scene)).toBe(false); expect(water.uniforms.airDownCount.value).toBe(0);
  water.dispose();
});

describe('what the air picks up', () => {
  let effects: ReturnType<typeof createAirflowEffects> | undefined; afterEach(() => { effects?.dispose(); effects = undefined; });
  const options = { reduced: false, water: 'high', plants: 'high', mobile: false, tint: new THREE.Color('#cccccc') } as const;
  const run = (water: number | null, leafSources: { x: number; y: number; z: number; height: number }[] = []) => {
    const scene = new THREE.Scene(); effects = createAirflowEffects(scene, scene, { water: () => water, ground: () => 0 }, { leafSources } as unknown as Parameters<typeof createAirflowEffects>[3]);
    for (let i = 0; i < 80; i++) { setAirSources(scene, [falcon(4)]); advanceAirflow(scene, .05, eye, ground, false); effects.update(.05, options); }
    return { scene, effects };
  };
  it('raises mist off water and not off land, and tears leaves from the plants in reach', () => {
    expect(run(0).effects.counts).toMatchObject({ leaves: 0 }); expect(effects!.counts.mist).toBeGreaterThan(20); effects!.dispose();
    expect(run(null).effects.counts).toEqual({ mist: 0, leaves: 0 }); effects!.dispose();
    expect(run(null, [{ x: 3, y: 0, z: 0, height: 3 }, { x: 5, y: 0, z: 1, height: 3 }]).effects.counts.leaves).toBeGreaterThan(5);
  });
  it('clears at once when effects are reduced', () => {
    const { scene, effects } = run(0, [{ x: 3, y: 0, z: 0, height: 3 }]);
    advanceAirflow(scene, .05, eye, ground, true); effects.update(.05, { ...options, reduced: true });
    expect(effects.counts).toEqual({ mist: 0, leaves: 0 }); expect(effects.mist.visible || effects.leaves.visible).toBe(false);
  });
});
