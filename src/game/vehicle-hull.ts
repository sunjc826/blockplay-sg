import type { Obstacle, Position2D } from './region-collision';

/** A hull on the ground plane: forward is local -z, as the models are built. */
export interface HullPlace { x: number; z: number; yaw: number }
/** Half the width and half the length. */
export interface HullSize { width: number; length: number }

export function hullCorners(at: HullPlace, { width, length }: HullSize): Position2D[] {
  const c = Math.cos(at.yaw), s = Math.sin(at.yaw);
  return [[-width, -length], [width, -length], [width, length], [-width, length]].map(([side, along]) => ({ x: at.x + c * side + s * along, z: at.z - s * side + c * along }));
}

/**
 * The least push that takes a hull out of an obstacle, by separating axes: which way (a unit vector) and how far. Null
 * when they do not touch. The hull is tested as it is turned, not as the box around it, which at 45 degrees is twice its size.
 */
export function hullContact(o: Obstacle, at: HullPlace, size: HullSize): { x: number; z: number; depth: number } | null {
  const c = Math.cos(at.yaw), s = Math.sin(at.yaw);
  const reachX = Math.abs(c) * size.width + Math.abs(s) * size.length, reachZ = Math.abs(s) * size.width + Math.abs(c) * size.length;
  if (at.x + reachX <= o.minX || at.x - reachX >= o.maxX || at.z + reachZ <= o.minZ || at.z - reachZ >= o.maxZ) return null;
  const points = o.footprint, midX = (o.minX + o.maxX) / 2, midZ = (o.minZ + o.maxZ) / 2, halfX = (o.maxX - o.minX) / 2, halfZ = (o.maxZ - o.minZ) / 2;
  let x = 0, z = 0, depth = Infinity;
  /** False when this axis (a unit vector) has a gap on it. */
  const overlapsAlong = (nx: number, nz: number) => {
    const middle = at.x * nx + at.z * nz, reach = Math.abs(c * nx - s * nz) * size.width + Math.abs(s * nx + c * nz) * size.length;
    let low = Infinity, high = -Infinity;
    if (points) for (const p of points) { const d = p.x * nx + p.z * nz; if (d < low) low = d; if (d > high) high = d; }
    else { const d = midX * nx + midZ * nz, half = halfX * Math.abs(nx) + halfZ * Math.abs(nz); low = d - half; high = d + half; }
    const back = middle + reach - low, on = high - (middle - reach);
    if (back <= 0 || on <= 0) return false;
    if (back < depth) { depth = back; x = -nx; z = -nz; }
    if (on < depth) { depth = on; x = nx; z = nz; }
    return true;
  };
  if (points) {
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i + 1) % points.length], nx = a.z - b.z, nz = b.x - a.x, norm = Math.hypot(nx, nz);
      if (norm > 1e-9 && !overlapsAlong(nx / norm, nz / norm)) return null;
    }
  } else if (!overlapsAlong(1, 0) || !overlapsAlong(0, 1)) return null;
  return overlapsAlong(c, -s) && overlapsAlong(s, c) ? { x, z, depth } : null;
}
export const hullOverlaps = (o: Obstacle, at: HullPlace, size: HullSize) => hullContact(o, at, size) !== null;

/** How near a body's middle comes to a hull before it has been driven onto, and how far off its side it is put. */
const BODY_TOUCH = .3, BODY_ROOM = .39;
/** The places just clear of a hull for somebody it has driven onto, nearest side first, then the far side and the ends. Empty when they are clear already. */
export function besideHull(at: HullPlace, size: HullSize, body: Position2D): Position2D[] {
  const c = Math.cos(at.yaw), s = Math.sin(at.yaw), dx = body.x - at.x, dz = body.z - at.z;
  const side = c * dx - s * dz, along = s * dx + c * dz, room = BODY_ROOM * (Math.abs(c) + Math.abs(s));
  if (Math.abs(side) >= size.width + BODY_TOUCH || Math.abs(along) >= size.length + BODY_TOUCH) return [];
  const wide = size.width + room, long = size.length + room;
  const place = (right: number, back: number) => ({ x: at.x + c * right + s * back, z: at.z - s * right + c * back }), near = side < 0 ? -1 : 1, end = along < 0 ? -1 : 1;
  return [place(near * wide, along), place(-near * wide, along), place(side, end * long), place(side, -end * long)];
}
