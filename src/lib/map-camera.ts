/** The flat review map's camera: where it looks, how far in, and how it moves between the two.
 * Plain maths, no DOM. `u`,`v` are a point on the map surface as fractions of its width and height. */
export interface MapBounds2D { minX: number; maxX: number; minZ: number; maxZ: number }
export interface MapCamera { zoom: number; center: { x: number; z: number } }
export interface MapSize { width: number; height: number }

export const MAP_ZOOM_MIN = 1, MAP_ZOOM_MAX = 16, MAP_PADDING = 24;
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export const clampZoom = (zoom: number) => clamp(zoom, MAP_ZOOM_MIN, MAP_ZOOM_MAX);
export const clampCenter = (center: { x: number; z: number }, bounds: MapBounds2D) => ({ x: clamp(center.x, bounds.minX, bounds.maxX), z: clamp(center.z, bounds.minZ, bounds.maxZ) });
export const mapMiddle = (bounds: MapBounds2D) => ({ x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 });
/** Pixels per metre with the whole district in view. */
export const fitScale = (bounds: MapBounds2D, size: MapSize) => Math.max(1e-6, Math.min((size.width - MAP_PADDING * 2) / (bounds.maxX - bounds.minX), (size.height - MAP_PADDING * 2) / (bounds.maxZ - bounds.minZ)));
export const cameraScale = (bounds: MapBounds2D, size: MapSize, zoom: number) => fitScale(bounds, size) * zoom;

/** The world point under a point of the surface. */
export function worldAt(bounds: MapBounds2D, size: MapSize, camera: MapCamera, u: number, v: number) {
  const scale = cameraScale(bounds, size, camera.zoom);
  return { x: camera.center.x + (u - .5) * size.width / scale, z: camera.center.z + (v - .5) * size.height / scale };
}
/** The centre that puts a world point under a point of the surface at a zoom. This is what keeps a zoom on the cursor. */
export function centerKeeping(bounds: MapBounds2D, size: MapSize, zoom: number, world: { x: number; z: number }, u: number, v: number) {
  const scale = cameraScale(bounds, size, zoom);
  return clampCenter({ x: world.x - (u - .5) * size.width / scale, z: world.z - (v - .5) * size.height / scale }, bounds);
}
/** A drag or pinch applied at once: what was under `from` ends up under `to`, at `scale` times the zoom. */
export function gestureCamera(bounds: MapBounds2D, size: MapSize, camera: MapCamera, gesture: { from: { x: number; y: number }; to: { x: number; y: number }; scale: number }): MapCamera {
  const zoom = clampZoom(camera.zoom * gesture.scale);
  return { zoom, center: centerKeeping(bounds, size, zoom, worldAt(bounds, size, camera, gesture.from.x, gesture.from.y), gesture.to.x, gesture.to.y) };
}

/** Where the camera is heading. With an `anchor` the zoom eases and the centre follows it, so the anchored
 * world point never leaves its place on the surface; without one, zoom and centre ease together. */
export interface MapFlight { zoom: number; center?: { x: number; z: number }; anchor?: { world: { x: number; z: number }; u: number; v: number } }
/** Seconds for a flight to cover about 63% of what is left. Short enough to feel direct, long enough to read. */
export const MAP_EASE = .09;
/** One frame of a flight. Zoom eases in log space, so each frame multiplies it by the same ratio. */
export function stepFlight(bounds: MapBounds2D, size: MapSize, camera: MapCamera, flight: MapFlight, dt: number): { camera: MapCamera; done: boolean } {
  const k = 1 - Math.exp(-Math.max(0, dt) / MAP_EASE), target = clampZoom(flight.zoom);
  let zoom = Math.exp(Math.log(camera.zoom) + (Math.log(target) - Math.log(camera.zoom)) * k);
  const zoomDone = Math.abs(Math.log(target / zoom)) < .002; if (zoomDone) zoom = target;
  if (flight.anchor) return { camera: { zoom, center: centerKeeping(bounds, size, zoom, flight.anchor.world, flight.anchor.u, flight.anchor.v) }, done: zoomDone };
  const goal = clampCenter(flight.center ?? camera.center, bounds), scale = cameraScale(bounds, size, zoom);
  let center = { x: camera.center.x + (goal.x - camera.center.x) * k, z: camera.center.z + (goal.z - camera.center.z) * k };
  // Done when the centre is within a third of a pixel.
  const centerDone = Math.hypot(goal.x - center.x, goal.z - center.z) * scale < .34; if (centerDone) center = goal;
  return { camera: { zoom, center }, done: zoomDone && centerDone };
}
/** A released drag keeps sliding and slows down. `velocity` is metres a second; returns the next camera and velocity. */
export const MAP_GLIDE = .22;
export function stepGlide(bounds: MapBounds2D, size: MapSize, camera: MapCamera, velocity: { x: number; z: number }, dt: number) {
  const decay = Math.exp(-Math.max(0, dt) / MAP_GLIDE), next = { x: velocity.x * decay, z: velocity.z * decay };
  const moved = { x: camera.center.x + (velocity.x + next.x) / 2 * dt, z: camera.center.z + (velocity.z + next.z) / 2 * dt }, center = clampCenter(moved, bounds);
  // A glide that reaches the edge stops on that axis; one slower than 12 px a second is over.
  if (center.x !== moved.x) next.x = 0; if (center.z !== moved.z) next.z = 0;
  return { camera: { zoom: camera.zoom, center }, velocity: next, done: Math.hypot(next.x, next.z) * cameraScale(bounds, size, camera.zoom) < 12 };
}

/** A scale bar of a round length (1, 2 or 5 times a power of ten) between `min` and `max` pixels wide (1-2-5 steps are at most 2.5 apart, and so is the range). */
export function scaleBar(pixelsPerMetre: number, min = 64, max = 160) {
  let best = { metres: 1, pixels: pixelsPerMetre };
  for (let power = -1; power <= 4; power++) for (const digit of [1, 2, 5]) {
    const metres = digit * 10 ** power, pixels = metres * pixelsPerMetre;
    if (pixels >= min && pixels <= max) return { metres, pixels };
    if (Math.abs(pixels - (min + max) / 2) < Math.abs(best.pixels - (min + max) / 2)) best = { metres, pixels };
  }
  return best;
}
/** Grid spacing in metres that keeps lines at least `gap` pixels apart. */
export function gridStep(pixelsPerMetre: number, gap = 56) { return [5, 10, 25, 50, 100, 250, 500].find(step => step * pixelsPerMetre >= gap) ?? 1000; }
