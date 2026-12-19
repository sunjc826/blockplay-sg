/**
 * Marina Bay's Levolution event (docs/LEVOLUTION.md, "Marina Bay: Cannonball"): a very large man jumps into the
 * pool on the SkyPark, the pool comes down the bay face of the hotel as a waterfall, and the ground between the hotel
 * and the bay floods to a different depth in each place. Four stage parts for the `cannonball` archetype:
 *
 * - `skypark-pool`: the pool down the bay-side rim of the deck with its springboard; emptied by the jump.
 * - `skypark-jumper`: nothing until the warning, then the man climbing, bouncing, jumping and, afterwards, sitting
 *   in the empty pool as a lump of cover.
 * - `sands-fall`: the splash over the roof, the curtain down the glass and the spray where it lands. Drawn only.
 * - `sands-flood`: the water on the ground, as zones that carry their depth, and the sheets that rise over them.
 *
 * World metres. Positions come from the Shoppes, the atrium and the SkyPark, so the event follows them if they move.
 */
import * as THREE from 'three';
import { CANNONBALL, floodBands } from './levolution-catalog';
import { MBS_ATRIUM } from './marina-atrium';
import { marinaRimX } from './marina-basin';
import { SKYPARK_FLOOR } from './marina-landmarks';
import { MARINA_SHOPPES, shoppesLengths } from './marina-shoppes';
import { stageAnimate, stageFall, stageImpact, type StageZone } from './stage-parts';
import type { StageKit } from './stage-props';
import { createDistrictWater } from './water';

const F = SKYPARK_FLOOR;
/** The pool: down the bay-side rim of the deck, between the two lift lobbies. */
export const SKYPARK_POOL = { minX: 84.75, maxX: 88, minZ: -30, maxZ: 18, rim: .55, water: .5, board: 3 };
const POOL_Z = (SKYPARK_POOL.minZ + SKYPARK_POOL.maxZ) / 2, POOL_X = (SKYPARK_POOL.minX + SKYPARK_POOL.maxX) / 2;
/** How deep each band of the flood stands. */
export const CANNONBALL_DEPTH = { ankle: .2, knee: .5, waist: .9 } as const;
/** Where the curtain hangs (just clear of the deck's edge) and where it meets the atrium's leaning glass. */
const FALL = { x: 84.25, meet: 18, footX: MBS_ATRIUM.minX - .2, reach: 2.4, slide: 1 };

/** The ground that floods, each rectangle with its depth: the squares to the waist, the street and the alley behind the halls to the knee, the promenade and the hotel's floor to the ankle. */
export function cannonballZones(): StageZone[] {
  const s = MARINA_SHOPPES, lengths = shoppesLengths(), alley = { minX: s.east, maxX: MBS_ATRIUM.minX };
  return [
    ...s.crossings.map(c => ({ minX: s.west, maxX: MBS_ATRIUM.minX - .1, minZ: c.minZ, maxZ: c.maxZ, depth: CANNONBALL_DEPTH.waist })),
    ...lengths.flatMap(l => [{ ...l.street, minZ: l.minZ, maxZ: l.maxZ, depth: CANNONBALL_DEPTH.knee }, { ...alley, minZ: l.minZ, maxZ: l.maxZ, depth: CANNONBALL_DEPTH.knee }]),
    { minX: s.west - 11, maxX: s.west, minZ: s.minZ - 4, maxZ: s.maxZ + 2, depth: CANNONBALL_DEPTH.ankle },
    { minX: s.west, maxX: MBS_ATRIUM.minX, minZ: s.minZ - 4, maxZ: s.minZ, depth: CANNONBALL_DEPTH.ankle },
    { minX: s.west, maxX: MBS_ATRIUM.minX, minZ: s.maxZ, maxZ: s.maxZ + s.canopy.depth, depth: CANNONBALL_DEPTH.ankle },
    { minX: MBS_ATRIUM.minX + .3, maxX: MBS_ATRIUM.maxX - .3, minZ: MBS_ATRIUM.minZ + .3, maxZ: MBS_ATRIUM.maxZ - .3, depth: CANNONBALL_DEPTH.ankle },
  ];
}

/** `geo` and `keep` put new geometries and materials on the scene's own lists, so its dispose frees them. */
interface World { sun: THREE.Vector3; background: THREE.ColorRepresentation; geo: <T extends THREE.BufferGeometry>(geometry: T) => T; keep: <T extends THREE.Material>(material: T) => T }
const effect = <T extends THREE.Object3D>(object: T) => { object.userData.fpsEffect = true; object.raycast = () => {}; return object; };
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** Builds the four parts. Returns what the scene must run every frame (the water's own ripple) and free at the end. */
export function buildMarinaCannonball(kit: StageKit, world: World) {
  const textures: THREE.Texture[] = [];
  const own = world.geo, keep = world.keep;
  const poolWater = keep(createDistrictWater('#58b6cc', { sun: world.sun, background: world.background, choppiness: .25 }));
  const floodWater = keep(createDistrictWater('#6f9aa0', { sun: world.sun, background: world.background, choppiness: .8 }));
  const stone = kit.mat('#d8d1bc'), tile = kit.mat('#9fd0d8', .35), wetTile = kit.mat('#7fb3bd', .2), steel = kit.mat('#b9c2c4', .35, .6), plank = kit.mat('#e9eef0', .5);
  const p = SKYPARK_POOL;

  // The pool. Its rim is solid in both states; nobody walks in the water or, afterwards, in the trench.
  const tub = (wet: boolean) => kit.freeform(() => {
    const w = p.maxX - p.minX, d = p.maxZ - p.minZ;
    kit.box(POOL_X, F + .03, POOL_Z, w - .3, .06, d - .3, wet ? tile : wetTile);
    for (const z of [p.minZ + .15, p.maxZ - .15]) kit.box(POOL_X, F + p.rim / 2, z, w, p.rim, .3, stone);
    // The bay side is the infinity edge: a lip the water runs over, lower than the rest.
    kit.box(p.minX + .15, F + (p.rim - .08) / 2, POOL_Z, .3, p.rim - .08, d - .6, stone);
    kit.box(p.maxX - .15, F + p.rim / 2, POOL_Z, .3, p.rim, d - .6, stone);
    if (wet) kit.box(POOL_X, F + p.water / 2 + .04, POOL_Z, w - .3, p.water, d - .3, poolWater);
    // The springboard, on the garden side at the pool's middle: a ladder frame and a plank out over the water.
    for (const dz of [-.45, .45]) kit.box(p.maxX + .9, F + p.board / 2, POOL_Z + dz, .12, p.board, .12, steel, kit.scene, true);
    for (let y = .5; y < p.board; y += .5) kit.box(p.maxX + .9, F + y, POOL_Z, .06, .06, .9, steel);
    kit.box(p.maxX - .45, F + p.board + .05, POOL_Z, 3.4, .1, .9, plank, kit.scene, true);
    kit.obstacles.push({ minX: p.minX, maxX: p.maxX, minZ: p.minZ, maxZ: p.maxZ, minY: F, maxY: F + p.rim },
      { minX: p.maxX + .6, maxX: p.maxX + 1.2, minZ: POOL_Z - .6, maxZ: POOL_Z + .6, minY: F, maxY: F + p.board + .1 });
  });
  kit.stage('skypark-pool', { tags: ['pool', 'water'] }, () => tub(true));
  kit.stageState('skypark-pool', 'empty', () => tub(false));

  // The man. Built round his middle, so the tuck turns about it.
  const skin = kit.mat('#e0a98a', .7), trunks = kit.mat('#d8453c', .7), ring = kit.mat('#f2c531', .5), cap = kit.mat('#2f6fb7', .5), dark = kit.mat('#22272b', .4);
  const torus = own(new THREE.TorusGeometry(1.55, .3, 8, 20));
  const BODY = 1.9, boardTop = F + p.board + .1, ladderX = p.maxX + .9, tipX = POOL_X + .5, seatY = F + .06 + 1.25;
  kit.stage('skypark-jumper', { tags: ['jumper'] }, () => {});
  kit.stageState('skypark-jumper', 'jumped', () => kit.freeform(() => {
    const man = new THREE.Group(); kit.scene.add(man);
    kit.blob(0, 0, 0, 1.5, 1.4, 1.45, skin, man);
    kit.blob(0, -.55, 0, 1.46, .8, 1.42, trunks, man);
    const float = new THREE.Mesh(torus, ring); float.rotation.x = Math.PI / 2; float.position.y = .05; float.castShadow = true; man.add(float);
    kit.blob(0, 1.62, 0, .44, .44, .44, skin, man); kit.blob(0, 1.78, 0, .46, .3, .46, cap, man);
    // He faces the bay.
    kit.box(-.4, 1.64, 0, .12, .13, .56, dark, man);
    for (const side of [-1, 1]) {
      const arm = kit.box(0, .55, side * 1.75, .34, .34, 1.1, skin, man, true); arm.rotation.x = side * -.5;
      kit.box(0, -1.5, side * .5, .5, .9, .5, skin, man, true);
    }
    const W = CANNONBALL.warning, air = CANNONBALL.splash;
    stageAnimate(man, age => {
      man.rotation.set(0, 0, 0); man.scale.setScalar(1);
      if (age < W - 3.5) man.position.set(ladderX, F + BODY + (boardTop - F) * clamp01(age / (W - 3.5)), POOL_Z);
      else if (age < W - 2) man.position.set(ladderX + (tipX - ladderX) * (age - (W - 3.5)) / 1.5, boardTop + BODY, POOL_Z);
      else if (age < W) man.position.set(tipX, boardTop + BODY + Math.abs(Math.sin((age - (W - 2)) * Math.PI)) * .5, POOL_Z);
      else if (age < W + air) {
        // Up off the board, tucked and turning, and down into the water.
        const t = (age - W) / air, top = boardTop + BODY, end = F + p.water;
        man.position.set(tipX + (POOL_X - tipX) * t, top + 6 * t - (top - end + 6) * t * t, POOL_Z);
        man.rotation.z = t * Math.PI * 3; man.scale.setScalar(1 - .12 * Math.sin(t * Math.PI));
      } else man.position.set(POOL_X, seatY, POOL_Z);
    });
    // Sitting in the empty pool he is two metres of cover.
    kit.obstacles.push({ minX: POOL_X - 1.4, maxX: POOL_X + 1.4, minZ: POOL_Z - 1.5, maxZ: POOL_Z + 1.5, minY: F, maxY: F + 2.4 });
  }));

  // The fall: everything here is seen and heard, and stops nobody.
  const canvasTexture = (draw: (c: CanvasRenderingContext2D, size: number) => void, size = 128) => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
    const c = canvas.getContext('2d'); if (!c) return null;
    // A test's stand-in canvas may not draw: the water is then plain white.
    try { draw(c, size); } catch { return null; }
    const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; textures.push(t); return t;
  };
  let seed = 7; const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  // Falling water: white streaks of uneven length on clear, wrapping top to bottom.
  const streaks = canvasTexture((c, size) => {
    c.clearRect(0, 0, size, size); c.fillStyle = 'rgba(255,255,255,.42)'; c.fillRect(0, 0, size, size);
    for (let i = 0; i < 90; i++) { const x = random() * size, y = random() * size, h = size * (.2 + random() * .6); c.fillStyle = `rgba(255,255,255,${.35 + random() * .6})`; for (const o of [0, -size]) c.fillRect(x, y + o, 1 + random() * 2.5, h); }
  });
  const puff = canvasTexture((c, size) => {
    const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.5, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, size, size);
  }, 64);
  const width = p.maxZ - p.minZ - 2, thinFrom = CANNONBALL.thin - CANNONBALL.splash;
  /** A sheet of falling water hung from its top edge, `width` along z, growing downward as its front falls. */
  const curtain = (length: number, from: number, seconds: number, lean = 0) => {
    const map = streaks?.clone() ?? null; if (map) { map.wrapS = map.wrapT = THREE.RepeatWrapping; map.needsUpdate = true; textures.push(map); }
    const material = keep(new THREE.MeshBasicMaterial({ color: '#f1f8fc', map, transparent: true, opacity: .92, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    const geometry = own(new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2).translate(0, -.5, 0));
    const mesh = effect(new THREE.Mesh(geometry, material)); mesh.rotation.z = lean; mesh.frustumCulled = false;
    stageAnimate(mesh, age => {
      const grown = clamp01((age - from) / seconds), wide = 1 - .66 * clamp01((age - thinFrom) / 3);
      mesh.visible = grown > 0; mesh.scale.set(1, Math.max(.01, length * grown), width * wide);
      if (map) { map.repeat.set(width * wide / 9, length * grown / 14); map.offset.y = age * 1.5; }
    });
    return mesh;
  };
  kit.stage('sands-fall', { tags: ['waterfall'] }, () => {});
  kit.stageState('sands-fall', 'pouring', () => kit.freeform(() => {
    // The splash: a crown that leaps over the roof and falls back, and drops thrown wide of the deck.
    const crownMap = streaks?.clone() ?? null; if (crownMap) { crownMap.wrapS = crownMap.wrapT = THREE.RepeatWrapping; crownMap.repeat.set(10, 1); crownMap.needsUpdate = true; textures.push(crownMap); }
    const white = keep(new THREE.MeshBasicMaterial({ color: '#ffffff', map: crownMap, transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    const crown = effect(new THREE.Mesh(own(new THREE.CylinderGeometry(1, .8, 1, 20, 1, true)), white)); crown.frustumCulled = false; kit.scene.add(crown);
    stageImpact(crown, 2.4);
    stageAnimate(crown, age => {
      const k = age / 3.2; crown.visible = k < 1; if (k >= 1) return;
      const height = Math.max(.05, 25 * Math.sin(Math.PI * Math.min(1, k * 1.1)));
      // Long and narrow, like the pool it came out of: a wall of water standing over the roofline.
      crown.scale.set(2 + 5 * k, height, 17 + 9 * k); crown.position.set(POOL_X, F + p.water + height / 2, POOL_Z); white.opacity = .9 * (1 - k * k);
    });
    const count = 220, start = new Float32Array(count * 3), speed = new Float32Array(count * 3), positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const turn = random() * Math.PI * 2, out = 3 + random() * 9;
      start.set([POOL_X, F + p.water, POOL_Z + (random() - .5) * 20], i * 3); speed.set([Math.cos(turn) * out, 12 + random() * 12, Math.sin(turn) * out], i * 3);
    }
    const dropGeometry = own(new THREE.BufferGeometry()); dropGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const drops = effect(new THREE.Points(dropGeometry, keep(new THREE.PointsMaterial({ color: '#ffffff', size: .7, map: puff, transparent: true, depthWrite: false, toneMapped: false })))); drops.frustumCulled = false; kit.scene.add(drops);
    stageAnimate(drops, age => {
      drops.visible = age < 6; if (!drops.visible) return;
      for (let i = 0; i < count * 3; i += 3) { positions[i] = start[i] + speed[i] * age; positions[i + 1] = start[i + 1] + speed[i + 1] * age - 4.9 * age * age; positions[i + 2] = start[i + 2] + speed[i + 2] * age; }
      dropGeometry.attributes.position.needsUpdate = true;
    });
    // The curtain: straight down from the infinity edge to where the atrium's glass leans out to meet it, then down the glass to the ground.
    const drop = F + p.water - FALL.meet, run = Math.hypot(FALL.x - FALL.footX, FALL.meet);
    const main = curtain(drop, 0, FALL.reach); main.position.set(FALL.x, F + p.water, POOL_Z); kit.scene.add(main);
    const glass = curtain(run, FALL.reach, FALL.slide, -Math.asin((FALL.x - FALL.footX) / run)); glass.position.set(FALL.x, FALL.meet, POOL_Z); kit.scene.add(glass);
    // Spray where it meets the glass and where it reaches the ground in each square.
    const grounded = CANNONBALL.ground - CANNONBALL.splash;
    if (puff) {
      const mist = (x: number, y: number, z: number, size: number, from: number, i: number) => {
        const material = keep(new THREE.SpriteMaterial({ map: puff, color: '#f3f9fc', transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
        const sprite = effect(new THREE.Sprite(material)); sprite.position.set(x, y, z); kit.scene.add(sprite);
        stageAnimate(sprite, age => {
          const up = clamp01((age - from) / .8), burst = 1 + .6 * Math.max(0, 1 - (age - from) / 2.5);
          sprite.visible = up > 0; material.opacity = .55 * up; sprite.scale.setScalar(size * burst * (1 + .07 * Math.sin(age * 1.3 + i * 2.1)));
        });
      };
      [-18, -6, 6].forEach((dz, i) => mist(FALL.x - .6, FALL.meet + 2, POOL_Z + dz, 15, FALL.reach, i));
      MARINA_SHOPPES.crossings.forEach((c, i) => { const z = (c.minZ + c.maxZ) / 2; mist(FALL.footX - 1.5, 3.5, z, 13, grounded, i + 3); mist(FALL.footX - 8, 2.6, z, 9, grounded + .6, i + 5); });
    }
    // Something for the ear when it reaches the ground: one thump in each square.
    for (const c of MARINA_SHOPPES.crossings) {
      const at = new THREE.Object3D(); at.position.set(FALL.footX - 3, .2, (c.minZ + c.maxZ) / 2); kit.scene.add(at);
      stageFall(at, { position: [FALL.x, FALL.meet, at.position.z], seconds: grounded });
    }
  }));

  // The flood. Each band rises when the water reaches it; where a deeper band spills into a shallower one, white water runs down between them.
  const zones = cannonballZones(), bands = floodBands(zones), bandOf = (depth: number) => bands.find(b => b.depth === depth)!.band;
  const foamMap = streaks?.clone() ?? null; if (foamMap) { foamMap.wrapS = foamMap.wrapT = THREE.RepeatWrapping; foamMap.needsUpdate = true; textures.push(foamMap); }
  const foam = keep(new THREE.MeshBasicMaterial({ color: '#e4f1f4', map: foamMap, transparent: true, opacity: .62, side: THREE.DoubleSide, depthWrite: false }));
  kit.stage('sands-flood', { tags: ['flood', 'water'], zones }, () => {});
  kit.stageState('sands-flood', 'flooded', () => kit.freeform(() => {
    const rise = (object: THREE.Object3D, depth: number, band: number) => stageFall(object, { position: [object.position.x, object.position.y - depth - .08, object.position.z], delay: band * CANNONBALL.spread, seconds: CANNONBALL.spread + 1, rise: true });
    const sheet = (zone: StageZone) => {
      const depth = zone.depth!, thick = depth + .3;
      rise(kit.box((zone.minX + zone.maxX) / 2, depth - thick / 2, (zone.minZ + zone.maxZ) / 2, zone.maxX - zone.minX, thick, zone.maxZ - zone.minZ, floodWater), depth, bandOf(depth));
    };
    const prom = zones.find(z => z.depth === CANNONBALL_DEPTH.ankle && z.maxX === MARINA_SHOPPES.west)!;
    for (const zone of zones) {
      if (zone !== prom) { sheet(zone); continue; }
      // The promenade's water stops at the bay's curved edge, not at a straight line out over it.
      for (let z = zone.minZ; z < zone.maxZ; z += 5) { const far = Math.min(zone.maxZ, z + 5), edge = Math.min(zone.maxX - 3, Math.max(zone.minX, marinaRimX((z + far) / 2, 1) - .3)); sheet({ ...zone, minX: edge, minZ: z, maxZ: far }); }
    }
    /** White water from the edge a→b of a deep band, at its level, down to the shallow band `out` metres on. */
    const spill = (a: [number, number], b: [number, number], high: number, low: number, out: [number, number]) => {
      const geometry = own(new THREE.BufferGeometry());
      geometry.setAttribute('position', new THREE.Float32BufferAttribute([a[0], high + .02, a[1], b[0], high + .02, b[1], b[0] + out[0], low + .02, b[1] + out[1], a[0] + out[0], low + .02, a[1] + out[1]], 3));
      const wide = Math.hypot(b[0] - a[0], b[1] - a[1]) / 5;
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, wide, 1, wide, 0, 0, 0], 2));
      geometry.setIndex([0, 1, 2, 0, 2, 3]); geometry.computeVertexNormals();
      const mesh = effect(new THREE.Mesh(geometry, foam)); kit.scene.add(mesh); rise(mesh, high, bandOf(low));
    };
    const { ankle, knee, waist } = CANNONBALL_DEPTH, s = MARINA_SHOPPES, lengths = shoppesLengths(), alleyX: [number, number] = [s.east, MBS_ATRIUM.minX];
    s.crossings.forEach((c, i) => {
      // Out of each square: west onto the promenade, into the hotel through its door, and both ways along the street and the alley.
      spill([s.west, c.minZ], [s.west, c.maxZ], waist, ankle, [-3, 0]);
      spill([MBS_ATRIUM.minX + .3, c.minZ + 3], [MBS_ATRIUM.minX + .3, c.maxZ], waist, ankle, [3, 0]);
      for (const [length, z, out] of [[lengths[i], c.minZ, -3], [lengths[i + 1], c.maxZ, 3]] as const)
        for (const [minX, maxX] of [[length.street.minX, length.street.maxX], alleyX]) spill([minX, z], [maxX, z], waist, knee, [0, out]);
    });
    // Out of the street's two ends.
    for (const [length, z, out] of [[lengths[0], s.minZ, -3], [lengths[lengths.length - 1], s.maxZ, 3]] as const)
      for (const [minX, maxX] of [[length.street.minX, length.street.maxX], alleyX]) spill([minX, z], [maxX, z], knee, ankle, [0, out]);
  }));

  return {
    animate(time: number) { poolWater.userData.setTime(time); floodWater.userData.setTime(time); if (foamMap) foamMap.offset.y = time * .6; },
    dispose() { textures.forEach(t => t.dispose()); },
  };
}
