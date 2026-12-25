import * as THREE from 'three';
import { ARENA_TEAMS, EXERCISE_COLORS, tdmArea, type ArenaTeam } from './arena-match';
import { stockRooms, stockRules, stockShelf, STOCK_RULES, type StockSnapshot } from './stock-take';
import { createStockModels } from './stock-models';
import { buildTeamCombatWorld } from './team-combat-world';

/** The arena with each side's stores marked out: a ring in its colour, and a pallet for each thing it has signed for. */
export function buildStockTakeWorld(areaId: string) {
  const area = tdmArea(areaId), rooms = stockRooms(areaId); if (!area || !rooms) throw new Error('Unknown Stock take area');
  const world = buildTeamCombatWorld(area, { stockTake: { area, rooms } }), { slots } = stockRules(area);
  world.environment.navigationAnchors = [...world.environment.navigationAnchors ?? [], ...ARENA_TEAMS.map(team => rooms[team])];
  const root = new THREE.Group(), models = createStockModels(), owned: { dispose(): void }[] = [models]; root.name = 'stock-take'; root.userData.fpsEffect = true;
  const ringShape = new THREE.RingGeometry(STOCK_RULES.home - .1, STOCK_RULES.home, 48), board = new THREE.BoxGeometry(.86, .022, .13), bearer = new THREE.BoxGeometry(.07, .08, .62), wood = new THREE.MeshStandardMaterial({ color: '#a98557', roughness: .9 });
  owned.push(ringShape, board, bearer, wood);
  const rings = {} as Record<ArenaTeam, THREE.MeshBasicMaterial>;
  for (const team of ARENA_TEAMS) {
    const material = rings[team] = new THREE.MeshBasicMaterial({ color: EXERCISE_COLORS[team], side: THREE.DoubleSide, transparent: true, opacity: .7, depthWrite: false }); owned.push(material);
    const ring = new THREE.Mesh(ringShape, material); ring.rotation.x = -Math.PI / 2; ring.position.set(rooms[team].x, rooms[team].y + .05, rooms[team].z); root.add(ring);
    const far = rooms[team === 'alpha' ? 'bravo' : 'alpha'], facing = Math.atan2(rooms[team].x - far.x, rooms[team].z - far.z);
    for (let slot = 0; slot < slots; slot++) {
      const at = stockShelf(rooms, team, slot, slots), pallet = new THREE.Group(); pallet.position.set(at.x, at.y, at.z); pallet.rotation.y = facing;
      for (const x of [-.36, 0, .36]) { const leg = new THREE.Mesh(bearer, wood); leg.position.set(x, .04, 0); pallet.add(leg); }
      for (const z of [-.24, -.08, .08, .24]) { const plank = new THREE.Mesh(board, wood); plank.position.set(0, .091, z); plank.receiveShadow = true; pallet.add(plank); }
      root.add(pallet);
    }
  }
  root.traverse(node => { node.userData.fpsEffect = true; node.raycast = () => {}; }); world.scene.add(root);
  const things = new Map<string, THREE.Mesh>();
  let disposed = false;
  const stores = {
    models,
    /** What is on the pallets and what is lying about. Whatever is being carried is drawn on whoever has it. */
    update(state?: StockSnapshot) {
      const seen = new Set<string>();
      for (const item of state?.items ?? []) {
        if (item.at === 'carried') continue;
        seen.add(item.id);
        let mesh = things.get(item.id); if (!mesh) { mesh = models.create(item.kind); things.set(item.id, mesh); root.add(mesh); }
        const from = rooms[item.side], to = rooms[item.side === 'alpha' ? 'bravo' : 'alpha'];
        mesh.position.set(item.x, item.y + (item.at === 'stores' ? .102 : 0), item.z); mesh.rotation.y = item.at === 'stores' ? Math.atan2(from.x - to.x, from.z - to.z) : (item.x * 7.3 + item.z * 3.1) % (Math.PI * 2);
      }
      for (const [id, mesh] of things) if (!seen.has(id)) { mesh.removeFromParent(); things.delete(id); }
      for (const team of ARENA_TEAMS) rings[team].opacity = state?.items.some(i => i.side === team && i.at !== 'stores') ? .95 : .6;
    },
  };
  stores.update();
  return { ...world, stores, dispose() { if (disposed) return; disposed = true; root.removeFromParent(); for (const thing of owned) thing.dispose(); world.dispose(); } };
}
