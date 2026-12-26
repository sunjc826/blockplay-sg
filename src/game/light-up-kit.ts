import * as THREE from 'three';
import { lightPoints, type ChristmasLights, type Glow } from './christmas-lights';
import type { KerbedStreets } from './kerbed-streets';
import type { Silks } from './lunar-pieces';
import { insideFootprint, type Obstacle } from './region-collision';
import type { StreetLamp } from './world-night-lights';

/** Where a copy of a piece stands: `tall` stretches it upwards only. */
export type Spot = { x: number; y: number; z: number; yaw: number; size?: number; tall?: number };
/**
 * What a district's Lunar New Year and Hari Raya are put up with: copies of a piece, warm pools for the night's light map, and the middle of a
 * street every so many metres. Nothing it stands up has a collider or stops a shot.
 */
export function createLightUpKit(name: string, scene: THREE.Scene, ground: (x: number, z: number) => number, obstacles: readonly Obstacle[]) {
  const root = new THREE.Group(); root.name = name;
  const owned: { dispose(): void }[] = [], glows: Glow[] = [], lamps: StreetLamp[] = [], silk = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), shell: THREE.MeshBasicMaterial[] = [silk]; owned.push(silk);
  const matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), scale = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  let triangles = 0;
  const streets = scene.userData.kerbedStreets as KerbedStreets | undefined;
  return {
    root, glows,
    pool(x: number, z: number, height: number, reach: number, power: number) { lamps.push({ x, z, y: ground(x, z), dx: 0, dz: 0, height, reach, power }); },
    on: (x: number, z: number, yaw = 0, size = 1): Spot => ({ x, y: ground(x, z), z, yaw, size }),
    /** Anything else that is put up: lit by `paint` as the silk is, and thrown away with it. */
    keep(count: number, paint: readonly THREE.MeshBasicMaterial[], ...things: { dispose(): void }[]) { triangles += count; shell.push(...paint); owned.push(...paint, ...things); },
    /** Stands copies of a piece about, and its glows with each; `tints` colour the copies in turn. */
    stand(made: Silks, spots: readonly Spot[], label: string, tints?: readonly string[]) {
      if (!spots.length) return;
      const geometry = made.geometry(), mesh = new THREE.InstancedMesh(geometry, silk, spots.length), tint = new THREE.Color(); mesh.name = label; owned.push(geometry, mesh);
      spots.forEach((s, i) => {
        const size = s.size ?? 1; matrix.compose(v.set(s.x, s.y, s.z), turn.setFromAxisAngle(up, s.yaw), scale.set(size, size * (s.tall ?? 1), size)); mesh.setMatrixAt(i, matrix); if (tints) mesh.setColorAt(i, tint.set(tints[i % tints.length]));
        for (const g of made.glows) { v.set(g.x, g.y, g.z).applyMatrix4(matrix); glows.push({ x: v.x, y: v.y, z: v.z, size: g.size * size, color: tints ? tints[i % tints.length] : g.color }); }
      });
      mesh.computeBoundingSphere(); root.add(mesh); triangles += geometry.getAttribute('position').count / 3 * spots.length;
    },
    /** Neither on a road or a crossing, nor against anything solid. */
    clear: (x: number, z: number, room = .35) => (!streets || streets.height(x, z) > -.01 && !streets.crossingAt(x, z, .3))
      && !obstacles.some(o => x + room > o.minX && x - room < o.maxX && z + room > o.minZ && z - room < o.maxZ && (o.maxY ?? 99) > ground(x, z) + .5 && (o.minY ?? -99) < ground(x, z) + 7 && (!o.footprint || insideFootprint(o.footprint, x, z))),
    /** Every so many metres along a named street: its middle there, half its width, and the turn that lies a thing across it. */
    along(id: string, from: number, to: number, every: number) {
      const street = streets?.streets.find(s => s.id === id), out: { x: number; z: number; yaw: number; half: number }[] = []; if (!street) return out;
      let gone = 0, next = from;
      for (let i = 1; i < street.line.length; i++) {
        const [ax, az] = street.line[i - 1], [bx, bz] = street.line[i], length = Math.hypot(bx - ax, bz - az);
        for (; next <= Math.min(gone + length, to); next += every) { const f = (next - gone) / (length || 1); out.push({ x: ax + (bx - ax) * f, z: az + (bz - az) * f, yaw: Math.atan2(bx - ax, bz - az), half: street.width / 2 }); }
        gone += length;
      }
      return out;
    },
    finish(strings: number): ChristmasLights {
      const shine = lightPoints(glows); owned.push(shine); root.add(shine.lights); root.traverse(object => { object.raycast = () => {}; object.userData.fpsEffect = true; });
      return {
        root, lamps, counts: { strings, lights: glows.length, triangles },
        update(time, night, reduced, fog) { for (const paint of shell) paint.color.setScalar(.8 + .75 * night); shine.update(time, night * .62, reduced, fog); },
        dispose() { root.removeFromParent(); owned.forEach(o => o.dispose()); },
      };
    },
  };
}
