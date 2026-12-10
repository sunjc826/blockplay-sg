import { describe, expect, it } from 'vitest';
import { MAP_ZOOM_MAX, cameraScale, centerKeeping, fitScale, gestureCamera, gridStep, mapMiddle, scaleBar, stepFlight, stepGlide, worldAt, type MapCamera } from './map-camera';
import { minimapProjection } from '../game/minimap';

const bounds = { minX: -200, maxX: 200, minZ: -150, maxZ: 150 }, size = { width: 848, height: 648 };
const at = (camera: MapCamera) => { const sx = (bounds.maxX - bounds.minX) / camera.zoom / 2, sz = (bounds.maxZ - bounds.minZ) / camera.zoom / 2; return minimapProjection({ minX: camera.center.x - sx, maxX: camera.center.x + sx, minZ: camera.center.z - sz, maxZ: camera.center.z + sz }, size.width, size.height, 24); };

describe('map camera', () => {
  it('agrees with the projection the map is drawn with', () => {
    expect(fitScale(bounds, size)).toBeCloseTo(2); // 800 px of width for 400 m, 600 px of height for 300 m
    const camera = { zoom: 3, center: { x: 40, z: -20 } }, drawn = at(camera), world = worldAt(bounds, size, camera, .25, .8);
    expect(cameraScale(bounds, size, camera.zoom)).toBeCloseTo(drawn.scale);
    expect(drawn.x(world.x)).toBeCloseTo(.25 * size.width); expect(drawn.y(world.z)).toBeCloseTo(.8 * size.height);
  });
  it('keeps the point under the cursor in place while zooming', () => {
    const camera = { zoom: 1, center: mapMiddle(bounds) }, u = .7, v = .3, world = worldAt(bounds, size, camera, u, v);
    let now = camera, frames = 0, done = false;
    while (!done && frames < 200) { const step = stepFlight(bounds, size, now, { zoom: 4, anchor: { world, u, v } }, 1 / 60); now = step.camera; done = step.done; frames++;
      const under = worldAt(bounds, size, now, u, v); expect(under.x).toBeCloseTo(world.x, 6); expect(under.z).toBeCloseTo(world.z, 6); }
    expect(now.zoom).toBe(4); expect(frames).toBeGreaterThan(10); expect(frames).toBeLessThan(60); // settles in under a second at 60 fps
  });
  it('eases zoom by a steady ratio and arrives exactly', () => {
    const first = stepFlight(bounds, size, { zoom: 1, center: { x: 0, z: 0 } }, { zoom: 4, center: { x: 100, z: 50 } }, 1 / 60).camera;
    const second = stepFlight(bounds, size, first, { zoom: 4, center: { x: 100, z: 50 } }, 1 / 60).camera;
    expect(first.zoom).toBeGreaterThan(1); expect(second.zoom / first.zoom).toBeLessThan(first.zoom / 1); expect(first.center.x).toBeGreaterThan(0);
    const arrived = stepFlight(bounds, size, first, { zoom: 4, center: { x: 100, z: 50 } }, 10); expect(arrived.done).toBe(true); expect(arrived.camera).toEqual({ zoom: 4, center: { x: 100, z: 50 } });
    expect(stepFlight(bounds, size, first, { zoom: 99, center: { x: 900, z: 0 } }, 10).camera).toEqual({ zoom: MAP_ZOOM_MAX, center: { x: 200, z: 0 } });
  });
  it('follows a drag one to one and a pinch about its middle', () => {
    const camera = { zoom: 2, center: { x: 0, z: 0 } }, grabbed = worldAt(bounds, size, camera, .5, .5);
    const dragged = gestureCamera(bounds, size, camera, { from: { x: .5, y: .5 }, to: { x: .6, y: .4 }, scale: 1 }), under = worldAt(bounds, size, dragged, .6, .4);
    expect(under.x).toBeCloseTo(grabbed.x); expect(under.z).toBeCloseTo(grabbed.z); expect(dragged.zoom).toBe(2);
    const pinched = gestureCamera(bounds, size, camera, { from: { x: .2, y: .2 }, to: { x: .2, y: .2 }, scale: 2 }), before = worldAt(bounds, size, camera, .2, .2), after = worldAt(bounds, size, pinched, .2, .2);
    expect(pinched.zoom).toBe(4); expect(after.x).toBeCloseTo(before.x); expect(after.z).toBeCloseTo(before.z);
    expect(centerKeeping(bounds, size, 1, { x: 5000, z: 0 }, .5, .5)).toEqual({ x: 200, z: 0 });
  });
  it('glides after a release, slows, and stops at the edge', () => {
    let camera = { zoom: 4, center: { x: 0, z: 0 } }, velocity = { x: 300, z: 0 }, done = false, frames = 0, lastStep = Infinity;
    while (!done && frames < 400) { const step = stepGlide(bounds, size, camera, velocity, 1 / 60), moved = step.camera.center.x - camera.center.x; expect(moved).toBeLessThanOrEqual(lastStep + 1e-9); lastStep = moved; camera = step.camera; velocity = step.velocity; done = step.done; frames++; }
    expect(done).toBe(true); expect(camera.center.x).toBeGreaterThan(40); expect(camera.center.x).toBeLessThan(80); // about speed times the glide constant
    const wall = stepGlide(bounds, size, { zoom: 4, center: { x: 199.9, z: 0 } }, { x: 300, z: 90 }, 1 / 60); expect(wall.camera.center.x).toBe(200); expect(wall.velocity.x).toBe(0); expect(wall.velocity.z).toBeGreaterThan(0);
  });
  it('picks a round scale bar and a grid that is not crowded', () => {
    expect(scaleBar(2)).toEqual({ metres: 50, pixels: 100 }); expect(scaleBar(30)).toEqual({ metres: 5, pixels: 150 }); expect(scaleBar(.4).metres).toBe(200);
    for (const scale of [.3, 1, 2.2, 7, 19, 33]) { const bar = scaleBar(scale); expect(bar.pixels).toBeGreaterThanOrEqual(64); expect(bar.pixels).toBeLessThanOrEqual(160); expect(gridStep(scale) * scale).toBeGreaterThanOrEqual(56); }
    expect(gridStep(2)).toBe(50); expect(gridStep(12)).toBe(5);
  });
});
