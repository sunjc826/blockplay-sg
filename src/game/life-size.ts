import * as THREE from 'three';
import { PATCH_SURFACES } from './fps-surfaces';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { accelerateMeshRaycast } from './mesh-raycast';

/**
 * Furniture at the size it is in life, shared by every district (docs/LEVEL-DESIGN.md, "Sizing the world and its props
 * together"). The blocks a district is planned with stay where they are: a row of food stalls or a market counter still
 * takes the ground it took and still stops a walker there. What stands on that ground is drawn as the things a person
 * uses, so that the eye has something to measure the place by.
 *
 * Everything is merged by what it is made of in 128 m squares, coloured by its corners. Nothing here adds a collider,
 * except where `solids` returns the boxes a piece fills: the district says what stops a walker, as it does for its boxes.
 */
export const LIFE_SIZE = {
  /** A cooked food stall: the National Environment Agency's run from 5 to 13 m2. */
  stall: { width: 3, height: 2.9, counter: .9, reach: .7, window: 2.12, board: .55 },
  /** A market stall's counter: waist high and as deep as a shopper can reach over. */
  produce: { width: 2.5, counter: .8, depth: .75 },
  /** A stall on the street under an awning. */
  awning: { counter: .85, depth: .8, back: 2.1, front: 2.3 },
  crate: { width: .6, depth: .4, height: .3 },
  bench: { width: 1.9, depth: .6, seat: .45 },
  table: { width: 1.35, depth: .8, height: .75, seat: .46 },
  stoneTable: { radius: .5, height: .76, seat: .45, reach: .82 },
} as const;
const CELL = 256, FEW = 24000;
/** What a round strikes on each hard part. */
const SURFACES: Partial<Record<Layer, typeof PATCH_SURFACES[number]>> = { tile: 'concrete', goods: 'wood', metal: 'metal', leaf: 'foliage' };
type Layer = 'tile' | 'goods' | 'metal' | 'leaf' | 'lining' | 'boards';
/** A colour by name, or that of one of the district's own materials. */
type Paint = string | THREE.MeshStandardMaterial;
interface Plan { minX: number; maxX: number; minZ: number; maxZ: number }
export interface SolidBox { x: number; z: number; w: number; d: number; h: number }

const DISHES = [
  ['鸡饭', 'CHICKEN RICE', '#b3261e'], ['炒粿条', 'FRIED KWAY TEOW', '#1f5f8b'], ['咖啡 茶', 'DRINKS', '#1d7a5a'], ['鱼圆面', 'FISHBALL NOODLES', '#c77a12'], ['沙爹', 'SATAY', '#7a2f6b'],
  ['粥', 'PORRIDGE', '#2a6f77'], ['叻沙', 'LAKSA', '#c2471c'], ['椰浆饭', 'NASI LEMAK', '#2e6b34'], ['煎饼', 'ROTI PRATA', '#a3591a'], ['甜品', 'DESSERTS', '#a8325a'],
] as const;
const PRODUCE = ['#6f9150', '#c4694a', '#d6b057', '#94b06a', '#765272', '#547a4a', '#ddd4b4'] as const;
const PLASTIC = ['#a9574e', '#5f84a3', '#5b8a72', '#d9d7cd'] as const;
const WALL = '#e4dfd2', TILE = ['#8fb0c9', '#4d6f9c'] as const, STEEL = '#aab3b5', DARK = '#36434a', WHITE = '#e9e7d8', WOOD = '#8a6a4c';
const at = <T>(list: readonly T[], i: number) => list[(i % list.length + list.length) % list.length];
/** The same for the same place on every machine, so the headless copy of a district is the one that is drawn. */
const scatter = (x: number, z: number, n: number) => { const v = Math.sin(x * 12.9898 + z * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); };

/** The painted names and picture menus of the food stalls, two to a dish. */
function menuSheet() {
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas'), ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return null;
  canvas.width = 1024; canvas.height = DISHES.length * 100;
  DISHES.forEach(([name, english, colour], i) => {
    const y = i * 100; ctx.fillStyle = colour; ctx.fillRect(0, y, 512, 100); ctx.fillStyle = '#fff4cf'; ctx.fillRect(0, y, 512, 5); ctx.fillRect(0, y + 95, 512, 5);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = '700 54px "PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif'; ctx.fillText(name, 18, y + 52, 190);
    ctx.font = '800 36px Helvetica,Arial,sans-serif'; ctx.textAlign = 'right'; ctx.fillText(english, 494, y + 52, 290);
    ctx.fillStyle = '#f5edd9'; ctx.fillRect(512, y, 512, 100);
    for (let k = 0; k < 6; k++) {
      const cx = 556 + k * 84; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(cx, y + 44, 34, 28, 0, 0, 7); ctx.fill();
      ctx.fillStyle = at(['#b5542a', '#d9a441', '#6f8f3a', '#8a3b22', '#e0c37a'], k + i); ctx.beginPath(); ctx.ellipse(cx, y + 44, 24, 18, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#8a1f17'; ctx.fillRect(cx - 20, y + 80, 40, 8);
    }
  });
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 4; return texture;
}

/** Four metres square of floor: half-metre tiles, a dark one here and there. */
function floorSheet() {
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas'), ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return null;
  canvas.width = canvas.height = 256; ctx.fillStyle = '#c9c2b1'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { ctx.fillStyle = i % 4 === 1 && j % 4 === 1 ? '#7f8b90' : ['#cdc6b5', '#c6bfad', '#d0c9b9'][(i * 5 + j * 3) % 3]; ctx.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); }
  const texture = new THREE.CanvasTexture(canvas); texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8; return texture;
}

/** Leaves out the faces a piece stands on: nobody sees them, and they would lie in one plane with the foot of every wall. */
function dropFoot(geometry: THREE.BufferGeometry) {
  const at = geometry.getAttribute('position'), kept: number[] = [];
  for (let i = 0; i < at.count; i += 3) if (at.getY(i) > .001 || at.getY(i + 1) > .001 || at.getY(i + 2) > .001) kept.push(i, i + 1, i + 2);
  if (kept.length === at.count) return;
  for (const [name, a] of Object.entries(geometry.attributes)) { const n = a.itemSize, values = new Float32Array(kept.length * n); kept.forEach((from, to) => { for (let c = 0; c < n; c++) values[to * n + c] = a.array[from * n + c]; }); geometry.setAttribute(name, new THREE.BufferAttribute(values, n)); }
}

export function createLifeSize(kit: { scene: THREE.Scene; geo<T extends THREE.BufferGeometry>(geometry: T): T }) {
  // Everything hard in one square of the map is one mesh, whatever it is made of; the ceilings and the lettered boards are one mesh each for the whole map.
  type Cell = { layer: Layer | 'solid'; parts: Map<Layer, THREE.BufferGeometry[]>; bounds: THREE.Box3[] };
  const cells = new Map<string, Cell>(), colour = new THREE.Color(), frame = new THREE.Matrix4(), flight = new THREE.Box3();
  const floors: Plan[] = [];
  let origin = { x: 0, z: 0 };
  const cellOf = (layer: Layer) => {
    const hard = SURFACES[layer] !== undefined, id = hard ? `${Math.floor(origin.x / CELL)},${Math.floor(origin.z / CELL)}` : layer, cell: Cell = cells.get(id) ?? { layer: hard ? 'solid' : layer, parts: new Map(), bounds: [] };
    cells.set(id, cell); return cell;
  };
  const add = (layer: Layer, paint: Paint, geometry: THREE.BufferGeometry) => {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry; if (flat !== geometry) geometry.dispose();
    if (SURFACES[layer]) dropFoot(flat);
    flat.applyMatrix4(frame);
    const cell = cellOf(layer), list = cell.parts.get(layer) ?? []; cell.parts.set(layer, list);
    if (layer !== 'boards') { flat.deleteAttribute('uv'); colour.set(typeof paint === 'string' ? paint : paint.color); const n = flat.getAttribute('position').count, colours = new Float32Array(n * 3); for (let i = 0; i < n; i++) colour.toArray(colours, i * 3); flat.setAttribute('color', new THREE.BufferAttribute(colours, 3)); if (SURFACES[layer]) flat.setAttribute('surface', new THREE.BufferAttribute(new Uint8Array(n).fill(PATCH_SURFACES.indexOf(SURFACES[layer]!)), 1)); }
    list.push(flat);
  };
  /** A box by its middle on plan and its foot. */
  const put = (layer: Layer, paint: Paint, x: number, y: number, z: number, w: number, h: number, d: number) => add(layer, paint, new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z));
  const rod = (layer: Layer, paint: Paint, x: number, y: number, z: number, r: number, h: number, sides = 10) => add(layer, paint, new THREE.CylinderGeometry(r, r, h, sides).translate(x, y + h / 2, z));
  /** What an aircraft flies round: a piece's own box, not the square of them it is merged in. */
  const room = (layer: Layer, w: number, h: number, d: number, y = 0, z = 0) => { flight.min.set(-w / 2, y, z - d / 2); flight.max.set(w / 2, y + h, z + d / 2); cellOf(layer).bounds.push(flight.clone().applyMatrix4(frame)); };
  /** Build in a piece's own frame: +z is the side it faces, turned by `yaw` about its middle. */
  const place = (x: number, z: number, yaw: number, y: number, build: () => void) => { const before = frame.clone(), was = origin; frame.makeRotationY(yaw).setPosition(x, y, z); origin = { x, z }; build(); frame.copy(before); origin = was; };
  const board = (dish: number, menu: boolean, x: number, y: number, z: number, w: number, h: number) => {
    const plane = new THREE.PlaneGeometry(w, h), uv = plane.attributes.uv, row = (dish % DISHES.length + DISHES.length) % DISHES.length;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + (menu ? 1 : 0)) / 2, 1 - (row + 1 - uv.getY(i)) / DISHES.length);
    add('boards', '#fff', plane.translate(x, y, z));
  };
  /** A heap of fruit or leaves filling a crate: a bumpy top that falls away at its edges. */
  const heap = (paint: Paint, x: number, y: number, z: number, w: number, d: number, h: number, seed: number) => {
    const top = new THREE.PlaneGeometry(w, d, 4, 3).rotateX(-Math.PI / 2), p = top.attributes.position;
    for (let i = 0; i < p.count; i++) { const edge = Math.abs(p.getX(i)) > w * .49 || Math.abs(p.getZ(i)) > d * .49; p.setY(i, edge ? 0 : h * (.55 + .45 * scatter(origin.x + x, origin.z + z, i + seed))); }
    const rough = top.toNonIndexed(); top.dispose(); rough.computeVertexNormals(); add('goods', paint, rough.translate(x, y, z));
  };
  /** A slatted produce crate, 60 by 40 cm, heaped or empty. */
  const crate = (x: number, y: number, z: number, paint: Paint, goods: Paint | null, seed: number, along = true) => {
    const C = LIFE_SIZE.crate, [w, d] = along ? [C.width, C.depth] : [C.depth, C.width];
    put('goods', DARK, x, y + .02, z, w - .06, C.height - .08, d - .06);
    for (const s of [-1, 1]) for (const h of [.02, .115, .21]) { put('goods', paint, x, y + h, z + s * (d / 2 - .012), w, .075, .024); put('goods', paint, x + s * (w / 2 - .012), y + h, z, .024, .075, d - .05); }
    if (goods) heap(goods, x, y + C.height - .06, z, w - .05, d - .05, .11, seed);
  };

  const blocks = {
    place, put, rod, board, crate, heap,
    /**
     * What holds up an open market hall and what is seen under its roof: square posts tiled to the waist down both long
     * sides, a steel truss across at each, louvres under the eaves, a pale lining, fans and a tiled floor. The roof
     * itself is the district's. Returns where the posts stand; each is `post` wide.
     */
    hall(r: Plan, o: { eaves: number; rise: number; over?: number; ridge?: 'x' | 'z'; bays?: number; dado?: Paint; louvre?: Paint; vents?: boolean }) {
      const along = (o.ridge ?? 'x') === 'x', cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2, over = o.over ?? 2, { eaves, rise } = o;
      const w = along ? r.maxX - r.minX : r.maxZ - r.minZ, d = along ? r.maxZ - r.minZ : r.maxX - r.minX, half = d / 2 + over, slope = Math.atan2(rise, half), run = Math.hypot(half, rise), bays = o.bays ?? Math.max(2, Math.round((w - 2) / 4.5));
      const posts: { x: number; z: number }[] = [];
      place(cx, cz, along ? 0 : Math.PI / 2, 0, () => {
        for (const side of [-1, 1]) {
          add('lining', '#d9dbd6', new THREE.PlaneGeometry(w + over * 2 - .4, run).rotateX(Math.PI / 2 + side * slope).translate(0, eaves + rise / 2 - .22, side * half / 2));
          for (let y = 3.15; y < eaves - .15; y += .15) put('goods', o.louvre ?? '#d9a860', 0, y, side * (d / 2 - 1), w - 2, .09, .05);
          put('metal', WHITE, 0, 3, side * (d / 2 - 1), w - 2, .14, .2); put('metal', WHITE, 0, eaves - .14, side * (d / 2 - 1), w - 2, .14, .2);
        }
        for (let i = 0; i <= bays; i++) {
          const px = -w / 2 + 1 + i * (w - 2) / bays;
          for (const side of [-1, 1]) { const pz = side * (d / 2 - 1); put('tile', WALL, px, 0, pz, .45, eaves, .45); put('tile', o.dado ?? '#4f8c86', px, 0, pz, .5, 1.1, .5); posts.push(along ? { x: cx + px, z: cz + pz } : { x: cx + pz, z: cz - px }); }
          put('metal', WHITE, px, eaves - .1, 0, .1, .12, d - 2); put('metal', WHITE, px, eaves - .1, 0, .1, rise - .1, .1);
          for (let z = -d / 2 + 4; z < d / 2 - 2; z += 4) put('metal', WHITE, px, eaves, z, .07, Math.max(.1, rise * (1 - Math.abs(z) / half) - .3), .07);
        }
        for (let px = -w / 2 + 6; px < w / 2; px += 11) for (const pz of [-5, 5]) if (Math.abs(pz) < d / 2 - 2) { put('metal', DARK, px, eaves - .7, pz, .05, .7, .05); put('metal', WHITE, px, eaves - .72, pz, 1.5, .03, .14); put('metal', WHITE, px, eaves - .72, pz, .14, .03, 1.5); }
        // Turbine vents along the ridge: a round neck and a finned drum.
        if (o.vents ?? true) for (let px = -w / 2 + 5; px < w / 2 - 2; px += 7) { rod('metal', STEEL, px, eaves + rise + .4, 0, .18, .35); rod('metal', '#c9d0d1', px, eaves + rise + .7, 0, .34, .42, 14); rod('metal', STEEL, px, eaves + rise + 1.12, 0, .2, .08); }
      });
      floors.push(r); return posts;
    },
    /** A row of cooked food stalls filling a block `long` by `deep`, open on the side it faces, each about 3 m wide. */
    foodStalls(x: number, z: number, long: number, deep: number, yaw = 0, first = 0, y = 0) {
      const S = LIFE_SIZE.stall, count = Math.max(1, Math.round(long / S.width)), w = long / count, front = deep / 2, back = -deep / 2;
      place(x, z, yaw, y, () => {
        put('tile', WALL, 0, 0, back + .1, long, S.height, .2); put('tile', WHITE, 0, S.height, 0, long + .3, .12, deep + .3); put('tile', '#8d8a80', 0, .02, 0, long - .2, .04, deep - .3);
        const dado = Math.round(long / .5); for (let k = 0; k < dado; k++) put('tile', at(TILE, k % 3 ? 0 : 1), -long / 2 + (k + .5) * long / dado, 0, back - .02, long / dado - .02, 1.05, .05);
        const flank = Math.max(2, Math.round(deep / .5)); for (const s of [-1, 1]) for (let k = 0; k < flank; k++) put('tile', at(TILE, k % 3 ? 0 : 1), s * (long / 2 + .02), 0, -deep / 2 + (k + .5) * deep / flank, .05, 1.05, deep / flank - .02);
        for (let i = 0; i <= count; i++) { const px = Math.max(-long / 2 + .08, Math.min(long / 2 - .08, -long / 2 + i * w)); put('tile', WALL, px, 0, 0, .16, S.height, deep); put('tile', TILE[0], px, 0, front, .28, S.height, .1); }
        for (let i = 0; i < count; i++) {
          const cx = -long / 2 + (i + .5) * w, clear = w - .3, dish = first + i;
          put('tile', at(TILE, i), cx, 0, front - .1, clear, S.counter - .06, .12); put('metal', STEEL, cx, S.counter - .06, front - .35, clear, .06, S.reach);
          // On the counter: a glass case of food, a stack of bowls and a pile of trays.
          const glass = Math.min(1.2, clear * .45), gx = cx - clear / 2 + glass / 2 + .1;
          for (let k = 0; k < 3; k++) put('goods', at(PRODUCE, k + dish), gx + (k - 1) * glass * .31, S.counter + .02, front - .3, glass * .26, .1, .3);
          for (const s of [-1, 1]) for (const t of [-1, 1]) put('metal', STEEL, gx + s * (glass / 2 - .02), S.counter, front - .3 + t * .19, .03, .4, .03);
          put('metal', STEEL, gx, S.counter + .4, front - .3, glass + .04, .03, .46);
          put('goods', WHITE, cx + clear * .2, S.counter, front - .3, .2, .28, .2); put('goods', at(PLASTIC, dish), cx + clear * .36, S.counter, front - .32, .42, .1, .32);
          // Behind it: a range under a hood with its pots, and jars on a shelf.
          put('metal', STEEL, cx, 0, back + .6, clear - .3, .86, .7); put('metal', STEEL, cx, 1.95, back + .6, clear - .5, .5, .8);
          for (let k = 0; k < 3; k++) rod('metal', k === 1 ? STEEL : DARK, cx + (k - 1) * clear * .27, .86, back + .6, .2, .22 + (k + i) % 2 * .12);
          put('metal', STEEL, cx, 1.5, back + .32, clear - .4, .03, .25); for (let k = 0; k < 5; k++) put('goods', at(PLASTIC, k + dish), cx + (k - 2) * (clear - .7) / 5, 1.53, back + .32, .2, .2, .18);
          put('tile', WALL, cx, S.window + .19, front, clear, S.height - S.window - .19, .16);
          board(dish, true, cx, S.window + .02, front - .05, clear, .34); board(dish, false, cx, S.window + .2 + S.board / 2, front + .09, w - .32, S.board);
        }
        room('tile', long, S.height + .1, deep);
      });
    },
    /** A block of produce stalls `long` by `deep`: a counter down each side, the sellers' room between them, crates heaped on both. */
    produceStalls(x: number, z: number, long: number, deep: number, yaw = 0, first = 0, y = 0, goods: readonly Paint[] = PRODUCE) {
      const S = LIFE_SIZE.produce, count = Math.max(1, Math.round(long / S.width)), w = long / count, sides = deep > 1.8 ? [-1, 1] : [1], depth = sides.length > 1 ? S.depth : Math.min(deep, .9);
      place(x, z, yaw, y, () => {
        for (let i = 0; i < count; i++) for (const side of sides) {
          const cx = -long / 2 + (i + .5) * w, cz = side * (deep - depth) / 2, stock = first + i * 2 + (side > 0 ? 1 : 0), each = Math.max(1, Math.floor((w - .1) / .62));
          put('tile', at(TILE, stock), cx, 0, cz, w - .08, S.counter - .14, depth - .08); put('tile', WHITE, cx, S.counter - .14, cz, w - .04, .06, depth);
          for (let k = 0; k < each; k++) for (const row of [0, 1]) {
            const px = cx + (k - (each - 1) / 2) * (w - .1) / each, pz = cz + side * (row ? -.19 : .19), py = S.counter - .08 + row * .1;
            put('goods', at(PLASTIC, stock + k + row), px, py, pz, .57, .16, .35); heap(at(goods, stock * 3 + k + row * 2), px, py + .13, pz, .54, .33, .17, stock * 9 + k + row * 5);
          }
        }
        if (sides.length > 1) {
          // A rail on posts over the sellers, with a lamp above every stall and bags hanging between them.
          for (const px of [-long / 2 + .1, long / 2 - .1]) put('metal', STEEL, px, 0, 0, .06, 2.3, .06);
          put('metal', STEEL, 0, 2.24, 0, long, .05, .05);
          for (let i = 0; i < count; i++) { const cx = -long / 2 + (i + .5) * w; put('metal', STEEL, cx, 2.24, 0, .04, .04, .95); for (const side of [-1, 1]) { put('metal', DARK, cx, 1.98, side * .45, .02, .28, .02); rod('metal', '#a83a30', cx, 1.88, side * .45, .15, .11); } for (let k = 0; k < 4; k++) put('goods', at(PLASTIC, i + k), cx + (k - 1.5) * .45, 1.82, 0, .13, .32, .1); }
        }
        room('tile', long, 1, deep);
      });
    },
    /** Steel racks for used trays, chest high and half a metre through, `long` along x. */
    trayReturn(x: number, z: number, long: number, yaw = 0, y = 0) {
      place(x, z, yaw, y, () => {
        const racks = Math.max(1, Math.round(long / 1)), w = long / racks;
        for (let i = 0; i < racks; i++) {
          const cx = -long / 2 + (i + .5) * w;
          for (const s of [-1, 1]) put('metal', STEEL, cx + s * (w / 2 - .05), .1, 0, .04, 1.5, .6);
          put('metal', STEEL, cx, 1.58, 0, w - .06, .04, .62); put('metal', STEEL, cx, .1, 0, w - .06, .04, .62); put('metal', STEEL, cx, .1, -.29, w - .06, 1.5, .03);
          for (let k = 0; k < 7; k++) if (scatter(x + i, z, k) > .3) put('goods', at(PLASTIC, i + (k >> 2)), cx, .28 + k * .18, 0, w - .14, .03, .46); else put('metal', STEEL, cx, .28 + k * .18, -.24, w - .14, .02, .06);
          for (const s of [-1, 1]) put('metal', DARK, cx + s * (w / 2 - .08), 0, .24, .06, .1, .06);
        }
        room('metal', long, 1.6, .7);
      });
    },
    /** Shelves of dry goods, taller than a person and half a metre through, `long` along x. */
    shelves(x: number, z: number, long: number, yaw = 0, y = 0) {
      place(x, z, yaw, y, () => {
        put('tile', WALL, 0, 0, 0, long, 2.1, .06);
        for (const h of [0, .5, .95, 1.4, 1.85]) put('goods', WOOD, 0, h, 0, long, .05, .5);
        for (const h of [.05, .55, 1, 1.45]) for (let k = 0; (k + 1) * .3 < long; k++) for (const s of [-1, 1]) { const n = Math.floor(scatter(x + k, z + h, s) * 11); put('goods', n < 4 ? PLASTIC[n] : PRODUCE[n - 4], -long / 2 + .2 + k * .3, h, s * .14, .24, .2 + scatter(z + k, x + h, s) * .13, .18); }
        room('goods', long, 2.1, .5);
      });
    },
    /** A street stall `long` by `deep` under a striped awning: a counter of goods in front, cloth behind and at the sides. */
    awningStall(x: number, z: number, long: number, deep: number, yaw: number, index: number, cloth: Paint, y = 0, goods: readonly Paint[] = PRODUCE) {
      const S = LIFE_SIZE.awning, front = deep / 2, back = -deep / 2, each = Math.max(1, Math.floor((long - .2) / .62));
      place(x, z, yaw, y, () => {
        put('goods', WHITE, 0, 0, back + .04, long, S.back + .2, .06); for (const s of [-1, 1]) put('goods', cloth, s * (long / 2 - .03), 0, back + deep * .3, .05, S.back + .2, deep * .6);
        put('goods', cloth, 0, .05, front - .04, long - .1, S.counter - .1, .05); put('goods', WOOD, 0, S.counter - .05, front - S.depth / 2, long, .05, S.depth); for (const s of [-1, 1]) put('goods', WOOD, s * (long / 2 - .1), 0, front - S.depth + .08, .07, S.counter - .05, .07);
        for (let k = 0; k < each; k++) for (const row of [0, 1]) { const px = (k - (each - 1) / 2) * (long - .2) / each, pz = front - .2 - row * .37, py = S.counter + row * .09; put('goods', at(PLASTIC, index + k + row), px, py, pz, .57, .14, .35); heap(at(goods, index * 3 + k + row * 2), px, py + .11, pz, .54, .33, .15, index * 7 + k + row * 3); }
        // Seen from behind: the cloth hangs in panels laced to the frame, with a coloured hem along its top and foot.
        const panels = Math.max(2, Math.round(long / .8)); for (let k = 0; k <= panels; k++) put('goods', '#c9c4b6', Math.max(-long / 2 + .03, Math.min(long / 2 - .03, -long / 2 + k * long / panels)), .02, back - .005, .05, S.back + .16, .05);
        for (const [h0, h] of [[S.back - .12, .32], [0, .22]] as const) put('goods', cloth, 0, h0, back - .01, long + .02, h, .05); put('metal', STEEL, 0, 1.15, back - .03, long, .035, .035);
        // Boxes of stock under the back cloth, and a rail of bags.
        for (let k = 0; k < Math.floor(long / 1.1); k++) crate(-long / 2 + .5 + k * 1.05, 0, back + .35, '#b08a5c', null, k);
        put('metal', STEEL, 0, 2.05, front - .5, long - .1, .04, .04); for (let k = 0; k < Math.floor(long / .7); k++) put('goods', at(PLASTIC, index + k), -long / 2 + .5 + k * .7, 1.72, front - .5, .15, .32, .1);
        // The awning: stripes 40 cm wide sloping to the front, with a hanging edge, on four thin poles.
        const reach = deep + 1, slope = .2, stripes = Math.max(2, Math.round((long + .3) / .4)), sw = (long + .3) / stripes, rise = Math.sin(slope) * reach;
        for (let k = 0; k < stripes; k++) { const sx = (k - (stripes - 1) / 2) * sw, paint = k % 2 ? WHITE : cloth; add('goods', paint, new THREE.BoxGeometry(sw, .05, reach).rotateX(slope).translate(sx, S.front + rise / 2 + .05, .5)); put('goods', paint, sx, S.front - .22, .5 + Math.cos(slope) * reach / 2, sw, .26, .03); }
        for (const s of [-1, 1]) { rod('metal', STEEL, s * (long / 2 + .08), 0, front + .85, .03, S.front, 6); rod('metal', STEEL, s * (long / 2 + .08), 0, back, .03, S.front + rise, 6); }
        // The rear is closed by cloth on three sides; the front is open between the counter and the awning.
        room('goods', long, S.back + .2, deep * .6, 0, back + deep * .3); room('goods', long, S.counter, deep * .4, 0, front - deep * .2); room('goods', long + .3, .6, reach, S.front - .2, .5);
      });
    },
    /** A fixed table for four with round seats on posts, square to the map. Returns what it fills. */
    table(x: number, z: number, yaw = 0, y = 0, top: Paint = WHITE, seat: Paint = '#3f7a56'): SolidBox[] {
      const T = LIFE_SIZE.table, spots = [[-.9, -.52], [.9, -.52], [-.9, .52], [.9, .52]] as const;
      place(x, z, yaw, y, () => {
        put('goods', top, 0, T.height - .06, 0, T.width, .06, T.depth); put('goods', seat, 0, T.height - .09, 0, T.width + .03, .03, T.depth + .03); rod('metal', DARK, 0, 0, 0, .06, T.height - .09); rod('metal', DARK, 0, 0, 0, .27, .05);
        for (const [sx, sz] of spots) { rod('metal', STEEL, sx, 0, sz, .035, T.seat - .05, 8); rod('metal', STEEL, sx, 0, sz, .12, .03, 8); rod('goods', seat, sx, T.seat - .05, sz, .18, .05, 12); }
        room('goods', 2.1, T.height, 1.4);
      });
      // Nobody walks between the two seats of a side, so they are one low box. Turned by quarters only.
      const across = Math.abs(Math.sin(yaw)) > .5, box = (dx: number, w: number, d: number, h: number): SolidBox => across ? { x, z: z + dx, w: d, d: w, h } : { x: x + dx, z, w, d, h };
      return [box(0, T.width, T.depth, T.height), box(-.9, .34, 1.4, T.seat), box(.9, .34, 1.4, T.seat)];
    },
    /** A round stone table with four drum seats, as under a void deck. Returns what it fills. */
    stoneTable(x: number, z: number, y = 0, top: Paint = '#b4b3aa', yaw = 0): SolidBox[] {
      const T = LIFE_SIZE.stoneTable, spots = [0, 1, 2, 3].map(k => [Math.sin(yaw + Math.PI / 4 + k * Math.PI / 2) * T.reach, Math.cos(yaw + Math.PI / 4 + k * Math.PI / 2) * T.reach] as const);
      place(x, z, 0, y, () => {
        rod('tile', top, 0, T.height - .09, 0, T.radius, .09, 20); rod('tile', '#8f8d84', 0, 0, 0, .17, T.height - .09, 12); rod('tile', '#8f8d84', 0, 0, 0, .3, .06, 12);
        for (const [sx, sz] of spots) { rod('tile', '#8f8d84', sx, 0, sz, .15, T.seat - .07, 12); rod('tile', top, sx, T.seat - .07, sz, .18, .07, 12); }
        room('tile', 2, T.height, 2);
      });
      return [{ x, z, w: T.radius * 2, d: T.radius * 2, h: T.height }, ...spots.map(([sx, sz]) => ({ x: x + sx, z: z + sz, w: .34, d: .34, h: T.seat }))];
    },
    /** A bench of timber slats on two concrete feet: seats three. */
    bench(x: number, z: number, yaw = 0, y = 0, width: number = LIFE_SIZE.bench.width) {
      const B = LIFE_SIZE.bench;
      place(x, z, yaw, y, () => {
        for (const s of [-1, 1]) put('tile', '#9b9a91', s * (width / 2 - .3), 0, 0, .16, B.seat - .05, B.depth - .1);
        for (let k = 0; k < 5; k++) put('goods', k % 2 ? '#8a6a4c' : '#94734f', 0, B.seat - .05, (k - 2) * .12, width, .05, .11);
        room('goods', width, B.seat, B.depth);
      });
    },
    /** A concrete trough with a hedge in it, `w` by `d` and `h` high to the top of the leaves; or the hedge alone, grown from the ground. */
    planter(x: number, z: number, w: number, d: number, h = 1.1, y = 0, yaw = 0, trough = true) {
      const rim = trough ? Math.min(.55, h * .5) : 0, wall = .12, nx = Math.max(2, Math.round((w - .3) / .4)), nz = Math.max(2, Math.round((d - .3) / .4)), LEAVES = ['#5c7f47', '#4f7340', '#6b8c4f'];
      place(x, z, yaw, y, () => {
        if (trough) for (const s of [-1, 1]) { put('tile', '#a8a79d', 0, 0, s * (d / 2 - wall / 2), w, rim, wall); put('tile', '#a8a79d', s * (w / 2 - wall / 2), 0, 0, wall, rim, d - wall * 2); put('tile', '#bab9af', 0, rim, s * (d / 2 - .1), w + .06, .06, .24); put('tile', '#bab9af', s * (w / 2 - .1), rim, 0, .24, .06, d - .4); }
        // The hedge is a skin of bumps: a lattice pushed in and out, closed down to the soil on every side.
        const W = trough ? w - .3 : w, D = trough ? d - .3 : d, base = trough ? rim - .05 : 0, at3 = (i: number, k: number): [number, number, number] => {
          const edge = i <= 0 || k <= 0 || i >= nx + 2 || k >= nz + 2, u = Math.max(0, Math.min(nx, i - 1)), v = Math.max(0, Math.min(nz, k - 1)), n = scatter(x + u * .7, z + v * 1.3, 5), m = scatter(x + u, z + v, 9);
          const lip = !edge && (u === 0 || v === 0 || u === nx || v === nz);
          return [-W / 2 + u * W / nx + (m - .5) * (edge ? .02 : .12), edge ? base : h - (lip ? .16 : 0) - n * .12, -D / 2 + v * D / nz + (n - .5) * (edge ? .02 : .12)];
        };
        const strips: number[][] = LEAVES.map(() => []);
        for (let i = 0; i < nx + 2; i++) for (let k = 0; k < nz + 2; k++) { const a = at3(i, k), b = at3(i + 1, k), c = at3(i + 1, k + 1), e = at3(i, k + 1); strips[Math.floor(scatter(x + i * 1.9, z + k * 2.7, 3) * 3)].push(...a, ...e, ...b, ...b, ...e, ...c); }
        strips.forEach((corners, n) => { if (!corners.length) return; const skin = new THREE.BufferGeometry(); skin.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3)); skin.computeVertexNormals(); add('leaf', LEAVES[n], skin); });
        room('tile', w, h, d);
      });
    },
    /** Hoops with bicycles leaning in them, `long` along x: one every 90 cm, two in three taken. */
    bikes(x: number, z: number, long = 4.4, yaw = 0, y = 0) {
      const wheel = (cx: number, cz: number) => add('metal', DARK, new THREE.TorusGeometry(.32, .025, 4, 14).rotateY(Math.PI / 2).translate(cx, .345, cz));
      const bar = (paint: Paint, cx: number, a: readonly [number, number], b: readonly [number, number], r = .02) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]); add('metal', paint, new THREE.CylinderGeometry(r, r, len, 5).rotateX(Math.atan2(b[0] - a[0], b[1] - a[1])).translate(cx, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2)); };
      place(x, z, yaw, y, () => {
        const n = Math.max(1, Math.floor(long / .9));
        put('metal', STEEL, 0, 0, 0, long, .04, .08);
        for (let i = 0; i < n; i++) {
          const cx = (i - (n - 1) / 2) * .9; for (const s of [-1, 1]) rod('metal', STEEL, cx, 0, s * .28, .025, .78, 6); put('metal', STEEL, cx, .76, 0, .05, .05, .61);
          if (i % 3 === 2) continue;
          const bx = cx + .13, paint = at(['#a83a30', '#3d6f8f', '#2f6b52', '#c98a2b'], i + Math.round(x + z)), turn = i % 2 ? -1 : 1, p = (u: number, v: number) => [u * turn, v] as const;
          wheel(bx, -.52); wheel(bx, .52);
          bar(paint, bx, p(-.12, .3), p(-.2, .78)); bar(paint, bx, p(-.18, .72), p(.38, .78)); bar(paint, bx, p(-.12, .3), p(.38, .7)); bar(paint, bx, p(-.12, .3), p(-.52, .345)); bar(paint, bx, p(-.2, .66), p(-.52, .345), .014); bar(paint, bx, p(.36, .92), p(.52, .345));
          put('goods', DARK, bx, .8, -.2 * turn, .14, .06, .26); put('metal', DARK, bx, .93, .36 * turn, .52, .035, .035);
        }
        room('metal', long, 1, 1.7);
      });
    },
    /** What makes a plain block `w` by `d` by `h` a kiosk or a store: a door and a hatch or louvres on its faces, a plinth and an eave. */
    fittings(x: number, z: number, w: number, d: number, h: number, y = 0) {
      const across = d > w, L = across ? d : w, D = across ? w : d, tall = Math.min(2.05, h - .3);
      place(x, z, across ? Math.PI / 2 : 0, y, () => {
        put('tile', '#77776f', 0, 0, 0, L + .06, .18, D + .06);
        for (const s of [-1, 1]) {
          const f = s * (D / 2 + .02), door = -s * Math.max(0, L / 2 - .75), shop = L - 1.9;
          put('metal', '#69757a', door, .02, f, .9, tall, .05); put('metal', '#525d61', door, tall + .02, f, 1.02, .07, .08); put('metal', STEEL, door + s * .33, 1, f + s * .05, .05, .16, .05);
          if (shop > .6) {
            const mx = door + s * (.6 + shop / 2 + .1); put('goods', DARK, mx, 1.05, f, shop, tall - 1.05, .04); put('metal', STEEL, mx, .98, f + s * .1, shop + .1, .05, .3);
            for (let k = 0; k * .16 < tall - 1.25; k++) put('metal', STEEL, mx, 1.15 + k * .16, f + s * .03, shop - .06, .05, .04);
          }
          for (let k = 0; k < 3; k++) put('metal', '#69757a', s * (L / 2 + .02), h - .75 + k * .14, 0, .05, .08, Math.min(1.2, D - .5));
        }
      });
    },
    /** A round café table on one leg with four chairs, and a parasol over it when it is given a cloth. */
    cafeTable(x: number, z: number, cloth: Paint | null, y = 0, yaw = .5) {
      place(x, z, yaw, y, () => {
        rod('goods', WHITE, 0, .71, 0, .42, .04, 18); rod('metal', DARK, 0, 0, 0, .035, .71, 8); rod('metal', DARK, 0, 0, 0, .24, .04, 12);
        for (let k = 0; k < 4; k++) {
          const a = k * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), px = (u: number, v: number): [number, number] => [u * c + v * s, v * c - u * s], paint = at(PLASTIC, k + Math.round(x));
          const block = (u: number, v: number, h0: number, w: number, h: number, d: number) => { const [bx, bz] = px(u, v), turned = k % 2; put('goods', paint, bx, h0, bz, turned ? d : w, h, turned ? w : d); };
          block(0, .72, .43, .4, .04, .4); block(0, .91, .47, .38, .36, .03); for (const u of [-.17, .17]) for (const v of [.55, .89]) block(u, v, 0, .035, .43, .035);
        }
        if (cloth) {
          rod('metal', STEEL, 0, .75, 0, .025, 1.75, 8);
          for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, b = a + Math.PI / 4, R = 1.3, panel = new THREE.BufferGeometry(), low = 2.05, top = 2.5, [ax, az, bx, bz] = [Math.sin(a) * R, Math.cos(a) * R, Math.sin(b) * R, Math.cos(b) * R];
            panel.setAttribute('position', new THREE.Float32BufferAttribute([0, top, 0, ax, low, az, bx, low, bz, 0, top - .03, 0, bx, low - .03, bz, ax, low - .03, az, ax, low, az, ax, low - .16, az, bx, low, bz, bx, low, bz, ax, low - .16, az, bx, low - .16, bz, bx, low, bz, ax, low - .16, az, ax, low, az, bx, low - .16, bz, ax, low - .16, az, bx, low, bz], 3)); panel.computeVertexNormals(); add('goods', k % 2 ? WHITE : cloth, panel); }
        }
        room('goods', 1.9, .8, 1.9);
      });
    },
    /** A long seat with a back .9 m high: a seat on each side where it is deep enough for two. */
    backedBench(x: number, z: number, w: number, d: number, y = 0) {
      const across = d > w, L = across ? d : w, D = across ? w : d, both = D > .95;
      place(x, z, across ? Math.PI / 2 : 0, y, () => {
        const n = Math.max(2, Math.round(L / 1.8) + 1), spine = both ? 0 : -D / 2 + .05;
        for (let i = 0; i < n; i++) { const px = -L / 2 + .15 + i * (L - .3) / (n - 1); put('tile', '#9b9a91', px, 0, 0, .12, .4, D - .1); put('metal', DARK, px, .4, spine, .06, .48, .05); }
        for (const s of both ? [-1, 1] : [1]) {
          const room2 = both ? D / 2 - .06 : D - .1; for (let j = 0; j < 4; j++) put('goods', j % 2 ? '#8a6a4c' : '#94734f', 0, .4, spine + s * (.08 + (j + .5) * room2 / 4), L, .05, room2 / 4 - .02);
          for (const h of [.56, .7, .84]) put('goods', '#8a6a4c', 0, h, spine + s * .035, L, .09, .025);
        }
        room('goods', L, .93, D);
      });
    },
    /** Produce crates stacked over `w` by `d` metres of ground, up to `h` high; some stacks stop one short. */
    crates(x: number, z: number, w: number, d: number, h: number, yaw = 0, y = 0, paint: Paint = '#a98455') {
      const C = LIFE_SIZE.crate, nx = Math.max(1, Math.round(w / (C.width + .03))), nz = Math.max(1, Math.round(d / (C.depth + .03))), levels = Math.max(1, Math.round(h / C.height));
      place(x, z, yaw, y, () => {
        for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
          const tall = levels - (levels > 2 && scatter(x + i, z + k, 1) > .72 ? 1 : 0);
          for (let l = 0; l < tall; l++) crate((i - (nx - 1) / 2) * w / nx + (scatter(x + i, z + k, l + 3) - .5) * .03, l * C.height, (k - (nz - 1) / 2) * d / nz, (i + k + l) % 4 ? paint : '#94703f', l === tall - 1 ? at(PRODUCE, i + k * 2 + l) : null, i * 5 + k + l);
        }
        room('goods', w, h, d);
      });
    },
    /** Merge and add everything placed so far. Returns what undoes it. */
    finish() {
      if (!cells.size && !floors.length) return () => {};
      const sheet = [...cells.values()].some(c => c.layer === 'boards') ? menuSheet() : null, undo: (() => void)[] = [];
      const materials: Record<string, THREE.Material> = {
        solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .74 }),
        lining: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide, emissive: '#8d938f', emissiveIntensity: .28 }),
        boards: new THREE.MeshBasicMaterial(sheet ? { map: sheet } : { color: '#b3261e' }),
      };
      // A square with little in it is drawn with the one nearest to it.
      const solids = [...cells.values()].filter(c => c.layer === 'solid').map(cell => ({ cell, faces: [...cell.parts.values()].flat().reduce((n, g) => n + g.getAttribute('position').count / 3, 0), middle: cell.bounds.reduce((box, b) => box.union(b), new THREE.Box3()).getCenter(new THREE.Vector3()) }));
      for (;;) {
        solids.sort((a, b) => a.faces - b.faces); const least = solids[0]; if (solids.length < 2 || least.faces >= FEW) break;
        const near = solids.slice(1).reduce((best, c) => c.middle.distanceTo(least.middle) < best.middle.distanceTo(least.middle) ? c : best);
        for (const [part, pieces] of least.cell.parts) near.cell.parts.set(part, [...near.cell.parts.get(part) ?? [], ...pieces]);
        near.cell.bounds.push(...least.cell.bounds); near.faces += least.faces; solids.shift(); for (const [id, cell] of cells) if (cell === least.cell) cells.delete(id);
      }
      for (const { layer, parts, bounds } of cells.values()) {
        const list = [...parts.values()].flat();
        const merged = mergeGeometries(list, false); list.forEach(g => g.dispose()); if (!merged) throw new Error(`Life-size furniture: ${layer} did not merge`);
        const mesh = new THREE.Mesh(kit.geo(merged), materials[layer]); mesh.name = `Life-size furniture: ${layer}`; mesh.castShadow = layer === 'solid'; mesh.receiveShadow = layer !== 'boards';
        if (layer !== 'solid') mesh.userData.impactSurface = 'metal'; mesh.userData.flightBounds = bounds; mesh.userData.lifeSize = true;
        undo.push(accelerateMeshRaycast(mesh)); kit.scene.add(mesh);
      }
      // The floors lie on the paving, pulled towards the camera like the street's own flat layers.
      const tiles = floors.length ? floorSheet() : null, floor = floors.length ? new THREE.MeshStandardMaterial({ map: tiles, color: tiles ? '#fff' : '#c9c2b1', roughness: .7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -13 }) : null;
      for (const r of floors) {
        const w = r.maxX - r.minX, d = r.maxZ - r.minZ, plane = kit.geo(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), uv = plane.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 4, uv.getY(i) * d / 4);
        const mesh = new THREE.Mesh(plane, floor!); mesh.name = 'Life-size furniture: floor'; mesh.position.set((r.minX + r.maxX) / 2, .05, (r.minZ + r.maxZ) / 2); mesh.receiveShadow = true; kit.scene.add(mesh);
      }
      cells.clear(); floors.length = 0;
      return () => { undo.forEach(done => done()); sheet?.dispose(); tiles?.dispose(); floor?.dispose(); Object.values(materials).forEach(m => m.dispose()); };
    },
  };
  return blocks;
}
export type LifeSize = ReturnType<typeof createLifeSize>;
