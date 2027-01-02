import * as THREE from 'three';

const WIDTH = .54;
/** Bottom and top of each line, from the middle of the health bar. */
const HEALTH = [-.0275, .0275] as const, ARMOR = [-.063, -.037] as const;
/** The blue and the dark track of the player's own armour. The HUD's thin line is a paler blue, which is lost against the sky. */
export const DUMMY_BAR_COLORS = { health: '#e1a74e', armor: '#3f97d0', spent: '#0c1410' };

/** The bar over a dummy's head: health, and under it what is left of its armour, on a dark track that shows what is gone.
 * A dummy without armour has the health bar alone. All of it is one mesh, as dozens of dummies stand on a range; the parts
 * sit side by side and never overlap, so they cannot flicker and read the same from behind. */
export function createRangeDummyBar(material: THREE.Material, armored: boolean) {
  const quads = [[HEALTH, DUMMY_BAR_COLORS.health], ...(armored ? [[ARMOR, DUMMY_BAR_COLORS.armor], [ARMOR, DUMMY_BAR_COLORS.spent], [ARMOR, DUMMY_BAR_COLORS.spent]] as const : [])] as const;
  const position = new THREE.BufferAttribute(new Float32Array(quads.length * 12), 3), color = new THREE.BufferAttribute(new Float32Array(quads.length * 12), 3);
  const index: number[] = [], paint = new THREE.Color();
  quads.forEach(([[bottom, top], hex], q) => {
    paint.set(hex);
    for (let corner = 0; corner < 4; corner++) { position.setY(q * 4 + corner, corner < 2 ? bottom : top); color.setXYZ(q * 4 + corner, paint.r, paint.g, paint.b); }
    index.push(...[0, 1, 3, 0, 3, 2].map(corner => q * 4 + corner));
  });
  const span = (q: number, from: number, to: number) => { for (let corner = 0; corner < 4; corner++) position.setX(q * 4 + corner, corner % 2 ? to : from); };
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', position); geometry.setAttribute('color', color); geometry.setIndex(index);
  // The full bar's, whatever is left of it: worked out once, so it must not come from a nearly empty one.
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.hypot(WIDTH / 2, ARMOR[0]));
  const mesh = new THREE.Mesh(geometry, material);
  // Never in the way of a shot or a laser, as the label above it is not.
  mesh.raycast = () => {};
  let shownHealth = NaN, shownArmor = NaN;
  /** Shares of a whole dummy's health and armour, 0 to 1. */
  function update(health: number, armor: number) {
    if (health === shownHealth && armor === shownArmor) return;
    shownHealth = health; shownArmor = armor;
    span(0, -WIDTH / 2 * health, WIDTH / 2 * health);
    if (armored) {
      const edge = WIDTH / 2 * armor;
      span(1, -edge, edge); span(2, -WIDTH / 2, -edge); span(3, edge, WIDTH / 2);
    }
    position.needsUpdate = true;
  }
  update(1, 1);
  return { mesh, update, dispose() { geometry.dispose(); } };
}
