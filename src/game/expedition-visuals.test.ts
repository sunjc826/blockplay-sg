import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createExpeditionMarkers } from './expedition-visuals';

describe('expedition markers', () => {
  it('sets down stand-ins for what the fallen leave, and takes them all away again', () => {
    const scene = new THREE.Scene(), markers = createExpeditionMarkers(scene, null, []);
    const before = markers.root.children.length;
    const remove = markers.standInDrops({ x: 4, y: 2, z: -6 });
    const laid = markers.root.children.slice(before);
    // Enemy issue is what drops: each platform is there, lying at the point asked for.
    for (const platform of ['xm8-inspired', 'g36-inspired']) expect(laid.some(group => group.getObjectByName(platform))).toBe(true);
    expect(laid.every(group => group.position.x === 4 && group.position.z === -6)).toBe(true);
    remove();
    expect(markers.root.children.length).toBe(before);
    markers.dispose();
  });
});
