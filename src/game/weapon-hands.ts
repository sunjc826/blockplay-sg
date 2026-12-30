import * as THREE from 'three';
import { ENEMY_WEAPON_LAYOUT, isEnemyWeaponId } from './enemy-weapon-layout';
import { FPS_WEAPONS } from './fps-rules';

/** Where the two hands hold a gun, and where the left one takes its magazine, in the model's own frame. */
export function weaponHands(index: number, model: THREE.Object3D) {
  const right = new THREE.Vector3(index ? .0258 : .0255, index ? .099 : .117, index ? .163 : .0755);
  const support = new THREE.Vector3(index ? -.0255 : -.026, index ? .136 : .140, index ? -.116 : -.155);
  const magazine = new THREE.Vector3(index ? -.046 : -.028, index ? .085 : .045, index ? .028 : .165);
  if (index === 3) { right.set(.03, .055, .15); support.set(-.04, .125, -.25); magazine.set(-.12, .07, .015); }
  if (index === 4) { right.set(.115, .1, .23); support.set(-.115, .1, .23); magazine.set(-.15, .12, -.03); }
  const id = FPS_WEAPONS[index].id, own = isEnemyWeaponId(id) ? ENEMY_WEAPON_LAYOUT[id].hands : undefined;
  for (const hands of [own, model.userData.weaponHands ?? model.userData.proxyHands]) if (hands) { right.fromArray(hands.right); support.fromArray(hands.support); magazine.fromArray(hands.magazine); }
  return { right, support, magazine };
}
