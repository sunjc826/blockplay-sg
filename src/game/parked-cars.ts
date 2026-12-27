import type * as THREE from 'three';

/** A car standing where a district parked it, its bonnet toward `yaw`. The district keeps its footprint solid; the car itself is a live prop. */
export interface ParkedCar { x: number; y: number; z: number; yaw: number }
export const parkedCars = (scene: THREE.Scene): readonly ParkedCar[] => scene.userData.parkedCars ?? [];
/** Parks one lying along `along`, or at an angle of its own. Which end is the bonnet varies from car to car, as it does in a car park. */
export function parkCar(scene: THREE.Scene, x: number, z: number, along: 'x' | 'z' | number, y = 0) {
  const turned = Math.floor(Math.abs(x * 7.3 + z * 3.1)) % 3 === 0 ? Math.PI : 0;
  ((scene.userData.parkedCars ??= []) as ParkedCar[]).push({ x, y, z, yaw: (along === 'x' ? Math.PI / 2 : along === 'z' ? 0 : along) + turned });
}
/** Whether a standing vehicle of these sizes is a car, and not a van, a lorry or a bus. */
export const isCarSized = (w: number, d: number, h: number) => h <= 1.45 && Math.max(w, d) <= 4.8 && Math.min(w, d) >= 1.7;
