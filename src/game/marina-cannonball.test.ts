import { describe, expect, it } from 'vitest';
import { ARENA_TEAMS, TDM_AREAS } from './arena-match';
import { createArena } from './arena-rules';
import { validArenaSnapshot } from './arena-runtime';
import { HARDPOINT_ARENAS } from './hardpoint';
import { buildTeamDeathmatchWorld } from './team-deathmatch-world';
import { WADE, stageWade, wadePace } from './levolution';
import { CANNONBALL } from './levolution-catalog';
import { createStageView } from './levolution-stage';
import { CANNONBALL_DEPTH, SKYPARK_POOL, cannonballZones } from './marina-cannonball';
import { SKYPARK_FLOOR } from './marina-landmarks';
import { getStageParts } from './stage-parts';
import { createRegionMovement } from './region-collision';
import { createVerticalMovement } from './vertical-movement';
import { getPhysicalWalkSurfaces, getTraversalObstacles } from './vertical-routes';

const ARENA = 'sands-forecourt', area = TDM_AREAS.find(a => a.id === ARENA)!;
const inZone = (p: { x: number; z: number }, margin = 0) => cannonballZones().filter(z => p.x > z.minX - margin && p.x < z.maxX + margin && p.z > z.minZ - margin && p.z < z.maxZ + margin);

describe('wading', () => {
  it('costs more the deeper the water, and takes the body\'s options away from the knee and the waist', () => {
    expect(wadePace(0)).toBe(1);
    expect(wadePace(CANNONBALL_DEPTH.ankle)).toBe(WADE.pace.ankle);
    expect(wadePace(CANNONBALL_DEPTH.knee)).toBe(WADE.pace.knee);
    expect(wadePace(CANNONBALL_DEPTH.waist)).toBe(WADE.pace.waist);
    // An ankle-deep sheet, and the older floods' 0.3 m, leave sprinting and lying down alone.
    expect(CANNONBALL_DEPTH.ankle).toBeLessThan(WADE.noSprint); expect(.3).toBeLessThan(WADE.noSprint);
    expect(CANNONBALL_DEPTH.knee).toBeGreaterThanOrEqual(WADE.noSprint); expect(CANNONBALL_DEPTH.knee).toBeLessThan(WADE.noCrouch);
    expect(CANNONBALL_DEPTH.waist).toBeGreaterThanOrEqual(WADE.noCrouch);
  });
});

describe('Marina Bay cannonball', () => {
  it('floods ground inside the arena that both teams meet the same way, and no start or station over the ankle', () => {
    const zones = cannonballZones(), middle = (area.bounds.minZ + area.bounds.maxZ) / 2;
    for (const z of zones) { expect(z.minX).toBeGreaterThanOrEqual(area.bounds.minX); expect(z.maxX).toBeLessThanOrEqual(area.bounds.maxX); expect(z.minZ).toBeGreaterThanOrEqual(area.bounds.minZ); expect(z.maxZ).toBeLessThanOrEqual(area.bounds.maxZ); }
    // Nobody starts in or beside the water.
    for (const p of ARENA_TEAMS.flatMap(team => area.spawns[team])) expect(inZone(p, 2), `spawn ${p.x},${p.z}`).toEqual([]);
    for (const site of HARDPOINT_ARENAS.find(a => a.area.id === ARENA)!.sites) for (const zone of inZone(site, site.radius)) expect(zone.depth, site.id).toBeLessThan(WADE.knee);
    // The deep and the knee-deep water lie as far from one team's start as from the other's, to within the squares' own offset.
    for (const depth of [CANNONBALL_DEPTH.waist, CANNONBALL_DEPTH.knee]) {
      const band = zones.filter(z => z.depth === depth), centre = (Math.min(...band.map(z => z.minZ)) + Math.max(...band.map(z => z.maxZ))) / 2;
      expect(Math.abs(centre - middle)).toBeLessThan(2);
    }
    expect(area.spawns.alpha.map(p => middle - p.z)).toEqual(area.spawns.bravo.map(p => p.z - middle));
  });

  it('stages the pool, the jumper, the fall and the flood, and leaves the deck and the ground walkable', () => {
    const w = buildTeamDeathmatchWorld(ARENA);
    try {
      const parts = getStageParts(w.scene), ids = ['skypark-pool', 'skypark-jumper', 'sands-fall', 'sands-flood'];
      for (const id of ids) expect(parts.some(p => p.id === id), id).toBe(true);
      expect(w.environment.levolution!.events.map(e => e.binding.id)).toEqual(['sands-cannonball']);
      const move = createVerticalMovement({ bounds: w.bounds, obstacles: w.obstacles, surfaces: getPhysicalWalkSurfaces(w.scene), traversalObstacles: getTraversalObstacles(w.scene) });
      // The pool's rim is solid; the walk between it and the planters is clear, and so are both lift lobbies.
      const poolZ = (SKYPARK_POOL.minZ + SKYPARK_POOL.maxZ) / 2;
      expect(move.canOccupy((SKYPARK_POOL.minX + SKYPARK_POOL.maxX) / 2, SKYPARK_FLOOR, poolZ, .38, 1.8)).toBe(false);
      for (let z = SKYPARK_POOL.minZ; z <= SKYPARK_POOL.maxZ; z += 2) if (Math.abs(z - poolZ) > 1.2) expect(move.canOccupy(90.6, SKYPARK_FLOOR, z, .38, 1.8), `deck at z ${z}`).toBe(true);
      // The fall and the flood stop nobody: they add no colliders in any state.
      for (const id of ['sands-fall', 'sands-flood']) { const part = parts.find(p => p.id === id)!; expect(part.obstacles).toEqual([]); for (const state of Object.values(part.states)) expect(state.obstacles).toEqual([]); }
    } finally { w.dispose(); }
  });

  it('runs in a match: he jumps as the warning ends, the wave hurts and shoves whoever is in a square, and each band slows by its depth', () => {
    const w = buildTeamDeathmatchWorld(ARENA);
    try {
      const events = w.environment.levolution!.events, event = events[0], square = { x: 74, z: -13 }, clear = area.spawns.bravo[0], plain = { bounds: w.bounds, move: createRegionMovement(w.bounds).move, spawns: [square, clear], levolution: { events } };
      // One player, standing in the north square by the kiosk, and one well clear at a start.
      const arena = createArena(w.obstacles, 0, 'mixed', plain);
      arena.addPlayer('wet', 'Wet'); arena.addPlayer('dry', 'Dry');
      const run = (seconds: number) => { for (let t = 0; t < seconds - 1e-6; t += .05) arena.step(.05); };
      run(4);
      const before = arena.snapshot(), wet = before.actors.find(a => Math.hypot(a.x - square.x, a.z - square.z) < 1)!, dry = before.actors.find(a => a !== wet)!;
      expect(wet).toBeDefined(); expect(inZone(dry)).toEqual([]);
      expect(arena.triggerLevolution('sands-cannonball')).not.toBeNull();
      const start = arena.snapshot().levolution!.events[0];
      expect(validArenaSnapshot(JSON.parse(JSON.stringify(arena.snapshot())), plain)).toBe(true);
      const wade = (at: { x: number; z: number }, y = 0) => stageWade(events, [start], arena.snapshot().elapsed, at.x, at.z, y);
      run(event.warning + CANNONBALL.ground - .3);
      const waiting = arena.snapshot().actors.find(a => a.id === wet.id)!;
      expect(waiting.health).toBe(wet.health); expect(wade(square).depth).toBe(0);
      run(.5);
      const hit = arena.snapshot().actors.find(a => a.id === wet.id)!, spared = arena.snapshot().actors.find(a => a.id === dry.id)!;
      expect(hit.alive).toBe(true); expect(wet.health - hit.health).toBe(CANNONBALL.damage); expect(spared.health).toBe(dry.health);
      // Thrown away from the pool, which is to the east: towards the bay.
      expect(waiting.x - hit.x).toBeGreaterThan(1.5); expect(Math.hypot(hit.x - waiting.x, hit.z - waiting.z)).toBeLessThanOrEqual(CANNONBALL.push + .01);
      run(CANNONBALL.spread * 2 + 2);
      expect(wade(square)).toEqual({ pace: WADE.pace.waist, depth: CANNONBALL_DEPTH.waist });
      expect(wade({ x: 65, z: -28 })).toEqual({ pace: WADE.pace.knee, depth: CANNONBALL_DEPTH.knee });
      expect(wade({ x: 53, z: -24 })).toEqual({ pace: WADE.pace.ankle, depth: CANNONBALL_DEPTH.ankle });
      expect(wade({ x: 92, z: 4 })).toEqual({ pace: WADE.pace.ankle, depth: CANNONBALL_DEPTH.ankle });
      // The garden side is dry, and so is the SkyPark, sixty metres above the hotel's wet floor.
      expect(wade({ x: 107, z: 2 }).pace).toBe(1); expect(wade({ x: 92, z: 4 }, SKYPARK_FLOOR).pace).toBe(1);
      expect(validArenaSnapshot(JSON.parse(JSON.stringify(arena.snapshot())), plain)).toBe(true);
      arena.reset(); expect(arena.snapshot().levolution).toBeUndefined();
    } finally { w.dispose(); }
  });

  it('draws him from the start of the warning, then the splash, the curtain and the rising water, each by its own clock', () => {
    const w = buildTeamDeathmatchWorld(ARENA);
    try {
      const events = w.environment.levolution!.events, event = events[0], parts = getStageParts(w.scene), part = (id: string) => parts.find(p => p.id === id)!;
      const view = createStageView(w, events), start = { id: 's', binding: event.binding.id, seed: 1, start: 100 }, at = (t: number) => { view.sync([start], 100 + t); view.update(100 + t); };
      const man = part('skypark-jumper').states.jumped.object.children.find(o => o.userData.stageAnimate)!, pool = part('skypark-pool'), fall = part('sands-fall').states.pouring.object, flood = part('sands-flood').states.flooded.object;
      at(1);
      expect(part('skypark-jumper').states.jumped.object.parent).toBe(w.scene); expect(pool.object.parent).toBe(w.scene); expect(fall.parent).toBeNull();
      const low = man.position.y; at(event.warning - 1); expect(man.position.y).toBeGreaterThan(low + 2);
      at(event.warning + CANNONBALL.splash * .4); expect(man.position.y).toBeGreaterThan(SKYPARK_FLOOR + SKYPARK_POOL.board);
      at(event.warning + CANNONBALL.splash + .5);
      expect(man.position.y).toBeLessThan(SKYPARK_FLOOR + 2); expect(pool.object.parent).toBeNull(); expect(pool.states.empty.object.parent).toBe(w.scene); expect(fall.parent).toBe(w.scene);
      const curtain = fall.children.filter(o => (o as { geometry?: { type: string } }).geometry?.type === 'PlaneGeometry')[0], short = curtain.scale.y;
      expect(short).toBeGreaterThan(1); expect(flood.parent).toBeNull();
      at(event.warning + CANNONBALL.ground + .5);
      expect(curtain.scale.y).toBeGreaterThan(short * 2); expect(flood.parent).toBe(w.scene);
      // The deepest sheets are coming up; the shallowest have not started.
      const sheets = flood.children.filter(o => o.userData.stageFrom), deep = sheets.filter(o => o.userData.stageFrom.delay === 0), shallow = sheets.filter(o => o.userData.stageFrom.delay === CANNONBALL.spread * 2);
      expect(deep.length).toBeGreaterThan(0); expect(shallow.length).toBeGreaterThan(0);
      const rising = deep[0].position.y, waiting = shallow[0].position.y;
      at(event.duration + 5);
      expect(deep[0].position.y).toBeGreaterThan(rising); expect(shallow[0].position.y).toBeGreaterThan(waiting);
      // Settled, the curtain has thinned to about a third.
      expect(curtain.scale.z).toBeLessThan((SKYPARK_POOL.maxZ - SKYPARK_POOL.minZ) * .4);
      // A late joiner sees the same settled scene, with him sitting in the empty pool.
      const late = createStageView(w, events); view.sync([], 0); late.sync([start], 400); late.update(400);
      expect(man.position.y).toBeLessThan(SKYPARK_FLOOR + 2); expect(flood.parent).toBe(w.scene);
    } finally { w.dispose(); }
  });
});
