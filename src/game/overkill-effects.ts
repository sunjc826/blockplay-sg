/**
 * What is left of a figure killed by far more than it took (overkill.ts):
 * blown apart into its own blocks, or vaporised into a flash, a scatter of
 * small cubes and the hat coming down last.
 *
 * For show only. Pieces fall, bounce and shrink away; nothing collides with
 * them and no shot stops on one.
 */
import * as THREE from 'three';
import type { CharacterLook } from './character-rig';

type Tier = 'apart' | 'vaporised';
interface Piece { mesh: THREE.Mesh; velocity: THREE.Vector3; spin: THREE.Vector3; age: number; life: number; size: THREE.Vector3; rests: boolean }
interface Flash { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial; age: number }

const GRAVITY = 17, PIECE_SECONDS = 4.2, FADE_SECONDS = .6, FLASH_SECONDS = .28, MAX_PIECES = 160;
const noRaycast = () => {};
/** A body as blocks: [part, width, height, depth, x, y, z] in metres from the feet, facing -z. */
const BLOCKS: readonly (readonly [part: 'head' | 'hat' | 'torso' | 'arm' | 'leg' | 'pack', ...number[]])[] = [
  ['hat', .3, .14, .3, 0, 1.74, 0], ['head', .24, .26, .24, 0, 1.56, 0], ['torso', .44, .32, .24, 0, 1.26, 0], ['torso', .4, .28, .22, 0, .98, 0],
  ['arm', .12, .34, .12, -.29, 1.24, 0], ['arm', .12, .34, .12, .29, 1.24, 0], ['arm', .11, .3, .11, -.29, .94, 0], ['arm', .11, .3, .11, .29, .94, 0],
  ['leg', .16, .42, .16, -.11, .63, 0], ['leg', .16, .42, .16, .11, .63, 0], ['leg', .14, .42, .14, -.11, .21, 0], ['leg', .14, .42, .14, .11, .21, 0],
  ['pack', .3, .34, .14, 0, 1.16, .19],
];

export function createOverkillEffects(scene: THREE.Scene, options: { ground: (x: number, z: number, y: number) => number }) {
  const box = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.SphereGeometry(1, 12, 8);
  const materials = new Map<string, THREE.MeshLambertMaterial>(), pieces: Piece[] = [], flashes: Flash[] = [];
  const material = (color: string) => {
    let found = materials.get(color);
    if (!found) { found = new THREE.MeshLambertMaterial({ color }); materials.set(color, found); }
    return found;
  };
  // A stream of its own, so what a body does never depends on what else drew a number this frame.
  let seed = 9871;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const spread = (amount: number) => (random() * 2 - 1) * amount;
  const colors = (look: CharacterLook) => ({
    head: look.skin, hat: look.headwear && look.headwear !== 'none' ? look.headwearColor ?? look.top : look.hair, torso: look.vest ?? look.top,
    arm: look.top, leg: look.bottom, pack: look.backpack ?? look.vest ?? look.top,
  });
  function add(color: string, size: THREE.Vector3, at: THREE.Vector3, velocity: THREE.Vector3, life: number, yaw: number) {
    if (pieces.length >= MAX_PIECES) remove(0);
    const mesh = new THREE.Mesh(box, material(color));
    mesh.scale.copy(size); mesh.position.copy(at); mesh.rotation.y = yaw; mesh.castShadow = true; mesh.raycast = noRaycast; mesh.userData.fpsEffect = true;
    scene.add(mesh);
    pieces.push({ mesh, velocity, spin: new THREE.Vector3(spread(9), spread(9), spread(9)), age: 0, life, size: size.clone(), rests: false });
  }
  function remove(index: number) { scene.remove(pieces[index].mesh); pieces.splice(index, 1); }

  /** Breaks a figure standing with its feet at `feet`, thrown outwards and away from `from`. */
  function burst(tier: Tier, feet: THREE.Vector3, yaw: number, look: CharacterLook, from?: { x: number; z: number }) {
    const paint = colors(look), cos = Math.cos(yaw), sin = Math.sin(yaw);
    const push = new THREE.Vector3(from ? feet.x - from.x : 0, 0, from ? feet.z - from.z : 0);
    if (push.lengthSq() > .01) push.normalize().multiplyScalar(tier === 'apart' ? 2.6 : 1.2); else push.set(0, 0, 0);
    const place = (x: number, y: number, z: number) => new THREE.Vector3(feet.x + x * cos + z * sin, feet.y + y, feet.z - x * sin + z * cos);
    if (tier === 'apart') {
      for (const [part, w, h, d, x, y, z] of BLOCKS) {
        if (part === 'pack' && !look.backpack) continue;
        const at = place(x, y, z), out = new THREE.Vector3(at.x - feet.x, 0, at.z - feet.z);
        if (out.lengthSq() > 1e-4) out.normalize();
        add(paint[part], new THREE.Vector3(w, h, d), at, new THREE.Vector3(out.x * 2.2 + spread(1.6), 2.6 + y * 2.2 + random() * 1.8, out.z * 2.2 + spread(1.6)).add(push), PIECE_SECONDS + random(), yaw);
      }
      return;
    }
    const flashMaterial = new THREE.MeshBasicMaterial({ color: '#fff1c4', transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    const flash = new THREE.Mesh(ball, flashMaterial);
    flash.position.set(feet.x, feet.y + 1, feet.z); flash.scale.setScalar(.3); flash.raycast = noRaycast; flash.userData.fpsEffect = true; scene.add(flash);
    flashes.push({ mesh: flash, material: flashMaterial, age: 0 });
    const shades = [paint.torso, paint.leg, paint.arm, paint.head, '#2b2b2b'];
    for (let index = 0; index < 34; index++) {
      const angle = random() * Math.PI * 2, speed = 2.5 + random() * 5.5, size = .05 + random() * .07;
      add(shades[index % shades.length], new THREE.Vector3(size, size, size), place(spread(.2), .3 + random() * 1.4, spread(.12)),
        new THREE.Vector3(Math.sin(angle) * speed, 2 + random() * 6.5, Math.cos(angle) * speed).add(push), 1.6 + random() * 1.4, yaw);
    }
    // Whatever they wore on their head is all that comes down in one piece.
    add(paint.hat, new THREE.Vector3(.3, .14, .3), place(0, 1.74, 0), new THREE.Vector3(spread(.7), 6.2, spread(.7)).add(push), PIECE_SECONDS + 1.2, yaw);
  }

  function update(dt: number) {
    if (!(dt > 0)) return;
    for (let index = flashes.length - 1; index >= 0; index--) {
      const flash = flashes[index]; flash.age += dt;
      const share = flash.age / FLASH_SECONDS;
      if (share >= 1) { scene.remove(flash.mesh); flash.material.dispose(); flashes.splice(index, 1); continue; }
      flash.mesh.scale.setScalar(.3 + share * 2.3); flash.material.opacity = .9 * (1 - share) * (1 - share);
    }
    for (let index = pieces.length - 1; index >= 0; index--) {
      const piece = pieces[index], { mesh, velocity } = piece; piece.age += dt;
      if (piece.age >= piece.life) { remove(index); continue; }
      const left = piece.life - piece.age;
      if (left < FADE_SECONDS) mesh.scale.copy(piece.size).multiplyScalar(left / FADE_SECONDS);
      if (piece.rests) continue;
      velocity.y -= GRAVITY * dt;
      mesh.position.addScaledVector(velocity, dt);
      mesh.rotation.x += piece.spin.x * dt; mesh.rotation.y += piece.spin.y * dt; mesh.rotation.z += piece.spin.z * dt;
      const half = Math.min(piece.size.x, piece.size.y, piece.size.z) / 2, floor = options.ground(mesh.position.x, mesh.position.z, mesh.position.y + .6) + half;
      if (mesh.position.y > floor || velocity.y > 0) continue;
      mesh.position.y = floor;
      if (velocity.y > -1.6) {
        // Slow enough to stay down: lie flat on the nearest face.
        piece.rests = true; mesh.rotation.x = Math.round(mesh.rotation.x / (Math.PI / 2)) * (Math.PI / 2); mesh.rotation.z = Math.round(mesh.rotation.z / (Math.PI / 2)) * (Math.PI / 2);
        continue;
      }
      velocity.y *= -.34; velocity.x *= .6; velocity.z *= .6; piece.spin.multiplyScalar(.55);
    }
  }
  function clear() {
    for (const piece of pieces) scene.remove(piece.mesh);
    for (const flash of flashes) { scene.remove(flash.mesh); flash.material.dispose(); }
    pieces.length = 0; flashes.length = 0;
  }
  return {
    burst, update, clear,
    get count() { return pieces.length; },
    dispose() { clear(); box.dispose(); ball.dispose(); materials.forEach(entry => entry.dispose()); materials.clear(); },
  };
}
