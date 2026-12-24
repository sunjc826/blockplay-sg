import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { ARENA_BODIES, createArenaRuntime } from './arena-runtime';
import { createArena } from './arena-rules';
import { getArenaFaction, listArenaFactions, PLAYER_FACTION } from './arena-factions';
import { getArenaRole, registerArenaRole } from './arena-roles';
import { arenaCharacterLook, arenaFaction, arenaRoleColor, npcCharacterLook, npcIdleGesture } from './character-looks';
import { CHARACTER_DIMENSIONS, CHARACTER_EYE, RIG_FLINCH, createCharacterRig, rigFlinchEnvelope, solveLimb, type CharacterDrive, type CharacterRig } from './character-rig';
import { expeditionNpcs } from './expedition-npcs';
import { advanceGroundMotion, createMovementMotion } from './fps-movement';
import type { LanSession } from './lan-peer';
import { WORLD_ZONES } from './world-zones';
import { zoneSectors } from './zone-sectors';

const soldier = () => createCharacterRig(arenaCharacterLook({ bot: true, role: 'rifle', id: 'bot-1' }), 'test-soldier');
const worldOf = (object: THREE.Object3D) => object.getWorldPosition(new THREE.Vector3());
it('tucks limbs, completes a bailout roll and restores the standing body', () => {
  const rig = soldier();
  try {
    rig.update(0, { bailoutAge: .4 });
    expect(rig.body.rotation.x).toBeLessThan(-2);
    expect(rig.joints.thighL.rotation.x).toBeLessThan(-1.5);
    expect(rig.joints.shinL.rotation.x).toBeGreaterThan(2);
    rig.update(0, {});
    expect(rig.body.rotation.x).toBe(0);
    expect(rig.body.position.length()).toBe(0);
    expect(worldOf(rig.joints.head).y).toBeGreaterThan(1.5);
    rig.setDown(true); rig.update(.1, { bailoutAge: .4 });
    expect(rig.body.rotation.x).toBeGreaterThanOrEqual(0);
  } finally { rig.dispose(); }
});
function run(rig: CharacterRig, drive: CharacterDrive, seconds: number, each?: () => void) {
  for (let t = 0; t < seconds; t += 1 / 60) { rig.update(1 / 60, drive); rig.root.updateMatrixWorld(true); each?.(); }
}
/** World height of the lowest point of a boot sole. */
const sole = (rig: CharacterRig, side: 'L' | 'R') => worldOf(rig.joints[`foot${side}`]).y - CHARACTER_DIMENSIONS.ankle;

describe('two-bone limb solver', () => {
  it('places the end joint on reachable targets with the middle joint on the pole side', () => {
    const parent = new THREE.Group(), upper = new THREE.Group(), lower = new THREE.Group(), end = new THREE.Group();
    parent.add(upper); upper.add(lower); lower.add(end); upper.position.set(.1, .4, 0); lower.position.y = -.3; end.position.y = -.27
    for (const [target, pole] of [
      [new THREE.Vector3(.1, .0, -.3), new THREE.Vector3(0, 0, -1)],
      [new THREE.Vector3(.4, .3, -.2), new THREE.Vector3(1, -1, .3)],
      [new THREE.Vector3(-.2, .1, .1), new THREE.Vector3(0, -1, 1)],
    ] as const) {
      solveLimb(upper, lower, target, pole.clone().normalize(), .3, .27); parent.updateMatrixWorld(true);
      expect(worldOf(end).distanceTo(target)).toBeLessThan(1e-3);
      const middle = worldOf(lower).sub(upper.position), reach = target.clone().sub(upper.position).normalize();
      expect(middle.sub(reach.multiplyScalar(middle.dot(reach))).dot(pole)).toBeGreaterThan(0);
    }
  });
  it('straightens toward a target out of reach instead of producing NaN', () => {
    const upper = new THREE.Group(), lower = new THREE.Group(), end = new THREE.Group();
    upper.add(lower); lower.add(end); lower.position.y = -.3; end.position.y = -.27;
    solveLimb(upper, lower, new THREE.Vector3(0, -2, 0), new THREE.Vector3(0, 0, -1), .3, .27); upper.updateMatrixWorld(true);
    expect(worldOf(end).y).toBeCloseTo(-.57, 2); expect(Number.isFinite(lower.rotation.x)).toBe(true);
  });
});

describe('articulated characters', () => {
  it('stands on the ground at the gameplay eye height within a small draw-call budget', () => {
    const rig = soldier(); run(rig, { aim: 1 }, 1);
    expect(CHARACTER_EYE).toBeGreaterThan(1.68); expect(CHARACTER_EYE).toBeLessThan(1.78);
    for (const side of ['L', 'R'] as const) expect(Math.abs(sole(rig, side))).toBeLessThan(.02);
    expect(worldOf(rig.root.getObjectByName('avatar-aim-head')!).y).toBeGreaterThan(1.6);
    expect(worldOf(rig.root.getObjectByName('avatar-aim-chest')!).y).toBeGreaterThan(1.2);
    let meshes = 0; rig.root.traverse(node => { if (node instanceof THREE.Mesh) meshes++; });
    expect(meshes).toBeLessThanOrEqual(20);
  });
  it('walks with alternating planted feet and swings them forward and back', () => {
    const rig = soldier(); let lowest = Infinity, highest = 0, minZ = Infinity, maxZ = -Infinity;
    run(rig, { velocity: { x: 0, z: -1.8 }, aim: .2 }, 1);
    run(rig, { velocity: { x: 0, z: -1.8 }, aim: .2 }, 2, () => {
      const left = sole(rig, 'L'), right = sole(rig, 'R');
      lowest = Math.min(lowest, Math.max(Math.min(left, right), 0)); highest = Math.max(highest, left, right);
      // One foot is always (nearly) on the ground.
      expect(Math.min(left, right)).toBeLessThan(.05);
      const z = worldOf(rig.joints.footL).z; minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    });
    expect(highest).toBeGreaterThan(.06); expect(maxZ - minZ).toBeGreaterThan(.4);
  });
  it('runs with longer steps and keeps both hands attached throughout the weapon swing', () => {
    const rig = soldier(); let min = Infinity, max = -Infinity;
    run(rig, { velocity: { x: 0, z: -6 }, aim: 0 }, 1);
    const grips = rig.weapon!.children.filter(child => !(child instanceof THREE.Mesh) && child !== rig.muzzle);
    run(rig, { velocity: { x: 0, z: -6 }, aim: 0 }, 2, () => {
      const z = worldOf(rig.joints.footL).z; min = Math.min(min, z); max = Math.max(max, z);
      expect(worldOf(rig.joints.handR).distanceTo(worldOf(grips[0]))).toBeLessThan(.03);
      expect(worldOf(rig.joints.handL).distanceTo(worldOf(grips[1]))).toBeLessThan(.03);
    });
    expect(max - min).toBeGreaterThan(.65); rig.dispose();
  });
  it('keeps a planted foot still on the ground walking, running, backing off, strafing and on diagonals', () => {
    const cases: [number, number][] = [[0, -1.6], [0, -3.1], [0, -6], [0, 2.2], [2.6, 0], [-2.6, 0], [1.2, 0], [1.56, -1.56], [-1.56, 1.56], [2.2, 2.2]];
    for (const [x, z] of cases) {
      const speed = Math.hypot(x, z), rig = soldier(), drive: CharacterDrive = { velocity: { x, z }, aim: .15 };
      // The root travels as the game moves it; the rig only sees body-local velocity.
      const travel = (seconds: number, each?: () => void) => run(rig, drive, seconds, () => { rig.root.position.x += x / 60; rig.root.position.z += z / 60; each?.(); });
      travel(1.5);
      let slip = 0, frames = 0;
      const last = { L: worldOf(rig.joints.footL), R: worldOf(rig.joints.footR) };
      travel(2, () => {
        for (const side of ['L', 'R'] as const) {
          const now = worldOf(rig.joints[`foot${side}`]);
          if (sole(rig, side) < .01) { slip += Math.hypot(now.x - last[side].x, now.z - last[side].z) * 60; frames++; }
          last[side] = now;
        }
      });
      rig.dispose();
      expect(frames, `${x},${z}`).toBeGreaterThan(20);
      // The old sine stride slid planted feet at 10–35 % of body speed forwards,
      // 40–75 % strafing and 200 % backing off; now under 1 % in every direction.
      expect(slip / frames, `${x},${z}`).toBeLessThan(speed * .02);
    }
  });
  it('stands with the knees almost straight and the head, torso and aim points where they were', () => {
    for (const rig of [soldier(), createCharacterRig(npcCharacterLook({ id: 'npc-test-stand', role: 'Visitor', interaction: { kind: 'dialogue' } }))]) {
      let least = Infinity, most = 0;
      run(rig, { aim: 1 }, 2);
      run(rig, { aim: 1 }, 12, () => { for (const side of ['L', 'R'] as const) { const knee = Math.abs(rig.joints[`shin${side}`].rotation.x); least = Math.min(least, knee); most = Math.max(most, knee); } });
      // The leg taking the weight is nearly straight, the relaxed one softer; it was 40–46°.
      expect(THREE.MathUtils.radToDeg(least)).toBeGreaterThan(3); expect(THREE.MathUtils.radToDeg(most)).toBeLessThan(22);
      // Hip height, and with it the head and the published aim points, are unchanged by the leg proportions.
      expect(worldOf(rig.joints.hips).y).toBeCloseTo(CHARACTER_DIMENSIONS.standingHips, 2);
      expect(worldOf(rig.root.getObjectByName('avatar-aim-head')!).y).toBeCloseTo(1.68, 1);
      for (const side of ['L', 'R'] as const) expect(Math.abs(sole(rig, side))).toBeLessThan(.02);
      rig.dispose();
    }
  });
  it('swings each empty hand with the opposite leg', () => {
    const rig = createCharacterRig(npcCharacterLook({ id: 'npc-test-walker', role: 'Visitor', interaction: { kind: 'dialogue' } }));
    let agree = 0, frames = 0;
    run(rig, { velocity: { x: 0, z: -1.4 } }, 1);
    run(rig, { velocity: { x: 0, z: -1.4 } }, 2, () => {
      const local = (name: 'footL' | 'handR') => rig.root.worldToLocal(worldOf(rig.joints[name])).z;
      const foot = local('footL'), hand = local('handR');
      if (Math.abs(foot) > .15) { frames++; if (Math.sign(foot) === Math.sign(hand + .02)) agree++; }
    });
    rig.dispose();
    expect(frames).toBeGreaterThan(30); expect(agree / frames).toBeGreaterThan(.8);
  });
  it('poses identically for identical input, so replays and tests are deterministic', () => {
    const a = soldier(), b = soldier();
    const script: CharacterDrive[] = [{ aim: 1 }, { velocity: { x: 0, z: -3.1 }, aim: .15 }, { velocity: { x: 0, z: -6 }, aim: 0 }, { aim: 1, turn: 2 }];
    for (const drive of script) { run(a, drive, .7); run(b, drive, .7); }
    for (const name of Object.keys(a.joints) as (keyof typeof a.joints)[]) {
      expect(a.joints[name].quaternion.toArray()).toEqual(b.joints[name].quaternion.toArray());
      expect(a.joints[name].position.toArray()).toEqual(b.joints[name].position.toArray());
    }
    a.dispose(); b.dispose();
  });
  it('sways a shouldered weapon no more after a sprint than when standing calmly', () => {
    const sway = (sprint: boolean) => {
      const rig = soldier();
      if (sprint) run(rig, { velocity: { x: 0, z: -6 }, aim: 0 }, 2);
      run(rig, { aim: 1 }, sprint ? 1.2 : 3);
      const direction = () => new THREE.Vector3(0, 0, -1).applyQuaternion(rig.weapon!.getWorldQuaternion(new THREE.Quaternion()));
      const first = direction(); let drift = 0;
      run(rig, { aim: 1 }, 5, () => { drift = Math.max(drift, direction().angleTo(first)); });
      rig.dispose();
      return drift;
    };
    // Deeper breathing and the settle after a stop move the body, not the sight line.
    expect(sway(true)).toBeLessThan(sway(false) + THREE.MathUtils.degToRad(.4));
  });
  it('changes side on a sidestep without swinging the legs through a step ahead or sliding the planted foot', () => {
    // A body with a player's weight going left and right, changing every `period` seconds.
    for (const period of [.2, .3, .5, .9]) {
      const rig = soldier(), motion = createMovementMotion(), dt = 1 / 60;
      let side = 1, next = period, slip = 0, planted = 0, throwAhead = 0;
      const last = { L: worldOf(rig.joints.footL), R: worldOf(rig.joints.footR) };
      for (let i = 0, t = 0; i < 60 * 8; i++) {
        t += dt; if (t >= next) { side = -side; next += period; }
        const step = advanceGroundMotion(motion, side * 2.6, 0, true, .85, 'stand', false, dt);
        rig.root.position.x += step.x; rig.root.position.z += step.z;
        rig.update(dt, { velocity: { x: motion.x, z: motion.z }, aim: .15 }); rig.root.updateMatrixWorld(true);
        for (const foot of ['L', 'R'] as const) {
          const now = worldOf(rig.joints[`foot${foot}`]);
          if (i > 60) {
            if (sole(rig, foot) < .01) { slip += Math.hypot(now.x - last[foot].x, now.z - last[foot].z) * 60; planted++; }
            throwAhead = Math.max(throwAhead, Math.abs(now.z - rig.root.position.z));
          }
          last[foot] = now;
        }
      }
      rig.dispose();
      expect(planted, `${period}`).toBeGreaterThan(100);
      // Turning the stride round through the angle threw each foot .2 m ahead of the body on every change of side,
      // and the planted one slid at 0.8 to 2.1 m/s under a body doing 2.6.
      expect(throwAhead, `${period}`).toBeLessThan(.03);
      expect(slip / planted, `${period}`).toBeLessThan(.4);
    }
  });
  it('sidesteps without crossing the feet, either way, slow or quick, and on diagonals', () => {
    for (const [x, z] of [[2.6, 0], [-2.6, 0], [1.2, 0], [-1.2, 0], [1.56, -1.56], [-1.56, 1.56]]) {
      const rig = soldier();
      run(rig, { velocity: { x, z }, aim: 1 }, 2.5, () => {
        const left = rig.root.worldToLocal(worldOf(rig.joints.footL)).x, right = rig.root.worldToLocal(worldOf(rig.joints.footR)).x;
        // Ankle centres; a boot is .11 wide.
        expect(left, `${x},${z}`).toBeLessThan(right - .12);
      });
      // The grips stay in hand through the side-skip.
      const grips = rig.weapon!.children.filter(child => !(child instanceof THREE.Mesh) && child !== rig.muzzle);
      expect(worldOf(rig.joints.handR).distanceTo(worldOf(grips[0]))).toBeLessThan(.03);
      expect(worldOf(rig.joints.handL).distanceTo(worldOf(grips[1]))).toBeLessThan(.03);
      rig.dispose();
    }
  });
  it('keeps both hands on the weapon whether aiming, walking, crouched or prone', () => {
    for (const drive of [{ aim: 1 }, { aim: .1, velocity: { x: 0, z: -3 } }, { aim: 1, crouch: 1, pitch: .3 }, { aim: 1, prone: true }] as CharacterDrive[]) {
      const rig = soldier(); run(rig, drive, 1.5);
      const grips = rig.weapon!.children.filter(child => !(child instanceof THREE.Mesh) && child !== rig.muzzle);
      expect(grips).toHaveLength(2);
      expect(worldOf(rig.joints.handR).distanceTo(worldOf(grips[0]))).toBeLessThan(.03);
      expect(worldOf(rig.joints.handL).distanceTo(worldOf(grips[1]))).toBeLessThan(.03);
    }
  });
  it('crouches, lies prone and falls with the feet kept on the ground', () => {
    const crouched = soldier(); run(crouched, { crouch: 1 }, 1);
    expect(worldOf(crouched.joints.head).y).toBeLessThan(CHARACTER_EYE - .3);
    for (const side of ['L', 'R'] as const) expect(sole(crouched, side)).toBeLessThan(.1);
    const prone = soldier(); run(prone, { prone: true }, 2);
    const head = worldOf(prone.joints.head), hips = worldOf(prone.joints.hips);
    expect(head.y).toBeLessThan(.5); expect(hips.y).toBeLessThan(.4);
    // Lying ahead of the feet with the head over the eye column (forward is -z).
    expect(Math.abs(head.z)).toBeLessThan(.35); expect(worldOf(prone.joints.footL).z).toBeGreaterThan(1.2);
    expect(worldOf(prone.muzzle!).z).toBeLessThan(head.z);
    const fallen = soldier(); fallen.setDown(true); run(fallen, {}, 1.4);
    expect(fallen.down).toBe(true); expect(fallen.downTime).toBeGreaterThan(1.3);
    expect(worldOf(fallen.joints.head).y).toBeLessThan(.45);
    fallen.setDown(false); run(fallen, {}, 1.5); expect(worldOf(fallen.joints.head).y).toBeGreaterThan(1.55);
  });
  it('sits for vehicles with the hands forward on the controls', () => {
    const rig = soldier(); run(rig, { seated: true, driving: true }, 1);
    expect(worldOf(rig.joints.hips).y).toBeCloseTo(CHARACTER_DIMENSIONS.seatedHips, 1);
    expect(rig.weapon!.visible).toBe(false);
    expect(worldOf(rig.joints.handR).z).toBeLessThan(-.3);
  });
  it('raises the right hand to wave and tracks a viewer with the head', () => {
    const rig = createCharacterRig(npcCharacterLook({ id: 'npc-test-vendor', role: 'Hawker', interaction: { kind: 'vendor' } }));
    expect(rig.weapon).toBeNull();
    run(rig, { gesture: 'wave' }, 1);
    expect(worldOf(rig.joints.handR).y).toBeGreaterThan(worldOf(rig.joints.head).y);
    run(rig, {}, 1.5);
    expect(worldOf(rig.joints.handR).y).toBeLessThan(1.1);
    run(rig, { lookAt: new THREE.Vector3(3, 1.7, -1) }, 1.5);
    const facing = new THREE.Vector3(0, 0, -1).applyQuaternion(rig.joints.head.getWorldQuaternion(new THREE.Quaternion()));
    expect(facing.x).toBeGreaterThan(.4);
  });
  it('is thrown away from a hit far enough to see, keeps its feet, and recovers', () => {
    expect(rigFlinchEnvelope(0)).toBe(0); expect(rigFlinchEnvelope(RIG_FLINCH.peak)).toBeCloseTo(1); expect(rigFlinchEnvelope(RIG_FLINCH.seconds)).toBe(0);
    const rig = soldier(); run(rig, {}, 1);
    const rest = worldOf(rig.joints.head), feet = [sole(rig, 'L'), sole(rig, 'R')];
    const thrown = (strength: number, bearing?: number) => {
      rig.flinch(strength, bearing); run(rig, {}, RIG_FLINCH.peak + .02);
      const head = worldOf(rig.joints.head).sub(rest);
      for (const [i, side] of (['L', 'R'] as const).entries()) expect(Math.abs(sole(rig, side) - feet[i])).toBeLessThan(.015);
      run(rig, {}, RIG_FLINCH.seconds + .5);
      expect(worldOf(rig.joints.head).distanceTo(rest)).toBeLessThan(.05); // the idle sway is all that is left
      return head;
    };
    // The body faces -z: from ahead it rocks back, from behind forward, from the right to the left.
    const front = thrown(1, 0), light = thrown(.2, 0);
    expect(front.z).toBeGreaterThan(.15); expect(front.y).toBeLessThan(-.03);
    expect(light.z).toBeGreaterThan(.07); expect(light.z).toBeLessThan(front.z);
    expect(thrown(1, Math.PI).z).toBeLessThan(-.12);
    expect(thrown(1, Math.PI / 2).x).toBeLessThan(-.1);
    expect(thrown(1, -Math.PI / 2).x).toBeGreaterThan(.1);
    expect(thrown(1).z).toBeGreaterThan(.15);
    rig.flinch(0); run(rig, {}, .1);
    expect(worldOf(rig.joints.head).distanceTo(rest)).toBeLessThan(.05); // the idle sway is all that is left
    rig.dispose();
  });
  it('releases every geometry and material it created', () => {
    const rig = soldier(), scene = new THREE.Scene(); scene.add(rig.root);
    const spies = rig.resources.map(resource => vi.spyOn(resource, 'dispose'));
    expect(spies.length).toBeGreaterThan(10);
    rig.dispose();
    for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1);
    expect(scene.children).toHaveLength(0);
  });
});

describe('character looks', () => {
  it('keeps arena role colours readable and gives each role its kit', () => {
    expect(arenaRoleColor({ bot: false, role: 'rifle' })).toBe(getArenaFaction(PLAYER_FACTION)!.accent);
    expect(arenaCharacterLook({ bot: true, role: 'tank' })).toMatchObject({ plates: true, weapon: 'lmg', accent: getArenaFaction('mercenaries')!.roleAccents.tank });
    expect(arenaCharacterLook({ bot: true, role: 'sniper' })).toMatchObject({ headwear: 'boonie', weapon: 'marksman' });
    expect(arenaCharacterLook({ bot: true, role: 'overwatch' })).toMatchObject({ headwear: 'boonie', weapon: 'marksman' });
    expect(arenaCharacterLook({ bot: true, role: 'rifle' }).weapon).toBe('rifle');
  });
  it('dresses each faction in its own palette', () => {
    expect(arenaFaction({ bot: false, role: 'player' }).id).toBe('armed-forces');
    expect(arenaFaction({ bot: true, role: 'assault' }).id).toBe('mercenaries');
    // An event crew wears whichever side fielded it; without one, the mercenaries.
    expect(arenaFaction({ bot: true, role: 'mortar-crew' }).id).toBe('mercenaries');
    expect(arenaFaction({ bot: true, role: 'mortar-crew', faction: 'armed-forces' }).id).toBe('armed-forces');
    expect(arenaFaction({ bot: true, role: 'unknown-role' }).id).toBe('mercenaries');
    const looks = [{ bot: false, role: 'player' }, { bot: true, role: 'assault' }].map(actor => arenaCharacterLook({ ...actor, id: 'same-seed' }));
    for (const key of ['top', 'bottom', 'vest', 'headwearColor'] as const) expect(new Set(looks.map(look => look[key])).size).toBe(2);
    // Every role band stands off its own uniform: at least a 2:1 luminance ratio against the shirt.
    const luminance = (hex: string) => { const c = new THREE.Color(hex); return .2126 * c.r + .7152 * c.g + .0722 * c.b; };
    for (const faction of listArenaFactions()) for (const band of [faction.accent, ...Object.values(faction.roleAccents)]) {
      const [a, b] = [luminance(band), luminance(faction.palette.top)].sort((x, y) => y - x);
      expect((a + .05) / (b + .05)).toBeGreaterThan(2);
    }
  });
  it('rejects a role that names an unknown faction', () => {
    expect(() => registerArenaRole({ ...getArenaRole('assault')!, id: 'factionless', faction: 'nobody' })).toThrow(/faction/);
  });
  it('dresses every shipped NPC deterministically, with aprons on vendors', () => {
    const npcs = WORLD_ZONES.flatMap(zone => expeditionNpcs(zone.id, zoneSectors(zone.id)));
    for (const npc of npcs) {
      const look = npcCharacterLook(npc);
      expect(npcCharacterLook(npc)).toEqual(look);
      expect(look.weapon).toBeUndefined();
      if (npc.interaction.kind === 'vendor') expect(look.apron).toBeTruthy();
      expect(['idle', 'clasp', 'behind', 'wipe']).toContain(npcIdleGesture(npc, 3));
    }
  });
});

describe('arena avatars', () => {
  function guestRuntime() {
    const handlers = new Set<(from: string, packet: unknown) => void>();
    const session: LanSession = { id: 'guest', role: 'guest', name: 'Guest', send() {}, subscribe(callback) { handlers.add(callback); return () => { handlers.delete(callback); }; },
      getPeers: () => [{ id: 'host', name: 'Host' }], onPeers: () => () => {}, close() {} };
    const scene = new THREE.Scene(), runtime = createArenaRuntime({ scene, session, obstacles: [], botCount: 0 });
    const base = createArena([], 1).snapshot(); let tick = base.tick;
    const send = (alive: boolean, health = 100) => {
      const bot = { ...base.actors.find(actor => actor.bot)!, x: 0, y: 1.75, z: 0, yaw: 0, alive, health };
      for (const callback of handlers) callback('host', { type: 'arena-state', started: true, snapshot: { ...base, tick: ++tick, actors: [bot] } });
    };
    const input = { x: 10, y: 1.75, z: 10, yaw: 0, pitch: 0, weapon: 0, playing: true };
    return { scene, runtime, send, step: (seconds: number) => { for (let t = 0; t < seconds; t += 1 / 30) runtime.update(1 / 30, input); scene.updateMatrixWorld(true); } };
  }
  const hits = (scene: THREE.Scene) => new THREE.Raycaster(new THREE.Vector3(0, 1.3, 5), new THREE.Vector3(0, 0, -1)).intersectObjects(scene.children.filter(child => child.userData.arenaActorId), true).filter(hit => hit.object instanceof THREE.Mesh);

  it('renders bots as articulated, shootable figures with published aim points', () => {
    const { scene, runtime, send, step } = guestRuntime();
    try {
      send(true); step(.5);
      const avatar = scene.children.find(child => child.userData.arenaActorId)!;
      expect(avatar.visible).toBe(true);
      expect(avatar.getObjectByName('rig-hips')).toBeTruthy();
      expect(worldOf(avatar.getObjectByName('avatar-aim-head')!).y).toBeGreaterThan(1.55);
      expect(hits(scene).length).toBeGreaterThan(0);
    } finally { runtime.dispose(); }
  });
  it('lets a killed bot fall without blocking shots, and leaves the body lying after its owner gets up elsewhere', () => {
    const { scene, runtime, send, step } = guestRuntime();
    try {
      send(true); step(.3);
      const avatar = scene.children.find(child => child.userData.arenaActorId)!;
      send(false, 0); step(.4);
      expect(avatar.visible).toBe(true); expect(avatar.userData.arenaDown).toBe(true);
      expect(hits(scene)).toHaveLength(0);
      step(2.6); expect(avatar.visible).toBe(true);
      send(true); step(.3);
      const shown = () => scene.children.filter(child => child.userData.arenaActorId && child.visible);
      expect(shown()).toHaveLength(2); expect(avatar.visible).toBe(true); expect(avatar.userData.arenaDown).toBe(true);
      expect(shown().find(root => root !== avatar)!.userData.arenaDown).toBe(false);
      expect(hits(scene).length).toBeGreaterThan(0);
      // About eight seconds after the fall the body is gone, kept back for the next time.
      step(5.2); expect(shown()).toHaveLength(1); expect(avatar.visible).toBe(false);
      send(false, 0); step(3); send(true); step(.3);
      expect(shown()).toHaveLength(2);
      expect(scene.children.filter(child => child.userData.arenaActorId)).toHaveLength(2);
    } finally { runtime.dispose(); }
    expect(scene.children.filter(child => child.userData.arenaActorId)).toHaveLength(0);
  });
  it('hides a body nobody got up from after the same time', () => {
    const { scene, runtime, send, step } = guestRuntime();
    try {
      send(true); step(.3); const avatar = scene.children.find(child => child.userData.arenaActorId)!;
      send(false, 0); step(ARENA_BODIES.seconds - .5); expect(avatar.visible).toBe(true);
      step(1); expect(avatar.visible).toBe(false);
    } finally { runtime.dispose(); }
  });
});

it('cycles surface swimming arms and restores weapon grips after climbing out',()=>{
 const rig=soldier();try{rig.update(.1,{swimming:true,velocity:{x:0,z:-1}});const first=rig.joints.upperArmL.rotation.x;rig.update(.1,{swimming:true,velocity:{x:0,z:-1}});expect(rig.joints.upperArmL.rotation.x).not.toBe(first);rig.update(0,{aim:1});expect(rig.joints.upperArmL.rotation.x).not.toBe(first);expect(rig.body.rotation.x).toBe(0);}finally{rig.dispose();}
});

describe('carrying a lowered weapon', () => {
  const settle = (rig: CharacterRig, drive: CharacterDrive) => { for (let i = 0; i < 90; i++) rig.update(1 / 30, drive); };
  const muzzleAndHand = (rig: CharacterRig) => {
    rig.root.updateWorldMatrix(true, true);
    return { muzzle: rig.muzzle!.getWorldPosition(new THREE.Vector3()), stock: rig.weapon!.getWorldPosition(new THREE.Vector3()), left: rig.joints.handL.getWorldPosition(new THREE.Vector3()) };
  };
  it('holds it as it always did unless a carry is asked for, and each carry somewhere of its own', () => {
    const plain = soldier(), low = soldier(), port = soldier(), sling = soldier(), shoulder = soldier();
    settle(plain, { aim: 0 }); settle(low, { aim: 0, carry: 'low' }); settle(port, { aim: 0, carry: 'port' }); settle(sling, { aim: 0, carry: 'sling' }); settle(shoulder, { aim: 0, carry: 'shoulder' });
    const [a, b, c, d, e] = [plain, low, port, sling, shoulder].map(muzzleAndHand);
    // Low: muzzle down and across. Port and shoulder: muzzle above the weapon. Slung: at the hip, muzzle at the ground.
    expect(b.muzzle.y).toBeLessThan(a.muzzle.y); expect(b.muzzle.distanceTo(a.muzzle)).toBeGreaterThan(.15);
    expect(c.muzzle.y).toBeGreaterThan(c.stock.y); expect(e.muzzle.y).toBeGreaterThan(e.stock.y);
    expect(d.muzzle.y).toBeLessThan(d.stock.y - .2);
    // Slung or shouldered, the left hand leaves the weapon and hangs at the side.
    expect(d.left.distanceTo(d.stock)).toBeGreaterThan(a.left.distanceTo(a.stock) + .1); expect(e.left.y).toBeLessThan(e.stock.y);
    for (const rig of [low, port, sling, shoulder]) expect(rig.root.matrixWorld.elements.every(Number.isFinite)).toBe(true);
  });
  it('gives way to the aim and to walking', () => {
    const aimed = soldier(), carried = soldier(), walking = soldier(), walkingCarried = soldier();
    settle(aimed, { aim: 1 }); settle(carried, { aim: 1, carry: 'port' });
    expect(muzzleAndHand(carried).muzzle.distanceTo(muzzleAndHand(aimed).muzzle)).toBeLessThan(.01);
    settle(walking, { aim: 0, velocity: { x: 0, z: -2 } }); settle(walkingCarried, { aim: 0, carry: 'sling', velocity: { x: 0, z: -2 } });
    expect(muzzleAndHand(walkingCarried).muzzle.distanceTo(muzzleAndHand(walking).muzzle)).toBeLessThan(.05);
  });
});
