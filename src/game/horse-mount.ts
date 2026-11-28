export interface HorseLocation { zone: string; x: number; y: number; z: number; yaw: number; mounted: boolean }
export interface ArenaHorse { x: number; y: number; z: number; yaw: number; mounted: boolean; gallop: boolean }
export function validArenaHorse(value: unknown): value is ArenaHorse {
  if (!value || typeof value !== 'object') return false;
  const horse = value as Partial<ArenaHorse>;
  return [horse.x, horse.y, horse.z, horse.yaw].every(Number.isFinite) && typeof horse.mounted === 'boolean' && typeof horse.gallop === 'boolean';
}
export const RIDER_EYE = 2.55;
export const HORSE_RADIUS = .72;
export const HORSE_HEIGHT = 2.8;
export function horseGait(forward: number, side: number, sprint: boolean, aiming: boolean) {
  if (forward > .5 && sprint) return { name: 'Gallop', speed: 13 } as const;
  if (aiming || forward < .55 || Math.hypot(forward, side) < .7) return { name: 'Walk', speed: 2.6 } as const;
  return { name: 'Trot', speed: 6.4 } as const;
}
export function besideHorse(x: number, y: number, z: number, yaw: number,
  canStand: (x: number, y: number, z: number) => number | undefined) {
  for (const offset of [Math.PI / 2, -Math.PI / 2, Math.PI, 0, Math.PI / 4, -Math.PI / 4]) {
    const px = x - 1.55 * Math.sin(yaw + offset), pz = z - 1.55 * Math.cos(yaw + offset);
    const floor = canStand(px, y, pz);
    if (floor !== undefined && Math.abs(floor - y) < .45) return { x: px, y: floor, z: pz };
  }
}
