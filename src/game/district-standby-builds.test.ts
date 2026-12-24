import * as THREE from 'three';
import { expect, it, vi } from 'vitest';

/** Everything in a district's scene, as counts: what a build left out would show here. */
function tally(scene: THREE.Scene) {
  let meshes = 0, vertices = 0, instances = 0;
  scene.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    meshes++; vertices += object.geometry.getAttribute('position')?.count ?? 0;
    if (object instanceof THREE.InstancedMesh) instances += object.count;
  });
  return { meshes, vertices, instances };
}

it('builds a district whole after an earlier build of it was given up at any stage', async () => {
  const fresh = async () => { vi.resetModules(); return (await import('./regions')).getRegion('toa-payoh'); };
  let steps = 0; const words: string[] = [], whole = (await fresh()).steps();
  let at = whole.next(); for (; !at.done; at = whole.next()) { steps++; words.push(at.value || ''); }
  const expected = tally((at.value as { scene: THREE.Scene }).scene);
  // Remembered ground is where one build can reach the next, so stop as each piece of it begins and ends too.
  const stops = new Set([.2, .8].map(share => Math.floor(steps * share)));
  const kept = /hedge|footways|pavers|kerbs|road paint/;
  words.forEach((word, i) => { if (word !== words[i - 1] && (kept.test(word) || kept.test(words[i - 1] ?? ''))) stops.add(i + 1); });
  for (const stop of [...stops].slice(0, 8)) {
    const region = await fresh(), given = region.steps();
    for (let i = 0; i < stop; i++) given.next();
    given.return(undefined as never);
    expect(tally(region.build().scene), `given up after ${stop} of ${steps} steps`).toEqual(expected);
  }
}, 240_000);
