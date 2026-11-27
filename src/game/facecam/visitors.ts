import { MathUtils } from 'three';
import type { Studio } from './studio';
import type { Persona } from './controls';
import { combatRandom } from '../combat-events';

const roleVisits = {
  pro: ['teammate', 'review'],
  rager: ['parent', 'quiet'],
  'comic-streamer': ['toast', 'score'],
} as const;
type Cameo = (typeof roleVisits)[Persona][number];
export type Visit = 'corridor' | Cameo;
const observations: Record<Cameo, string> = {
  teammate: 'A teammate appeared on your side screen and flashed the green ready check.',
  review: 'Your side screen lit up with a teammate’s practice route on the tactics board.',
  parent: 'Your mum stepped into the room with folded laundry and gave you a little wave.',
  quiet: 'Your mum opened the door and motioned with her palm to keep the noise down.',
  toast: 'Your flatmate wandered into shot, raised a kopi mug to the camera, and held a deadpan toast.',
  score: 'Your flatmate held up a handwritten 7 to rate your set.',
};

/** Time runs only while the desk is being watched. Keep it with the desk across camera remounts. */
export class Visitors {
  kind: Visit | null = null;
  age = 0;
  direction = 1;
  paused = false;
  private readonly random: () => number;
  private wait: number;
  private walksUntilCameo: number;
  private nextCameo = 0;

  constructor(readonly persona: Persona, seed: number) {
    this.random = combatRandom(seed);
    this.wait = 18 + this.random() * 22;
    this.walksUntilCameo = 1 + Math.floor(this.random() * 2);
  }

  start(kind: Visit) {
    const roles: readonly Visit[] = roleVisits[this.persona];
    if (kind !== 'corridor' && !roles.includes(kind)) return;
    this.kind = kind;
    this.age = 0;
    if (kind !== 'corridor') {
      this.walksUntilCameo = 1 + Math.floor(this.random() * 2);
      this.nextCameo = 1 - roles.indexOf(kind);
    } else {
      this.walksUntilCameo--;
      this.direction = this.random() < 0.5 ? -1 : 1;
    }
  }

  tick(dt: number, reduced: boolean, note: (line: string) => void) {
    if (reduced || this.paused) {
      if (reduced && this.kind) this.finish();
      return;
    }
    if (!this.kind) {
      this.wait -= dt;
      if (this.wait <= 0) this.start(this.walksUntilCameo <= 0 ? roleVisits[this.persona][this.nextCameo] : 'corridor');
      return;
    }
    const previous = this.age;
    this.age += dt;
    if (this.kind !== 'corridor' && previous < 2.8 && this.age >= 2.8) note(observations[this.kind]);
    if (this.age >= (this.kind === 'corridor' ? 5 : 7)) this.finish();
  }

  private finish() {
    this.kind = null;
    this.age = 0;
    this.wait = 34 + this.random() * 38;
  }
}

function person({ actors, box, group, cyl, skin: face }: Studio, role: 'parent' | 'flatmate' | 'walker') {
  const parent = role === 'parent';
  const root = group(actors), skin = parent ? '#ce9579' : '#ac866e', hair = parent ? '#564650' : '#3c3840';
  const shirt = parent ? '#799c8e' : role === 'flatmate' ? '#607793' : '#ca9c74';
  const head = group(root, 0, 1.62, 0);
  face(head, skin).scale.set(0.50, 0.60, 0.59);
  box(head, skin, 0, -0.013, 0.141, 0.048, 0.062, 0.048);
  box(head, hair, 0, 0.15, -0.015, 0.32, 0.09, 0.3);
  box(head, hair, 0, 0.055, -0.115, 0.32, 0.22, 0.13);
  box(root, shirt, 0, 1.1, 0, 0.44, 0.68, 0.28);
  const legs = [-1, 1].map(sign => {
    const hip = group(root, sign * 0.107, 0.81);
    box(hip, '#495064', 0, -0.36, 0, 0.18, 0.72, 0.22);
    box(hip, '#585157', 0, -0.74, 0.05, 0.185, 0.11, 0.3);
    return hip;
  });
  const arms = [-1, 1].map(sign => {
    const shoulder = group(root, sign * 0.255, 1.35, 0);
    box(shoulder, shirt, 0, -0.12, 0, 0.145, 0.27, 0.2);
    box(shoulder, skin, 0, -0.355, 0.015, 0.107, 0.26, 0.13);
    box(shoulder, skin, 0, -0.48, 0.027, 0.122, 0.095, 0.085);
    return shoulder;
  });
  const parcel = group(root);
  if (role !== 'walker') {
    if (parent) {
      cyl(head, hair, 0, 0.105, -0.22, 0.18, 0.15);
      box(head, '#9b8e8c', -0.12, 0.088, 0.10, 0.042, 0.11, 0.07).rotation.z = -0.26;
    } else {
      box(head, hair, -0.055, 0.12, 0.10, 0.23, 0.075, 0.11).rotation.z = 0.14;
      box(root, '#d5c49a', -0.125, 1.25, 0.15, 0.09, 0.08, 0.013);
    }
    box(head, '#875e52', 0, -0.076, 0.143, 0.066, 0.015, 0.014);
    for (const sign of [-1, 1]) box(head, '#423739', sign * 0.075, 0.012, 0.143, 0.046, 0.023, 0.015);
    if (parent) {
      const towels = ['#ba8794', '#d4c4a6', '#a2b9c0'];
      towels.forEach((color, i) => box(parcel, color, -0.11, 0.98 + 0.071 * i, 0.228, 0.47 - 0.026 * i, 0.074, 0.27));
    }
  } else {
    // The shopping bag hangs from the wrist and swings with the arm.
    box(arms[1], '#7b7660', 0, -0.55, 0, 0.035, 0.14, 0.045);
    box(arms[1], '#a49b77', 0, -0.73, 0, 0.18, 0.27, 0.23);
  }
  return { root, head, legs, arms, parcel };
}

// A side screen aimed diagonally across the pro's desk. Both images use the room's existing batches.
function teamScreen({ room, actors, box, group }: Studio) {
  const mount = group(room, 0.99, 0.40, -1.22);
  const image = group(actors, mount.position.x, mount.position.y, mount.position.z);
  mount.rotation.y = image.rotation.y = -0.28;
  box(mount, '#354857', 0, -0.37, 0, 0.10, 0.32, 0.09);
  box(mount, '#46576a', 0, -0.555, -0.25, 1.10, 0.052, 0.72);
  box(mount, '#334357', 0, -0.51, 0, 0.48, 0.035, 0.23);
  box(mount, '#1e2e3c', 0, 0, 0, 0.90, 0.54, 0.075);
  box(mount, '#273f4f', 0, 0, 0.041, 0.82, 0.46, 0.01);
  const call = group(image), board = group(image);
  box(call, '#507388', 0, 0, 0.055, 0.81, 0.45, 0.012);
  const portrait = group(call, -0.14, 0.04, 0.075);
  box(portrait, '#ddb18b', 0, 0.025, 0, 0.18, 0.22, 0.019);
  box(portrait, '#423b47', 0, 0.126, 0.011, 0.20, 0.072, 0.015);
  for (const sign of [-1, 1]) {
    box(portrait, '#263b50', sign * 0.102, 0.035, 0.012, 0.04, 0.099, 0.01);
    box(portrait, '#38333a', sign * 0.043, 0.05, 0.018, 0.023, 0.016, 0.01);
  }
  box(call, '#89bdba', -0.14, -0.144, 0.077, 0.33, 0.144, 0.016);
  const check = group(call, 0.19, 0, 0.078);
  box(check, '#b2f6ac', -0.054, -0.038, 0, 0.047, 0.12, 0.018).rotation.z = 0.70;
  box(check, '#b2f6ac', 0.035, 0.004, 0, 0.047, 0.22, 0.018).rotation.z = -0.66;
  box(board, '#42615e', 0, 0, 0.055, 0.81, 0.45, 0.012);
  for (const x of [-0.25, 0, 0.25]) box(board, '#59817c', x, 0, 0.067, 0.009, 0.42, 0.008);
  for (const y of [-0.12, 0.12]) box(board, '#59817c', 0, y, 0.067, 0.77, 0.009, 0.008);
  const points = [[-0.3, -0.13], [-0.11, 0.10], [0.06, -0.06], [0.30, 0.13]];
  for (let i = 1; i < points.length; i++) {
    const [x,y] = points[i], [px,py] = points[i-1];
    box(board, '#ccddbc', (x+px)/2, (y+py)/2, 0.078, Math.hypot(x-px,y-py), 0.018, 0.008).rotation.z = Math.atan2(y-py,x-px);
  }
  const dot = box(board, '#ffd788', 0, 0, 0.088, 0.067, 0.067, 0.009);
  return (kind: Visit | null, t: number) => {
    const active = t >= 0.65 && t < 5.8;
    call.position.y = active && kind === 'teammate' ? 0 : -10;
    board.position.y = active && kind === 'review' ? 0 : -10;
    if (kind === 'teammate') {
      portrait.rotation.z = 0.055 * Math.sin(t * 4);
      check.scale.setScalar(MathUtils.smoothstep(t, 1.75, 2.25));
    } else if (kind === 'review') {
      const progress = MathUtils.smoothstep(t, 1, 4.6) * 3;
      const segment = Math.min(2, Math.floor(progress)), mix = progress - segment;
      dot.position.x = MathUtils.lerp(points[segment][0], points[segment+1][0], mix);
      dot.position.y = MathUtils.lerp(points[segment][1], points[segment+1][1], mix);
    }
  };
}

function flatmateVisit(kit: Studio) {
  const mate = person(kit, 'flatmate');
  const { box, cyl, group } = kit;
  const mug = group(mate.root), card = group(mate.root);
  cyl(mug, '#e4d7b4', 0, 0, 0, 0.17, 0.19);
  cyl(mug, '#705542', 0, 0.099, 0, 0.139, 0.007);
  box(mug, '#dbcea7', 0.10, 0.012, 0, 0.065, 0.082, 0.043);
  box(card, '#805f48', 0, -0.22, 0, 0.045, 0.22, 0.035);
  box(card, '#ffedc8', 0, 0, 0, 0.38, 0.39, 0.029);
  box(card, '#604956', -0.004, 0.093, 0.02, 0.19, 0.037, 0.015);
  box(card, '#604956', 0.035, -0.015, 0.02, 0.04, 0.235, 0.015).rotation.z = -0.45;
  return (kind: Visit | null, t: number) => {
    if (kind !== 'toast' && kind !== 'score') { mate.root.position.y = -10; return; }
    const enter = MathUtils.smoothstep(t, 0, 2.05), leave = MathUtils.smoothstep(t, 4.9, 7);
    const travel = enter - leave, stride = Math.sin((enter + leave) * Math.PI * 4);
    mate.root.scale.setScalar(1.23);
    mate.root.position.set(2.60 - 1.80 * travel, -1.21, -0.68);
    mate.root.rotation.y = -1.3 + 1.17 * enter + 1.55 * MathUtils.smoothstep(t, 4.45, 5.25);
    mate.legs[0].rotation.x = 0.4 * stride;
    mate.legs[1].rotation.x = -0.4 * stride;
    const raise = MathUtils.smoothstep(t, 2.25, 2.85) - MathUtils.smoothstep(t, 4.05, 4.55);
    const arm = mate.arms[1];
    arm.rotation.z = 0.16 + 2.62 * raise;
    arm.rotation.x = -0.52;
    mate.head.rotation.z = 0.10 * raise;
    const prop = kind === 'score' ? card : mug;
    card.position.y = mug.position.y = -10;
    // Carry the prop upright through the wrist's arc.
    prop.position.set(0, -0.48, 0.04).applyEuler(arm.rotation).add(arm.position);
    prop.position.y += kind === 'score' ? 0.24 : 0.07;
    prop.rotation.z = kind === 'score' ? -0.12 : -0.04 * raise;
  };
}

export function buildVisitors(kit: Studio, state: Visitors) {
  const walker = person(kit, 'walker');
  const parent = state.persona === 'rager' ? person(kit, 'parent') : null;
  const poseCall = state.persona === 'pro' ? teamScreen(kit) : null;
  const poseFlatmate = state.persona === 'comic-streamer' ? flatmateVisit(kit) : null;
  const { group, box, room, actors } = kit;
  const door = parent && group(actors, 1.45, -1.21, -1.78);
  if (door) {
    for (const x of [0.60, 1.46]) box(room, '#94786b', x, -0.06, -1.8, 0.062, 2.34, 0.09);
    box(room, '#94786b', 1.03, 1.11, -1.8, 0.92, 0.065, 0.1);
    box(room, '#ccaa80', 1.03, -0.04, -2.87, 1.6, 2.85, 0.1);
    box(room, '#856f64', 1.03, -0.26, -2.79, 1.6, 0.035, 0.04);
    box(door, '#876453', -0.415, 1.15, 0, 0.83, 2.30, 0.07);
    box(door, '#987660', -0.415, 1.52, 0.039, 0.66, 1.12, 0.012);
    box(door, '#e2c79a', -0.72, 1.08, 0.064, 0.12, 0.035, 0.065);
  }

  return function pose() {
    // Instance batches consume world matrices, so park inactive figures outside the camera.
    walker.root.position.y = -10;
    if (parent) parent.root.position.y = -10;
    if (door) door.rotation.y = 0;
    const t = state.age;
    poseCall?.(state.kind, t);
    poseFlatmate?.(state.kind, t);
    if (state.kind === 'corridor') {
      const gait = Math.sin(t * 7.5);
      walker.root.position.set(-1.08 + state.direction * (t / 5 - 0.5) * 2.18, 0.43 + 0.009 * gait * gait, -2.14);
      walker.root.rotation.y = state.direction * 1.32;
      walker.root.scale.setScalar(0.36);
      walker.legs.forEach((leg, i) => {
        leg.rotation.x = (i ? 1 : -1) * gait * 0.48;
        walker.arms[i].rotation.x = -leg.rotation.x * 0.7;
      });
    }
    if (!state.kind || state.kind === 'corridor') return 0;
    const look = MathUtils.smoothstep(t, 2.65, 3) - MathUtils.smoothstep(t, 3.85, 4.22);
    if (!parent || !door) return look;
    const laundry = state.kind === 'parent';
    const enter = MathUtils.smoothstep(t, 0.65, 2.65);
    const leave = MathUtils.smoothstep(t, 4.3, 6.4);
    const travel = enter - leave;
    door.rotation.y = 1.48 * (MathUtils.smoothstep(t, 0, 1) - MathUtils.smoothstep(t, 6.0, 7));
    parent.root.scale.setScalar(1.12);
    parent.root.position.set(1.01 - 0.17 * travel, -1.21, -2.56 + 1.58 * travel);
    parent.root.rotation.y = -0.48 * travel + Math.PI * MathUtils.smoothstep(t, 4.05, 4.85);
    const stride = Math.sin((enter + leave) * Math.PI * 4);
    parent.legs[0].rotation.x = 0.3 * stride;
    parent.legs[1].rotation.x = -0.3 * stride;
    const wave = MathUtils.smoothstep(t, 2.35, 2.8) - MathUtils.smoothstep(t, 3.65, 4.05);
    parent.parcel.position.y = laundry ? 0 : -10;
    parent.arms[0].rotation.x = laundry ? -0.79 : 0;
    parent.arms[1].rotation.x = laundry ? 0 : wave * -0.6;
    parent.arms[1].rotation.z = wave * (laundry ? 2.35 + 0.16 * Math.sin(t * 12) : 1.46 + 0.24 * Math.cos(t * 9));
    parent.head.rotation.y = -0.18 * wave;
    return look;
  };
}
