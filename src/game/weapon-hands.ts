import * as THREE from 'three';
import { ENEMY_WEAPON_LAYOUT, isEnemyWeaponId } from './enemy-weapon-layout';
import { FPS_WEAPONS } from './fps-rules';

/** Where the two hands hold a gun, and where the left one takes its magazine, in the model's own frame. */
export function weaponHands(index: number, model: THREE.Object3D) {
  const right = new THREE.Vector3(index ? .028 : .0255, index ? -.015 : .117, index ? .17 : .0755);
  const support = new THREE.Vector3(index ? -.033 : -.026, index ? .072 : .140, index ? -.205 : -.155);
  const magazine = new THREE.Vector3(index ? -.033 : -.028, index ? -.014 : .045, index ? .008 : .165);
  if (index === 2) { right.set(.026, .11, .075); support.set(-.032, .1, .06); magazine.set(-.025, .075, .09); }
  if (index === 3) { right.set(.03, .055, .15); support.set(-.04, .125, -.25); magazine.set(-.12, .07, .015); }
  if (index === 4) { right.set(.115, .1, .23); support.set(-.115, .1, .23); magazine.set(-.15, .12, -.03); }
  const id = FPS_WEAPONS[index].id, own = isEnemyWeaponId(id) ? ENEMY_WEAPON_LAYOUT[id].hands : undefined;
  for (const hands of [own, model.userData.weaponHands ?? model.userData.proxyHands]) if (hands) { right.fromArray(hands.right); support.fromArray(hands.support); magazine.fromArray(hands.magazine); }
  return { right, support, magazine };
}
