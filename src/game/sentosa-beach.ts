import * as THREE from 'three';
import type { SceneKit } from './scene-kit';
import { createWaterMaterial } from './water';
import { createWaterDepthMap } from './water-shore';
import type { PlanPoint } from './level-plan';
import { SENTOSA_MARINA, SENTOSA_SOUTH_SHORE } from './sentosa-layout';
import { SENTOSA_BEACH, sentosaBeachHeight } from './sentosa-ground';
export { SENTOSA_BEACH, sentosaBeachHeight } from './sentosa-ground';

/** The sea off Sentosa's beaches: one sheet that laps the sand and fills the marina, and one that carries it on past
 * the fog. The sand under it is in sentosa-ground.ts, which keeps the two landing lanes as deeper channels. */
export function buildSentosaSea(kit: SceneKit) {
  const M = SENTOSA_MARINA, water = createWaterMaterial({ deep: '#1c6677', shallow: '#68bdb6', sky: '#cfe1e7', horizon: '#8db6c1', sun: new THREE.Vector3(110, 215, 150), clarity: .28, choppiness: .38 });
  const sheet = (outline: readonly PlanPoint[], name: string) => {
    const shape = new THREE.Shape(); outline.forEach(([x, z], i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)); shape.closePath();
    const mesh = new THREE.Mesh(kit.geo(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2)), water);
    mesh.name = name; mesh.position.y = SENTOSA_BEACH.surface; mesh.renderOrder = 1; mesh.userData.fpsWater = true; mesh.receiveShadow = true; kit.scene.add(mesh);
    return mesh;
  };
  // The sheet runs a little way in under the sand, which stands over it; in the marina it stops inside the quay walls.
  const line = SENTOSA_SOUTH_SHORE, at = (i: number) => line[Math.max(0, Math.min(line.length - 1, i))];
  const inland = line.map(([x, z], i) => { const [ax, az] = at(i - 1), [bx, bz] = at(i + 1), l = Math.hypot(bx - ax, bz - az) || 1; return [x + (bz - az) / l * 1.6, z - (bx - ax) / l * 1.6] as const; }).filter(([x]) => x > -300 && x < M.minX - 2);
  const first = inland[0];
  const sea = sheet([[-300, first[1]], ...inland, [M.minX - .1, 206.4], [M.minX - .1, M.minZ - .1], [M.maxX + .1, M.minZ - .1], [M.maxX + .1, 206.4], [262, 208.4], [300, 204], [300, 350], [-300, 350]], 'sentosa-beach-water');
  sea.userData.rainContact = 'water'; sea.userData.waterFloor = sentosaBeachHeight;
  const depthBounds = new THREE.Vector4(SENTOSA_BEACH.minX, SENTOSA_BEACH.minZ, SENTOSA_BEACH.maxX, SENTOSA_BEACH.maxZ);
  const depthMap = createWaterDepthMap(depthBounds, SENTOSA_BEACH.surface, sentosaBeachHeight);
  water.uniforms.uWaterDepthMap.value = depthMap; water.uniforms.uWaterDepthReady.value = 1; water.uniforms.uWaterDepthBounds.value.copy(depthBounds);
  // On past the landing approaches into the fog, so that no edge of the sea shows from the beach.
  sheet([[-300, first[1]], [-300, 350], [300, 350], [300, 204], [330, 204], [1500, 650], [1500, 1600], [-1500, 1600], [-1500, 650], [-330, 172]], 'sentosa-offshore-water');
  kit.scene.userData.primaryWater = sea.name;
  return { water, sea, dispose() { depthMap.dispose(); water.dispose(); } };
}
