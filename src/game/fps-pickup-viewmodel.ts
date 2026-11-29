import * as THREE from 'three';
import type { ShopItem } from './armory-catalog';
import { armorInsertModel, disposeModel } from './armory-visuals';
import { buildFoodModel } from './food-models';
import { createViewmodelHand } from './fps-viewmodel-hand';
import type { WeaponSpec } from './fps-rules';
import { weaponCarryClass, type WeaponCarryClass } from './fps-weapon-carry';
import { smoothStep } from './fps-weapon-motion';
import { buildGrenadeModel } from './grenade-models';
import { createModelKit } from './supply-model-kit';
import { buildUtilityModel } from './utility-models';

type Grip = 'edge' | 'cradle' | 'pinch' | 'wrap' | 'handle';
const weaponLift = {
  holster: { seconds: .40, across: .06, roll: .22 },
  'rifle-sling': { seconds: .55, across: -.14, roll: -.45 },
  'support-sling': { seconds: .70, across: -.20, roll: -.68 },
  'back-sling': { seconds: .63, across: -.18, roll: -.30 },
} satisfies Record<WeaponCarryClass, { seconds: number; across: number; roll: number }>;

function gripFor(item: ShopItem): Grip {
  if (item.category === 'plate' || item.id === 'kit-plates') return 'edge';
  if (item.supplyType === 'food') return 'cradle';
  if (item.id === 'kit-bandage' || item.id === 'kit-dressing' || item.id === 'grenade-chope') return 'pinch';
  return item.grenade ? 'wrap' : 'handle';
}

function heldProp(item: ShopItem) {
  if (item.category === 'plate') {
    const root = armorInsertModel(item);
    return { root, dispose: () => disposeModel(root) };
  }
  return buildUtilityModel(item.id) ?? buildGrenadeModel(item.id) ?? buildFoodModel(item.id, 'held');
}

/** Local presentation after collection. The equipped rig supplies the weapon and its own hands. */
export function createPickupViewmodel(parent: THREE.Object3D) {
  const kit = createModelKit('fps-pickup');
  const hand = createViewmodelHand(true, { mesh: kit.mesh, glove: kit.material('#474b39'), pad: kit.material('#202722'), sleeve: kit.material('#626a50') });
  const palm = hand.group, propMount = new THREE.Group();
  kit.body.add(palm); palm.add(propMount);
  const { root, dispose } = kit.finish(false);
  kit.body.position.set(0, 0, 0); root.visible = false; parent.add(root);

  let action: { id: string; grip: Grip; weapon?: WeaponCarryClass; seconds: number; elapsed: number } | null = null;
  let prop: ReturnType<typeof heldProp> = null;
  function cancel() {
    action = null; root.visible = false;
    if (prop) { prop.root.removeFromParent(); prop.dispose(); prop = null; }
  }
  return {
    get id() { return action?.id; },
    start(item: ShopItem, spec?: WeaponSpec) {
      cancel();
      const weapon = spec && weaponCarryClass(spec);
      const grip = gripFor(item);
      if (!weapon) {
        prop = heldProp(item);
        if (!prop) return;
        const bounds = new THREE.Box3().setFromObject(prop.root);
        const size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3());
        // Put the near edge in the fingers, the underside on the palm, or the handle below the grip.
        prop.root.position.copy(center).negate();
        const gripHeight = grip === 'handle' ? -size.y * .34 : grip === 'pinch' ? .062 : .050;
        propMount.position.set(grip === 'edge' ? size.x * .42 : .030,
          gripHeight,
          grip === 'cradle' ? -size.y * .45 - .02 : -.025 - Math.min(.07, size.z * .4));
        propMount.rotation.set(grip === 'cradle' ? .98 : 0, 0, 0);
        propMount.add(prop.root); propMount.visible = false;
      }
      const weight = spec?.weightKg ?? item.weightKg ?? .5;
      const seconds = weapon ? weaponLift[weapon].seconds + Math.min(.12, weight * .009) : .54 + Math.min(.24, weight * .027);
      action = { id: item.id, grip, weapon, seconds, elapsed: 0 };
    },
    cancel,
    update(dt: number, rig: THREE.Group, aspect: number) {
      if (!action) return false;
      action.elapsed += dt;
      const p = action.elapsed / action.seconds;
      if (p >= 1) { cancel(); return false; }
      const { grip, weapon } = action;
      const reach = smoothStep(p / .27), lift = smoothStep((p - .27) / .32), stow = smoothStep((p - .59) / .41);
      const narrow = Math.min(1, aspect);
      const chest = grip === 'edge', level = grip === 'cradle';
      palm.position.set((-.19 + .12 * reach + (chest ? .06 : -.07) * lift - (chest ? 0 : .10) * stow) * narrow,
        -.30 + .12 * reach + (chest ? .18 : .15) * lift - (chest ? .20 : .35) * stow,
        -.32 - .30 * reach + .08 * lift + .30 * stow);
      palm.rotation.set((level ? -1.05 : -.48) * reach + .22 * stow, -.24 - (level ? .25 : .72) * lift,
        (chest ? -.35 : grip === 'wrap' ? .08 : -.16) * reach);
      const grasp = smoothStep((p - .18) / .12) * (1 - smoothStep((p - .86) / .14));
      hand.setGrip(grasp * (level ? .24 : grip === 'edge' ? .52 : .83), grip === 'pinch' ? grasp : 0);
      root.visible = !weapon || p < .27;
      propMount.visible = !weapon && p >= .23 && p < .96;
      if (weapon) {
        const pose = weaponLift[weapon], low = 1 - smoothStep((p - .23) / .77);
        rig.position.x += pose.across * low * narrow;
        rig.position.y -= .64 * low;
        rig.rotation.x -= .45 * low; rig.rotation.z += pose.roll * low;
      } else {
        const tuck = reach * (1 - stow);
        rig.position.x += .09 * tuck; rig.position.y -= .15 * tuck; rig.rotation.z -= .28 * tuck;
      }
      return root.visible;
    },
    dispose() { cancel(); dispose(); },
  };
}
