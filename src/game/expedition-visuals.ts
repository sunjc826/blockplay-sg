import { takeAllSteps, type Steps } from './district-standby';
import { buildGrenadeModel } from './grenade-models';
import * as THREE from 'three';
import type { FieldLoot } from './expedition-loot';
import type { ExpeditionNpc } from './expedition-npcs';
import { ARMORY_CATALOG, isEnemyIssue, itemById, type ShopItem } from './armory-catalog';
import { FPS_WEAPONS } from './fps-rules';
import { buildServiceWeapon } from './service-weapon-models';
import { createProfile, previewLoadout } from './armory-state';
import { disposeModel, dressWeapon } from './armory-visuals';
import { WORLD_GATEWAYS, getWorldZone, type WorldZoneId } from './world-zones';
import { createCharacterRig, hashString, type CharacterGesture, type CharacterRig } from './character-rig';
import { npcCharacterLook, npcIdleGesture } from './character-looks';
import { LOOT_TIER_COLORS } from './loot-focus';
import { buildFoodModel } from './food-models';
import { buildCentralWeaponCrate } from './central-weapon-crate';
import { CENTRAL_DROP, type MatchWeaponDrop } from './match-weapon-drops';

export function createExpeditionMarkers(scene: THREE.Scene, zone: WorldZoneId | null, loot: readonly FieldLoot[], npcs: readonly ExpeditionNpc[] = [], sarTemplate?: THREE.Group) {
  const root = new THREE.Group(); root.name = 'expedition-markers'; root.userData.fpsEffect = true; scene.add(root);
  const resources: { dispose(): void }[] = [];
  const pickups = new Map<string, THREE.Group>();
  function mesh(parent: THREE.Group, geometry: THREE.BufferGeometry, color: string, x: number, y: number, z: number) {
    const material = new THREE.MeshStandardMaterial({ color, roughness: .8 }); resources.push(geometry, material);
    const part = new THREE.Mesh(geometry, material); part.position.set(x,y,z); parent.add(part); return part;
  }
  function label(parent: THREE.Group, text: string, color: string, y: number, owned = resources) {
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 64;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.fillStyle = '#14231fea'; ctx.fillRect(0,0,512,64); ctx.font = '600 26px sans-serif'; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text,256,32,490);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.SpriteMaterial({ map:texture, depthTest:true }); owned.push(texture,material);
    const sprite = new THREE.Sprite(material); sprite.position.y = y; sprite.scale.set(3.7,.46,1); parent.add(sprite);
  }
  const tierColor = (tier: FieldLoot['tier']) => LOOT_TIER_COLORS[tier] ?? LOOT_TIER_COLORS.Issued;
  // Loot carries no floating name: its card comes up only when the player is
  // close and looking at it. Where each item rests, for the ring that marks it then.
  const spots = new Map<string, { x: number; y: number; z: number; color: string; size: number }>();
  const spot = (item: FieldLoot) => spots.set(item.id, { x: item.x, y: item.y ?? 0, z: item.z, color: tierColor(item.tier),
    // A weapon lying at full length or a crate wants a wider ring than a pouch.
    size: item.placement === 'central-crate' ? 2 : item.dropped ? item.kind === 'weapon' ? 1.35 : .8 : 1.15 });
  // A fallen enemy's weapon is drawn as itself, lying on its side where it fell,
  // with a tier ring so it reads from a distance. Each owns its resources, so
  // the oldest can be thrown away when a new one drops.
  const drops = new Map<string, { group: THREE.Group; resources: { dispose(): void }[]; updateClaim?: (progress: number, dt: number) => void; opacity?: number; fadeUniform?: { value: number } }>();
  // A platform is built once and each weapon on the ground is a copy sharing its geometry and materials.
  // Building one takes some twenty milliseconds, and it used to happen on the frame somebody fell.
  const platforms = new Map<number, THREE.Group>();
  // The SAR 21 and the Ultimax are loaded files, not built here. The engine lends them once they arrive;
  // they stay its own to throw away. A weapon of theirs that fell before then waits here.
  const lent = new Set<number>(), awaited: FieldLoot[] = [];
  if (sarTemplate) { platforms.set(0, sarTemplate); lent.add(0); }
  function platform(family: number) {
    let built = platforms.get(family);
    if (!built) { built = buildServiceWeapon(FPS_WEAPONS[family].id); if (built) platforms.set(family, built); }
    return built;
  }
  function displayWeapon(variant: ShopItem) {
    const family = variant.family!;
    const model = platform(family)?.clone(true);
    if (!model) return;
    const weapon = previewLoadout(createProfile(), variant, family).weapons[family];
    // Dressing gives the copy materials and fittings of its own, and takes them back.
    const undress = dressWeapon(model, { ...weapon, equipment: { ...weapon.equipment, skin: '' } });
    return { model, dispose() {
      model.removeFromParent();
      undress();
    } };
  }
  function addDrop(item: FieldLoot) {
    if (item.kind !== 'weapon') { addKit(item); return; }
    const variant = itemById(item.catalogId ?? '');
    if (variant?.family === undefined) return;
    const central = item.placement === 'central-crate';
    const display = displayWeapon(variant);
    if (central) {
      const crate = buildCentralWeaponCrate(tierColor(item.tier));
      const owned: { dispose(): void }[] = [];
      if (display) {
        display.model.name = variant.id;
        crate.mountWeapon(display.model);
        owned.push(display);
      }
      owned.push({ dispose: () => disposeModel(crate.root) });
      crate.root.position.set(item.x, item.y ?? 0, item.z);
      root.add(crate.root);
      drops.set(item.id, { group: crate.root, resources: owned, updateClaim: crate.updateClaim });
      spot(item);
      return;
    }
    if (!display) { if (!awaited.some(waiting => waiting.id === item.id)) awaited.push(item); return; }
    const model = display.model;
    const group = new THREE.Group(), owned: { dispose(): void }[] = [display];
    group.name = `drop-${item.id}`; group.position.set(item.x, (item.y ?? 0) + .02, item.z); root.add(group);
    // On its left side, so the ejection port and the flash hider face up and out.
    model.rotation.set(0, (hashString(item.id) % 628) / 100, Math.PI / 2); model.updateMatrixWorld(true);
    // Rest it on the ground by what is actually showing: a drum or a belt box hangs lower than a magazine.
    const bounds = new THREE.Box3();
    model.traverseVisible(node => { if (node instanceof THREE.Mesh) { node.geometry.computeBoundingBox(); bounds.union(node.geometry.boundingBox!.clone().applyMatrix4(node.matrixWorld)); } });
    model.position.y = bounds.isEmpty() ? .045 : -bounds.min.y;
    model.traverse(node => { node.userData.fpsEffect = true; });
    group.add(model);
    const color = tierColor(item.tier);
    const ringGeometry = new THREE.TorusGeometry(.62, .025, 6, 32), ringMaterial = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .75 });
    owned.push(ringGeometry, ringMaterial);
    const ring = new THREE.Mesh(ringGeometry, ringMaterial); ring.rotation.x = Math.PI / 2; ring.position.y = .02; group.add(ring);
    drops.set(item.id, { group, resources: owned }); spot(item);
  }
  /**
   * A kit set out on the ground from a supply crate or a fallen soldier: a
   * small case in its tier colour, or a pair of plates, with its name over it.
   */
  function addKit(item: FieldLoot) {
    const group = new THREE.Group(), owned: { dispose(): void }[] = [], color = tierColor(item.tier);
    group.name = `drop-${item.id}`; group.position.set(item.x, (item.y ?? 0) + .02, item.z); root.add(group);
    if (item.kind === 'armor') {
      // Two inserts, one leaning on the other, with the tier colour on the edge.
      const plateGeometry = new THREE.BoxGeometry(.25, .025, .32), plateMaterial = new THREE.MeshStandardMaterial({ color: '#2f3529', roughness: .85 });
      const edgeGeometry = new THREE.BoxGeometry(.26, .03, .02), edgeMaterial = new THREE.MeshStandardMaterial({ color, roughness: .7 });
      owned.push(plateGeometry, plateMaterial, edgeGeometry, edgeMaterial);
      for (const [x, y, tilt] of [[-.08, .013, 0], [.1, .09, -.55]] as const) {
        const plate = new THREE.Group(); plate.position.set(x, y, 0); plate.rotation.z = tilt; group.add(plate);
        plate.add(new THREE.Mesh(plateGeometry, plateMaterial));
        const edge = new THREE.Mesh(edgeGeometry, edgeMaterial); edge.position.z = .16; plate.add(edge);
      }
      group.rotation.y = (hashString(item.id) % 628) / 100;
      group.traverse(node => { node.userData.fpsEffect = true; });
      drops.set(item.id, { group, resources: owned }); spot(item);
      return;
    }
    if (item.kind === 'ammo') {
      // Rounds: an olive ammunition can, a belt box for linked calibres, with a brass band.
      const linked = (item.caliberMm ?? 0) > 7, canGeometry = new THREE.BoxGeometry(linked ? .3 : .26, linked ? .2 : .16, linked ? .16 : .12);
      const canMaterial = new THREE.MeshStandardMaterial({ color: '#4b5232', roughness: .75 }), bandGeometry = new THREE.BoxGeometry(linked ? .31 : .27, .025, linked ? .165 : .125);
      const bandMaterial = new THREE.MeshStandardMaterial({ color: '#b8964a', roughness: .45, metalness: .5 });
      owned.push(canGeometry, canMaterial, bandGeometry, bandMaterial);
      const can = new THREE.Mesh(canGeometry, canMaterial); can.position.y = linked ? .1 : .08; group.add(can);
      const band = new THREE.Mesh(bandGeometry, bandMaterial); band.position.y = linked ? .17 : .13; group.add(band);
      group.rotation.y = (hashString(item.id) % 628) / 100;
      group.traverse(node => { node.userData.fpsEffect = true; });
      drops.set(item.id, { group, resources: owned }); spot(item);
      return;
    }
    const grenade = buildGrenadeModel(item.catalogId ?? '');
    if (grenade) { owned.push(grenade); group.add(grenade.root); grenade.root.position.y = .12; drops.set(item.id, { group, resources: owned }); spot(item); return; }
    const meal = item.kind === 'medical' ? buildFoodModel(item.catalogId ?? '') : null;
    if (meal) {
      // Food comes out as itself, set down on the ground.
      owned.push(meal); group.add(meal.root); group.rotation.y = (hashString(item.id) % 628) / 100;
      group.traverse(node => { node.userData.fpsEffect = true; });
      drops.set(item.id, { group, resources: owned }); spot(item);
      return;
    }
    const caseGeometry = new THREE.BoxGeometry(.55, .28, .38), caseMaterial = new THREE.MeshStandardMaterial({ color: item.kind === 'medical' ? '#c9d1c4' : '#3f4a37', roughness: .8 });
    const lidGeometry = new THREE.BoxGeometry(.56, .05, .39), lidMaterial = new THREE.MeshStandardMaterial({ color: item.kind === 'medical' ? '#c43a32' : color, roughness: .7 });
    owned.push(caseGeometry, caseMaterial, lidGeometry, lidMaterial);
    const body = new THREE.Mesh(caseGeometry, caseMaterial); body.position.y = .14; group.add(body);
    const lid = new THREE.Mesh(lidGeometry, lidMaterial); lid.position.y = .3; group.add(lid);
    group.traverse(node => { node.userData.fpsEffect = true; });
    drops.set(item.id, { group, resources: owned }); spot(item);
  }
  for (const item of loot.filter(entry => entry.dropped || entry.beside)) addDrop(item);
  // Food at a stall waits on a hawker tray on a red plastic stool, the tray's rim in its tier colour.
  function addMeal(item: FieldLoot) {
    const meal = item.kind === 'medical' ? buildFoodModel(item.catalogId ?? '') : null; if (!meal) return false;
    const group = new THREE.Group(); group.position.set(item.x, item.y ?? 0, item.z); group.rotation.y = (hashString(item.id) % 628) / 100; root.add(group); pickups.set(item.id, group);
    mesh(group,new THREE.CylinderGeometry(.16,.15,.03,20),'#c8302c',0,.435,0);
    mesh(group,new THREE.CylinderGeometry(.13,.13,.031,20),'#a8231f',0,.437,0);
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, leg = mesh(group,new THREE.CylinderGeometry(.014,.018,.43,8),'#c8302c',Math.cos(a)*.12,.215,Math.sin(a)*.12); leg.rotation.set(Math.sin(a)*-.12,0,Math.cos(a)*.12); }
    const brace = mesh(group,new THREE.TorusGeometry(.13,.008,6,24),'#c8302c',0,.13,0); brace.rotation.x = Math.PI/2;
    mesh(group,new THREE.BoxGeometry(.36,.012,.27),tierColor(item.tier),0,.456,0);
    mesh(group,new THREE.BoxGeometry(.33,.014,.24),'#5b7f6a',0,.458,0);
    meal.root.position.y = .465; group.add(meal.root); resources.push(meal);
    spot(item); return true;
  }
  for (const item of loot.filter(entry => !entry.dropped && !entry.beside)) {
    if (item.placement === 'food-stall' && addMeal(item)) continue;
    const group = new THREE.Group(); group.position.set(item.x, (item.y ?? 0) + .13, item.z); root.add(group); pickups.set(item.id,group);
    const color = tierColor(item.tier);
    mesh(group,new THREE.BoxGeometry(.9,.45,.55),'#35483d',0,.25,0);
    mesh(group,new THREE.BoxGeometry(.92,.07,.57),color,0,.49,0);
    for (const x of [-.31,.31]) mesh(group,new THREE.BoxGeometry(.06,.47,.57),'#222d27',x,.25,0);
    if (item.kind === 'weapon') { mesh(group,new THREE.BoxGeometry(.78,.09,.1),'#182723',0,.61,0); mesh(group,new THREE.BoxGeometry(.12,.17,.1),color,.1,.52,0); }
    else if (item.kind === 'medical' && itemById(item.catalogId || '')?.supplyType === 'food') {
      mesh(group,new THREE.CylinderGeometry(.16,.22,.13,12),'#efe2bd',-.12,.62,0);
      mesh(group,new THREE.CylinderGeometry(.1,.1,.27,10),'#c99668',.18,.64,0);
    } else if (item.kind === 'medical') { mesh(group,new THREE.BoxGeometry(.1,.24,.03),'#dbeee2',0,.26,-.292); mesh(group,new THREE.BoxGeometry(.24,.1,.03),'#dbeee2',0,.26,-.294); }
    spot(item);
  }
  // Locals are articulated figures standing on whatever floor is under them.
  const floorRay = new THREE.Raycaster(), floors: THREE.Mesh[] = [];
  scene.updateMatrixWorld(true);
  for (const child of scene.children) if (child !== root) child.traverseVisible(node => { if (node instanceof THREE.Mesh && !node.userData.fpsEffect) floors.push(node); });
  const floorAt = (x: number, z: number) => {
    floorRay.set(new THREE.Vector3(x, 1.4, z), new THREE.Vector3(0, -1, 0)); floorRay.far = 2;
    const hit = floorRay.intersectObjects(floors, false).find(h => h.point.y < .7 && (h.face?.normal.clone().transformDirection(h.object.matrixWorld).y ?? 0) > .7);
    return hit ? hit.point.y : 0;
  };
  const locals: { npc: ExpeditionNpc; rig: CharacterRig; yaw: number; baseYaw: number; greeted: boolean; react: number; gesture: CharacterGesture }[] = [];
  for (const npc of npcs) {
    if (!zone) continue; // Match-only markers have no district NPCs.
    const ground = floorAt(npc.x, npc.z);
    const group = new THREE.Group(); group.position.set(npc.x, ground, npc.z); root.add(group);
    const interaction = npc.interaction;
    const vendor = interaction.kind === 'vendor';
    const action = interaction.kind === 'vendor'
      ? `${itemById(interaction.catalogId)?.name ?? 'SUPPLIES'} / ${interaction.price} ${interaction.currency === 'tokens' ? 'TK' : 'CR'}`
      : npc.role;
    const rig = createCharacterRig(npcCharacterLook(npc), `npc-${npc.id}`); rig.root.userData.npcId = npc.id;
    // Face the district spawn, the direction most visitors arrive from.
    const spawn = getWorldZone(zone).spawn, baseYaw = Math.atan2(-(spawn.x - npc.x), -(spawn.z - npc.z)) + (hashString(npc.id) % 100 - 50) / 120;
    rig.root.rotation.y = baseYaw; group.add(rig.root); resources.push(...rig.resources);
    locals.push({ npc, rig, yaw: baseYaw, baseYaw, greeted: false, react: 0, gesture: 'idle' });
    const accent = vendor ? '#efd077' : '#9bdcf0';
    const ring = mesh(group,new THREE.TorusGeometry(.55,.035,6,28),accent,0,.04,0); ring.rotation.x = Math.PI/2;
    label(group,`N / ${npc.name} / ${action}`,accent,2.38);
  }
  const viewerLocal = new THREE.Vector3();
  let clock = 0;
  for (const gateway of WORLD_GATEWAYS.filter(gateway=>gateway.from===zone)) {
    if (gateway.border) continue; // The physical route and its signs belong to the scene.
    const group = new THREE.Group(); group.position.set(gateway.position.x,.12,gateway.position.z); root.add(group);
    group.rotation.y = gateway.markerYaw ?? 0;
    const ring = mesh(group,new THREE.TorusGeometry(3,.055,6,40),'#9ad9bd',0,.1,0); ring.rotation.x = Math.PI/2;
    for(const x of [-3.1,3.1]) { mesh(group,new THREE.BoxGeometry(.25,3.4,.25),'#344e40',x,1.7,0); mesh(group,new THREE.BoxGeometry(.29,.35,.29),'#b8e3c1',x,3.05,0); }
    label(group,`T / ${getWorldZone(gateway.to).name.toUpperCase()}`, '#d2efcf',3.9);
  }
  // One ring and a soft column of light, moved to whichever item is looked at.
  const focusRing = new THREE.Group(); focusRing.name = 'loot-focus'; focusRing.visible = false; root.add(focusRing);
  const ringGeometry = new THREE.RingGeometry(.5, .56, 40), glowGeometry = new THREE.CylinderGeometry(.5, .5, .9, 32, 1, true);
  const ringMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false });
  const glowMaterial = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color() }, strength: { value: .35 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float h; void main() { h = position.y + .45; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 color; uniform float strength; varying float h; void main() { gl_FragColor = vec4(color * strength * pow(1. - clamp(h / .9, 0., 1.), 2.), 1.); }',
  });
  resources.push(ringGeometry, glowGeometry, ringMaterial, glowMaterial);
  const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial); ringMesh.rotation.x = -Math.PI / 2; ringMesh.position.y = .03; focusRing.add(ringMesh);
  const glowMesh = new THREE.Mesh(glowGeometry, glowMaterial); glowMesh.position.y = .48; focusRing.add(glowMesh);
  focusRing.traverse(node => { node.userData.fpsEffect = true; node.raycast = () => {}; });
  let focusedId: string | null = null, focusAge = 0;
  return {
    /** Idle life, head-tracking, turning to face and greeting a nearby viewer. */
    update(dt: number, viewer: THREE.Vector3) {
      dt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, .1)) : 0; clock += dt;
      if (focusRing.visible) {
        // Opens out from the item, then breathes while it stays looked at.
        focusAge += dt; const open = 1 - Math.pow(1 - Math.min(1, focusAge / .18), 3), breathe = 1 + Math.sin(clock * 4) * .035;
        const opacity = focusedId ? drops.get(focusedId)?.opacity ?? 1 : 1;
        ringMesh.scale.setScalar((.7 + .3 * open) * breathe); ringMaterial.opacity = .9 * open * opacity; glowMaterial.uniforms.strength.value = .16 * open * opacity;
      }
      for (const local of locals) {
        const { npc, rig } = local, dx = viewer.x - npc.x, dz = viewer.z - npc.z, distance = Math.hypot(dx, dz);
        if (distance > 14) local.greeted = false;
        if (!local.greeted && distance < 6) { local.greeted = true; if (local.react <= 0) { local.react = 2.2; local.gesture = 'wave'; } }
        local.react = Math.max(0, local.react - dt);
        const wanted = distance < 4.5 ? Math.atan2(-dx, -dz) : local.baseYaw;
        const delta = Math.atan2(Math.sin(wanted - local.yaw), Math.cos(wanted - local.yaw));
        const step = Math.sign(delta) * Math.min(Math.abs(delta), 2.4 * dt, Math.abs(delta) * (1 - Math.exp(-5 * dt)) + .2 * dt);
        local.yaw += step; rig.root.rotation.y = local.yaw;
        const near = distance < 8;
        if (near) { viewerLocal.copy(viewer); rig.root.worldToLocal(viewerLocal); }
        rig.update(dt, { turn: dt > 0 ? step / dt : 0, lookAt: near ? viewerLocal : null, gesture: local.react > 0 ? local.gesture : npcIdleGesture(npc, clock) });
      }
    },
    /** The people standing in the zone, for anything that has to find them on screen (IFF goggles). */
    figures: locals.map(({ npc, rig }) => ({ id: npc.id, root: rig.root })),
    /** A visible response to the player's interaction. */
    react(id: string, gesture: CharacterGesture, seconds = 2.6) {
      const local = locals.find(candidate => candidate.npc.id === id); if (!local) return;
      local.gesture = gesture; local.react = seconds; local.greeted = true;
    },
    addDrop,
    /** Everything drawn here, for the shader warm-up to submit whatever the view. */
    root,
    /** A loaded weapon model for `family`, undressed, to copy for each one left on the ground. It remains the lender's. */
    lendPlatform(family: number, model: THREE.Group) {
      if (platforms.has(family)) return;
      platforms.set(family, model); lent.add(family);
      for (const item of awaited.splice(0)) addDrop(item);
    },
    /**
     * One of everything a fallen soldier can leave, set down at `at` for the shader warm-up to draw
     * and thrown away by the returned function. A weapon's optic glass, sight glow and magazine are
     * programs nothing else in the district uses, and the first to drop compiled them on the frame of the kill.
     */
    standInDrops(at: { x: number; y: number; z: number }) { return takeAllSteps(this.standInDropSteps(at)); },
    /** The same a piece at a time. */
    *standInDropSteps(at: { x: number; y: number; z: number }): Steps<() => void> {
      const ids: string[] = [];
      const lay = (kind: FieldLoot['kind'], catalogId: string, more: Partial<FieldLoot> = {}) => {
        const id = `stand-in-${ids.length}`; ids.push(id);
        addDrop({ id, zoneId: zone ?? 'queenstown', kind, catalogId, name: '', tier: 'Issued', x: at.x, z: at.z, y: at.y, amount: 1, placement: 'field', dropped: true, ...more });
      };
      for (const item of ARMORY_CATALOG) if (item.category === 'weapon' && item.family !== undefined && (isEnemyIssue(item) || item.tier === 'Issued' && item.price === 0)) { lay('weapon', item.id); yield 'stand-in drop'; }
      lay('armor', 'plate-soft'); lay('ammo', '', { caliberMm: 5.56 }); lay('ammo', '', { caliberMm: 7.62 });
      lay('medical', 'grenade-frag'); lay('medical', 'grenade-smoke'); lay('medical', 'kit-bandage');
      return () => ids.forEach(id => this.remove(id));
    },
    updateCrateClaim(drop: MatchWeaponDrop, elapsed: number, dt: number) {
      const progress = drop.claim ? THREE.MathUtils.clamp(1 - (drop.claim.until - elapsed) / CENTRAL_DROP.secure, 0, 1) : 0;
      drops.get(drop.id)?.updateClaim?.(progress, dt);
    },
    /** Fade the model and its tier ring together, preserving glass/ring base opacity. */
    fade(id: string, opacity: number) {
      const drop = drops.get(id); if (!drop || !Number.isFinite(opacity)) return;
      drop.opacity = Math.max(0, Math.min(1, opacity));
      if (!drop.fadeUniform) {
        const uniform = { value: drop.opacity }, materials = new Set<THREE.Material>();
        drop.fadeUniform = uniform;
        drop.group.traverse(node => {
          if (!(node instanceof THREE.Mesh)) return;
          for (const material of (Array.isArray(node.material) ? node.material : [node.material]) as THREE.Material[]) {
            if (materials.has(material)) continue;
            materials.add(material);
            // Glass computes its own alpha. Apply the fade after its shader patch too.
            const compile = material.onBeforeCompile, cacheKey = material.customProgramCacheKey.bind(material);
            material.onBeforeCompile = (shader, renderer) => {
              compile.call(material, shader, renderer);
              shader.uniforms.lootDropFade = uniform;
              shader.fragmentShader = 'uniform float lootDropFade;\n' + shader.fragmentShader.replace(
                '#include <opaque_fragment>', 'diffuseColor.a *= lootDropFade;\n#include <opaque_fragment>');
            };
            material.customProgramCacheKey = () => `${cacheKey()}|loot-fade-v1`;
            material.transparent = true; material.depthWrite = false; material.needsUpdate = true;
          }
        });
      }
      drop.fadeUniform.value = drop.opacity;
    },
    /** Marks the item being looked at, or nothing. */
    focus(id: string | null) {
      const at = id ? spots.get(id) : undefined;
      if (!at) { focusRing.visible = false; focusedId = null; return; }
      if (id !== focusedId) {
        focusedId = id; focusAge = 0; focusRing.visible = true; focusRing.position.set(at.x, at.y + .02, at.z); focusRing.scale.set(at.size, 1, at.size);
        ringMaterial.color.set(at.color); glowMaterial.uniforms.color.value.set(at.color);
      }
    },
    remove(id:string) {
      spots.delete(id); if (id === focusedId) { focusRing.visible = false; focusedId = null; }
      const waiting = awaited.findIndex(item => item.id === id); if (waiting >= 0) awaited.splice(waiting, 1);
      const group=pickups.get(id); if(group){group.visible=false;pickups.delete(id);}
      const dropped=drops.get(id); if(dropped){dropped.group.removeFromParent();dropped.resources.forEach(resource=>resource.dispose());drops.delete(id);}
    },
    dispose() { root.removeFromParent(); resources.forEach(resource=>resource.dispose()); drops.forEach(entry=>entry.resources.forEach(resource=>resource.dispose())); drops.clear(); pickups.clear(); platforms.forEach((model, family) => { if (!lent.has(family)) disposeModel(model); }); platforms.clear(); awaited.length = 0; },
  };
}
