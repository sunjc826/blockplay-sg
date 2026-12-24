import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { Box3, Mesh, MeshStandardMaterial, Scene } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { validArenaSnapshot } from './arena-runtime';
import { CENTRAL_DROP, isCentralDrop, isCentralWeapon, matchDropLoot, rollCentralWeapon } from './match-weapon-drops';
import { createExpeditionMarkers } from './expedition-visuals';
import { focusLoot } from './loot-focus';
import { PROXY_REWARDS } from './proxy-operations';
import { FFA_AREAS, OVERTIME } from './arena-match';
import { hardpointArena } from './hardpoint';
import { buildFreeForAllWorld } from './free-for-all-world';
import { getPhysicalWalkSurfaces, getTraversalObstacles } from './vertical-routes';

function setup(endless = false, bots = 0) {
  const environment: ArenaEnvironment = { bounds: {minX:-50,maxX:50,minZ:-50,maxZ:50}, endless,
    spawns: [{x:-10,z:0},{x:10,z:0}], move: (p,dx,dz) => ({x:p.x+dx,z:p.z+dz}) };
  const arena = createArena([], bots, 'assault', environment);
  const actor = (id: string) => arena.snapshot().actors.find(a => a.id === id)!;
  const drop = () => arena.snapshot().weaponDrops?.find(d => isCentralDrop(d.id));
  function step(seconds: number) { for (let i = 0; i < seconds * 4; i++) arena.step(.25); }
  function walk(id: string, x: number) {
    for (let i=0; i<12 && Math.abs(actor(id).x-x)>.01; i++) {
      arena.setInput(id,{...actor(id),x,z:0,playing:true}); step(.25);
    }
    expect(actor(id).x).toBeCloseTo(x);
  }
  return {arena,actor,environment,drop,step,walk};
}

it('keeps an unclaimed crate through scheduled drops until the match ends', () => {
  const {arena,environment,drop,step} = setup();
  step(10); expect(drop()).toBeUndefined();
  expect(arena.snapshot().feed.at(-1)?.text).toContain('in 10s');
  step(10); const first = drop()!;
  expect(first).toMatchObject({x:0,z:0,y:0});
  expect(validArenaSnapshot(arena.snapshot(),environment)).toBe(true);
  step(120);
  expect(arena.snapshot().weaponDrops).toEqual([first]);
  expect(validArenaSnapshot(arena.snapshot(), environment)).toBe(true);
  // Nobody has scored, so the whistle takes the crate and the match plays its minute of overtime before it ends.
  step(40); expect(arena.snapshot()).toMatchObject({ finished: false, overtime: true }); expect(drop()).toBeUndefined();
  step(OVERTIME.seconds); expect(arena.snapshot().finished).toBe(true); expect(drop()).toBeUndefined();
  arena.reset(); expect(drop()).toBeUndefined(); step(20); expect(drop()!.id).not.toBe(first.id);
  const world = setup(true); world.step(150); expect(world.arena.snapshot().weaponDrops).toBeUndefined();
});

it('shows a focusable crate only for the timed drop and removes it with the drop', () => {
  const weapon = { catalogId: rollCentralWeapon().id, x: 0, y: 3, z: -1, expires: 40 };
  const crate = matchDropLoot({ ...weapon, id: 'central-drop-1' }, 'marina-bay');
  const loose = matchDropLoot({ ...weapon, id: 'match-drop-2' }, 'marina-bay');
  const feet = { x: 0, y: 3, z: 0 }, eye = { ...feet, y: 4.65 };
  const atLid = { x: .50, y: -.63, z: -.6 };
  expect(focusLoot([loose], feet, eye, atLid)).toBeNull();
  expect(focusLoot([crate], feet, eye, atLid)).toBe(crate);

  const scene = new Scene(), markers = createExpeditionMarkers(scene, null, []);
  markers.addDrop(crate);
  expect(scene.getObjectByName('central-weapon-crate')?.position.toArray()).toEqual([0, 3, -1]);
  markers.remove(crate.id);
  expect(scene.getObjectByName('central-weapon-crate')).toBeUndefined();
  markers.dispose();
});

it('opens on the host claim, closes on interruption and reopens for a retry', () => {
  const { arena, drop, step, walk } = setup();
  arena.addPlayer('a', 'A', 0, 0);
  step(20);
  const scene = new Scene(), markers = createExpeditionMarkers(scene, null, []);
  const crate = matchDropLoot(drop()!, 'marina-bay');
  markers.addDrop(crate);
  const lid = scene.getObjectByName('crate-lid')!, tray = scene.getObjectByName('crate-retrieval-tray')!;
  const resting = tray.position.y;
  function frame() {
    step(.25);
    markers.updateCrateClaim(drop()!, arena.snapshot().elapsed, .25);
  }
  frame();
  expect(lid.rotation.x).toBeCloseTo(0);
  walk('a', 0);
  expect(arena.pickupWeapon('a', crate.id)).toBe(true);
  for (let i = 0; i < 9; i++) frame();
  expect(lid.rotation.x).toBeLessThan(-1.6);
  expect(tray.position.y).toBeGreaterThan(resting);

  arena.setPlayerVitals('a', { health: 80 });
  for (let i = 0; i < 4; i++) frame();
  expect(drop()?.claim).toBeUndefined();
  expect(Math.abs(lid.rotation.x)).toBe(0);
  expect(tray.position.y).toBe(resting);
  expect(arena.pickupWeapon('a', crate.id)).toBe(true);
  for (let i = 0; i < 11; i++) frame();
  expect(lid.rotation.x).toBeLessThan(-1.8);
  expect(tray.position.y).toBeGreaterThan(resting + .40);
  step(.25);
  expect(drop()).toBeUndefined();
  markers.remove(crate.id);
  expect(scene.getObjectByName('crate-lid')).toBeUndefined();
  markers.dispose();
});

it('reveals the selected cargo model within the tray for every faction reward', async () => {
  const bytes = readFileSync('public/models/field-kit/sar21-inspired.glb');
  const loader = new GLTFLoader().register(parser => ({ name: 'skip-textures', loadMaterial: async (i: number) => {
    const material = new MeshStandardMaterial(); material.name = parser.json.materials[i].name; return material;
  } }));
  const sar = (await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')).scene;
  const scene = new Scene(), markers = createExpeditionMarkers(scene, null, [], [], sar);
  for (const catalogId of Object.values(PROXY_REWARDS).flat()) {
    const drop = { id: 'central-drop-1', catalogId, x: 0, y: 0, z: 0, expires: 40 };
    markers.addDrop(matchDropLoot(drop, 'marina-bay'));
    const mount = scene.getObjectByName('crate-weapon')!;
    expect(mount.visible).toBe(false);
    expect(mount.children[0]?.name).toBe(catalogId);
    markers.updateCrateClaim({ ...drop, claim: { by: 'player', until: 23 } }, 22.99, 1);
    expect(mount.visible).toBe(true);
    scene.updateMatrixWorld(true);
    const bounds = new Box3();
    mount.traverseVisible(node => {
      if (node instanceof Mesh) bounds.union(node.geometry.boundingBox!.clone().applyMatrix4(node.matrixWorld));
    });
    expect(bounds.max.x - bounds.min.x).toBeGreaterThan(.45);
    expect(bounds.max.x).toBeLessThan(.66);
    expect(bounds.min.x).toBeGreaterThan(-.66);
    expect(bounds.min.z).toBeGreaterThan(-.35);
    expect(bounds.max.z).toBeLessThan(.35);
    markers.remove(drop.id);
  }
  markers.dispose();
});

it('draws three tickets per Mythic and one per Ultimate across both factions', () => {
  const rewards = Object.values(PROXY_REWARDS).flat();
  const drawn = Array.from({ length: 29 }, (_, i) => rollCentralWeapon(() => (i + .5) / 29));
  expect(drawn.filter(item => item.tier === 'Ultimate').length).toBe(2);
  for (const id of rewards) {
    const hits = drawn.filter(item => item.id === id);
    expect(hits.length).toBe(hits[0]?.tier === 'Ultimate' ? 1 : 3);
    expect(isCentralWeapon(id)).toBe(true);
  }
  for (const id of ['ff-oicw-launcher', 'cc-qts11-launcher', 'sar-nightowl', 'sar-twoeyes', 'p30-chiong', 'p30-atas'])
    expect(isCentralWeapon(id)).toBe(false);
});

it('requires a clear, uninterrupted claim and removes the award on death', () => {
  const {arena,actor,drop,step,walk,environment} = setup();
  arena.addPlayer('a','A',0,0,undefined,undefined,false,[0,2]);
  arena.addPlayer('b','B',0,0,undefined,undefined,false,[0,2]);
  step(20); const award = drop()!;
  const claim = () => arena.pickupWeapon('a',award.id);
  expect(claim()).toBe(false);
  walk('a',0); expect(claim()).toBe(true); step(.5);
  walk('b',4); expect(drop()?.claim).toBeUndefined(); expect(claim()).toBe(false);
  walk('b',12); expect(claim()).toBe(true);
  step(.25); arena.setPlayerVitals('a',{health:90}); step(.25);
  expect(drop()?.claim).toBeUndefined();
  expect(claim()).toBe(true); walk('a',1); expect(drop()?.claim).toBeUndefined();
  expect(claim()).toBe(true);
  arena.shoot('a',actor('a'),{x:0,y:0,z:1},0); step(.25);
  expect(drop()?.claim).toBeUndefined();
  expect(claim()).toBe(true); expect(claim()).toBe(false);
  step(2.75); expect(actor('a').weaponPickup).toBeUndefined();
  expect(validArenaSnapshot(arena.snapshot(),environment)).toBe(true);
  step(.25); expect(drop()).toBeUndefined();
  expect(actor('a').weaponPickup).toMatchObject({catalogId:award.catalogId,central:true});
  expect(validArenaSnapshot(arena.snapshot(),environment)).toBe(true);
  while (arena.snapshot().elapsed < CENTRAL_DROP.first + CENTRAL_DROP.interval) step(.25);
  expect(arena.pickupWeapon('a',drop()!.id)).toBe(false);
  arena.setPlayerVitals('a',{health:0});
  expect(arena.snapshot().weaponDrops?.filter(d=>!isCentralDrop(d.id))).toEqual([]);
  step(6); expect(actor('a').centralAward).toBeUndefined(); expect(actor('a').weaponPickup).toBeUndefined();
});

it('lets an unopposed bot walk to the drop and secure it', () => {
  const {arena,step,environment} = setup(false,1);
  step(39);
  const bot = arena.snapshot().actors[0];
  expect(bot.centralAward).toBeTruthy(); expect(bot.variant).toBe(bot.centralAward);
  expect(validArenaSnapshot(arena.snapshot(),environment)).toBe(true);
  arena.reset(); expect(arena.snapshot().actors[0].centralAward).toBeUndefined();
});

it.each(FFA_AREAS)('places the weapon on playable ground in $name', area => {
  const world = buildFreeForAllWorld(area.id);
  try {
    const terrain = { bounds:world.bounds, obstacles:world.obstacles, surfaces:getPhysicalWalkSurfaces(world.scene), traversalObstacles:getTraversalObstacles(world.scene) };
    const arena = createArena(world.obstacles,0,'mixed',world.environment,undefined,terrain);
    for (let i=0;i<80;i++) arena.step(.25);
    const site = hardpointArena(area.id)!.sites[0];
    const drop = arena.snapshot().weaponDrops!.find(d=>isCentralDrop(d.id))!;
    expect(drop).toBeDefined(); expect(Math.hypot(drop.x-site.x,drop.z-site.z)).toBeLessThanOrEqual(8.01);
    expect(Math.abs(drop.y-site.y)).toBeLessThan(.4);
  } finally { world.dispose(); }
});
