/**
 * What is built on the stage (bot-stage) for the shots of an intro that are somewhere: the corner of a studio the
 * interview is filmed in, and the place each named bot is by day (bot-profiles says what pays the bills). Each is a
 * handful of boxes and a painted backdrop, in the game's own blocky way, built when its shot first comes up. Fetched
 * with the intro, so the pictures on a card do not carry it.
 *
 * The figure stands or sits on the mark, at the origin, facing -z. A camera in front of it has +x on its left.
 */
import * as THREE from 'three';
import { BOT_PROFILES } from './bot-profiles';

export interface StageSet {
  group: THREE.Group;
  /** The colour of the ground and of what is past the backdrop, where the place is not the stage's own. */
  floor?: string; sky?: string;
  dispose(): void;
}
/** The seat and the foot ring of anything sat on, in metres up: the seated clips (motion-poses) are keyed to these. */
const SEAT = .665, RING = .25;

type Paint = (g: CanvasRenderingContext2D, width: number, height: number) => void;
/** The few things every set is made of. Everything made through a kit is disposed of with it. */
function kit() {
  const group = new THREE.Group(), owned: { dispose(): void }[] = [], materials = new Map<string, THREE.Material>();
  const keep = <T extends { dispose(): void }>(thing: T) => { owned.push(thing); return thing; };
  /** A lit surface of one colour. `shine` is a little metal. */
  const paint = (colour: string, shine = false) => {
    const key = `${colour}${shine}`; let made = materials.get(key);
    if (!made) { made = keep(new THREE.MeshStandardMaterial({ color: colour, roughness: shine ? .35 : .85, metalness: shine ? .7 : 0 })); materials.set(key, made); }
    return made;
  };
  /** Something that gives off light: a screen, a bulb, a lamp's face. Bright enough to glow through the lens. */
  /** Netting: only the edges drawn. */
  const wire = (colour: string) => keep(new THREE.MeshBasicMaterial({ color: colour, wireframe: true }));
  const glow = (colour: string) => keep(new THREE.MeshBasicMaterial({ color: colour, fog: false, toneMapped: false }));
  const put = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(keep(geometry), material); mesh.position.set(x, y, z);
    const lit = (material as THREE.MeshStandardMaterial).isMeshStandardMaterial; mesh.castShadow = lit; mesh.receiveShadow = lit; parent.add(mesh); return mesh;
  };
  /** A box by its size, its colour and where its middle is; `turn` is radians about the upright. */
  const box = (w: number, h: number, d: number, colour: string | THREE.Material, x: number, y: number, z: number, turn = 0, parent?: THREE.Object3D) => {
    const mesh = put(new THREE.BoxGeometry(w, h, d), typeof colour === 'string' ? paint(colour) : colour, x, y, z, parent); mesh.rotation.y = turn; return mesh;
  };
  /** An upright pole or drum, stood on the ground at `y` = its foot. */
  const drum = (radius: number, height: number, colour: string | THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D, top = radius) =>
    put(new THREE.CylinderGeometry(top, radius, height, 14), typeof colour === 'string' ? paint(colour) : colour, x, y + height / 2, z, parent);
  const ball = (radius: number, colour: string | THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D) =>
    put(new THREE.SphereGeometry(radius, 14, 10), typeof colour === 'string' ? paint(colour) : colour, x, y, z, parent);
  const ring = (radius: number, thick: number, colour: string | THREE.Material, x: number, y: number, z: number, parent?: THREE.Object3D) =>
    put(new THREE.TorusGeometry(radius, thick, 8, 28), typeof colour === 'string' ? paint(colour) : colour, x, y, z, parent);
  const picture = (width: number, height: number, draw: Paint) => {
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const g = canvas.getContext('2d'); if (g) { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, width, height); }
    const texture = keep(new THREE.CanvasTexture(canvas)); texture.colorSpace = THREE.SRGBColorSpace; return texture;
  };
  /** A flat picture stood up: a sign, a screen, a poster. `lit` is one that shines of its own accord. */
  const panel = (w: number, h: number, draw: Paint, x: number, y: number, z: number, turn = 0, lit = false, parent?: THREE.Object3D) => {
    const map = picture(Math.round(256 * Math.max(1, w / h)), Math.round(256 * Math.max(1, h / w)), draw);
    // A lit picture is held under white, or the lens would burn its pale parts out.
    const material = lit ? keep(new THREE.MeshBasicMaterial({ map, color: '#b4b4b4', fog: false, toneMapped: false })) : keep(new THREE.MeshStandardMaterial({ map, roughness: .8, side: THREE.DoubleSide }));
    const mesh = put(new THREE.PlaneGeometry(w, h), material, x, y, z, parent); mesh.rotation.y = Math.PI + turn; mesh.castShadow = false; return mesh;
  };
  /** What is behind everything: one big picture, lit by nothing. */
  const backdrop = (draw: Paint, z = 4.4) => {
    const mesh = put(new THREE.PlaneGeometry(16, 8), keep(new THREE.MeshBasicMaterial({ map: picture(1024, 512, draw), fog: false })), 0, 3.6, z); mesh.rotation.y = Math.PI; return mesh;
  };
  const done = (extra: Pick<StageSet, 'floor' | 'sky'> = {}): StageSet => ({ group, ...extra, dispose() { owned.forEach(thing => thing.dispose()); } });
  return { group, paint, glow, wire, put, box, drum, ball, ring, panel, backdrop, done };
}
type Kit = ReturnType<typeof kit>;

const words = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour: string, face = `900 ${size}px Manrope, system-ui, sans-serif`) => { g.font = face; g.fillStyle = colour; g.fillText(text, x, y); };
/** A sky, top to horizon, across the whole picture. */
const sky = (g: CanvasRenderingContext2D, w: number, h: number, top: string, low: string) => { const fade = g.createLinearGradient(0, 0, 0, h); fade.addColorStop(0, top); fade.addColorStop(.75, low); g.fillStyle = fade; g.fillRect(0, 0, w, h); };
/** A slab block of flats: common corridors along every floor, a stripe of the town's colour, its number, windows lit at night. */
function flats(g: CanvasRenderingContext2D, x: number, w: number, top: number, bottom: number, wall: string, stripe: string, number: string, night = false) {
  g.fillStyle = wall; g.fillRect(x, top, w, bottom - top); g.fillStyle = stripe; g.fillRect(x + w * .08, top, w * .06, bottom - top);
  for (let y = top + 10; y < bottom - 18; y += 15) {
    g.fillStyle = night ? '#0c0f16' : '#00000026'; g.fillRect(x + w * .17, y, w * .8, 9);
    for (let i = 0; i < 14; i++) { const lit = (i * 7 + y) % 5 < 2; g.fillStyle = night ? (lit ? '#ffd98a' : '#1a1f2c') : '#ffffff30'; g.fillRect(x + w * .19 + i * w * .055, y + 2, w * .03, 5); }
  }
  words(g, number, x + w * .11, top + 26, 13, '#ffffffd0');
}
const greenery = (g: CanvasRenderingContext2D, w: number, y: number, dark = '#2c5a36', light = '#3f7a48') => { for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? dark : light; g.beginPath(); g.arc(i * w / 25, y + (i * 37 % 20), 34 + i * 13 % 22, 0, 7); g.fill(); } };
/** The far ground, up to where the stage's own floor takes over. */
const ground = (g: CanvasRenderingContext2D, w: number, h: number, colour: string, from = .8) => { g.fillStyle = colour; g.fillRect(0, h * from, w, h); };

/**
 * The corner of a studio an interview is filmed in, round a stool on the mark: a backdrop with a pool of the bot's
 * colour on it, the team's banner on its stand, the big soft lamp that is in every such shot, a bulb on a pole, and a
 * microphone on a boom over the top.
 */
function interview(k: Kit, name: string, colour: THREE.Color) {
  const hue = colour.getHSL({ h: 0, s: 0, l: 0 }), tone = (l: number, s = hue.s) => `#${new THREE.Color().setHSL(hue.h, s, l).getHexString()}`;
  // The backdrop: grey paper with a soft pool of light on it behind the head.
  k.backdrop((g, w, h) => {
    g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, w, h);
    const pool = g.createRadialGradient(w * .53, h * .5, 12, w * .53, h * .5, w * .37); pool.addColorStop(0, tone(.2, Math.min(.55, hue.s))); pool.addColorStop(.5, tone(.07, Math.min(.45, hue.s))); pool.addColorStop(1, 'rgba(11,12,14,0)');
    g.fillStyle = pool; g.fillRect(0, 0, w, h);
  }, 2.9);
  // The team's banner, the kind that pulls up out of its own foot.
  const team = (BOT_PROFILES[name]?.team ?? 'Blockplay').toUpperCase(), stand = new THREE.Group(); stand.position.set(-1.25, 0, 2.1); stand.rotation.y = .3; k.group.add(stand);
  k.panel(.85, 2.1, (g, w, h) => {
    g.fillStyle = tone(.2); g.fillRect(0, 0, w, h); g.fillStyle = tone(.52); g.fillRect(0, 0, w, 14); g.fillRect(0, h * .875, w, 4);
    words(g, 'BLOCKPLAY PRO LEAGUE', w / 2, 44, 15, '#f4f4e9', '700 15px ui-monospace, monospace');
    // Down the banner, as long as it has to be.
    g.save(); g.translate(w / 2, h * .47); g.rotate(-Math.PI / 2); g.font = '900 96px Manrope, system-ui, sans-serif';
    g.scale(Math.min(1, h * .73 / g.measureText(team).width), 1); g.fillStyle = '#f4f4e9'; g.fillText(team, 0, 0); g.restore();
    words(g, name.toUpperCase(), w / 2, h * .94, 30, tone(.7));
  }, 0, 1.12, 0, 0, false, stand);
  k.box(.9, .07, .16, k.paint('#8d9299', true), 0, .035, 0, 0, stand);
  softLamp(k, 1.95, 1.05);
  // A bare bulb on a pole, the far side, for something warm in the back of the frame.
  k.drum(.014, 1.55, '#15171a', -2.2, 0, 1.5); k.ball(.06, k.glow('#ffc47a'), -2.2, 1.6, 1.5);
  // The microphone, on a boom that comes in over the top from the lamp's side.
  const boom = new THREE.Group(); boom.position.set(.18, 1.86, -.3); boom.rotation.set(.1, 0, -1.2); k.group.add(boom);
  k.drum(.011, 3.2, '#15171a', 0, .15, 0, boom); k.put(new THREE.CapsuleGeometry(.038, .17, 4, 10), k.paint('#3b3e42'), 0, .04, 0, boom);
  stool(k);
  return k.done({ floor: '#17191c' });
}
/** A studio's soft lamp: a black box with a bright face, on a stand, turned to the mark. */
function softLamp(k: Kit, x: number, z: number) {
  const lamp = new THREE.Group(); lamp.position.set(x, 0, z); k.group.add(lamp);
  k.drum(.018, 1.9, '#15171a', 0, 0, 0, lamp);
  for (let leg = 0; leg < 3; leg++) { const foot = k.drum(.012, .7, '#15171a', Math.cos(leg * 2.094) * .22, -.15, Math.sin(leg * 2.094) * .22, lamp); foot.rotation.set(Math.sin(leg * 2.094) * .75, 0, -Math.cos(leg * 2.094) * .75); }
  const head = new THREE.Group(); head.position.set(0, 1.95, 0); lamp.add(head); head.lookAt(0, 1.3, 0);
  k.box(.78, 1, .3, '#15171a', 0, 0, -.16, 0, head); k.put(new THREE.PlaneGeometry(.72, .94), k.glow('#fff6e6'), 0, 0, .002, head);
}
/** A round seat on a post, with a ring to rest the feet on. */
function stool(k: Kit, seat = '#15171a') {
  const steel = k.paint('#8d9299', true);
  k.drum(.16, .05, seat, 0, SEAT - .025, 0, undefined, .17); k.drum(.024, SEAT, steel, 0, 0, 0); k.drum(.23, .025, steel, 0, 0, 0, undefined, .21);
  k.ring(.2, .012, steel, 0, RING, 0).rotation.x = Math.PI / 2;
}
/** A chair with a back, sat on at the stool's height. */
function chair(k: Kit, colour: string, trim = '#15171a', tall = .75) {
  stool(k, trim); k.box(.44, tall, .09, colour, 0, SEAT + .1 + tall / 2, .23); k.box(.1, tall * .9, .1, trim, 0, SEAT + .1 + tall / 2, .25);
}
/** A table: a top on four legs. */
function table(k: Kit, x: number, z: number, w: number, d: number, top = '#8a6a48', high = .74, turn = 0) {
  const at = new THREE.Group(); at.position.set(x, 0, z); at.rotation.y = turn; k.group.add(at);
  k.box(w, .045, d, top, 0, high, 0, 0, at);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.box(.05, high, .05, '#2a2c30', lx * (w / 2 - .06), high / 2, lz * (d / 2 - .06), 0, at);
  return at;
}
/** A screen on a foot, showing whatever is drawn on it. */
function monitor(k: Kit, parent: THREE.Object3D, x: number, y: number, z: number, turn: number, draw: Paint, w = .62, h = .37) {
  const at = new THREE.Group(); at.position.set(x, y, z); at.rotation.y = turn; parent.add(at);
  k.box(w + .04, h + .04, .03, '#101114', 0, h / 2 + .12, .017, 0, at); k.panel(w, h, draw, 0, h / 2 + .12, 0, 0, true, at); k.box(.05, .12, .05, '#101114', 0, .06, .03, 0, at); k.box(.24, .015, .16, '#101114', 0, .008, .03, 0, at);
  return at;
}

const SETS: Record<string, (k: Kit, name: string, colour: THREE.Color) => StageSet> = {
  interview,
  // Badang: the lorry backed up to the block, and a box that is somebody's whole kitchen.
  movers(k) {
    k.backdrop((g, w, h) => { sky(g, w, h, '#8ec4ea', '#dbeef6'); flats(g, w * .08, w * .5, h * .08, h * .8, '#e9e1d2', '#c9743a', 'BLK 807'); flats(g, w * .64, w * .32, h * .22, h * .8, '#ded6c8', '#c9743a', 'BLK 809'); greenery(g, w, h * .74); ground(g, w, h, '#8f9189'); });
    // The lorry, tail to the camera's left, with its board down.
    const lorry = new THREE.Group(); lorry.position.set(2.5, 0, 1.6); lorry.rotation.y = -.35; k.group.add(lorry);
    k.box(2, 1.7, 2.6, '#f2f0ea', 0, 1.6, 0, 0, lorry); k.box(2.02, .3, 2.62, '#c9743a', 0, 1.1, 0, 0, lorry); k.box(1.9, .08, .9, '#5c5f63', 0, .72, -1.7, 0, lorry);
    k.panel(1.7, .5, (g, w, h) => { g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, h); words(g, 'STONE LIFTERS', w / 2, h * .38, h * .34, '#7a3d16'); words(g, 'MOVERS · WE DO NOT LET GO FIRST', w / 2, h * .78, h * .13, '#7a3d16', `700 ${h * .13}px ui-monospace, monospace`); }, -1.012, 1.85, 0, Math.PI / 2, false, lorry);
    for (const wx of [-.75, .75]) for (const wz of [-.8, .8]) k.drum(.34, .22, '#16171a', wx, .23, wz, lorry).rotation.z = Math.PI / 2;
    // Boxes waiting on the ground, and the one in his arms.
    for (const [x, y, z, s, turn] of [[-1.7, .25, 1.2, .5, .2], [-1.75, .72, 1.25, .44, -.1], [-2.35, .22, .8, .44, .5], [-1.1, .2, 1.7, .4, 0]]) k.box(s * 1.2, s, s, '#b58a56', x, y, z, turn);
    k.box(.62, .44, .46, '#c09660', 0, 1.2, -.4); k.box(.63, .05, .47, '#a67b48', 0, 1.2, -.4);
    return k.done({ floor: '#77797a', sky: '#dbeef6' });
  },
  // Mahaguru: his own blackboard.
  classroom(k) {
    k.backdrop((g, w, h) => { g.fillStyle = '#d9d3c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9b29c'; g.fillRect(0, h * .62, w, h); for (let i = 0; i < 3; i++) { g.fillStyle = '#a9cfe6'; g.fillRect(w * (.08 + i * .1), h * .2, w * .08, h * .28); g.strokeStyle = '#f4f1e6'; g.lineWidth = 5; g.strokeRect(w * (.08 + i * .1), h * .2, w * .08, h * .28); } }, 3.4);
    k.box(3.9, 1.75, .08, '#5a3d24', 1.55, 1.75, 3.1, 0);
    k.panel(3.7, 1.55, (g, w, h) => {
      g.fillStyle = '#1f3a2e'; g.fillRect(0, 0, w, h); const chalk = (text: string, x: number, y: number, size: number, colour = '#eef2e6') => words(g, text, x, y, size, colour, `600 ${size}px "Comic Sans MS", "Chalkboard SE", system-ui`);
      chalk('4E3 · E. MATHS', w * .2, h * .12, h * .09, '#f2d98a'); chalk('x = (−b ± √(b² − 4ac)) / 2a', w * .5, h * .4, h * .13); chalk('HOMEWORK: p. 142, all of it', w * .44, h * .66, h * .09);
      chalk('see me after class →', w * .72, h * .88, h * .09, '#f0a0a0');
    }, 1.55, 1.75, 3.05, 0);
    // His desk, with the marking, and two of theirs in front.
    const desk = table(k, -1.7, 1.5, 1.3, .7, '#7a5a3a', .76, .25); k.box(.3, .06, .22, '#f4f1e6', -.3, .81, 0, .2, desk); k.box(.3, .03, .22, '#e9d9d9', .15, .79, .05, -.3, desk); k.drum(.04, .1, '#b3261e', .5, .78, -.1, desk);
    for (const x of [-1.2, 1.3]) { const row = table(k, x, -1.9, .6, .45, '#c9a56c', .7); k.box(.36, .04, .36, '#3b5b8a', 0, .44, -.5, 0, row); }
    return k.done({ floor: '#a89f8a', sky: '#d9d3c0' });
  },
  // Rajawali: Saturday morning, the under-12s.
  court(k) {
    k.backdrop((g, w, h) => { sky(g, w, h, '#9bd0f0', '#e4f3f8'); flats(g, w * .58, w * .36, h * .14, h * .8, '#e6ded0', '#4f86b8', 'BLK 702'); greenery(g, w, h * .72); g.strokeStyle = '#5c6f66'; g.lineWidth = 2; for (let x = 0; x < w; x += 16) { g.beginPath(); g.moveTo(x, h * .62); g.lineTo(x, h * .82); g.stroke(); } ground(g, w, h, '#2f6b55'); });
    // Lines on the court: a third line and the shooting circle's edge.
    k.box(9, .006, .07, '#f1f1ea', 0, .004, 1.1); for (let i = 0; i < 9; i++) k.box(.5, .006, .07, '#f1f1ea', Math.cos(i * .35 - .5) * 2.4 + 1.5, .004, 3.2 - Math.sin(i * .35 - .5) * 2.4 - 2.2, -(i * .35 - .5));
    // The post, its ring and net.
    k.drum(.045, 3.05, '#e8e8e2', 1.7, 0, 2.6); k.ring(.19, .014, '#d8452a', 1.7, 3.05, 2.36).rotation.x = Math.PI / 2;
    k.put(new THREE.CylinderGeometry(.19, .12, .34, 12, 3, true), k.wire('#f4f4ee'), 1.7, 2.88, 2.36);
    k.drum(.3, .25, '#d8452a', 1.7, 0, 2.6);
    for (const [x, z] of [[-1.4, .9], [-2.1, 1.7], [-.8, 2.1], [2.6, .6]]) k.drum(.13, .26, '#f08a24', x, 0, z, undefined, .03);
    k.ball(.11, '#f1e9d8', -.55, .11, -.5); k.ball(.11, '#f1e9d8', .9, .11, 1.3);
    return k.done({ floor: '#2f6b55', sky: '#e4f3f8' });
  },
  // Singa: three ring lights, two cameras, and somewhere behind them a game.
  stream(k, _name, colour) {
    const pink = `#${colour.getHexString()}`;
    k.backdrop((g, w, h) => { g.fillStyle = '#0d0a12'; g.fillRect(0, 0, w, h); const wash = g.createLinearGradient(0, 0, w, 0); wash.addColorStop(0, '#ff3fa055'); wash.addColorStop(.5, '#0000'); wash.addColorStop(1, '#3fd0ff55'); g.fillStyle = wash; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#ff3fa0' : '#3fd0ff'; g.fillRect(w * (.1 + i * .09), h * .16, w * .06, 5); } }, 2.8);
    chair(k, pink, '#0f0f14', .95);
    for (const [x, z, high] of [[1.25, -.35, 1.55], [-1.3, -.2, 1.7], [.3, 1.6, 2.2]] as const) { k.drum(.014, high - .26, '#101114', x, 0, z); const light = k.ring(.24, .028, k.glow('#fff4f8'), x, high, z); light.lookAt(0, 1.3, 0); }
    // The desk, off to one side where the cameras are not.
    const desk = table(k, -1.55, .95, 1.5, .65, '#16161c', .74, -.5);
    monitor(k, desk, -.2, .76, 0, Math.PI, (g, w, h) => { g.fillStyle = '#1a1030'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0245e'; g.fillRect(w * .05, h * .08, w * .24, h * .2); words(g, '● LIVE', w * .17, h * .19, h * .13, '#fff'); words(g, '14,203 watching', w * .68, h * .19, h * .11, '#fff', `600 ${h * .11}px system-ui`); words(g, 'SINGA', w / 2, h * .62, h * .34, '#ffd24a'); });
    k.box(.42, .03, .15, '#22222a', .35, .77, -.1, .2, desk); k.box(.14, .1, .2, '#101114', 1.15, 1.42, -.4, .4); k.drum(.012, 1.4, '#101114', 1.15, 0, -.4);
    return k.done({ floor: '#121016', sky: '#0d0a12' });
  },
  // Garuda: the last film of the day, on the lightbox.
  ward(k) {
    k.backdrop((g, w, h) => { g.fillStyle = '#cfe0dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#9fbcb6'; g.fillRect(0, h * .56, w, h * .03); g.fillStyle = '#b5ccc7'; g.fillRect(0, h * .59, w, h); }, 3.2);
    // The lightbox, with a thigh bone and the plate he put on it.
    k.box(1.5, 1.1, .08, '#e9ecea', 1.5, 1.65, 1.9, -.5);
    k.panel(1.36, .96, (g, w, h) => {
      g.fillStyle = '#06090c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#dfe9ee'; g.lineCap = 'round';
      g.lineWidth = h * .11; g.beginPath(); g.moveTo(w * .3, h * .12); g.lineTo(w * .36, h * .9); g.stroke(); g.lineWidth = h * .16; g.beginPath(); g.moveTo(w * .26, h * .1); g.lineTo(w * .34, h * .14); g.stroke();
      g.strokeStyle = '#ffffff'; g.lineWidth = h * .03; g.beginPath(); g.moveTo(w * .38, h * .28); g.lineTo(w * .42, h * .72); g.stroke(); for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w * .3, h * (.32 + i * .09)); g.lineTo(w * .43, h * (.31 + i * .09)); g.stroke(); }
      words(g, 'L FEMUR · POST-OP D1', w * .72, h * .12, h * .055, '#9fb4bd', `600 ${h * .055}px ui-monospace, monospace`);
    }, 1.522, 1.65, 1.86, -.5, true);
    // A bed, and a drip stand beside it.
    k.box(1, .12, 2, '#f1f4f3', -1.5, .62, 1.3, .15); k.box(1.02, .5, 2.02, '#8fa3a8', -1.5, .3, 1.3, .15); k.box(.6, .12, .4, '#ffffff', -1.6, .74, 2, .15); k.box(1, .5, .06, '#8fa3a8', -1.65, .85, 2.32, .15);
    k.drum(.014, 1.9, k.paint('#c9ced2', true), -.7, 0, 1.9); k.box(.16, .24, .05, '#dfeef2', -.7, 1.7, 1.9); k.drum(.2, .03, k.paint('#c9ced2', true), -.7, 0, 1.9);
    return k.done({ floor: '#93a8a4', sky: '#cfe0dc' });
  },
  // Naga: believed to run a sambal stall. The stall has no sign either, and today nobody is in it.
  stall(k) {
    k.backdrop((g, w, h) => { g.fillStyle = '#191512'; g.fillRect(0, 0, w, h); for (let i = 0; i < 12; i++) { g.fillStyle = i % 3 ? '#2a231c' : '#33291f'; g.fillRect(i * w / 12, h * .3, w / 12 - 3, h * .5); } g.fillStyle = '#100e0c'; g.fillRect(0, h * .8, w, h); }, 3.6);
    k.box(2.6, .9, .7, k.paint('#aeb3b6', true), 0, .45, 1.1); k.box(2.7, .04, .78, k.paint('#c4c9cc', true), 0, .92, 1.1);
    // The signboard, lit and blank.
    k.box(2.7, .55, .1, '#2a2c2e', 0, 2.35, 1.2); k.put(new THREE.PlaneGeometry(2.56, .43), k.glow('#b9b4a6'), 0, 2.35, 1.145).rotation.y = Math.PI;
    for (const x of [-1.3, 1.3]) k.box(.07, 2.6, .07, '#2a2c2e', x, 1.3, 1.45);
    k.box(2.7, 2.6, .06, '#3a3632', 0, 1.3, 1.8);
    // Jars of it, a wok, a ladle left where it was put down.
    for (let i = 0; i < 7; i++) { k.drum(.065, .17, i % 3 === 2 ? '#7a1d12' : '#a3261a', -1.05 + i * .2, .94, .95); k.drum(.068, .03, '#d8c9a0', -1.05 + i * .2, 1.11, .95); }
    k.put(new THREE.SphereGeometry(.26, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), k.paint('#1d1d1f', true), .75, 1.2, 1.2); k.box(.36, .02, .03, '#1d1d1f', .98, 1.19, 1.05, .4);
    k.drum(.008, .7, '#15171a', -.4, 1.75, .7); k.ball(.05, k.glow('#ffcf8a'), -.4, 1.72, .7);
    k.drum(.16, .44, '#b3261e', -1.9, 0, .3, undefined, .13);
    return k.done({ floor: '#3b3a38', sky: '#191512' });
  },
  // Harimau: one of the four bus stops his face is on.
  busstop(k) {
    k.backdrop((g, w, h) => { sky(g, w, h, '#86bfe8', '#e6f2f6'); g.fillStyle = '#c9d6dc'; for (const [x, t, bw] of [[.08, .1, .12], [.24, .2, .1], [.66, .06, .14], [.84, .22, .1]]) { g.fillRect(w * x, h * t, w * bw, h); g.fillStyle = '#9fb7c4'; for (let y = h * t + 8; y < h * .8; y += 11) g.fillRect(w * x + 5, y, w * bw - 10, 4); g.fillStyle = '#c9d6dc'; } greenery(g, w, h * .74); ground(g, w, h, '#5d6064'); });
    // The shelter: two posts, a roof, a bench.
    for (const x of [-2.1, 2.1]) k.box(.09, 2.5, .09, '#3f4a52', x, 1.25, 1.5);
    k.box(4.8, .09, 1.5, '#2f6b55', 0, 2.52, 1.1); k.box(2.2, .06, .4, '#c9a56c', -.9, .46, 1.5); for (const x of [-1.8, 0]) k.box(.06, .46, .36, '#3f4a52', x, .23, 1.5);
    // The advertisement, lit from inside: him, sold.
    k.box(1.34, 1.94, .14, '#22262a', 1.35, 1.3, 1.5, -.12);
    k.panel(1.2, 1.8, (g, w, h) => {
      g.fillStyle = '#f6f2ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4601c'; g.fillRect(0, 0, w, h * .16); words(g, 'APEX REALTY', w / 2, h * .08, h * .07, '#fff');
      // His head and shoulders, the game's way: a cap, dark glasses, a certain smile.
      g.fillStyle = '#2b3138'; g.fillRect(w * .2, h * .52, w * .6, h * .22); g.fillStyle = '#e2b78f'; g.fillRect(w * .34, h * .26, w * .32, h * .28); g.fillStyle = '#d9772a'; g.fillRect(w * .31, h * .21, w * .38, h * .09); g.fillRect(w * .31, h * .28, w * .5, h * .025);
      g.fillStyle = '#101012'; g.fillRect(w * .36, h * .35, w * .28, h * .05); g.fillStyle = '#8a4a34'; g.fillRect(w * .43, h * .47, w * .16, h * .015);
      words(g, 'MARCUS TEO', w / 2, h * .8, h * .075, '#1b1d20'); words(g, 'NEVER LOST A SALE', w / 2, h * .87, h * .045, '#c4601c', `800 ${h * .045}px system-ui`); words(g, '9XXX 8888', w / 2, h * .94, h * .05, '#1b1d20', `700 ${h * .05}px ui-monospace, monospace`);
    }, 1.34, 1.3, 1.42, -.12, true);
    k.drum(.03, 2.7, '#3f4a52', -2.7, 0, .6); k.box(.5, .5, .04, '#e9b21c', -2.7, 2.5, .6); k.box(9, .16, .3, '#b9bcbf', 0, .08, -1.7);
    return k.done({ floor: '#6c6f73', sky: '#e6f2f6' });
  },
  // Buaya: the third wedding of the weekend.
  wedding(k) {
    k.backdrop((g, w, h) => { g.fillStyle = '#3a1830'; g.fillRect(0, 0, w, h); for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? '#4a2040' : '#56264a'; g.fillRect(i * w / 22, 0, w / 22 - 2, h * .82); } for (let i = 0; i < 160; i++) { g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc((i * 97) % w, (i * 53) % (h * .7), 1.6 + i % 3, 0, 7); g.fill(); } words(g, 'HAPPILY EVER AFTER', w / 2, h * .3, h * .1, '#ffe9b0'); g.fillStyle = '#241020'; g.fillRect(0, h * .82, w, h); }, 3.4);
    // Flowers either side, a table with its cloth, the microphone's stand left behind.
    for (const x of [-2.3, 2.4]) { k.drum(.09, 1.1, '#f1e9d8', x, 0, 2.3); for (let i = 0; i < 7; i++) k.ball(.16, i % 2 ? '#f0a8c0' : '#f6e3ea', x + Math.cos(i) * .2, 1.25 + Math.sin(i * 2.1) * .14, 2.3 + Math.sin(i) * .2); }
    k.drum(.75, .74, '#f4efe6', -1.9, 0, .5, undefined, .7); k.drum(.04, .2, '#6a8a5a', -1.9, .74, .5); k.ball(.09, '#f0a8c0', -1.9, .98, .5);
    for (const a of [.4, 2.2, 4.1]) k.box(.36, .8, .36, '#f4efe6', -1.9 + Math.cos(a) * 1.05, .4, .5 + Math.sin(a) * 1.05);
    k.drum(.014, 1.45, k.paint('#c9ced2', true), 1.05, 0, .3); k.drum(.15, .02, '#15171a', 1.05, 0, .3);
    // The microphone, where his hand is.
    k.drum(.02, .16, '#15171a', .02, 1.44, -.25).rotation.x = .5; k.ball(.036, k.paint('#9aa0a6', true), .02, 1.63, -.3);
    return k.done({ floor: '#2a1424', sky: '#3a1830' });
  },
  // Kancil: the void deck with the vending machine that works.
  voiddeck(k) {
    k.backdrop((g, w, h) => { sky(g, w, h, '#0b1226', '#1c2440'); flats(g, w * .05, w * .4, h * .06, h * .8, '#2a3048', '#d94f6a', 'BLK 498', true); flats(g, w * .56, w * .4, h * .16, h * .8, '#262c42', '#d94f6a', 'BLK 499', true); ground(g, w, h, '#15171c'); });
    // Pillars and the slab of the block overhead.
    for (const x of [-2.6, 2.7]) k.box(.6, 2.7, .6, '#d9d3c4', x, 1.35, 1.9);
    k.box(9, .3, 3.4, '#c4beb0', 0, 2.85, 1.6); k.put(new THREE.PlaneGeometry(1.2, .16), k.glow('#f4fbff'), 0, 2.69, .9).rotation.x = Math.PI / 2;
    // The vending machine.
    k.box(.95, 1.9, .75, '#b3261e', 1.75, .95, 2); k.panel(.7, 1.2, (g, w, h) => { g.fillStyle = '#eaf6ff'; g.fillRect(0, 0, w, h); for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { g.fillStyle = ['#d8452a', '#2f8f5a', '#e9b21c', '#2d6cdf', '#f08a24'][(r + c) % 5]; g.fillRect(w * (.1 + c * .22), h * (.06 + r * .18), w * .14, h * .13); } }, 1.72, 1.15, 1.62, 0, true);
    // Her bike on its stand, the box on the back.
    const bike = new THREE.Group(); bike.position.set(-1.25, 0, .55); bike.rotation.y = .5; k.group.add(bike);
    for (const z of [-.55, .55]) k.ring(.26, .035, '#101114', 0, .29, z, bike).rotation.y = Math.PI / 2;
    k.box(.06, .08, 1, '#d94f6a', 0, .5, 0, 0, bike); k.box(.05, .5, .05, '#2a2c30', 0, .78, -.42, 0, bike); k.box(.46, .04, .04, '#2a2c30', 0, 1.03, -.42, 0, bike); k.box(.16, .06, .3, '#15171a', 0, .8, .12, 0, bike); k.box(.05, .32, .05, '#2a2c30', 0, .64, .12, 0, bike);
    k.box(.42, .4, .42, '#3fae6b', 0, .98, .52, 0, bike); k.panel(.36, .2, (g, w, h) => { g.fillStyle = '#3fae6b'; g.fillRect(0, 0, w, h); words(g, 'SHORTCUT', w / 2, h / 2, h * .42, '#fff'); }, .212, 1, .52, Math.PI / 2, false, bike);
    k.box(1.3, .05, .34, '#8a8d90', .2, .44, 2.3); for (const x of [-.3, .7]) k.box(.08, .44, .3, '#8a8d90', x, .22, 2.3);
    return k.done({ floor: '#4a4c50', sky: '#0b1226' });
  },
  // Helang: the tower, at the end of the day.
  tower(k) {
    k.backdrop((g, w, h) => { sky(g, w, h, '#1b2a4a', '#e79a5a'); g.fillStyle = '#141a26'; g.fillRect(0, h * .7, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = i % 4 ? '#ffe9b0' : '#6ad0ff'; g.fillRect(w * .1 + i * w * .02, h * (.74 + (i % 3) * .012), 3, 3); } for (let i = 0; i < 9; i++) { g.fillStyle = '#0a0d14'; g.fillRect(i * w / 8 - 5, 0, 10, h); } g.fillRect(0, h * .14, w, 9); }, 3.8);
    chair(k, '#2a2c30', '#15171a', .6);
    // The console round one side of him: three screens, and the strips.
    const desk = new THREE.Group(); desk.position.set(1.15, 0, .2); desk.rotation.y = -1.05; k.group.add(desk);
    k.box(2.6, .08, .7, '#22262c', 0, .76, 0, 0, desk); k.box(2.6, .76, .08, '#1a1d22', 0, .38, .3, 0, desk);
    const radar: Paint = (g, w, h) => { g.fillStyle = '#04120c'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2fe08a'; g.lineWidth = 2; for (const r of [.15, .28, .41]) { g.beginPath(); g.arc(w / 2, h / 2, h * r * 1.1, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w * .78, h * .2); g.stroke(); for (let i = 0; i < 7; i++) { g.fillStyle = '#b8ffd8'; g.fillRect(w * (.2 + (i * 37 % 60) / 100), h * (.2 + (i * 53 % 60) / 100), 5, 5); } };
    monitor(k, desk, -.8, .8, .12, Math.PI + .3, radar); monitor(k, desk, 0, .8, .16, Math.PI, radar); monitor(k, desk, .8, .8, .12, Math.PI - .3, (g, w, h) => { g.fillStyle = '#081018'; g.fillRect(0, 0, w, h); for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#6ad0ff' : '#ffe9b0'; g.fillRect(w * .08, h * (.1 + i * .12), w * (.3 + (i * 29 % 50) / 100), h * .06); } });
    for (let i = 0; i < 5; i++) k.box(.3, .012, .06, i % 2 ? '#e9d98a' : '#9fd0e9', -.9 + i * .34, .81, -.2, .1, desk);
    k.drum(.045, .2, k.paint('#c9ced2', true), -1.15, .8, -.15, desk);
    return k.done({ floor: '#23262c', sky: '#1b2a4a' });
  },
  // Sotong: payroll, the third week of the month.
  office(k) {
    k.backdrop((g, w, h) => { g.fillStyle = '#d6d9dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#b9d4e6'; g.fillRect(w * .58, h * .16, w * .3, h * .36); g.fillStyle = '#eef1f3'; for (let y = h * .16; y < h * .52; y += 9) g.fillRect(w * .58, y, w * .3, 4); g.strokeStyle = '#3a3d42'; g.lineWidth = 4; g.beginPath(); g.arc(w * .3, h * .26, 22, 0, 7); g.stroke(); g.beginPath(); g.moveTo(w * .3, h * .26); g.lineTo(w * .3, h * .22); g.moveTo(w * .3, h * .26); g.lineTo(w * .32, h * .27); g.stroke(); g.fillStyle = '#b4b8bc'; g.fillRect(0, h * .7, w, h); }, 3.4);
    // The partition of his cubicle, and what is pinned to it.
    k.box(3.2, 1.35, .07, '#6f8296', .2, .68, 1.75); k.box(.07, 1.35, 1.4, '#6f8296', -1.4, .68, 1.05);
    k.panel(.5, .36, (g, w, h) => { g.fillStyle = '#fffbe0'; g.fillRect(0, 0, w, h); words(g, 'W A S D', w / 2, h * .34, h * .24, '#2d6cdf'); words(g, '= a company??', w / 2, h * .7, h * .16, '#3a3d42', `600 ${h * .16}px system-ui`); }, .9, 1.05, 1.7, 0);
    const desk = table(k, .55, 1.15, 1.7, .75, '#e4e0d6', .74);
    // The office laptop, a mug, and the pay runs.
    k.box(.36, .02, .25, '#8d9299', -.25, .775, -.02, .15, desk); const lid = k.panel(.34, .23, (g, w, h) => { g.fillStyle = '#f4f7fa'; g.fillRect(0, 0, w, h); for (let r = 0; r < 9; r++) for (let c = 0; c < 6; c++) { g.fillStyle = r === 0 ? '#2f8f5a' : (r + c) % 4 ? '#dfe5ea' : '#c9d4dc'; g.fillRect(w * (.04 + c * .16), h * (.06 + r * .1), w * .14, h * .07); } }, -.27, .9, .1, .15, true, desk); lid.rotation.x = -.2;
    for (let i = 0; i < 4; i++) k.box(.24, .03, .32, i % 2 ? '#f4f1e6' : '#e9e4d6', .5, .78 + i * .032, .05, i * .07, desk);
    k.drum(.045, .1, '#2d6cdf', .1, .765, -.2, desk);
    // The water dispenser.
    k.box(.36, 1, .36, '#eef1f3', -2.3, .5, 1.6); k.drum(.15, .42, k.paint('#7fc4ee'), -2.3, 1, 1.6);
    return k.done({ floor: '#7f8589', sky: '#d6d9dc' });
  },
  // Blur: his room, 47 days from the O-levels.
  bedroom(k, _name, colour) {
    k.backdrop((g, w, h) => { g.fillStyle = '#c8cbe0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1830'; g.fillRect(w * .16, h * .16, w * .11, h * .3); words(g, 'CARRY', w * .215, h * .26, h * .045, '#b98cff'); words(g, 'DIFF', w * .215, h * .36, h * .07, '#fff'); g.fillStyle = '#fff'; g.fillRect(w * .62, h * .18, w * .13, h * .24); g.fillStyle = '#d8452a'; g.fillRect(w * .62, h * .18, w * .13, h * .05); words(g, 'O-LEVELS', w * .685, h * .205, h * .03, '#fff'); words(g, '47', w * .685, h * .32, h * .11, '#1b1d20'); words(g, 'DAYS', w * .685, h * .39, h * .03, '#1b1d20'); g.fillStyle = '#a9acc4'; g.fillRect(0, h * .7, w, h); }, 3.2);
    chair(k, `#${colour.getHexString()}`, '#15171a', .7);
    // The desk at his side: the screen, the third keyboard of the year, and the books under a mug.
    const desk = new THREE.Group(); desk.position.set(1.05, 0, .1); desk.rotation.y = -1.1; k.group.add(desk);
    k.box(1.5, .05, .65, '#d9c9a8', 0, .74, 0, 0, desk); for (const x of [-.68, .68]) k.box(.05, .74, .6, '#bfae8c', x, .37, 0, 0, desk);
    monitor(k, desk, 0, .765, .15, Math.PI, (g, w, h) => { g.fillStyle = '#10131c'; g.fillRect(0, 0, w, h); g.fillStyle = '#b3261e'; g.fillRect(0, h * .36, w, h * .3); words(g, 'DEFEAT', w / 2, h * .51, h * .2, '#fff'); words(g, 'report teammates (4)', w / 2, h * .82, h * .08, '#9fb0c8', `600 ${h * .08}px system-ui`); });
    k.box(.44, .025, .15, '#22222a', 0, .78, -.14, 0, desk);
    for (let i = 0; i < 5; i++) k.box(.22, .035, .3, ['#2d6cdf', '#2f8f5a', '#e9b21c', '#d8452a', '#f4f1e6'][i], .52, .78 + i * .036, 0, i * .09, desk); k.drum(.04, .09, '#f4f1e6', .52, .96, 0, desk);
    // The bed, not made.
    k.box(1.1, .3, 2.1, '#6a6f9a', -1.95, .3, 1.7); k.box(1.05, .12, 1.4, '#8c90c0', -1.9, .5, 1.5, .1); k.box(.6, .12, .4, '#f1f1f6', -1.95, .5, 2.5, -.1);
    // The plug his mother pulls at ten.
    k.box(.1, .14, .03, '#f4f4f0', 2.3, .4, 2.9); k.box(.03, .03, .5, '#15171a', 2.3, .4, 2.65);
    return k.done({ floor: '#8c8a94', sky: '#c8cbe0' });
  },
};

/** The sets there are. */
export const STAGE_SETS: readonly string[] = Object.keys(SETS);
/** Builds a set for a bot, in its colour; undefined for a name that is not a set. */
export function buildStageSet(kind: string, name: string, colour: THREE.Color): StageSet | undefined {
  return typeof document !== 'undefined' && Object.hasOwn(SETS, kind) ? SETS[kind](kit(), name, colour) : undefined;
}
