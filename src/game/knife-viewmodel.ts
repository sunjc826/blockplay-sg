import * as THREE from 'three';
import { createViewmodelHand } from './fps-viewmodel-hand';

/** Seconds a stroke takes on screen, and when in it the blade lands. */
export const KNIFE_STROKE = { front: { hit: .1, end: .42 }, back: { hit: .17, end: .56 } } as const;
export interface KnifeHold {
  /** 0 away, 1 up in the hand. */
  up: number;
  /** 0 an ordinary grip, 1 turned over and raised, for somebody's back within reach. */
  over: number;
  stroke: { back: boolean; age: number } | null;
}
export const createKnifeHold = (): KnifeHold => ({ up: 0, over: 0, stroke: null });
const damp = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);
/** `out` while the key keeps it out; `behind` while a jab now would be from behind. */
export function advanceKnife(hold: KnifeHold, { out, behind }: { out: boolean; behind: boolean }, dt: number) {
  if (hold.stroke && (hold.stroke.age += dt) >= KNIFE_STROKE[hold.stroke.back ? 'back' : 'front'].end) hold.stroke = null;
  const wanted = out || !!hold.stroke;
  // Up in a moment: a jab has to have a knife in it by the time it lands.
  hold.up = wanted ? Math.min(1, hold.up + dt / .07) : Math.max(0, hold.up - dt / .16);
  hold.over = hold.up === 0 ? 0 : damp(hold.over, hold.stroke ? +hold.stroke.back : +(out && behind), hold.stroke ? 40 : 16, dt);
}
export function startKnifeStroke(hold: KnifeHold, back: boolean) { hold.stroke = { back, age: 0 }; }

type V = readonly [number, number, number];
/** Where the hand is, which way its fingers point and which side of it the thumb is on; `lay` is how far the blade leans from the thumb to the fingers. */
interface Held { at: V; fingers: V; thumb: V; lay: number }
const mixV = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mix = (a: Held, b: Held, t: number): Held => ({ at: mixV(a.at, b.at, t), fingers: mixV(a.fingers, b.fingers, t), thumb: mixV(a.thumb, b.thumb, t), lay: a.lay + (b.lay - a.lay) * t });
const between = (x: number, from: number, to: number) => { const k = Math.min(1, Math.max(0, (x - from) / (to - from))); return k * k * (3 - 2 * k); };
const STOW: Held = { at: [.3, -.62, -.36], fingers: [-.1, .6, -.8], thumb: [-.3, .8, .5], lay: .5 };
const OUT: Held = { at: [.2, -.2, -.5], fingers: [-.3, .3, -.9], thumb: [-.45, .85, .3], lay: .55 };
const DRAWN: Held = { at: [.27, -.2, -.4], fingers: [-.2, .25, -.95], thumb: [-.6, .75, .3], lay: .8 };
const THRUST: Held = { at: [.075, -.12, -.6], fingers: [-.22, .36, -.9], thumb: [-.75, .65, .2], lay: .95 };
// Turned over, the blade leaves the hand on the little finger's side and hangs down ahead of it.
const RAISED: Held = { at: [.2, .03, -.5], fingers: [-.35, .8, -.5], thumb: [.15, .55, .8], lay: -1.75 };
const COILED: Held = { at: [.24, .13, -.42], fingers: [-.3, .95, -.2], thumb: [.1, .25, .95], lay: -1.75 };
const PLUNGED: Held = { at: [.05, -.1, -.62], fingers: [-.3, .5, -.8], thumb: [.12, .6, .8], lay: -1.95 };
export interface KnifeMotion { hand: Held; weaponDown: number; view: { pitch: number; roll: number } }
export function knifeMotion({ up, over, stroke }: KnifeHold, time = 0): KnifeMotion | null {
  if (up <= 0) return null;
  const rest = mix(OUT, RAISED, over); let hand = rest, view = { pitch: 0, roll: 0 };
  if (stroke) {
    const { hit, end } = KNIFE_STROKE[stroke.back ? 'back' : 'front'], wind = stroke.back ? COILED : DRAWN, land = stroke.back ? PLUNGED : THRUST, t = stroke.age;
    const drive = Math.min(1, Math.max(0, (t - hit * .45) / (hit * .55))), back = between(t, hit + (stroke.back ? .12 : .05), end);
    hand = mix(mix(mix(rest, wind, between(t, 0, hit * .45)), land, drive * drive), rest, back);
    const kick = drive * (1 - between(t, hit, end)); view = stroke.back ? { pitch: -.03 * kick, roll: .02 * kick } : { pitch: -.008 * kick, roll: .014 * kick };
  } else hand = { ...hand, at: [hand.at[0] + Math.sin(time * 1.1) * .002, hand.at[1] + Math.sin(time * 1.9) * .0035, hand.at[2]] };
  const raised = stroke ? 1 : between(up, 0, 1);
  return { hand: mix(STOW, hand, stroke ? Math.max(raised, between(up, 0, 1)) : raised), weaponDown: between(up, 0, 1), view };
}

/** A plain field knife: drop-point blade along +y, the grip about the origin. No maker's mark. */
export function buildKnifeModel() {
  const root = new THREE.Group(); root.name = 'knife';
  const steel = new THREE.MeshStandardMaterial({ color: '#a9b0b0', roughness: .38, metalness: .35 }), edge = new THREE.MeshStandardMaterial({ color: '#e6ebea', roughness: .25, metalness: .3 }), grip = new THREE.MeshStandardMaterial({ color: '#23271f', roughness: .85 });
  const geometries: THREE.BufferGeometry[] = [], add = (g: THREE.BufferGeometry, m: THREE.Material, y = 0, x = 0) => { geometries.push(g); const mesh = new THREE.Mesh(g, m); mesh.position.set(x, y, 0); root.add(mesh); return mesh; };
  const outline = (points: V[] | [number, number][], depth: number, bevel: number) => { const s = new THREE.Shape(); points.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }); g.translate(0, 0, -depth / 2); return g; };
  add(outline([[-.012, .062], [.0125, .062], [.0125, .15], [.0095, .182], [.001, .214], [-.009, .196], [-.012, .175]], .0026, .0008), steel);
  add(outline([[.0105, .07], [.0145, .072], [.0145, .15], [.0112, .184], [.0012, .2165], [.0085, .18], [.0105, .15]], .0009, 0), edge);
  add(outline([[-.02, .05], [.021, .05], [.018, .0605], [-.017, .0605]], .015, .0015), steel);
  const handle = add(new THREE.CapsuleGeometry(.0135, .082, 6, 14), grip); handle.scale.set(1.05, 1, .8);
  for (let i = 0; i < 4; i++) { const ring = add(new THREE.TorusGeometry(.0132, .0016, 5, 16), grip, -.03 + i * .019); ring.rotation.x = Math.PI / 2; ring.scale.set(1.07, .82, 1); }
  add(new THREE.CylinderGeometry(.0125, .0115, .01, 14), steel, -.058).scale.z = .82;
  return { root, dispose() { geometries.forEach(g => g.dispose()); steel.dispose(); edge.dispose(); grip.dispose(); } };
}
export function createKnifeViewmodel(parent: THREE.Object3D) {
  const root = new THREE.Group(); root.name = 'knife-hands'; root.visible = false; parent.add(root);
  const geometries: THREE.BufferGeometry[] = [], materials: THREE.Material[] = [], material = (color: string) => { const m = new THREE.MeshStandardMaterial({ color, roughness: .8 }); materials.push(m); return m; };
  const hand = createViewmodelHand(false, { glove: material('#474b39'), pad: material('#202722'), sleeve: material('#626a50'),
    mesh: (into, geometry, m, x = 0, y = 0, z = 0) => { geometries.push(geometry); const o = new THREE.Mesh(geometry, m); o.position.set(x, y, z); into.add(o); return o; } });
  const knife = buildKnifeModel(); knife.root.position.set(0, .034, -.034); knife.root.rotation.order = 'ZYX'; hand.group.add(knife.root); root.add(hand.group); hand.setGrip(.94);
  const fingers = new THREE.Vector3(), thumb = new THREE.Vector3(), across = new THREE.Vector3(), basis = new THREE.Matrix4();
  return {
    root,
    /** Poses the hand for this frame, or hides it; the motion says how far down the gun is. */
    update(hold: KnifeHold, time: number, aspect = 1): KnifeMotion | null {
      const motion = knifeMotion(hold, time); root.visible = !!motion; if (!motion) return null;
      const { at, lay } = motion.hand; hand.group.position.set(at[0] * Math.min(1, Math.max(.45, aspect)), at[1], at[2]);
      // The right hand's thumb is on its own -x, its fingers on +y.
      fingers.set(...motion.hand.fingers).normalize(); thumb.set(...motion.hand.thumb); thumb.addScaledVector(fingers, -thumb.dot(fingers)).normalize();
      across.copy(thumb).negate(); hand.group.quaternion.setFromRotationMatrix(basis.makeBasis(across, fingers, new THREE.Vector3().crossVectors(across, fingers)));
      // Its flat is turned to the eye either way up.
      knife.root.rotation.z = Math.PI / 2 - lay; knife.root.rotation.y = .75 * between(lay, -1.6, .4);
      return motion;
    },
    dispose() { root.removeFromParent(); knife.dispose(); geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); },
  };
}
