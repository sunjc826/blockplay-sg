import * as THREE from 'three';
import { CAR_WHEELS } from './vehicle-suspension';

/** One puff off a tyre, in the world. */
export interface WheelPuff { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; size: number; grow: number; colour: string; opacity: number; lift: number }

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
/** What a car drives on, as its tyres find it. */
export type TyreGround = 'earth' | 'grass' | 'hard';
/** How much of the ground comes loose under a tyre, and its colour. Hard ground gives none. */
const EARTH: Partial<Record<TyreGround, { much: number; colour: string }>> = { earth: { much: 1, colour: '#c9b18a' }, grass: { much: .6, colour: '#c4b896' } };
const tone = new THREE.Color(), hsl = { h: 0, s: 0, l: 0 };
/**
 * Reads the ground from the colour it is painted, vertex colours included: whole hillsides and parks are one white
 * material with their grass and paths in the vertices, and many lawns are a greyer green than a leaf.
 */
export function tyreGround(hit: Pick<THREE.Intersection, 'object' | 'face'> | null | undefined): TyreGround {
  if (!hit) return 'hard';
  const mesh = hit.object as THREE.Mesh, material = (Array.isArray(mesh.material) ? mesh.material[hit.face?.materialIndex ?? 0] : mesh.material) as (THREE.Material & { color?: THREE.Color }) | undefined;
  if (/\b(sand|sandy|soil|dirt|mud|gravel|earth)\b/i.test(`${material?.name ?? ''} ${mesh.name}`)) return 'earth';
  if (!material?.color?.isColor) return 'hard';
  tone.copy(material.color); const painted = material.vertexColors && hit.face ? mesh.geometry.getAttribute('color') : undefined;
  if (painted) tone.multiply(new THREE.Color(painted.getX(hit.face!.a), painted.getY(hit.face!.a), painted.getZ(hit.face!.a)));
  tone.getHSL(hsl, THREE.SRGBColorSpace);
  if (hsl.h >= .17 && hsl.h <= .45 && hsl.s >= .13) return 'grass';
  // Paving is as warm, but paler or greyer than bare earth.
  return hsl.h >= .04 && hsl.h < .17 && hsl.s >= .2 && hsl.l <= .6 ? 'earth' : 'hard';
}
const TYRE_SMOKE = '#b4b3af', SPRAY = '#c4cdd2';
/** The rear pair, by where they stand from the middle of the car. */
const REAR = CAR_WHEELS.filter(([, z]) => z > 0);

/**
 * What a moving car's back wheels throw up: dust off earth and grass, spray off anything wet, and smoke only where
 * tyres are dragged over a hard, dry road. `share` thins it with distance and for a player who asked for less.
 */
export function createWheelDust(random: () => number = Math.random) {
  let owed = 0;
  return {
    reset() { owed = 0; },
    step(v: { x: number; y: number; z: number; yaw: number; speed: number; lateralSpeed?: number }, ground: { surface: TyreGround; wet: number; slip: number }, dt: number, share = 1): WheelPuff[] {
      const side = v.lateralSpeed ?? 0, pace = Math.hypot(v.speed, side), earth = EARTH[ground.surface], wet = ground.wet > .15;
      const rolling = clamp((pace - 3) / 14, 0, 1);
      const kind = wet ? 'spray' : earth ? 'dust' : 'smoke';
      const rate = share * (wet ? rolling * 18 * clamp(ground.wet * 1.6, .4, 1) : earth ? earth.much * (rolling * 24 + ground.slip * 16) : ground.slip > .12 ? ground.slip * 22 : 0);
      if (!rate || pace < 1) { owed = 0; return []; }
      owed = Math.min(owed + rate * dt, 6);
      const puffs: WheelPuff[] = [], sin = Math.sin(v.yaw), cos = Math.cos(v.yaw), vx = -sin * v.speed + cos * side, vz = -cos * v.speed - sin * side;
      for (; owed >= 1; owed--) for (const [wx, wz] of REAR) {
        // Spread back over the ground covered since the last, so that a slow frame leaves no gaps.
        const back = random() * Math.min(dt, .1), x = wx + (random() - .5) * .3, some = () => (random() - .5) * 1.2;
        // Drawn along in the air behind the car, so that it hangs at the tail before it is left.
        const drag = kind === 'spray' ? .5 : .42;
        puffs.push({ x: v.x + cos * x + sin * (wz + .25) - vx * back, y: v.y - .13 + .16, z: v.z - sin * x + cos * (wz + .25) - vz * back,
          vx: vx * drag + some(), vz: vz * drag + some(), vy: kind === 'spray' ? 1.5 + random() : .4 + random() * .6 + (rolling + ground.slip) * .3,
          life: kind === 'spray' ? .5 : 1.1 + rolling * .7, size: kind === 'spray' ? .45 : .6 + random() * .3, grow: kind === 'spray' ? .4 : .45 + rolling * .3,
          colour: kind === 'dust' ? earth!.colour : kind === 'spray' ? SPRAY : TYRE_SMOKE, opacity: kind === 'dust' ? .34 + .24 * Math.max(rolling, ground.slip) : kind === 'spray' ? .34 : .24 + .3 * ground.slip, lift: kind === 'spray' ? -3 : kind === 'smoke' ? .5 : .12 });
      }
      return puffs;
    },
  };
}
