/**
 * Answers a production build has worked out about a finished district, kept until that district is built: how much sky each
 * place in it sees (night-exposure.ts), and which surface is cut where two lie in one plane (surface-ownership.ts). Each
 * carries the marks of the scene it was worked out for. A scene with other marks, such as a match with cover of its own,
 * has its own worked out as if nothing were stored.
 */
import type * as THREE from 'three';

/** `field` is the exposure field's four channels, the daytime one among them (night-exposure.ts). */
export interface StoredShade { marks: number[]; width: number; depth: number; field: Uint8Array }
/** One face of a mesh and what is left of it: triangle, axis (1 to 3, negative where it faces down it), height, pieces. */
export type StoredCut = [triangle: number, facing: number, height: number, pieces: number[][][]];
/** Meshes by their place among those `mapSurfaceFaces` reads; `instance` is -1 for a mesh without any. */
export interface StoredCuts { marks: number[]; parts: [mesh: number, instance: number, cuts: StoredCut[]][] }
export interface Answers { shade?: StoredShade; cuts?: StoredCuts }

const kept = new Map<string, Answers>(), told = new Set<string>();
/** Says once that something of a district is worked out in the player's browser after all. */
export function tellBuilt(id: string, what: string, why: string, error?: unknown) {
  const key = `${id}:${what}`; if (told.has(key)) return; told.add(key);
  console.warn(`[baked map] ${id}: ${what} is being built from code instead, which takes longer. ${why}`, ...(error === undefined ? [] : [error]));
}
export function keepAnswers(id: string, answers: Answers) { kept.set(id, { ...kept.get(id), ...answers }); }
/** Everything kept for a district, and forgets it: for the build, and for tests. */
export function takeAnswers(id: string): Answers { const answers = kept.get(id) ?? {}; kept.delete(id); return answers; }

/** The stored answer for a scene, or nothing where there is none or it is another scene's. */
export function answerFor<K extends keyof Answers>(id: string | undefined, kind: K, marks: readonly number[], what: string): Answers[K] {
  const answer = id === undefined ? undefined : kept.get(id)?.[kind]; if (!answer) return undefined;
  if (sameMarks(answer.marks, marks)) return answer;
  tellBuilt(id!, what, 'This version of the map is not quite the one that was baked: some matches add or leave out walls.');
  return undefined;
}

/** Sums that tell one scene from another while a last digit that differs between machines does not: smooth in every
 * number, so a wall that is elsewhere shows and a rounding does not. Leaves are only counted: which way a clump is turned
 * comes from the last digits of a sine, and browsers do not agree on those. */
export function createMarks() {
  const sums = [0, 0, 0, 0, 0]; let count = 0;
  return {
    add(...numbers: number[]) { count++; for (let k = 1; k < sums.length; k++) { let phase = k; for (let i = 0; i < numbers.length; i++) phase += numbers[i] * RATES[(i * 7 + k * 3) % RATES.length]; sums[k] += Math.sin(phase); } },
    count(more = 1) { count += more; },
    get marks() { return [count, ...sums.slice(1).map(sum => Math.round(sum * 1e4) / 1e4)]; },
  };
}
const RATES = [.731, 1.127, .893, 1.319, .617, 1.043, .787, 1.213, .673, .971, 1.181];
const NEAR = .25;
const sameMarks = (a: readonly number[], b: readonly number[]) => a.length === b.length && a[0] === b[0] && a.every((n, i) => Math.abs(n - b[i]) < NEAR);

/** A district's own name, on its scene, for whatever looks up its answers there. */
export const markDistrict = (scene: THREE.Scene, id: string) => { scene.userData.bakedDistrict = id; };
export const districtOf = (scene: THREE.Object3D) => scene.userData.bakedDistrict as string | undefined;
