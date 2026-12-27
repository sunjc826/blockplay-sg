import * as THREE from 'three';

/**
 * Soldier figures built from MakeHuman (CC0) in Blender by `scripts/characters`, with
 * Mindfront's tactical vest, patrol cap and fishing hat (CC-BY) and helmets modelled in Blender. Each GLB's skeleton was moved onto the
 * game rig's rest joints before export, so its skin rides the rig's own joints here: every
 * pose, aim and death the rig makes drives the new body unchanged.
 *
 * A template is loaded once per model and shared by every figure wearing it: geometry turned
 * to face -z in the figure's own frame, with its skin weights remapped from MakeHuman's bones
 * onto the rig's seventeen joints, plus the measurements the rig needs to sew badges onto the
 * vest and sleeves and to put the role band round the helmet.
 */

/** The rig's joints, in the order `createCharacterRig` lists them (checked by test). */
export const FIGURE_JOINTS = ['hips', 'spine', 'chest', 'neck', 'head', 'upperArmL', 'forearmL', 'handL', 'upperArmR', 'forearmR', 'handR',
  'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'] as const;
export type FigureJoint = typeof FIGURE_JOINTS[number];

/** Rest heights of the rig joints the measurements are taken against (CHARACTER_DIMENSIONS, summed). */
const CHEST_Y = 1.235, NECK_Y = 1.505, HEAD_Y = 1.585, HIP_X = .1, KNEE_Y = .905 - .421, SHOULDER_X = .172, SHOULDER_Y = 1.47;
/** The same, for what is fitted over a model (figure-sewing, night-tubes). */
export const FIGURE_REST = { chestY: CHEST_Y, headY: HEAD_Y, shoulderX: SHOULDER_X, shoulderY: SHOULDER_Y } as const;

/** The game joints, and their shares, that carry a MakeHuman game_engine bone. */
export function boneJoints(bone: string): [FigureJoint, number][] {
  const side = /_l$/.test(bone) ? 'L' : /_r$/.test(bone) ? 'R' : '';
  const base = bone.replace(/_[lr]$/, '');
  const sided = (name: string) => `${name}${side}` as FigureJoint;
  switch (base) {
    case 'Root': case 'pelvis': return [['hips', 1]];
    case 'spine_01': return [['spine', 1]];
    // Mid-back: bends with both, as it lies between them.
    case 'spine_02': return [['spine', .5], ['chest', .5]];
    case 'spine_03': case 'clavicle': return [['chest', 1]];
    case 'neck_01': return [['neck', 1]];
    case 'head': return [['head', 1]];
  }
  if (side) {
    if (base === 'upperarm') return [[sided('upperArm'), 1]];
    if (base === 'lowerarm') return [[sided('forearm'), 1]];
    if (base === 'thigh') return [[sided('thigh'), 1]];
    if (base === 'calf') return [[sided('shin'), 1]];
    if (base === 'foot' || base === 'ball') return [[sided('foot'), 1]];
    // The rig has no fingers: the hand carries them.
    if (/^(hand|thumb|index|middle|ring|pinky)/.test(base)) return [[sided('hand'), 1]];
  }
  return [['hips', 1]];
}

export type FigurePartKind = 'skin' | 'eyes' | 'brows' | 'lashes' | 'hair' | 'suit' | 'vest' | 'helmet' | 'band' | 'hat' | 'glasses' | 'shoes' | 'gear' | 'mask';
/** What a mesh of the export is, from its material or object name. */
export function partKind(name: string): FigurePartKind {
  const n = name.toLowerCase();
  if (/glasses|shades|spectacle/.test(n)) return 'glasses';
  // The black-ops sides' balaclava, made from the model's own head.
  if (/balaclava/.test(n)) return 'mask';
  if (/eyebrow/.test(n)) return 'brows';
  if (/eyelash/.test(n)) return 'lashes';
  if (/(low|high)-poly|eye/.test(n)) return 'eyes';
  // Kit modelled for the game in its own colour: headsets, helmet rails and mounts.
  if (/headset|fittings|strap/.test(n)) return 'gear';
  if (/helmetband/.test(n)) return 'band';
  if (/helmet|shell_/.test(n)) return 'helmet';
  if (/cap\b|_cap|fishing_hat|bucket|boonie|beanie|scarf|veil|hijab|hat_0|_hat/.test(n)) return 'hat';
  if (/vest/.test(n)) return 'vest';
  if (/shoes|boot/.test(n)) return 'shoes';
  if (/suit|shirt|trouser/.test(n)) return 'suit';
  if (/short0|long0|ponytail|braid|bob0|afro|hair/.test(n)) return 'hair';
  return 'skin';
}

export interface FigurePart { kind: FigurePartKind; geometry: THREE.BufferGeometry; material: THREE.MeshStandardMaterial }
/** An oval round the head, level with the ground. */
export interface Girth { x: number; y: number; z: number; rx: number; rz: number }
export interface FigureFit {
  /** Chest-joint frame: the vest's front (negative z) at the badge's height, and its back. */
  chestFront: number; chestBack: number;
  /** How far the sleeve stands out from the upper-arm joint, at the badge's height. */
  sleeve: number;
  /** Chest-joint frame: the neck's centre (x, z) and half-widths at its base, and the base's height. */
  neck: { y: number; z: number; rx: number; rz: number };
  /** Head-joint frame: the eyes' centre height, the front of the eyeballs, and their half-span. */
  eyes: { y: number; z: number; span: number };
  /** Shin-joint frame (the knee): how far forward the trousers reach at the knee (negative z). */
  knee: number;
  /** Head-joint frame: points along the top of the helmet from front to back, for a ridge. */
  crest: [number, number, number][];
  /** Head-joint frame: centre of the role band round the helmet shell, and its half-widths. */
  band: Girth | null;
  /** Head-joint frame: the upper and lower edges of the coloured ribbon an exercise puts round a helmet or soft hat. */
  ribbon: { over: Girth; under: Girth } | null;
}
export interface FigureTemplate {
  id: string; parts: FigurePart[]; fit: FigureFit;
  /** The far model's parts (`<id>-far.glb`), drawn past `FIGURE_FAR_DISTANCE`; measurements stay the near model's. */
  far?: FigurePart[];
  /** The skin texture's median colour (linear), measured at export: skin is tinted from it towards a look's own. */
  skinMean?: [number, number, number];
}

/** From the file's frame to the figure's: turned to face -z. */
const TURNED = new THREE.Matrix4().makeRotationY(Math.PI);
/**
 * A skinned mesh's geometry in the figure's frame (turned to face -z), with its weights moved
 * onto the game joints: at most four per vertex, the largest kept, summing to one.
 */
export function figureGeometry(geometry: THREE.BufferGeometry, boneNames: readonly string[], toFigure: THREE.Matrix4) {
  const out = new THREE.BufferGeometry(), count = geometry.getAttribute('position').count;
  const turn = TURNED.clone().multiply(toFigure), normalTurn = new THREE.Matrix3().getNormalMatrix(turn);
  const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal'), uv = geometry.getAttribute('uv');
  const positions = new Float32Array(count * 3), normals = new Float32Array(count * 3), uvs = new Float32Array(count * 2), v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(position, i).applyMatrix4(turn); v.toArray(positions, i * 3);
    if (normal) { v.fromBufferAttribute(normal, i).applyMatrix3(normalTurn).normalize(); v.toArray(normals, i * 3); }
    if (uv) { uvs[i * 2] = uv.getX(i); uvs[i * 2 + 1] = uv.getY(i); }
  }
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  if (normal) out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (geometry.index) out.setIndex(Array.from({ length: geometry.index.count }, (_, i) => geometry.index!.getX(i)));
  const skinIndex = geometry.getAttribute('skinIndex'), skinWeight = geometry.getAttribute('skinWeight');
  const indices = new Uint16Array(count * 4), weights = new Float32Array(count * 4);
  const joints = boneNames.map(boneJoints);
  for (let i = 0; i < count; i++) {
    const sum = new Map<number, number>();
    for (let k = 0; k < 4; k++) {
      const w = skinWeight ? skinWeight.getComponent(i, k) : k === 0 ? 1 : 0;
      if (w <= 0) continue;
      const bone = skinIndex ? skinIndex.getComponent(i, k) : 0;
      for (const [joint, share] of joints[bone] ?? [['hips', 1]]) {
        const j = FIGURE_JOINTS.indexOf(joint as FigureJoint);
        sum.set(j, (sum.get(j) ?? 0) + w * share);
      }
    }
    const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4), total = top.reduce((s, [, w]) => s + w, 0) || 1;
    top.forEach(([j, w], k) => { indices[i * 4 + k] = j; weights[i * 4 + k] = w / total; });
    if (!top.length) weights[i * 4] = 1;
  }
  out.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(indices, 4));
  out.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  out.computeBoundingSphere();
  return out;
}

/** The two ways a hand closes, as morph targets on the skin: the left's and the right's (`FIGURE_GRIPS` indexes them). */
export const FIGURE_GRIPS = { L: 0, R: 1 } as const;
/** How far each joint of a finger folds towards the palm in a closed hand, knuckle first, in radians. The index is on the trigger. */
const FOLD: Readonly<Record<string, readonly number[]>> = { index: [.62, .8, .45], middle: [1.02, 1.12, .65], ring: [1.08, 1.12, .65], pinky: [1.1, 1.08, .65] };
/**
 * The rig has no finger joints, so a closed hand is worked out once from the model's own finger bones and kept as a
 * morph target for either hand: fingers folded about the grip, the thumb laid across them.
 */
export function addGrips(geometry: THREE.BufferGeometry, source: THREE.BufferGeometry, bones: readonly THREE.Object3D[]) {
  const at = new Map(bones.map((bone, index) => [bone.name, { index, point: new THREE.Vector3().setFromMatrixPosition(bone.matrixWorld).applyMatrix4(TURNED) }]));
  if (!at.has('middle_01_l') || !at.has('hand_r')) return;
  const position = geometry.getAttribute('position'), normal = geometry.getAttribute('normal'), count = position.count;
  const si = source.getAttribute('skinIndex'), sw = source.getAttribute('skinWeight'), positions: THREE.BufferAttribute[] = [], normals: THREE.BufferAttribute[] = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), moved = new THREE.Vector3(), turned = new THREE.Vector3();
  for (const side of ['l', 'r']) {
    const point = (name: string) => at.get(`${name}_${side}`)?.point ?? new THREE.Vector3();
    const along = point('middle_01').clone().sub(point('hand')).normalize(), across = point('pinky_01').clone().sub(point('index_01'));
    // Towards the palm: the hands are each other's mirror.
    const palm = new THREE.Vector3().crossVectors(across, along).multiplyScalar(side === 'l' ? 1 : -1).normalize();
    const moves = new Map<number, THREE.Matrix4>();
    const fold = (finger: string, axis: THREE.Vector3, angles: readonly number[]) => {
      const total = new THREE.Matrix4();
      angles.forEach((angle, joint) => {
        const bone = at.get(`${finger}_0${joint + 1}_${side}`); if (!bone) return;
        const { x, y, z } = bone.point;
        total.multiply(new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeRotationAxis(axis, angle)).multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z));
        moves.set(bone.index, total.clone());
      });
    };
    for (const [finger, angles] of Object.entries(FOLD)) {
      const way = point(`${finger}_02`).clone().sub(point(`${finger}_01`)).normalize();
      fold(finger, new THREE.Vector3().crossVectors(way, palm).normalize(), angles);
    }
    const thumb = point('thumb_03').clone().sub(point('thumb_01')).normalize();
    fold('thumb', new THREE.Vector3().crossVectors(thumb, along).normalize(), [.12, .35, .5]);
    const p = new Float32Array(count * 3), q = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      v.fromBufferAttribute(position, i); if (normal) n.fromBufferAttribute(normal, i); moved.set(0, 0, 0); turned.set(0, 0, 0);
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(i, k), move = w > 0 ? moves.get(si.getComponent(i, k)) : undefined; if (!move) continue;
        const to = v.clone().applyMatrix4(move).sub(v); moved.addScaledVector(to, w);
        if (normal) turned.addScaledVector(n.clone().transformDirection(move).sub(n), w);
      }
      moved.toArray(p, i * 3); turned.toArray(q, i * 3);
    }
    positions.push(new THREE.BufferAttribute(p, 3)); if (normal) normals.push(new THREE.BufferAttribute(q, 3));
  }
  geometry.morphAttributes.position = positions; if (normals.length) geometry.morphAttributes.normal = normals;
  geometry.morphTargetsRelative = true;
}

/** The vest, sleeve and helmet measurements, taken from parts already in the figure's frame. */
export function measureFigure(parts: readonly { kind: FigurePartKind; geometry: THREE.BufferGeometry }[]): FigureFit {
  const each = (kind: FigurePartKind, visit: (x: number, y: number, z: number) => void) => {
    for (const part of parts) if (part.kind === kind) {
      const p = part.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) visit(p.getX(i), p.getY(i), p.getZ(i));
    }
  };
  // Badges: the front at chest + .19 (the rig's own placement), the back at chest + .065.
  // Nothing is assumed: the men are slimmer than the built figure, and kit placed on its sizes hangs in the air.
  let front = Infinity, back = -Infinity, sleeve = -Infinity;
  const torso = parts.some(part => part.kind === 'vest') ? 'vest' : 'suit';
  each(torso, (x, y, z) => {
    if (Math.abs(x) > .06) return;
    if (Math.abs(y - (CHEST_Y + .19)) < .03) front = Math.min(front, z);
    if (Math.abs(y - (CHEST_Y + .065)) < .04) back = Math.max(back, z);
  });
  each('suit', (x, y) => { if (x > .1 && x < .3 && Math.abs(y - (SHOULDER_Y - .16)) < .04) sleeve = Math.max(sleeve, x - SHOULDER_X); });
  // The band: a slice of the shell a little below its crown, centred on itself (the chin strap would skew a whole-box centre).
  let top = -Infinity; each('helmet', (_x, y) => { top = Math.max(top, y); });
  let band: FigureFit['band'] = null;
  if (Number.isFinite(top)) {
    const y = top - .085; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    each('helmet', (x, yy, z) => { if (Math.abs(yy - y) < .006) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } });
    if (x1 > x0) band = { x: (x0 + x1) / 2, y: y - HEAD_Y, z: (z0 + z1) / 2, rx: (x1 - x0) / 2, rz: (z1 - z0) / 2 };
  }
  // Where an exercise's ribbon goes round a helmet or a soft hat: wide enough for the widest cloth from its lower edge to its upper.
  let crown = -Infinity; each('hat', (_x, y) => { crown = Math.max(crown, y); });
  const slice = (kind: FigurePartKind, at: number): Girth | null => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    each(kind, (x, y, z) => { if (Math.abs(y - at) < .007) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } });
    return x1 > x0 ? { x: (x0 + x1) / 2, y: at - HEAD_Y, z: (z0 + z1) / 2, rx: (x1 - x0) / 2, rz: (z1 - z0) / 2 } : null;
  };
  let ribbon: FigureFit['ribbon'] = null;
  if (Number.isFinite(top)) {
    const over = slice('helmet', top - .041), under = slice('helmet', top - .071);
    if (over && under) ribbon = { over, under };
  } else if (Number.isFinite(crown)) {
    // A soft hat sits tilted and its brim turns up past the foot of its crown. The crown is the innermost cloth in each
    // direction from the middle of the head, so that is what the ribbon goes round.
    const near = new Float32Array(16).fill(Infinity), z = .01, y = crown - .045;
    each('hat', (px, py, pz) => {
      if (Math.abs(py - y) > .014) return;
      const k = Math.floor((Math.atan2(pz - z, px) / (Math.PI * 2) + 1) * near.length) % near.length; near[k] = Math.min(near[k], Math.hypot(px, pz - z));
    });
    const reach = (x: number, forward: number) => { let most = 0; near.forEach((r, k) => { const a = (k + .5) / near.length * Math.PI * 2; if (Number.isFinite(r) && Math.cos(a) * x + Math.sin(a) * forward > .9) most = Math.max(most, r); }); return most; };
    const [right, left, back, ahead] = [reach(1, 0), reach(-1, 0), reach(0, 1), reach(0, -1)];
    if (right && left && back && ahead) {
      const wall = { x: (right - left) / 2, z: z + (back - ahead) / 2, rx: (right + left) / 2, rz: (back + ahead) / 2 };
      ribbon = { over: { ...wall, y: y + .014 - HEAD_Y }, under: { ...wall, y: y - .016 - HEAD_Y } };
    }
  }
  // The neck's base, just above the shoulders: lanyards and towels hang from it. A headscarf hides it, and they hang
  // from where that is drawn in under the chin.
  const girth = (kind: FigurePartKind, height: number) => {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    each(kind, (x, y, z) => { if (Math.abs(x) < .1 && Math.abs(y - height) < .015) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } });
    return x1 > x0 ? { y: height - CHEST_Y, z: (z0 + z1) / 2, rx: (x1 - x0) / 2, rz: (z1 - z0) / 2 } : undefined;
  };
  const neck = girth('hat', NECK_Y + .015) ?? girth('skin', NECK_Y - .02) ?? { y: .25, z: 0, rx: .06, rz: .06 };
  let ex0 = Infinity, ex1 = -Infinity, ey0 = Infinity, ey1 = -Infinity, ez = Infinity;
  each('eyes', (x, y, z) => { ex0 = Math.min(ex0, x); ex1 = Math.max(ex1, x); ey0 = Math.min(ey0, y); ey1 = Math.max(ey1, y); ez = Math.min(ez, z); });
  const eyes = ex1 > ex0 ? { y: (ey0 + ey1) / 2 - HEAD_Y, z: ez, span: (ex1 - ex0) / 2 } : { y: .1, z: -.09, span: .05 };
  // The helmet's centre line, highest point per 2 cm from front to back.
  const crestBins = new Map<number, number>();
  each('helmet', (x, y, z) => { if (Math.abs(x) < .012) { const k = Math.round(z / .02); crestBins.set(k, Math.max(crestBins.get(k) ?? -Infinity, y)); } });
  const crest = [...crestBins].sort((a, b) => a[0] - b[0]).map(([k, y]) => [0, y - HEAD_Y, k * .02] as [number, number, number])
    .filter(([, y]) => y > (Number.isFinite(top) ? top - HEAD_Y - .045 : 0));
  let knee = -.06;
  each('suit', (x, y, z) => { if (Math.abs(Math.abs(x) - HIP_X) < .07 && Math.abs(y - KNEE_Y) < .035) knee = Math.min(knee, z); });
  if (!Number.isFinite(front)) front = -.14; if (!Number.isFinite(back)) back = .14; if (!Number.isFinite(sleeve)) sleeve = .06;
  return { chestFront: front - .004, chestBack: back + .004, sleeve: sleeve + .003, neck, eyes, knee, crest, band, ribbon };
}

/**
 * Splits the long edges of a vest that a bending back pulls at unevenly. A stiff panel is modelled as a few long
 * triangles, which stay flat between their corners while what is sewn on them (figure-sewing) bends with the joints.
 * An edge is split by its own two ends alone, so both triangles along it split alike and no crack opens.
 */
export function splitForBending(geometry: THREE.BufferGeometry, longest = .05, uneven = .12, passes = 3) {
  const { index } = geometry; if (!index) return geometry;
  const names = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].filter(name => geometry.getAttribute(name));
  const data = new Map(names.map(name => { const from = geometry.getAttribute(name); return [name, { size: from.itemSize, values: Array.from({ length: from.count * from.itemSize }, (_, i) => from.getComponent(Math.floor(i / from.itemSize), i % from.itemSize)) }]; }));
  const position = data.get('position')!.values, joints = data.get('skinIndex')!.values, weights = data.get('skinWeight')!.values;
  const blend = (a: number, b: number) => {
    const sum = new Map<number, number>();
    for (const v of [a, b]) for (let k = 0; k < 4; k++) { const w = weights[v * 4 + k]; if (w > 0) sum.set(joints[v * 4 + k], (sum.get(joints[v * 4 + k]) ?? 0) + w / 2); }
    return sum;
  };
  const splits = (a: number, b: number) => {
    if (Math.hypot(position[a * 3] - position[b * 3], position[a * 3 + 1] - position[b * 3 + 1], position[a * 3 + 2] - position[b * 3 + 2]) <= longest) return false;
    let apart = 0; for (const joint of blend(a, b).keys()) {
      const at = (v: number) => { let w = 0; for (let k = 0; k < 4; k++) if (joints[v * 4 + k] === joint) w += weights[v * 4 + k]; return w; };
      apart = Math.max(apart, Math.abs(at(a) - at(b)));
    }
    return apart > uneven;
  };
  let faces = Array.from({ length: index.count }, (_, i) => index.getX(i));
  for (let pass = 0; pass < passes; pass++) {
    const middles = new Map<string, number>(), next: number[] = [];
    const middle = (a: number, b: number) => {
      if (!splits(a, b)) return -1;
      const key = a < b ? `${a} ${b}` : `${b} ${a}`, known = middles.get(key); if (known !== undefined) return known;
      const made = position.length / 3;
      for (const [name, { size, values }] of data) if (name !== 'skinIndex' && name !== 'skinWeight') {
        const between = Array.from({ length: size }, (_, k) => (values[a * size + k] + values[b * size + k]) / 2), long = name === 'normal' ? Math.hypot(...between) || 1 : 1;
        values.push(...between.map(value => value / long));
      }
      const top = [...blend(a, b)].sort((x, y) => y[1] - x[1]).slice(0, 4), total = top.reduce((sum, [, w]) => sum + w, 0) || 1;
      for (let k = 0; k < 4; k++) { joints.push(top[k]?.[0] ?? 0); weights.push((top[k]?.[1] ?? 0) / total); }
      middles.set(key, made); return made;
    };
    for (let i = 0; i < faces.length; i += 3) {
      let corners = [faces[i], faces[i + 1], faces[i + 2]], cuts = corners.map((v, k) => middle(v, corners[(k + 1) % 3]));
      const count = cuts.filter(cut => cut >= 0).length;
      // Turned so that one cut is on the first edge, and two leave the third edge whole.
      while (count && count < 3 && (count === 1 ? cuts[0] < 0 : cuts[2] >= 0)) { corners = [corners[1], corners[2], corners[0]]; cuts = [cuts[1], cuts[2], cuts[0]]; }
      const [a, b, c] = corners, [ab, bc, ca] = cuts;
      if (count === 0) next.push(a, b, c);
      else if (count === 1) next.push(a, ab, c, ab, b, c);
      else if (count === 2) next.push(ab, b, bc, a, ab, bc, a, bc, c);
      else next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
    }
    faces = next; if (!middles.size) break;
  }
  const out = new THREE.BufferGeometry();
  for (const [name, { size, values }] of data) out.setAttribute(name, name === 'skinIndex' ? new THREE.Uint16BufferAttribute(values, size) : new THREE.Float32BufferAttribute(values, size));
  out.setIndex(faces); out.computeBoundingSphere();
  return out;
}

/** Builds a template from a loaded glTF scene. */
export function figureTemplateFrom(id: string, scene: THREE.Object3D): FigureTemplate {
  scene.updateMatrixWorld(true);
  const parts: FigurePart[] = [];
  let skinMean: FigureTemplate['skinMean'];
  scene.traverse(object => {
    if (Array.isArray(object.userData.figureSkinMean)) skinMean = object.userData.figureSkinMean as [number, number, number];
    if (!(object instanceof THREE.SkinnedMesh)) return;
    const source = (Array.isArray(object.material) ? object.material[0] : object.material) as THREE.MeshStandardMaterial;
    const kind = partKind(`${source.name} ${object.name}`);
    const geometry = figureGeometry(object.geometry, object.skeleton.bones.map(bone => bone.name), object.matrixWorld);
    const material = new THREE.MeshStandardMaterial({ name: `figure-${id}-${kind}`, map: source.map, normalMap: source.normalMap,
      roughness: kind === 'skin' ? .62 : kind === 'eyes' ? .2 : .85, metalness: 0 });
    if (source.normalMap) material.normalScale.copy(source.normalScale);
    // Untextured parts carry their colour in the material.
    if (!source.map) { material.color.copy(source.color); material.roughness = source.roughness; material.metalness = source.metalness; }
    // Cloth is seen from inside through sleeve and leg openings (shorts, rolled cuffs).
    if (kind === 'suit' || kind === 'mask') material.side = THREE.DoubleSide;
    // Cut-outs, not blending: hair, brows, lashes and the eye's clear cornea.
    if (kind === 'hair' || kind === 'brows' || kind === 'lashes' || kind === 'eyes' || kind === 'hat' || kind === 'glasses') { material.alphaTest = .5; material.side = THREE.DoubleSide; }
    // How much each skin vertex follows a hand: gloves are painted where it does.
    if (kind === 'skin') {
      const si = geometry.getAttribute('skinIndex'), sw = geometry.getAttribute('skinWeight'), hand = new Float32Array(si.count);
      const hands = [FIGURE_JOINTS.indexOf('handL'), FIGURE_JOINTS.indexOf('handR')];
      for (let i = 0; i < si.count; i++) for (let k = 0; k < 4; k++) if (hands.includes(si.getComponent(i, k))) hand[i] += sw.getComponent(i, k);
      geometry.setAttribute('figureHand', new THREE.BufferAttribute(hand, 1));
      // From far off nobody can tell a closed hand from an open one.
      if (!id.endsWith('-far')) addGrips(geometry, object.geometry, object.skeleton.bones);
    }
    parts.push({ kind, geometry, material });
  });
  // Measured as modelled, then given the points a panel needs to bend.
  const fit = measureFigure(parts);
  for (const part of parts) if (part.kind === 'vest') part.geometry = splitForBending(part.geometry);
  return { id, parts, fit, skinMean };
}

/**
 * Which models each faction draws from, by what is on the head (the look's `headwear`). A headwear a
 * faction has no model for falls back to its helmet models. Other factions keep the built figures.
 */
export const FIGURE_MODELS: Readonly<Record<string, Readonly<Record<string, readonly string[]>>>> = {
  'armed-forces': { helmet: ['af-chinese', 'af-malay'], boonie: ['af-boonie'] },
  mercenaries: { helmet: ['kite-a', 'kite-b'], cap: ['kite-cap-a', 'kite-cap-b'], boonie: ['kite-boonie'] },
  // The black-ops sides, faces covered: Freedom Force in balaclava and goggles, the Collective behind visor and jaw guard.
  'freedom-force': { helmet: ['ff-a', 'ff-b'] },
  'collective-cops': { helmet: ['cc-a', 'cc-b'] },
};
/** The sides in every arena match, loaded as the arena starts; the others load the first time one turns up. */
const PRELOADED = ['armed-forces', 'mercenaries'];
/** Named bots with a model of their own (`named-<name>`), worn on either side. */
export const NAMED_FIGURES: readonly string[] = ['Badang', 'Mahaguru', 'Rajawali', 'Singa', 'Garuda', 'Naga', 'Harimau', 'Buaya', 'Kancil', 'Helang', 'Sotong', 'Blur'];
export const namedFigure = (name: string) => NAMED_FIGURES.includes(name) ? `named-${name.toLowerCase()}` : undefined;
/** The model a soldier of `faction` wears, chosen by `seed` so a soldier keeps one face. */
export function figureModelFor(faction: string, seed: number, headwear = 'helmet') {
  const set = FIGURE_MODELS[faction], list = set?.[headwear] ?? set?.helmet;
  return list?.length ? list[seed % list.length] : undefined;
}
const templates = new Map<string, FigureTemplate>(), loads = new Map<string, Promise<FigureTemplate | null>>();
/** A loaded template, or undefined while it is still loading (or failed). */
export const figureTemplate = (id: string) => templates.get(id);
/** Puts a template in place directly (tests, or a page that built its own). */
export function setFigureTemplate(template: FigureTemplate) { templates.set(template.id, template); }

export function loadFigureModel(id: string): Promise<FigureTemplate | null> {
  let load = loads.get(id);
  if (!load) {
    load = (async () => {
      const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
        import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js')]);
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const url = (name: string) => `${import.meta.env.BASE_URL}models/people/${name}.glb`;
      // The far model with it: a soldier wears both from the start, so nothing is rebuilt when it lands. A model without one is drawn near at every range.
      const [gltf, far] = await Promise.all([loader.loadAsync(url(id)), loader.loadAsync(url(`${id}-far`)).catch(() => null)]);
      const template = figureTemplateFrom(id, gltf.scene);
      if (far) template.far = figureTemplateFrom(`${id}-far`, far.scene).parts;
      templates.set(id, template);
      return template;
    })().catch(error => { console.warn('Figure model failed to load', id, error); return null; });
    loads.set(id, load);
  }
  return load;
}
/** No fetching in unit tests, which build arenas without a server. */
const canFetch = () => import.meta.env.MODE !== 'test' && typeof document !== 'undefined';
/** Starts the models of `sides` loading (named bots' load when one turns up); resolves when all have landed or failed. */
export function preloadFigureModels(sides: readonly string[] = PRELOADED) {
  if (!canFetch()) return Promise.resolve();
  return Promise.all([...new Set(sides.flatMap(faction => Object.values(FIGURE_MODELS[faction]).flat()))].map(loadFigureModel)).then(() => undefined);
}
/** The template if loaded; otherwise starts it loading (once) and returns undefined. */
export function figureTemplateOrLoad(id: string) {
  const template = templates.get(id);
  if (!template && canFetch()) void loadFigureModel(id);
  return template;
}
