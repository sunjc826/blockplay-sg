/** Shared authored coordinates: model sights and the eye position must agree. `muzzle` is where the barrel ends. */
export const MACHINE_GUN_LAYOUT = {
  'mag-inspired': { axisY: .22, sightHeight: .280, aimDepth: -.50, muzzle: -.815, rearZ: .168, frontZ: -.693 },
  'cis50-inspired': { axisY: .25, sightHeight: .370, aimDepth: -.60, muzzle: -1.365, rearZ: .190, frontZ: -.744 },
} as const;
export type MachineGunId = keyof typeof MACHINE_GUN_LAYOUT;
