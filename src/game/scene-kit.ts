import { takeAllSteps, type Steps } from './district-standby';
import { walkableBox } from './walkable-box';
import { treePart, batchTrees, animateTrees } from './tree-wind';
import { foliageDriftSteps } from './ambient-drift';
import { createPalmKit, type PalmKit } from './palm-models';
import type { PalmSpecies } from './palm-species';
import { createPlantKit, type PlantKit } from './plant-models';
import type { PlantSpecies } from './plant-species';
import * as THREE from 'three';
import { createDistrictWater, isWaterObject, type WaterLook, type WaterMaterial } from './water';
import type { Obstacle } from './region-collision';
import type { RegionStamp, RegionWorld } from './regions';
import { districtLook, surfaceHash, type DistrictLook, type LookPresetId } from './district-look';
import { KERB, ROAD_LINE, minRadius, snapFootprint, snapModuleBox } from './block-module';
import { captureStagePart, captureStageState, type StageZone } from './stage-parts';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PlanPoint } from './level-plan';
import { CROSSING, type GridKerbedStreets } from './kerbed-streets';
import { createLifeSize, type SolidBox } from './life-size';
import { buildStreetGround, quad } from './street-ground';

/** What a sign says and in what colours. */
export interface Lettering { text: string; color: string; textColor: string; font?: string; maxWidth?: number }
/** A sign's face, or nothing where there is no canvas to paint it on. */
export function letteringTexture({ text, color, textColor, font, maxWidth }: Lettering) {
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas'), ctx = canvas?.getContext('2d'); if (!canvas || !ctx) return null;
  canvas.width = 768; canvas.height = 128;
  ctx.fillStyle = color; ctx.fillRect(0, 0, 768, 128);
  ctx.fillStyle = textColor; ctx.font = font ?? 'bold 54px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 384, 66, maxWidth ?? 740);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; return texture;
}

export interface SceneKitOptions {
  /** Sky and fog colour; districts pick their own daylight. */
  background: string;
  fogNear: number;
  fogFar: number;
  /** Fog colour when it is not the sky's. */
  fogColor?: string;
  sun?: { x: number; y: number; z: number; color?: string; intensity?: number };
  /** `extent` is the half width of the sun's shadow box and `depth` its half height, when that differs. */
  shadow?: { extent: number; far: number; depth?: number; near?: number; bias?: number; normalBias?: number };
  hemisphere?: { sky: string; ground: string; intensity: number };
  /**
   * The district's look (`district-look`): gradient sky, clouds, height haze, baked indirect light and a
   * colour grade. A preset name takes that preset with the hue of `background`; pass `districtLook(...)`
   * to override fields, or a full `DistrictLook`.
   */
  look?: LookPresetId | DistrictLook;
  /** Build on the block module (docs/SHAPE-LANGUAGE.md). New districts set this. */
  module?: boolean;
}

interface StreetGridOptions {
  ew: readonly number[]; ns: readonly number[]; edgeX: number; edgeZ: number;
  asphalt: THREE.Material; line: THREE.Material; kerb?: THREE.Material; width?: number; loop?: boolean;
}
/** A street grid laid at street level: the district's `gridStreets`, and what `buildStreetGround` asks for. */
export interface KerbedGridOptions {
  streets: GridKerbedStreets;
  /** Names the district's kept geometry. */
  key: string;
  /** The land the streets are cut out of: every street lies within it. */
  land: readonly PlanPoint[];
  /** The pavement's level: -0.006 when not given, a little over the -0.018 the ground cover lays a district's base
   * slab at, so the slab never shows through a footway, and what it lays on the road is not buried in the tarmac. */
  pave?: number;
  /** The ground's own height off the streets, for a district that is not flat. */
  base?: (x: number, z: number) => number;
  water?: (x: number, z: number) => boolean;
  within?: (x: number, z: number) => boolean;
  /** Turf for the grass verges, in a district whose own ground is not grass. */
  turf?: THREE.Material;
}
export interface KerbedGrid {
  ground: ReturnType<typeof buildStreetGround>;
  /**
   * A flat rectangle of the district's own ground (its base slab, a lawn), cut back to the kerb and round the district's
   * water, which a box laid there would have been cut round by the ground cover. It is laid when `furnish` is called,
   * once the water is all there. The base slab lies at -0.018, where the ground cover puts one.
   */
  lay(name: string, material: THREE.Material, minX: number, minZ: number, maxX: number, maxZ: number, y?: number): void;
  /**
   * Finishes the street ground and places what stands on it, once the district's colliders are all built: a tree for
   * each verge station and two bollards either side of each crossing, where nothing stands and `clear` (see
   * `streetKeepClear`) allows. `tree` plants one (and gives it its collider); bollards are the kit's unless given.
   */
  furnish(options: { clear: (x: number, z: number, room: number) => boolean; tree: (x: number, z: number, species: number) => void; bollard?: (x: number, z: number) => void }): void;
}

/**
 * Shared primitives for authored districts: tracked geometry and materials,
 * axis-aligned colliders, canvas signs and the instanced-batch/dispose pass.
 * Every district builds on it; Marina, Raffles and Queenstown came first and
 * keep their exact authored shapes by leaving `module` off.
 *
 * With `module: true`, boxes and colliders are built on the block module
 * (docs/SHAPE-LANGUAGE.md): both edges snap to the 0.1 m detail grid, nothing
 * is modelled thinner than 0.1 m, and a box and a collider authored with the
 * same numbers stay identical. Wrap landmark geometry in `freeform(() => ...)`
 * to keep it exact. Districts not yet converted build exactly as authored.
 */
export function createSceneKit(options: SceneKitOptions) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(options.background);
  scene.fog = new THREE.Fog(options.fogColor ?? options.background, options.fogNear, options.fogFar);
  if (options.look) scene.userData.districtLook = typeof options.look === 'string' ? districtLook(options.look, options.background) : options.look;
  if (options.module) scene.userData.blockModule = true;
  const sky = options.hemisphere ?? { sky: '#f1f8ff', ground: '#787366', intensity: 1.8 };
  scene.add(new THREE.HemisphereLight(sky.sky, sky.ground, sky.intensity));
  const sunOptions = options.sun ?? { x: -110, y: 190, z: 100 };
  const sun = new THREE.DirectionalLight(sunOptions.color ?? '#fff1dd', sunOptions.intensity ?? 2);
  sun.position.set(sunOptions.x, sunOptions.y, sunOptions.z);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = options.shadow?.normalBias ?? 0.22;
  const extent = options.shadow?.extent ?? 230, depth = options.shadow?.depth ?? extent;
  Object.assign(sun.shadow.camera, { left: -extent, right: extent, top: depth, bottom: -depth, far: options.shadow?.far ?? 540 });
  if (options.shadow?.near !== undefined) sun.shadow.camera.near = options.shadow.near;
  if (options.shadow?.bias !== undefined) sun.shadow.bias = options.shadow.bias;
  scene.add(sun);

  const onModule = options.module === true;
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [], textures: THREE.Texture[] = [];
  const obstacles: Obstacle[] = [];
  const geo = <T extends THREE.BufferGeometry>(geometry: T) => { geometries.push(geometry); return geometry; };
  const mat = (color: string, roughness = 0.76, metalness = 0) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    materials.push(material); return material;
  };
  /** Track a material made some other way (a clone, a basic material) so the district's dispose frees it. */
  const keep = <T extends THREE.Material>(material: T) => { materials.push(material); return material; };
  const waters: WaterMaterial[] = [];
  /** Water of a kind (`WATER_KINDS`), or of a colour where it is none of them, on the surface shader every district shares (water.ts). `depth` asks water-beds for a shallower bed than its default, `relief` for an uneven one with mounds up to that high. */
  const water = (look: WaterLook, surface: { choppiness?: number; falls?: boolean; depth?: number; relief?: number } = {}) => {
    const material = createDistrictWater(look, { sun: sun.position, background: options.background, ...surface });
    materials.push(material); waters.push(material); return material;
  };
  const unit = geo(new THREE.BoxGeometry(1, 1, 1));
  const cylinderGeo = geo(new THREE.CylinderGeometry(1, 1, 1, 10));
  const crownGeo = geo(new THREE.IcosahedronGeometry(1, 1));

  let freeformDepth = onModule ? 0 : 1;
  /** Build landmark geometry exactly as authored, off the module grid. */
  function freeform<T>(build: () => T): T {
    freeformDepth++;
    try { return build(); } finally { freeformDepth--; }
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material, parent: THREE.Object3D = scene, shadow = false) {
    const mesh = new THREE.Mesh(unit, material);
    if (freeformDepth) { mesh.position.set(x, y, z); mesh.scale.set(w, h, d); }
    else { const b = snapModuleBox(x, y, z, w, h, d); mesh.position.set(b.x, b.y, b.z); mesh.scale.set(b.w, b.h, b.d); }
    mesh.castShadow = shadow; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  function cylinder(x: number, y: number, z: number, r: number, h: number, material: THREE.Material, parent: THREE.Object3D = scene) {
    const mesh = new THREE.Mesh(cylinderGeo, material);
    const radius = freeformDepth ? r : minRadius(r);
    mesh.position.set(x, y, z); mesh.scale.set(radius, h, radius);
    mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  function beam(a: THREE.Vector3, b: THREE.Vector3, r: number, material: THREE.Material) {
    const mesh = cylinder(0, 0, 0, r, a.distanceTo(b), material);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    return mesh;
  }
  /** Axis-aligned footprint. Keep these clear of every displayed road centreline. */
  function solid(x: number, z: number, w: number, d: number) {
    const footprint = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 };
    obstacles.push(freeformDepth ? footprint : snapFootprint(footprint));
  }
  function standOn(mesh: THREE.Mesh, minY = 0) {
    obstacles.push(walkableBox(mesh, minY));
  }
  function blob(x: number, y: number, z: number, sx: number, sy: number, sz: number, material: THREE.Material, parent: THREE.Object3D = scene) {
    const mesh = new THREE.Mesh(crownGeo, material);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.castShadow = true; parent.add(mesh); return mesh;
  }
  /** `style.parent` hangs the panel on that group instead of the scene; `font` and `maxWidth` set the lettering. */
  function sign(text: string, x: number, y: number, z: number, w = 16, h = 2, color = '#235749', textColor = '#fff9e8', style: { parent?: THREE.Object3D; font?: string; maxWidth?: number } = {}) {
    // The panel is built whether or not a canvas can be had: it stops a round and a line of sight, so a
    // headless copy of the district (tests, the simulation worker) must hold it too. Only the lettering is optional.
    const material = new THREE.MeshBasicMaterial(); materials.push(material);
    const lettering: Lettering = { text, color, textColor, ...(style.font ? { font: style.font } : {}), ...(style.maxWidth ? { maxWidth: style.maxWidth } : {}) }, texture = letteringTexture(lettering);
    if (texture) { textures.push(texture); material.map = texture; } else material.color.set(color);
    const panel = new THREE.Mesh(geo(new THREE.PlaneGeometry(w, h)), material); panel.userData.lettering = lettering;
    panel.position.set(x, y, z); (style.parent ?? scene).add(panel); return panel;
  }
  /** A painted wall panel facing `yaw` (0 faces +z). `draw` paints a canvas 512 pixels wide in the panel's
   * proportions over `color`; a headless copy of the district keeps the flat colour, as a sign does. */
  function painting(x: number, y: number, z: number, w: number, h: number, yaw: number, color: string, draw: (ctx: CanvasRenderingContext2D, width: number, height: number) => void) {
    const material = new THREE.MeshBasicMaterial(); materials.push(material);
    const canvas = typeof document === 'undefined' ? null : document.createElement('canvas'), ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      canvas.width = 512; canvas.height = Math.max(64, Math.round(512 * h / w));
      ctx.fillStyle = color; ctx.fillRect(0, 0, canvas.width, canvas.height); draw(ctx, canvas.width, canvas.height);
      const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; textures.push(texture); material.map = texture;
    } else material.color.set(color);
    const panel = new THREE.Mesh(geo(new THREE.PlaneGeometry(w, h)), material);
    panel.position.set(x, y, z); panel.rotation.y = yaw; scene.add(panel); return panel;
  }
  function tree(x: number, z: number, h: number, trunk: THREE.Material, leaf: THREE.Material) {
    treePart(box(x, h / 2, z, 0.6, h, 0.6, trunk, scene, true), x, 0, z, h); solid(x, z, 0.8, 0.8);
    for (let i = 0; i < 3; i++) treePart(blob(x + (i - 1) * 1.7, h + i % 2, z, 3.6, 2.5, 3.5, leaf), x, 0, z, h, 1);
  }
  let palms: PalmKit | undefined;
  /**
   * A palm of a named species (palm-species.ts), rooted at the ground with its fronds leaving the trunk
   * `height` metres up. No collider: the district says how much room the trunk takes with `solid`.
   */
  function palm(species: PalmSpecies, x: number, z: number, height?: number, base = 0) {
    palms ??= createPalmKit({ geometry: geo, material: m => materials.push(m) });
    return palms.place(species, scene, x, base, z, height);
  }
  let plants: PlantKit | undefined;
  /**
   * A broadleaf tree or herb clump of a named species (plant-species.ts), rooted at the ground and scaled to
   * stand `height` metres tall. No collider: the district says how much room the trunk and its buttresses take.
   */
  function plant(species: PlantSpecies, x: number, z: number, height?: number, base = 0) {
    plants ??= createPlantKit({ geometry: geo, material: m => materials.push(m) });
    return plants.place(species, scene, x, base, z, height);
  }
  /** Simple animated bystander. Groups are never batched, so they can move. */
  function walker(x: number, z: number, shirt: THREE.Material, skin: THREE.Material, legs: THREE.Material) {
    return freeform(() => walkerFigure(x, z, shirt, skin, legs));
  }
  /** Bystanders and the car keep their own proportions, off the module. */
  function walkerFigure(x: number, z: number, shirt: THREE.Material, skin: THREE.Material, legs: THREE.Material) {
    const person = new THREE.Group();
    box(0, 1.1, 0, 0.5, 0.7, 0.35, shirt, person);
    box(0, 1.7, 0, 0.33, 0.35, 0.33, skin, person);
    for (const side of [-0.16, 0.16]) box(side, 0.4, 0, 0.16, 0.8, 0.18, legs, person);
    person.position.set(x, 0, z); scene.add(person); return person;
  }
  /** The car; `rear` is the bumper strip's material when it is not the roof trim's. */
  function car(body: THREE.Material, glass: THREE.Material, trim: THREE.Material, dark: THREE.Material, rear = trim) {
    return freeform(() => carModel(body, glass, trim, dark, rear));
  }
  function carModel(body: THREE.Material, glass: THREE.Material, trim: THREE.Material, dark: THREE.Material, rear: THREE.Material) {
    const group = new THREE.Group(); scene.add(group);
    box(0, 0.7, 0, 1.8, 0.65, 3.4, body, group, true);
    box(0, 1.18, 0.1, 1.5, 0.62, 1.65, glass, group);
    box(0, 1.51, 0.1, 1.6, 0.13, 1.85, trim, group);
    box(0, 0.65, -1.74, 1.55, 0.2, 0.08, rear, group);
    const wheelGeo = geo(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 10));
    for (const x of [-0.94, 0.94]) for (const z of [-1.05, 1.05]) {
      const wheel = new THREE.Mesh(wheelGeo, dark); wheel.rotation.z = Math.PI / 2; wheel.position.set(x, 0.38, z); group.add(wheel);
    }
    group.visible = false; return group;
  }
  /**
   * Orthogonal street grid with centre lines, kerbs and a perimeter loop.
   * Returns nothing to collide with: districts place their own footprints
   * clear of these centrelines. Lines are module road paint (0.2 m wide,
   * 5 m dashes on a 12 m pitch) and kerbs are a module kerb high.
   *
   * Between junctions each carriageway also gets a darker gutter strip and a
   * solid edge line along both sides. Where two grid roads cross, every arm
   * gets a zebra crossing and a stop line on the approaching half (traffic
   * keeps left). All of it is flat paint: nothing here collides or gives cover.
   *
   * With `kerbed`, the grid is laid at street level instead (docs/STREET-LEVEL.md): see `kerbedGrid`.
   */
  function streetGrid(options: StreetGridOptions & { kerbed: KerbedGridOptions }): KerbedGrid;
  function streetGrid(options: StreetGridOptions): void;
  function streetGrid(options: StreetGridOptions & { kerbed?: KerbedGridOptions }): KerbedGrid | void {
    if (options.kerbed) return kerbedGrid(options.asphalt, options.kerbed);
    const { ew, ns, edgeX, edgeZ, asphalt, line, kerb, loop = true } = options;
    const width = options.width ?? 16, half = width / 2 + 2.5;
    const lineWidth = onModule ? ROAD_LINE.width : 0.16, dash = onModule ? ROAD_LINE.dash : 5;
    const kerbHeight = onModule ? KERB.height : 0.22, kerbY = onModule ? KERB.height / 2 : 0.12;
    const runs = (edge: number, crossings: readonly number[]) => {
      let spans: [number,number][] = [[-edge,edge]];
      for (const cross of crossings) spans = spans.flatMap(([a,b]) => {
        const lo=Math.max(a,cross-width/2),hi=Math.min(b,cross+width/2);
        return hi<=lo?[[a,b] as [number,number]]:[[a,lo],[hi,b]].filter(([from,to])=>to-from>1e-5) as [number,number][];
      });
      return spans;
    };
    const horizontal = runs(edgeX, [...ns, ...(loop?[-edgeX,edgeX]:[])]);
    const vertical = runs(edgeZ, [...ew, ...(loop?[-edgeZ,edgeZ]:[])]);
    const gutter = mat(`#${(asphalt as THREE.MeshStandardMaterial).color.clone().multiplyScalar(.7).getHexString()}`, .95);
    const gutterWidth = 0.5, edgeInset = 1, stripe = 0.5, crossing = 3, setback = 1;
    const iron = mat('#24282a', .7, .35);
    /** Paint along one stretch of road between junctions. `along` maps (distance along, offset across) to x and z. */
    const dress = (from: number, to: number, centre: number, stops: readonly number[], place: (along: number, across: number, length: number, breadth: number, material: THREE.Material, lift?: number) => void) => {
      if (to - from < 2) return;
      for (const side of [-1, 1]) {
        place((from + to) / 2, centre + side * (width / 2 - gutterWidth / 2), to - from, gutterWidth, gutter, .075);
        place((from + to) / 2, centre + side * (width / 2 - edgeInset), to - from, lineWidth, line);
      }
      // Ironwork: a drain grate in each gutter every 24 m, staggered side to side, and a manhole cover in one
      // lane about every 40 m, placed from the stretch's own position so a district builds the same every time.
      for (let at = from + 7, n = 0; at < to - 4; at += 24, n++) for (const side of [-1, 1]) place(at + (side > 0 ? 12 : 0) < to - 4 ? at + (side > 0 ? 12 : 0) : at, centre + side * (width / 2 - gutterWidth / 2), 0.8, 0.4, iron, .1);
      for (let at = from + 15; at < to - 8; at += 41) {
        const lane = surfaceHash(Math.round(at), Math.round(centre)) > .5 ? 1 : -1;
        place(at, centre + lane * width / 4, 0.9, 0.9, iron, .1);
      }
      for (const [end, toward] of [[from, 1], [to, -1]] as const) {
        // Only where this stretch meets another grid road, and only when it is long enough to hold both ends' paint.
        if (!stops.some(stop => Math.abs(Math.abs(end - stop) - width / 2) < 1e-3) || to - from < 2 * (setback + crossing + 2)) continue;
        const near = end + toward * setback, far = near + toward * crossing;
        for (let across = -width / 2 + gutterWidth + stripe; across < width / 2 - gutterWidth - stripe / 2; across += stripe * 2) place((near + far) / 2, centre + across, crossing, stripe, line);
        // Traffic keeps left: a stretch entered at `from` is left by the lane on its far side.
        place(far + toward * 1, centre + toward * width / 4, 0.4, width / 2 - gutterWidth, line);
      }
    };
    for (const z of ew) {
      box(0, 0, z, edgeX * 2, 0.12, width, asphalt);
      for (let x = -edgeX + 6; x < edgeX; x += 12) box(x, 0.09, z, dash, 0.025, lineWidth, line);
      if (kerb) for (const side of [-half, half]) for (const [a,b] of horizontal) box((a+b)/2, kerbY, z + side, b-a, kerbHeight, 3, kerb);
      for (const [a,b] of horizontal) dress(a, b, z, ns, (along, across, length, breadth, material, lift = .09) => box(along, lift, across, length, 0.025, breadth, material));
    }
    for (const x of ns) {
      box(x, 0, 0, width, 0.12, edgeZ * 2, asphalt);
      for (let z = -edgeZ + 6; z < edgeZ; z += 12) box(x, 0.09, z, lineWidth, 0.025, dash, line);
      if (kerb) for (const side of [-half, half]) for (const [a,b] of vertical) box(x + side, kerbY, (a+b)/2, 3, kerbHeight, b-a, kerb);
      for (const [a,b] of vertical) dress(a, b, x, ew, (along, across, length, breadth, material, lift = .09) => box(across, lift, along, breadth, 0.025, length, material));
    }
    if (!loop) return;
    for (const z of [-edgeZ, edgeZ]) {
      box(0, 0, z, edgeX * 2 + width, 0.12, width, asphalt);
      for (let x = -edgeX; x < edgeX; x += 12) box(x, 0.09, z, dash, 0.025, lineWidth, line);
    }
    for (const x of [-edgeX, edgeX]) {
      box(x, 0, 0, width, 0.12, edgeZ * 2, asphalt);
      for (let z = -edgeZ; z < edgeZ; z += 12) box(x, 0.09, z, lineWidth, 0.025, dash, line);
    }
  }

  const streetUndo: (() => void)[] = [];
  /**
   * The grid at street level (street-ground): its carriageways a kerb below the pavements, each road finished as the
   * district's `gridStreets` says. The street ground draws the kerbs, footways, verges, yellow lines, gratings and
   * crossings; this adds what a grid has of its own, between junctions: a two-lane road's broken centre line, a
   * four-lane road's double centre line and lane lines, a stop line on each arm that gives way at a junction it
   * crosses (traffic keeps left), and manhole covers. Nothing else of the old grid is drawn: no tarmac slabs, pavement
   * strips, gutters or junction zebras.
   *
   * The district's own ground must stop at the kerb: `lay` puts down a flat rectangle of it (the base slab, a lawn)
   * cut back to the kerb, and `furnish`, called once everything that collides is built, plants the verges' trees and
   * stands the crossings' bollards where they fit.
   */
  function kerbedGrid(asphalt: THREE.Material, kerbed: KerbedGridOptions): KerbedGrid {
    const { streets, key, turf } = kerbed, list = streets.streets, white: number[] = [], iron = mat('#24282a', .7, .35);
    const pave = kerbed.pave ?? -.006, road = pave - streets.drop, base = kerbed.base ?? (() => 0);
    const lawns: THREE.BufferGeometry[][] = [];
    /** A rectangle less what stands in it (water, a crossing's paved landing), as rectangles: the cells between their edges that none covers. */
    const dry = ([minX, minZ, maxX, maxZ]: readonly [number, number, number, number], water: readonly THREE.Box3[]) => {
      const holes = water.filter(w => w.max.x > minX && w.min.x < maxX && w.max.z > minZ && w.min.z < maxZ);
      const xs = [...new Set([minX, maxX, ...holes.flatMap(w => [w.min.x, w.max.x]).filter(x => x > minX && x < maxX)])].sort((a, b) => a - b);
      const zs = [...new Set([minZ, maxZ, ...holes.flatMap(w => [w.min.z, w.max.z]).filter(z => z > minZ && z < maxZ)])].sort((a, b) => a - b);
      const out: [number, number, number, number][] = [];
      for (let j = 1; j < zs.length; j++) {
        let run: [number, number, number, number] | undefined;
        for (let i = 1; i < xs.length; i++) {
          const cx = (xs[i - 1] + xs[i]) / 2, cz = (zs[j - 1] + zs[j]) / 2;
          if (holes.some(w => cx > w.min.x && cx < w.max.x && cz > w.min.z && cz < w.max.z)) { run = undefined; continue; }
          if (run) run[2] = xs[i]; else out.push(run = [xs[i - 1], zs[j - 1], xs[i], zs[j]]);
        }
      }
      return out;
    };
    /** Each crossing's dropped kerbs and the paving they slope down across, either side: the district's own ground
     * (a lawn, the verges' turf) is left out there, so it never shows through the slope. Grid streets run square. */
    const landings = streets.crossings.flatMap(c => [-1, 1].map(side => {
      // As far as the paving goes: on a narrow footway the slope runs on into the district's ground, draped on it.
      const s = list.find(street => street.id === c.road)!, paved = .3 + (s.verge === 'none' ? 0 : s.vergeWidth ?? 1.5) + (s.footwayWidth ?? 3);
      const along = CROSSING.half + CROSSING.flare + .3, near = c.half - .1, far = c.half + Math.min(CROSSING.reach + .3, paved);
      const corners = [[-along, side * near], [along, side * far]].map(([u, v]) => [c.x + c.tx * u - c.tz * v, c.z + c.tz * u + c.tx * v]);
      return new THREE.Box3(new THREE.Vector3(Math.min(corners[0][0], corners[1][0]), -1, Math.min(corners[0][1], corners[1][1])), new THREE.Vector3(Math.max(corners[0][0], corners[1][0]), 1, Math.max(corners[0][1], corners[1][1])));
    }));
    for (const s of list) {
      const along = s.axis === 'x' ? 0 : 1, from = s.line[0][along], to = s.line[s.line.length - 1][along], centre = s.line[0][1 - along];
      /** A point `t` along the road and `off` to the left of travel towards its far end. */
      const at = (t: number, off: number) => s.axis === 'x' ? [t, centre - off] as const : [centre + off, t] as const;
      const mark = (t: number, off: number, length: number, breadth: number) => { const [x, z] = at(t, off); quad(white, x, z, s.axis === 'x' ? 1 : 0, s.axis === 'x' ? 0 : 1, length / 2, breadth / 2); };
      // Where other roads meet this one: the stretch of it they take, and whether they carry on across it. A line
      // that ends on a ring stops short of it (`gridStreets`), so a metre's play.
      const junctions = list.filter(o => o.axis !== s.axis).map(o => {
        const where = o.line[0][along], a = o.line[0][1 - along], b = o.line[o.line.length - 1][1 - along];
        return { where, half: o.width / 2, meets: where > from - 1 && where < to + 1 && centre > a - 1 && centre < b + 1, through: centre > a + 1 && centre < b - 1 };
      }).filter(j => j.meets);
      let spans: [number, number][] = [[from, to]];
      for (const j of junctions) spans = spans.flatMap(([a, b]) => {
        const lo = Math.max(a, j.where - j.half), hi = Math.min(b, j.where + j.half);
        return hi <= lo ? [[a, b] as [number, number]] : ([[a, lo], [hi, b]] as [number, number][]).filter(([p, q]) => q - p > 1e-5);
      });
      const zebras = streets.crossings.filter(c => c.road === s.id).map(c => along ? c.z : c.x);
      const clear = (t: number, room: number) => zebras.every(z => Math.abs(z - t) > room);
      const side: THREE.BufferGeometry[][] = [[], []];
      for (const [p, q] of spans) {
        if (q - p < 2) continue;
        if (s.lanes === 4) {
          // A double line down the middle, in 2 m pieces so it breaks at a crossing, and a broken line between each pair of lanes.
          for (let t = p + 3; t < q - 2; t += 2) if (clear(t, 4)) for (const off of [-.12, .12]) mark(t, off, 2, .1);
          for (let t = p + 6; t < q - 4; t += 9) if (clear(t, 5.5)) for (const lane of [-1, 1]) mark(t, lane * s.width / 4, 3.4, .12);
        } else for (let t = p + 6; t < q - 4; t += 9) if (clear(t, 5)) mark(t, 0, 3.4, .12);
        // A manhole cover in one lane about every 40 m, placed from the stretch's own position.
        for (let t = p + 15; t < q - 8; t += 41) {
          const lane = surfaceHash(Math.round(t), Math.round(centre)) > .5 ? 1 : -1, [x, z] = at(t, lane * s.width / 4);
          box(x, road + base(x, z) + .008, z, .9, .025, .9, iron);
        }
        if (q - p >= 14) for (const [end, toward] of [[p, 1], [q, -1]] as const) {
          const junction = junctions.find(j => Math.abs(Math.abs(end - j.where) - j.half) < 1e-3);
          if (!junction?.through || !clear(end, 12)) continue;
          // Traffic coming up to the junction at this end keeps to its left, which is this side of the line.
          mark(end + toward * 2, -toward * s.width / 4, .3, s.width / 2 - 1.2);
        }
        if (turf && s.verge === 'grass') {
          // The verge's own turf, between junctions, where the district's ground is not grass: a piece for each side
          // of each street, which the ground cover reads as a small lawn by its own outline.
          const verge = s.vergeWidth ?? 1.5, inner = s.width / 2 + .3, a = p + 4.2, b = q - 4.2;
          if (b - a > 1) [-1, 1].forEach((sign, n) => {
            const [x0, z0] = at(a, sign * inner), [x1, z1] = at(b, sign * (inner + verge));
            for (const [px0, pz0, px1, pz1] of dry([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)], landings))
              side[n].push(new THREE.PlaneGeometry(px1 - px0, pz1 - pz0).rotateX(-Math.PI / 2).translate((px0 + px1) / 2, pave, (pz0 + pz1) / 2).toNonIndexed());
          });
        }
      }
      lawns.push(...side.filter(parts => parts.length));
    }
    const ground = buildStreetGround({ scene, geo, material: m => { materials.push(m); }, texture: t => { textures.push(t); } }, streets, {
      key, land: kerbed.land, tarmac: asphalt, pave, base: kerbed.base, water: kerbed.water, within: kerbed.within,
      markings: [{ triangles: white, color: 'white' }],
    });
    /** A flat piece of the district's own ground, cut back to the kerb and read by the ground cover by its own outline. */
    const cut = (name: string, geometry: THREE.BufferGeometry, material: THREE.Material) => {
      const mesh = new THREE.Mesh(geo(ground.offRoad(name, geometry)), material);
      mesh.receiveShadow = true; mesh.userData.exactFootprint = true; scene.add(mesh); return mesh;
    };
    if (turf) lawns.forEach((parts, n) => { cut(`verge-turf-${n}`, mergeGeometries(parts, false)!, turf); parts.forEach(g => g.dispose()); });
    const laid: { name: string; material: THREE.Material; rect: readonly [number, number, number, number]; y: number }[] = [];
    return {
      ground,
      lay(name, material, minX, minZ, maxX, maxZ, y = -.018) { laid.push({ name, material, rect: [minX, minZ, maxX, maxZ], y }); },
      furnish({ clear, tree: plantTree, bollard }) {
        scene.updateMatrixWorld(true);
        const water: THREE.Box3[] = [...landings];
        scene.traverse(o => { if (o instanceof THREE.Mesh && isWaterObject(o)) { const b = new THREE.Box3().setFromObject(o); if (Math.abs(b.max.y) < .6) water.push(b); } });
        for (const { name, material, rect, y } of laid) {
          const parts = dry(rect, water).map(([x0, z0, x1, z1]) => new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, y, (z0 + z1) / 2).toNonIndexed());
          if (!parts.length) continue;
          cut(name, mergeGeometries(parts, false)!, material); parts.forEach(g => g.dispose());
        }
        const placed = ground.finish(); streetUndo.push(placed.dispose);
        const fits = (x: number, z: number, r: number, under: number) => !obstacles.some(o => (o.minY ?? 0) < under && x > o.minX - r && x < o.maxX + r && z > o.minZ - r && z < o.maxZ + r);
        for (const t of placed.trees) if (fits(t.x, t.z, 1.5, 14) && clear(t.x, t.z, 4)) plantTree(t.x, t.z, t.species);
        for (const b of placed.bollards) if (fits(b.x, b.z, .3, 2.5) && clear(b.x, b.z, 2.5)) {
          if (bollard) bollard(b.x, b.z); else freeform(() => { cylinder(b.x, .45 + pave + base(b.x, b.z), b.z, .1, .9, iron); solid(b.x, b.z, .25, .25); });
        }
      },
    };
  }

  const stageInstances: THREE.InstancedMesh[] = [];
  /**
   * Mark what `build` adds as a stage part: a named piece of the district a Levolution event may act on
   * (docs/LEVOLUTION.md). Build it as usual inside the callback. Trees do not belong in a part.
   */
  function stage(id: string, options: { tags?: readonly string[]; zones?: readonly StageZone[] }, build: () => void) {
    stageInstances.push(...captureStagePart({ scene, obstacles }, id, options.tags ?? [], build, options.zones));
  }
  /** An alternative state of a stage part, built beside it from the same position and kept out of the world until an event sets it. */
  function stageState(id: string, state: string, build: () => void) {
    stageInstances.push(...captureStageState({ scene, obstacles }, id, state, build));
  }

  function stampRings(list: readonly RegionStamp[], material: THREE.Material) {
    const stampGeo = geo(new THREE.TorusGeometry(1.15, 0.16, 5, 20));
    return list.map(stamp => {
      const mesh = new THREE.Mesh(stampGeo, material);
      mesh.position.set(stamp.x, 2.2, stamp.z); scene.add(mesh); return mesh;
    });
  }

  /**
   * Merge repeated static meshes into instanced draws, then hand back the
   * region world. Anything parented to a Group stays individually animatable.
   * `beforeBatch` runs first, while every mesh is still its own (a district that
   * moves its scenery onto terrain does it there). `foliageColors` are the leaf
   * colours drift is drawn in. With `receiveShadows`, meshes batch whether or not
   * they took shadows, and every batch takes them.
   */
  type Finish<Stamp> = { car: THREE.Object3D; stamps: Stamp[]; animate: (time: number) => void; beforeBatch?: () => void; foliageColors?: readonly string[]; receiveShadows?: boolean };
  /** Furniture at the size it is in life, merged when the district is finished (life-size.ts). */
  const life = createLifeSize({ scene, geo });
  /** Colliders for what a piece of furniture fills, standing on ground `y` high. */
  const fill = (solids: readonly SolidBox[], y = 0) => solids.forEach(s => obstacles.push({ minX: s.x - s.w / 2, maxX: s.x + s.w / 2, minZ: s.z - s.d / 2, maxZ: s.z + s.d / 2, minY: y, maxY: y + s.h }));
  const finish = <Stamp extends THREE.Object3D = THREE.Mesh>(parts: Finish<Stamp>) => takeAllSteps(finishSteps(parts));
  /** `finish`, able to stop between its pieces. */
  function* finishSteps<Stamp extends THREE.Object3D = THREE.Mesh>({ car: carGroup, stamps, animate, beforeBatch, foliageColors, receiveShadows = false }: Finish<Stamp>): Steps<RegionWorld & { stamps: Stamp[] }> {
    beforeBatch?.(); const undoFurniture = life.finish(); yield 'furniture';
    yield* foliageDriftSteps(scene, foliageColors); yield 'foliage';
    scene.userData.authoredMeshCount = scene.children.filter(child => child instanceof THREE.Mesh).length;
    const batches = new Map<string, THREE.Mesh[]>(), instances = batchTrees(scene, geo, m => materials.push(m)); yield 'trees';
    for (const child of [...scene.children]) {
      if (!(child instanceof THREE.Mesh) || child instanceof THREE.InstancedMesh || Array.isArray(child.material) || (stamps as THREE.Object3D[]).includes(child)) continue;
      const key = `${child.geometry.uuid}:${child.material.uuid}:${child.castShadow}${receiveShadows ? '' : `:${child.receiveShadow}`}`;
      const batch = batches.get(key) ?? []; batch.push(child); batches.set(key, batch);
    }
    for (const batch of batches.values()) {
      if (batch.length < 2) continue;
      const merged = new THREE.InstancedMesh(batch[0].geometry, batch[0].material, batch.length);
      merged.castShadow = batch[0].castShadow; merged.receiveShadow = receiveShadows || batch[0].receiveShadow;
      // Thermal vision swaps a cover mesh's material, so the instanced copy keeps the mark.
      if (batch[0].userData.visualCover) merged.userData.visualCover = true;
      batch.forEach((mesh, index) => { mesh.updateMatrix(); merged.setMatrixAt(index, mesh.matrix); scene.remove(mesh); });
      merged.computeBoundingSphere(); scene.add(merged); instances.push(merged);
    }
    return {
      scene, obstacles, car: carGroup, stamps,
      animate(time: number) {
        animateTrees(scene, time);
        waters.forEach(material => material.userData.setTime(time));
        stamps.forEach((stamp, index) => {
          stamp.rotation.y = time * 0.7;
          stamp.position.y = 2.2 + Math.sin(time * 2 + index) * 0.2;
        });
        animate(time);
      },
      dispose() {
        instances.forEach(mesh => mesh.dispose());
        stageInstances.forEach(mesh => mesh.dispose());
        streetUndo.forEach(undo => undo()); undoFurniture();
        geometries.forEach(geometry => geometry.dispose());
        materials.forEach(material => material.dispose());
        textures.forEach(texture => texture.dispose());
        sun.shadow.dispose();
      },
    };
  }

  return { scene, sun, obstacles, life, fill, unit, geo, mat, keep, water, box, cylinder, beam, blob, solid, standOn, sign, painting, tree, palm, plant, walker, car, streetGrid, stampRings, finish, finishSteps, freeform, stage, stageState, THREE };
}
export type SceneKit = ReturnType<typeof createSceneKit>;
