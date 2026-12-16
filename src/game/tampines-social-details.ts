import type { SceneKit } from './scene-kit';
import { tampinesGroundHeight } from './tampines-ground';

/** Contemporary Hub waiting/study furniture, unlike older tiled estate sets. */
export function addTampinesSocialDetails(kit: SceneKit) {
  const orange = kit.mat('#bc693c', .58), metal = kit.mat('#8c989a', .4, .35), timber = kit.mat('#997555');
  const traversal = kit.scene.userData.traversalObstacles ??= [];
  const piece = (x: number, y: number, z: number, width: number, height: number, depth: number, material = metal) => {
    kit.box(x, y, z, width, height, depth, material);
    const bounds = { minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2, minY: y - height / 2, maxY: y + height / 2 };
    kit.obstacles.push(bounds); traversal.push(bounds);
  };
  for (const x of [32, 78]) {
    const z = 1, base = tampinesGroundHeight(x, z);
    piece(x, base + .32, z, 2.9, .1, .16);
    for (const dx of [-1.05, 1.05]) piece(x + dx, base + .16, z, .12, .32, .52);
    for (const dx of [-.88, 0, .88]) {
      piece(x + dx, base + .49, z, .75, .12, .6, orange);
      piece(x + dx, base + .83, z - .25, .75, .58, .1, orange);
    }
  }
  // Study/conversation pockets sit under the concourses, not in the portal.
  for (const [x, z] of [[15, -43], [95, -30]]) {
    const base = tampinesGroundHeight(x, z);
    piece(x, base + .8, z, 2.8, .12, 1.1, timber);
    for (const dx of [-1.05, 1.05]) piece(x + dx, base + .37, z, .12, .74, .75);
    for (const side of [-1, 1]) {
      piece(x, base + .48, z + side * 1.1, 2.6, .12, .45, timber);
      for (const dx of [-.95, .95]) piece(x + dx, base + .21, z + side * 1.1, .12, .42, .36);
    }
  }
  kit.scene.userData.socialGroundDesign = { type: 'hub-waiting-and-study-pockets', waitingBenches: 2, studyTables: 2, gameBoards: 0,
    sources: ['docs/TOA-PAYOH-TAMPINES-GROUND-DESIGN.md'], surveyed: false };
}
