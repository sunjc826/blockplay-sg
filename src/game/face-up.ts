import type * as THREE from 'three';

/**
 * Turns every triangle of a slope to the sky and works out its normals. A bank is a strip between two rings, and which way
 * the strip faces depends on which way round its outline was drawn: one that faces down is drawn all the same when both
 * sides are, but is lit as the underside of something, in shade at noon.
 */
export function faceUp(geometry: THREE.BufferGeometry) {
  const at = geometry.getAttribute('position'), index = geometry.index!;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    const up = (at.getZ(b) - at.getZ(a)) * (at.getX(c) - at.getX(a)) - (at.getX(b) - at.getX(a)) * (at.getZ(c) - at.getZ(a));
    if (up < 0) { index.setX(i + 1, c); index.setX(i + 2, b); }
  }
  geometry.computeVertexNormals();
}
