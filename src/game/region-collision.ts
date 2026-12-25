/** Shared axis-aligned collision core. Every region supplies only its bounds. */
export interface Obstacle { minX: number; maxX: number; minZ: number; maxZ: number; maxY?: number; minY?: number; footprint?: readonly Position2D[]; water?: boolean; /** Explicit solid prop top; decorative roofs and water never supply footing. */ supportsTop?: boolean }
export interface Position2D { x: number; z: number }
/** Where a road runs on over the edge into the next district: which side, where along it and how far to each side. */
export interface WayOut { axis: 'x' | 'z'; direction: 1 | -1; at: number; halfWidth: number }
/**
 * A built space under the ground, as an underground station is. `groundHeight` goes on answering for the street above, so
 * cars, aircraft, grass and everything else outdoors know nothing of it; whoever is down there asks `groundUnder`.
 * Plain data only: the bots' baked routes are keyed by it.
 */
export interface Cellar {
  minX: number; maxX: number; minZ: number; maxZ: number;
  /** Its lowest floor. Every floor above that is a walk surface. */
  floor: number;
  /** Feet below this are inside it. */
  ceiling: number;
  /** Where the ground above is open, so that a body at any height is over the cellar's floor: a stair well, a light well. */
  openings: readonly { minX: number; maxX: number; minZ: number; maxZ: number }[];
}
export interface RegionBounds { minX: number; maxX: number; minZ: number; maxZ: number; groundHeight?: (x: number, z: number) => number; ways?: readonly WayOut[]; cellars?: readonly Cellar[] }

const inRect = (r: { minX: number; maxX: number; minZ: number; maxZ: number }, x: number, z: number) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ;
/** The floor of the cellar a body with its feet at this height is in, or over the opening of; null outside one. */
export function cellarFloor(bounds: Pick<RegionBounds, 'cellars'>, x: number, z: number, feet: number): number | null {
  if (bounds.cellars) for (const c of bounds.cellars) if (inRect(c, x, z) && (feet < c.ceiling || c.openings.some(o => inRect(o, x, z)))) return c.floor;
  return null;
}
/** The ground under a body: the street's, or a cellar's floor for one that is down there. */
export const groundUnder = (bounds: Pick<RegionBounds, 'cellars' | 'groundHeight'>, x: number, z: number, feet: number) => cellarFloor(bounds, x, z, feet) ?? bounds.groundHeight?.(x, z) ?? 0;
/** The lowest anybody can stand in a place that has cellars; 0 in one that has none. */
export const deepestFloor = (bounds?: Pick<RegionBounds, 'cellars'>) => Math.min(0, ...(bounds?.cellars ?? []).map(c => c.floor));

/** Convex authored footprints retain a bounding box for the spatial index. */
export function insideFootprint(points: readonly Position2D[], x: number, z: number) {
  let positive = false, negative = false;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    const cross = (b.x-a.x)*(z-a.z)-(b.z-a.z)*(x-a.x);
    positive ||= cross > 1e-5; negative ||= cross < -1e-5;
  }
  return !(positive && negative);
}

/** Separating axes against the same square body envelope used by legacy boxes. */
export function overlapsObstacle(o: Obstacle, x: number, z: number, radius: number, epsilon = 0) {
  return overlapsObstacleRect(o,x,z,radius,radius,epsilon);
}

/** Also accepts the unequal half-extents of a vehicle's existing body envelope. */
export function overlapsObstacleRect(o: Obstacle, x: number, z: number, halfX: number, halfZ: number, epsilon = 0) {
  if (x+halfX <= o.minX+epsilon || x-halfX >= o.maxX-epsilon || z+halfZ <= o.minZ+epsilon || z-halfZ >= o.maxZ-epsilon) return false;
  if (!o.footprint) return true;
  for (let i = 0; i < o.footprint.length; i++) {
    const a = o.footprint[i], b = o.footprint[(i+1)%o.footprint.length];
    const nx = a.z-b.z, nz = b.x-a.x, norm = Math.hypot(nx,nz);
    let low = Infinity, high = -Infinity;
    for (const p of o.footprint) {
      const projection = p.x*nx+p.z*nz;
      low = Math.min(low, projection); high = Math.max(high, projection);
    }
    const center = x*nx+z*nz, extent = halfX*Math.abs(nx)+halfZ*Math.abs(nz);
    if (center+extent <= low+epsilon*norm || center-extent >= high-epsilon*norm) return false;
  }
  return true;
}

/** Clip a ray to the vertical sides of a convex footprint, in either winding. */
export function footprintRayInterval(points: readonly Position2D[], origin: Position2D, direction: Position2D, near = 0, far = Infinity): [number, number] {
  let area = 0;
  for (let i=0;i<points.length;i++) {
    const a=points[i],b=points[(i+1)%points.length];
    area += a.x*b.z-b.x*a.z;
  }
  const sign=Math.sign(area);
  for (let i=0;i<points.length;i++) {
    const a=points[i],b=points[(i+1)%points.length],dx=b.x-a.x,dz=b.z-a.z;
    const offset=sign*(dx*(origin.z-a.z)-dz*(origin.x-a.x));
    const rate=sign*(dx*direction.z-dz*direction.x);
    if (Math.abs(rate)<1e-8) { if (offset<0) return [Infinity,-Infinity]; }
    else if (rate>0) near=Math.max(near,-offset/rate);
    else far=Math.min(far,-offset/rate);
    if (far<near) break;
  }
  return [near,far];
}

export function withinBounds(bounds: RegionBounds, x: number, z: number, radius: number) {
  return x - radius >= bounds.minX && x + radius <= bounds.maxX && z - radius >= bounds.minZ && z + radius <= bounds.maxZ;
}

/** Bounds and obstacles only; walkable ground height stays the engine's concern. */
export function createRegionMovement(bounds: RegionBounds) {
  const canOccupy = (x: number, z: number, radius: number, obstacles: readonly Obstacle[]) => {
    if (!withinBounds(bounds, x, z, radius)) return false;
    // Boxes reject inline: this runs for every obstacle on every step, and the call costs more than the test.
    return !obstacles.some(o => x + radius > o.minX && x - radius < o.maxX && z + radius > o.minZ && z - radius < o.maxZ && (!o.footprint || overlapsObstacle(o, x, z, radius)));
  };
  /** Small steps prevent tunnelling; separate axes let the player slide along walls. */
  const move = (position: Position2D, dx: number, dz: number, radius: number, obstacles: readonly Obstacle[]) => {
    let { x, z } = position;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.4));
    for (let i = 0; i < steps; i++) {
      if (canOccupy(x + dx / steps, z, radius, obstacles)) x += dx / steps;
      if (canOccupy(x, z + dz / steps, radius, obstacles)) z += dz / steps;
    }
    return { x, z };
  };
  return { bounds, canOccupy, move };
}
export type RegionMovement = ReturnType<typeof createRegionMovement>;
