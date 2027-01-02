import { mobilityModel } from '../game/mobility-models';
import { buildGrenadeModel, buildGrenadeSet } from '../game/grenade-models';
import { buildServiceWeapon } from '../game/service-weapon-models';
import { openLoadedPort } from '../game/weapon-action';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildVehicleModel } from '../game/vehicle-models';
import type { MotorVehicleKind } from '../game/vehicle-rules';
import type { ShopItem } from '../game/armory-catalog';
import type { EquippedWeapon } from '../game/armory-state';
import { armorModel, disposeModel, dressWeapon, visionModel } from '../game/armory-visuals';
import { buildFoodModel } from '../game/food-models';
import { buildUtilityModel, isUtilityModelId } from '../game/utility-models';
import { weaponHardware } from '../game/weapon-hardware';
import { getWeaponSight } from '../game/weapon-optics';
import { createOpticReflectionRenderer } from '../game/weapon-reflections';

const buildServiceWeaponId = (id: string) => ['p30-inspired', 'mag-inspired', 'cis50-inspired', 'xm8-inspired', 'g36-inspired', 'mg4-inspired', 'm16-inspired', 'mp5-inspired'].includes(id);

export default function ArmoryPreview({ item, weapon, vehicle = 'car' }: { item: ShopItem; weapon: EquippedWeapon; vehicle?: MotorVehicleKind }) {
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('Loading equipment…'), [retry, setRetry] = useState(0);
  const signature = JSON.stringify(weapon);
  // Names what the variant's parts put on the model, so the differences between
  // one tier and the next are findable rather than only visible.
  const food = item.category === 'consumable' && item.supplyType === 'food', kit = isUtilityModelId(item.id);
  const gear = item.category === 'rig' || item.category === 'plate' || item.category === 'vehicleSkin' || item.category === 'mobilityAid' || item.category === 'vision' || item.category === 'grenadeSkin' || food || !!item.grenade;
  const fittings = gear || kit ? [] : weaponHardware(weapon.equipment.variant);
  useEffect(() => {
    let disposed = false, model: THREE.Object3D | undefined, undress: (() => void) | undefined, frame = 0;
    const node = host.current!; setStatus('Loading equipment…');
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { setStatus('3D preview unavailable. Item stats and purchases still work.'); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.25;
    node.append(renderer.domElement); renderer.domElement.setAttribute('aria-label', `${item.name} interactive 3D preview. Drag to rotate, scroll to zoom.`);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, .01, 20);
    // The studio's light panels are small but they are the highlights; keep everything.
    const reflections = createOpticReflectionRenderer(renderer, { minSize: 0 });
    let studio: RoomEnvironment | undefined;
    scene.add(new THREE.HemisphereLight('#dce8ff', '#4c4b38', 2.3));
    const key = new THREE.DirectionalLight('#fff1d9', 3.8); key.position.set(2, 3, 4); scene.add(key);
    const rim = new THREE.DirectionalLight('#88c4e0', 2); rim.position.set(-2, 1, -2); scene.add(rim);
    const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.enablePan = false; controls.minDistance = .65; controls.maxDistance = 3.8;
    const fitCarrier = () => {
      if (!item.reserveCarrier || !model) return;
      const radius = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).length() / 2;
      const halfFov = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.min(1, camera.aspect));
      const distance = radius / Math.sin(halfFov) * 1.05;
      camera.position.normalize().multiplyScalar(distance); controls.maxDistance = Math.max(3.8, distance * 2);
    };
    const resize = () => { renderer.setSize(Math.max(1, node.clientWidth), Math.max(1, node.clientHeight)); camera.aspect = node.clientWidth / Math.max(1, node.clientHeight); camera.updateProjectionMatrix(); fitCarrier(); };
    const observer = new ResizeObserver(resize); observer.observe(node); resize();
    const mount = (root: THREE.Object3D) => {
      if (disposed) { disposeModel(root); return; }
      model = root;
      if (!gear && !kit) undress = dressWeapon(root, JSON.parse(signature));
      if (getWeaponSight(root)?.reflection) studio = new RoomEnvironment();
      const bounds = new THREE.Box3().setFromObject(root), center = bounds.getCenter(new THREE.Vector3());
      root.position.sub(center); scene.add(root);
      const armor = item.category === 'rig' || item.category === 'plate';
      if (item.category === 'vehicleSkin') { const scale = vehicle === 'car' ? .22 : .10; root.scale.setScalar(scale); root.position.multiplyScalar(scale); }
      // Supplies are looked down on, as they would be set out on a table.
      camera.position.set(food || kit ? .22 : armor ? .68 : .92, food || kit ? .5 : armor ? .3 : .30, food || kit ? .62 : armor ? 1.3 : .34); if (item.category === 'grenadeSkin') camera.position.set(.1, .24, 1.25); if (!armor && item.category !== 'vehicleSkin') { const size = bounds.getSize(new THREE.Vector3()).length(); camera.position.multiplyScalar(Math.max(.45, size / .85)); controls.minDistance = Math.max(.25, size * .6); } fitCarrier(); controls.target.set(0, 0, 0); controls.update(); setStatus('');
    };
    if (item.category === 'vehicleSkin') mount(buildVehicleModel(vehicle, item.id));
    else if (item.category === 'rig' || item.category === 'plate') mount(armorModel(item));
    else if (item.category === 'grenadeSkin') mount(buildGrenadeSet(item.throwables).root);
    else if (item.category === 'mobilityAid') mount(mobilityModel(item.id));
    else if (item.category === 'vision') mount(visionModel(item));
    else if (item.grenade) { const grenade = buildGrenadeModel(item.id); if (grenade) mount(grenade.root); }
    else if (food) { const meal = buildFoodModel(item.id); if (meal) mount(meal.root); else setStatus('Preview unavailable for this item.'); }
    else if (kit) mount(buildUtilityModel(item.id)!.root);
    else if (buildServiceWeaponId(JSON.parse(signature).id)) mount(buildServiceWeapon(JSON.parse(signature).id)!);
    else void new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}models/field-kit/${JSON.parse(signature).id}.glb`).then(gltf => mount(openLoadedPort(gltf.scene, JSON.parse(signature).id))).catch(() => { if (!disposed) setStatus('Preview failed to load.'); });
    const render = () => { if (disposed) return; controls.update(); if (studio && model) reflections.render(studio, camera, camera, getWeaponSight(model)?.reflection, true, performance.now() / 1000); renderer.render(scene, camera); frame = requestAnimationFrame(render); }; render();
    return () => { disposed = true; cancelAnimationFrame(frame); observer.disconnect(); controls.dispose(); undress?.(); if (model) disposeModel(model); studio?.dispose(); reflections.dispose(); renderer.dispose(); renderer.domElement.remove(); };
  }, [item.id, item.category, item.name, signature, vehicle, retry, gear, food, kit]);
  return <div className="armory-preview"><div ref={host} className="armory-preview-canvas" />{status ? <div className="armory-preview-status" role="status">{status}{status.includes('failed') && <button onClick={() => setRetry(n => n + 1)}>Retry preview</button>}</div> : <span className="armory-orbit-hint">DRAG TO INSPECT · SCROLL TO ZOOM</span>}{!!fittings.length && <ul className="armory-preview-fittings" aria-label="Hardware fitted to this weapon">{fittings.map(fitting => <li key={fitting.part}>{fitting.label}</li>)}</ul>}<span className="armory-preview-mark">SG / EQUIPMENT DIVISION</span></div>;
}
