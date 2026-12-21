import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { CHINATOWN_KERBED } from './chinatown-layout';
import { TOA_PAYOH_KERBED } from './toa-payoh-layout';
import { BOTANIC_KERBED } from './botanic-gardens-streets';
import { buildStreetFixtures, LIGHT_SLOTS, lightSlots } from './street-fixtures';
import { DRAIN, drainStyle, plateText, planStreetFixtures, streetJunctions } from './street-fixtures-plan';
import { linkwayLines } from './street-linkways';
import { getRegion } from './regions';
import { hitSurface } from './fps-surfaces';
import { createNightLights } from './world-night-lights';
import type { RegionId } from './region-ids';

const open = { clear: () => true };
const districts = [['toa-payoh', TOA_PAYOH_KERBED], ['chinatown', CHINATOWN_KERBED], ['botanic-gardens', BOTANIC_KERBED]] as const satisfies readonly (readonly [RegionId, unknown])[];

describe('street fixtures', () => {
  it('writes plates as the real ones are, and none for a road without a real name', () => {
    const plate = (id: string, name?: string) => plateText({ id, name });
    expect(plate('lorong-6', 'Toa Payoh Lorong 6')).toBe('Lor 6 Toa Payoh');
    expect(plate('keong-saik-road', 'Keong Saik Road')).toBe('Keong Saik Rd');
    expect(plate('upper-cross', 'Upper Cross Street')).toBe('Upp Cross St');
    expect(plate('commonwealth-avenue-north')).toBe('Commonwealth Ave');
    expect(plate('queens-crescent')).toBe("Queen's Cres");
    for (const none of [plate('river-road', 'River road'), plate('ew40'), plate('garden-link', 'Garden link')]) expect(none).toBe('');
  });

  it('finds where streets meet, each with the ways off it', () => {
    const at = streetJunctions(TOA_PAYOH_KERBED).map(k => [k.streets.map(i => TOA_PAYOH_KERBED.streets[i].id).join(' x '), k.arms.length]);
    expect(at).toHaveLength(7);
    expect(at).toContainEqual(['lorong-6 x lorong-4', 4]); expect(at).toContainEqual(['lorong-6 x lorong-2', 3]);
  });

  it.each(districts)('%s: posts stand off the road and out of the mouths of the zebras', (id, streets) => {
    const plan = planStreetFixtures(id, streets, open), field = streets.field();
    const posts = [...plan.signals, ...plan.beacons, ...plan.plates, ...plan.hydrants, ...plan.railings.flat().map(([x, z]) => ({ x, z }))];
    expect(posts.length).toBeGreaterThan(20);
    for (const p of posts) {
      expect(field.signed(p.x, p.z), `${p.x},${p.z}`).toBeGreaterThan(.1);
      expect(streets.kerbDrop(p.x, p.z), `${p.x},${p.z}`).toBeGreaterThan(-.02);
    }
    // Two beacons a zebra where there is room, and each faces the traffic that comes to it.
    expect(plan.beacons.length).toBeGreaterThan(streets.crossings.length);
  });

  it.each(districts)('%s: drains keep to the footpath, clear of the zebras', (id, streets) => {
    const plan = planStreetFixtures(id, streets, open), field = streets.field();
    for (const p of plan.flats) {
      expect(field.inside(p.x, p.z)).toBe(p.kind === 'channel');
      expect(streets.kerbDrop(p.x, p.z)).toBeGreaterThan(-.02);
    }
    for (const run of plan.drains) for (const [x, z] of run.points) { expect(field.inside(x, z)).toBe(false); expect(streets.kerbDrop(x, z)).toBeGreaterThan(-.02); }
  });

  it('gives each street the drain its kind has, railed where it is over a metre deep', () => {
    expect(drainStyle('toa-payoh', { id: 'lorong-6', width: 10 })).toBe('covered');
    expect(drainStyle('geylang', { id: 'x', width: 7 })).toBe('open'); expect(drainStyle('geylang', { id: 'x', width: 12 })).toBe('covered');
    expect(drainStyle('tuas', { id: 'ew40', width: 14 })).toBe('channel');
    const gardens = planStreetFixtures('botanic-gardens', BOTANIC_KERBED, open), deep = gardens.drains.filter(d => d.depth > 1);
    expect(deep.length).toBeGreaterThan(3); expect(gardens.railings.length).toBeGreaterThanOrEqual(deep.length);
    // PUB's code: covered drains no narrower than 750 mm have a 700 x 850 mm grating every 6 m.
    expect(DRAIN.grating).toMatchObject({ along: .7, across: .85, step: 6 });
    const town = planStreetFixtures('toa-payoh', TOA_PAYOH_KERBED, { ...open, linkways: linkwayLines('toa-payoh') });
    expect(town.flats.filter(f => f.kind === 'grating').length).toBeGreaterThan(200); expect(town.flats.some(f => f.kind === 'mesh')).toBe(true);
  });

  it('never gives both turns of a junction a green, and holds one while the other goes', () => {
    for (let t = 0; t < 80; t += .5) {
      const on = lightSlots(t); expect(on).toHaveLength(LIGHT_SLOTS);
      for (const phase of [0, 1]) expect(on[phase * 3] + on[phase * 3 + 1] + on[phase * 3 + 2]).toBe(1);
      if (on[0] || on[1]) expect(on[5]).toBe(1); if (on[3] || on[4]) expect(on[2]).toBe(1);
    }
    expect(lightSlots(.9, true)[6]).toBe(1);
  });

  it('builds with a collider for every post, thin and low enough to vault along the railings', () => {
    const plan = planStreetFixtures('toa-payoh', TOA_PAYOH_KERBED, open), built = buildStreetFixtures(plan, TOA_PAYOH_KERBED.height);
    const posts = plan.signals.length + plan.beacons.length + plan.plates.length + plan.hydrants.length, rails = built.obstacles.filter(o => o.footprint);
    expect(built.obstacles.length - rails.length).toBe(posts); expect(rails.length).toBe(plan.railings.reduce((n, p) => n + p.length - 1, 0));
    for (const o of rails) expect(o.maxY! - o.minY!).toBeCloseTo(1);
    let triangles = 0; built.root.traverse(o => { if (o instanceof THREE.Mesh) triangles += o.geometry.getAttribute('position').count / 3; });
    expect(triangles).toBeLessThan(90000); expect(built.root.children.length).toBeLessThan(60);
    built.dispose();
  });

  it('stops a round on a pole or a bar, lets it between two bars, and keeps the mark to the part', () => {
    const plan = planStreetFixtures('toa-payoh', TOA_PAYOH_KERBED, open), built = buildStreetFixtures(plan, TOA_PAYOH_KERBED.height); built.root.updateMatrixWorld(true);
    const shoot = (from: THREE.Vector3, to: THREE.Vector3) => new THREE.Raycaster(from, to.clone().sub(from).normalize(), 0, from.distanceTo(to) + .5).intersectObject(built.root, true)[0];
    const s = plan.signals[0], y = TOA_PAYOH_KERBED.height(s.x, s.z) + .7, pole = shoot(new THREE.Vector3(s.x + s.dx * 3, y, s.z + s.dz * 3), new THREE.Vector3(s.x, y, s.z));
    expect(pole.object.name).toBe('street-posts'); expect(pole.face).toBeTruthy(); expect(hitSurface(pole)).toBe('metal');
    expect(pole.object.userData.markLimit(pole)).toBeLessThan(.09);
    // Across the first railing, a centimetre at a time at knee height: some rounds stop on a bar, more go between.
    const [a, b] = plan.railings[0], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, h = TOA_PAYOH_KERBED.height(...a) + .5; let stopped = 0, passed = 0;
    for (let d = .1; d < l - .1; d += .01) {
      const x = a[0] + (b[0] - a[0]) * d / l, z = a[1] + (b[1] - a[1]) * d / l, hit = shoot(new THREE.Vector3(x + nx, h, z + nz), new THREE.Vector3(x - nx * .3, h, z - nz * .3));
      if (hit) { stopped++; expect(hit.object.userData.markLimit(hit)).toBeLessThan(.013); } else passed++;
    }
    expect(stopped).toBeGreaterThan(10); expect(passed).toBeGreaterThan(stopped);
    built.dispose();
  });

  it('furnishes a district, with its lamps clear of the zebras and no grass in the drains', () => {
    const region = getRegion('toa-payoh'), world = region.build(), plan = world.scene.userData.streetFixtures as ReturnType<typeof planStreetFixtures>;
    expect(plan.signals.length).toBeGreaterThan(10); expect(world.scene.getObjectByName('Street fixtures')).toBeTruthy();
    const bare = world.scene.userData.bareGround as (x: number, z: number) => boolean;
    for (const run of plan.drains) expect(bare(...run.points[1])).toBe(true);
    const lights = createNightLights(world.scene, { roads: region.mapRoads, roadWidth: region.roadWidth, bounds: region.bounds, obstacles: world.obstacles });
    for (const lamp of lights.lamps.filter(l => l.dx || l.dz)) expect(TOA_PAYOH_KERBED.crossingAt(lamp.x, lamp.z)).toBeUndefined();
    world.animate(3); world.dispose();
  }, 180000);
});
