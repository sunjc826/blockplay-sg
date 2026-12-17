import * as THREE from 'three';

/**
 * The carried gun giving way to a wall.
 *
 * The gun is drawn over the finished picture, so with the player's nose to a
 * wall it used to stick straight through it in the mind's eye: held out at
 * arm's length where there is no arm's length. A few times a second this
 * measures how far ahead of the eye the first solid thing is, and as that
 * comes inside the gun's own length the gun is drawn back to the chest and
 * canted muzzle-up across the body, the way somebody stands at a door.
 *
 * It is a picture only. Shots leave as they always did, and a shot puts the
 * gun straight back out in front for a moment, so the muzzle is where the
 * round visibly came from.
 */
export const WALL_PRESS = {
  /** Seconds between rays. */
  interval: 1 / 30,
  /** Metres ahead of the eye a wall starts to push the gun in, and where it has pushed it all the way. */
  reach: 1.05, full: .5,
  /** Metres from the eye the ray starts, clear of the player's own figure. */
  near: .25,
  /** Seconds for the gun to follow most of a change. */
  ease: .11,
  /** Seconds after a shot the gun stays out in front whatever is ahead of it. */
  fireHold: .5,
  /** At full press: metres back towards the chest, across to the middle and down, and radians of muzzle up, swung left and rolled. */
  back: .17, across: .07, down: .05, pitch: .5, yaw: .42, roll: -.34,
} as const;

/** What a ray may strike: `refresh` brings it up to date, `query` lists the objects near one ray. */
export interface WallSource { refresh(): void; query(ray: THREE.Raycaster): THREE.Object3D[] }
const shown = (object: THREE.Object3D) => { for (let node: THREE.Object3D | null = object; node; node = node.parent) if (!node.visible) return false; return true; };

/** How far a wall `distance` metres ahead has pushed the gun in: 0 clear of it, 1 hard against it. */
export function wallPressAt(distance: number) {
  const t = Math.max(0, Math.min(1, (WALL_PRESS.reach - distance) / (WALL_PRESS.reach - WALL_PRESS.full)));
  return t * t * (3 - 2 * t);
}

export function createViewmodelWallPress(source: WallSource) {
  const ray = new THREE.Raycaster(), hits: THREE.Intersection[] = [];
  let press = 0, target = 0, wait = 0, hold = 0;
  return {
    /** 0 with the gun out in front, 1 drawn right in, eased between. */
    get press() { return press; },
    /**
     * Call once a frame with the world's matrices current. `fired` is whether a round left since the last call;
     * `allow` is whether the gun is free to be drawn in (not aimed, reloading or rested on something). Returns `press`.
     */
    update(dt: number, eye: THREE.Vector3, forward: THREE.Vector3, fired: boolean, allow = 1) {
      hold = fired ? WALL_PRESS.fireHold : Math.max(0, hold - dt);
      // A shot points the gun forward at once, not over the next few frames.
      if (fired) return press = 0;
      if ((wait -= dt) <= 0) {
        wait = WALL_PRESS.interval;
        source.refresh();
        ray.ray.origin.copy(eye); ray.ray.direction.copy(forward).normalize();
        ray.near = WALL_PRESS.near; ray.far = WALL_PRESS.reach;
        hits.length = 0; ray.intersectObjects(source.query(ray), false, hits);
        const hit = hits.find(found => shown(found.object));
        target = hit ? wallPressAt(hit.distance) : 0;
      }
      const want = hold > 0 ? 0 : target * Math.max(0, Math.min(1, allow));
      return press += (want - press) * (1 - Math.exp(-Math.max(0, dt) / WALL_PRESS.ease));
    },
  };
}
