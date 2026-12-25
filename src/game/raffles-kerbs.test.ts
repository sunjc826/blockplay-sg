import { afterAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createRoadField } from './road-field';
import { halfWidth } from './kerbed-streets';
import { cutBand, joinCuts, outlineTriangles } from './kerbed-ground';
import { getRegion } from './regions';
import { RAFFLES_BOUNDS } from './raffles-collision';
import { CROSSING, RAFFLES_CROSSINGS, RAFFLES_GREENS, RAFFLES_LAND, RAFFLES_WALKS, RAFFLES_ROADS, RAFFLES_ROAD_DROP, rafflesCarriageway, rafflesCarriageways, rafflesCrossingAt, rafflesGroundHeight, rafflesKerbDrop, rafflesRoadLine } from './raffles-layout';
import { createVerticalMovement } from './vertical-movement';
import { getTraversalObstacles, getWalkSurfaces } from './vertical-routes';
import { planRibbon, smoothPlanLine, type PlanPoint } from './level-plan';

const area = (triangles: number[]) => {
  let total = 0;
  for (let o = 0; o < triangles.length; o += 6) total += Math.abs((triangles[o + 2] - triangles[o]) * (triangles[o + 5] - triangles[o + 1]) - (triangles[o + 4] - triangles[o]) * (triangles[o + 3] - triangles[o + 1])) / 2;
  return total;
};

describe('a road field and the ground cut along it', () => {
  // Two crossing streets, ten metres wide, in a square of ground.
  const ns: PlanPoint[] = [[-5, -50], [5, -50], [5, 50], [-5, 50]], ew: PlanPoint[] = [[-50, -5], [50, -5], [50, 5], [-50, 5]];
  const field = createRoadField([ns, ew]);
  const ground = [-40, -40, 40, -40, 40, 40, -40, -40, 40, 40, -40, 40];
  it('measures the distance to the kerb, and not to where one street runs inside the other', () => {
    expect(field.signed(0, 20)).toBeCloseTo(-2, 6); expect(field.signed(4, 20)).toBeCloseTo(-1, 6);
    expect(field.signed(6.5, 20)).toBeCloseTo(1.5, 6); expect(field.signed(30, 30)).toBe(2);
    // In the crossing the nearest outline edge of each street runs inside the other: the kerb is at a corner.
    expect(field.signed(0, 0)).toBe(-2); expect(field.signed(4, 4)).toBeCloseTo(-Math.SQRT2, 6);
    expect(field.inside(0, 0)).toBe(true); expect(field.inside(7, 7)).toBe(false);
  });
  it('cuts the ground into pavement, kerb stones and gutter that cover it once, with a kerb face round each corner', () => {
    const pavement = cutBand(ground, field, { lo: .3, hi: Infinity }, 2), stones = cutBand(ground, field, { lo: 0, hi: .3 }, 2);
    const gutter = cutBand(ground, field, { lo: -.45, hi: 0 }, 2), road = cutBand(ground, field, { lo: -Infinity, hi: -.45 }, 2);
    // Two streets of 10 by 80 crossing: 1500 square metres of road in 6400 of ground.
    expect(area(pavement.triangles) + area(stones.triangles)).toBeCloseTo(6400 - 1500, 3);
    expect(area(gutter.triangles) + area(road.triangles)).toBeCloseTo(1500, 3);
    // Kerb stones 0.3 m wide along eight kerbs of 35 m, less the four corner squares they overlap at.
    expect(area(stones.triangles)).toBeCloseTo(8 * 35 * .3 - 4 * .09, 2);
    const kerb = joinCuts(stones.cuts);
    expect(kerb.length / 4).toBe(8);
    for (let o = 0; o < kerb.length; o += 4) {
      // Each faces the road: the ground just to its right is carriageway.
      const [ax, az, bx, bz] = kerb.slice(o, o + 4), length = Math.hypot(bx - ax, bz - az);
      expect(length).toBeCloseTo(35, 4);
      expect(field.inside((ax + bx) / 2 + (bz - az) / length * .1, (az + bz) / 2 - (bx - ax) / length * .1)).toBe(true);
    }
  });
});

describe('Raffles Place streets a kerb below their pavements', () => {
  const world = getRegion('raffles-place').build();
  world.scene.updateMatrixWorld(true);
  afterAll(() => world.dispose());
  const lines = RAFFLES_ROADS.map(road => ({ road, line: rafflesRoadLine(road) }));
  /** Points across each street, kept clear of its ends, where a dead end or a joining street has its own kerb. */
  const across = function* (offsets: (width: number) => number[]) {
    for (const { road, line } of lines) for (let i = 2; i < line.length - 2; i += 2) {
      const [x0, z0] = line[i], [x1, z1] = line[i + 1], l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l, nz = (x1 - x0) / l;
      for (const off of offsets(2 * halfWidth(road, x0, z0))) {
        const x = x0 + nx * off, z = z0 + nz * off;
        if (x < RAFFLES_BOUNDS.minX || x > RAFFLES_BOUNDS.maxX || z < RAFFLES_BOUNDS.minZ || z > RAFFLES_BOUNDS.maxZ) continue;
        yield { road: road.id, x, z, off };
      }
    }
  };
  it('reads the carriageway a kerb down for everything that stands on the ground', () => {
    for (const p of across(w => [0, w / 2 - .3])) expect(rafflesGroundHeight(p.x, p.z), JSON.stringify(p)).toBe(-RAFFLES_ROAD_DROP);
    expect(RAFFLES_ROAD_DROP).toBeCloseTo(.2);
    expect(RAFFLES_BOUNDS.groundHeight).toBe(rafflesGroundHeight);
    // Most of the district is not carriageway.
    let on = 0, n = 0;
    for (let x = -280; x < 280; x += 7) for (let z = -100; z < 260; z += 7) { n++; if (rafflesGroundHeight(x, z) < 0) on++; }
    expect(on / n).toBeGreaterThan(.05); expect(on / n).toBeLessThan(.25);
  });
  it('shows the tarmac where the carriageway is and the pavement beside it, all along every street', () => {
    const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), misses: string[] = [];
    ray.far = 3;
    const look = (x: number, z: number) => { ray.set(new THREE.Vector3(x, 1.5, z), down); return ray.intersectObjects(world.scene.children, true)[0]; };
    for (const p of across(w => [0, w / 2 - .25, -(w / 2 - .25)])) {
      const hit = look(p.x, p.z);
      if (!hit || Math.abs(hit.point.y + .218) > .01) misses.push(`${p.road} ${p.x.toFixed(1)},${p.z.toFixed(1)} ${hit?.point.y}`);
    }
    for (const p of across(w => [w / 2 + .15, -(w / 2 + .15), w / 2 + 1.5])) {
      // Clear of every kerb, this street's or one it meets, and of the crossings' dropped kerbs.
      if (rafflesCarriageways().signed(p.x, p.z) < .1 || rafflesCrossingAt(p.x, p.z, .5)) continue;
      const hit = look(p.x, p.z);
      if (!hit || hit.point.y < -.03) misses.push(`${p.road} pavement ${p.x.toFixed(1)},${p.z.toFixed(1)} ${hit?.point.y}`);
    }
    expect(misses).toEqual([]);
  });
  it('draws the kerb where the ground steps, to within about ten centimetres even at a street corner', () => {
    const field = rafflesCarriageways(), stones = cutBand(outlineTriangles(RAFFLES_LAND), field, { lo: 0, hi: .3 }, 2);
    let worst = 0;
    for (let o = 0; o < stones.cuts.length; o += 2) worst = Math.max(worst, Math.abs(field.signed(stones.cuts[o], stones.cuts[o + 1])));
    expect(worst).toBeLessThan(.12);
  });
  it('drops the kerb at each crossing, away from any junction, and lays the ground on the slope', () => {
    const field = rafflesCarriageways(), ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0); ray.far = 3;
    const surface = (x: number, z: number) => { ray.set(new THREE.Vector3(x, 1.5, z), down); return ray.intersectObjects(world.scene.children, true)[0]?.point.y; };
    expect(RAFFLES_CROSSINGS.length).toBeGreaterThanOrEqual(10);
    for (const c of RAFFLES_CROSSINGS) {
      const road = RAFFLES_ROADS.findIndex(r => r.id === c.road), nx = -c.tz, nz = c.tx;
      for (const side of [-1, 1]) {
        // Its whole width and its flares meet its own street's kerb, not another's.
        for (const u of [-CROSSING.half - CROSSING.flare, 0, CROSSING.half + CROSSING.flare]) {
          const x = c.x + c.tx * u + nx * side * (c.half + .1), z = c.z + c.tz * u + nz * side * (c.half + .1);
          expect(field.nearest(x, z), `${c.road} ${u}`).toBe(road);
        }
        for (const [depth, drop] of [[.3, -.2], [CROSSING.landing + (CROSSING.reach - CROSSING.landing) / 2, -.1], [CROSSING.reach + .3, 0]] as const) {
          const x = c.x + nx * side * (c.half + depth), z = c.z + nz * side * (c.half + depth);
          expect(rafflesGroundHeight(x, z), `${c.road} ${depth}`).toBeCloseTo(drop, 1);
          expect(surface(x, z)! - (-.018 + rafflesKerbDrop(x, z)), `${c.road} ${depth}`).toBeGreaterThan(-.01);
          expect(surface(x, z)! - (-.018 + rafflesKerbDrop(x, z)), `${c.road} ${depth}`).toBeLessThan(.01);
        }
      }
    }
  });
  it('walks a player across a street at a crossing without a step', () => {
    const movement = createVerticalMovement({ bounds: RAFFLES_BOUNDS, obstacles: world.obstacles, surfaces: getWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
    const c = RAFFLES_CROSSINGS.find(c => c.road === 'market-street')!, nx = -c.tz, nz = c.tx, steps = 60, span = 2 * (c.half + CROSSING.reach + 1);
    let state = { x: c.x - nx * span / 2, y: 0, z: c.z - nz * span / 2, velocityY: 0 }, last = state.y;
    for (let i = 0; i < steps; i++) {
      const next = movement.move(state, nx * span / steps, nz * span / steps, 1 / 60, .38, 1.8);
      expect(Math.hypot(next.x - state.x - nx * span / steps, next.z - state.z - nz * span / steps)).toBeLessThan(1e-3);
      // A ramp, never a kerb's step.
      expect(Math.abs(next.y - last)).toBeLessThan(.06); last = next.y; state = { ...next, velocityY: 0 };
    }
  });
  it('grows grass on the greens and nowhere on the carriageway', () => {
    const sample = world.scene.userData.groundCover.sample as (x: number, z: number) => { y: number; grass: boolean };
    const grassy: string[] = [];
    for (const p of across(w => [0, w / 2 - .5, -(w / 2 - .5)])) { const s = sample(p.x, p.z); if (s.grass || s.y > -.15) grassy.push(`${p.road} ${p.x.toFixed(1)},${p.z.toFixed(1)} ${s.y.toFixed(3)} ${s.grass}`); }
    expect(grassy).toEqual([]);
    // The greens are grass wherever no walk or street crosses them.
    const within = (outline: readonly PlanPoint[], x: number, z: number) => {
      let odd = false;
      for (let n = 0, m = outline.length - 1; n < outline.length; m = n++) { const [xi, zi] = outline[n], [xj, zj] = outline[m]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) odd = !odd; }
      return odd;
    };
    const walks = RAFFLES_WALKS.map(walk => planRibbon(smoothPlanLine(walk.path, false, 6), walk.width + 1));
    for (const green of RAFFLES_GREENS) {
      const xs = green.outline.map(p => p[0]), zs = green.outline.map(p => p[1]);
      let open = 0, grass = 0;
      for (let x = Math.min(...xs) + 1; x < Math.max(...xs) - 1; x += 3) for (let z = Math.min(...zs) + 1; z < Math.max(...zs) - 1; z += 3) {
        if (!within(green.outline, x, z) || x < RAFFLES_BOUNDS.minX || x > RAFFLES_BOUNDS.maxX || z > RAFFLES_BOUNDS.maxZ) continue;
        if (rafflesCarriageways().signed(x, z) < 1 || walks.some(walk => within(walk, x, z))) continue;
        open++; if (sample(x, z).grass) grass++;
      }
      expect(grass / open, green.id).toBeGreaterThan(.95);
    }
  });
  it('lays the pavement over all the land but the carriageway', () => {
    const land = outlineTriangles(RAFFLES_LAND), field = rafflesCarriageways();
    const off = area(cutBand(land, field, { lo: 0, hi: Infinity }, 2).triangles), on = area(cutBand(land, field, { lo: -Infinity, hi: 0 }, 2).triangles);
    expect(off + on).toBeCloseTo(area(land), -1);
    // The carriageway is every street's tarmac outline, overlaps at the junctions counted once.
    const outlines = RAFFLES_ROADS.map(road => area(outlineTriangles(rafflesCarriageway(road)))).reduce((a, b) => a + b);
    expect(on).toBeLessThan(outlines); expect(on).toBeGreaterThan(outlines * .9);
  });
  it('lets a player step up a kerb and down again, and stops them nowhere on the way', () => {
    const movement = createVerticalMovement({ bounds: RAFFLES_BOUNDS, obstacles: world.obstacles, surfaces: getWalkSurfaces(world.scene), traversalObstacles: getTraversalObstacles(world.scene) });
    // Across Cecil Street, from the pavement on one side to the other, a step at a time.
    let state = { x: -60, y: 0, z: 10, velocityY: 0 }; const heights = new Set<number>();
    for (let i = 0; i < 40; i++) { const next = movement.move(state, -.5, 0, 1 / 60, .38, 1.8); expect(next.x).toBeCloseTo(state.x - .5, 4); expect(next.grounded).toBe(true); heights.add(+next.y.toFixed(3)); state = { ...next, velocityY: 0 }; }
    expect([...heights].sort()).toEqual([-.2, 0]);
  });
});
