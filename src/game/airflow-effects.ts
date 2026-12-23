import * as THREE from 'three';
import { DRIFT_LEAF_COLORS, leafGeometry, type FoliageDriftDeclaration } from './ambient-drift';
import type { WorldDetail } from './environment-quality';
import { AIR_SPEED as AIR, airAt, airReaches, downwashAt, downwashes, type Downwash } from './airflow';

/**
 * What moving air picks up (`airflow.ts`): mist off the water, thrown out in a low sheet under a
 * rotor and curling up where the sheet slows, or flung up in a ring by a blast; and leaves, torn from
 * the crowns it blows through and swept up behind whatever drives past. All of it is carried by the
 * same air the plants and the water feel (`airAt`). Two draws, and none at all in still air.
 * Presentation only.
 */
export const MIST_COUNT: Record<WorldDetail, number> = { low: 36, high: 130, ultra: 200 };
export const TORN_LEAVES: Record<WorldDetail, number> = { low: 0, high: 48, ultra: 90 };
/** Mist and leaves shed each second in air at full strength. */
const MIST_RATE = 95, LEAF_RATE = 26;
/** Air weaker than this lifts nothing off the water, or a leaf off its twig. */
const LIFTS = .12, TEARS = .22;

export interface AirflowSurroundings {
  /** The water's surface here, or null on land or under a deck. */
  water: (x: number, z: number) => number | null;
  /** The ground, floor or water a leaf would come to rest on. */
  ground: (x: number, z: number) => number;
}

export function createAirflowEffects(parent: THREE.Object3D, scene: THREE.Scene, around: AirflowSurroundings, foliage?: FoliageDriftDeclaration) {
  const root = new THREE.Group(); root.name = 'airflow'; parent.add(root);
  let cursor = 0;
  const random = () => { const n = Math.sin(++cursor * 127.1) * 43758.5453; return n - Math.floor(n); };

  const mistMax = MIST_COUNT.ultra, positions = new Float32Array(mistMax * 3), looks = new Float32Array(mistMax * 2);
  const mistGeometry = new THREE.BufferGeometry();
  mistGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  mistGeometry.setAttribute('mist', new THREE.BufferAttribute(looks, 2).setUsage(THREE.DynamicDrawUsage));
  const mistMaterial = new THREE.PointsMaterial({ color: '#dfe9ec', size: 1, sizeAttenuation: true, transparent: true, depthWrite: false, fog: false, toneMapped: false });
  mistMaterial.onBeforeCompile = shader => {
    // Clear of the eye, so a pilot looks out through thin mist and not into one puff.
    shader.vertexShader = 'attribute vec2 mist; varying float mistAlpha; varying float mistTurn;\n' + shader.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * mist.x;')
      .replace('#include <fog_vertex>', 'gl_PointSize = min(gl_PointSize, 420.0); mistAlpha = mist.y * smoothstep(2.0, 9.0, -mvPosition.z); mistTurn = position.x * 3.1 + position.z * 1.7;\n#include <fog_vertex>');
    // Ragged, not round: a soft disc with its edge eaten by two crossed waves, thinner towards the water it stands on.
    shader.fragmentShader = 'varying float mistAlpha; varying float mistTurn;\n' + shader.fragmentShader.replace('#include <alphatest_fragment>', `
      vec2 mistPoint = gl_PointCoord * 2.0 - 1.0;
      float mistEdge = dot(mistPoint, mistPoint) + .22 * sin(mistPoint.x * 5.0 + mistTurn) * sin(mistPoint.y * 6.0 - mistTurn * 1.3);
      diffuseColor.a *= mistAlpha * (1.0 - smoothstep(0.0, 1.0, mistEdge)) * (1.0 - smoothstep(.1, 1.0, mistPoint.y));
      #include <alphatest_fragment>`);
  };
  mistMaterial.customProgramCacheKey = () => 'airflow-mist-v1';
  const mist = new THREE.Points(mistGeometry, mistMaterial); mist.name = 'airflow-mist'; mist.frustumCulled = false; mist.visible = false;
  // After the water, like the shots' spray (fps-effects.ts), or the surface paints over it.
  mist.renderOrder = 2; root.add(mist);
  const motes = Array.from({ length: mistMax }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 1, life: 0, size: 1, alpha: 0 }));

  const planting = foliage?.leafSources ?? [], leafMax = planting.length ? TORN_LEAVES.ultra : 0;
  const leafShape = leafGeometry(), leafMaterial = new THREE.MeshStandardMaterial({ roughness: .85, side: THREE.DoubleSide });
  const leaves = new THREE.InstancedMesh(leafShape, leafMaterial, Math.max(1, leafMax));
  leaves.name = 'airflow-leaves'; leaves.count = 0; leaves.visible = false; leaves.frustumCulled = false; leaves.castShadow = false;
  leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(leaves);
  const colour = new THREE.Color(), greens = (foliage?.leafColors ?? DRIFT_LEAF_COLORS).map(c => new THREE.Color(c));
  for (let i = 0; i < leafMax; i++) leaves.setColorAt(i, colour.copy(greens[i % greens.length]).multiplyScalar(.85 + random() * .3));
  const torn = Array.from({ length: leafMax }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 1, life: 0, floor: 0, size: 1, spin: 0, turn: 0, tilt: 0 }));
  /** Plants the air is blowing through, and how hard, found again a few times a second. */
  const blown: { at: number; push: number; up: number }[] = []; let blownTotal = 0, scan = 0;

  root.traverse(o => { o.raycast = () => {}; o.userData.fpsEffect = true; });
  const air = new THREE.Vector3(), matrix = new THREE.Matrix4(), turn = new THREE.Quaternion(), euler = new THREE.Euler(), at = new THREE.Vector3(), scale = new THREE.Vector3();
  let mistDue = 0, leafDue = 0, nextMote = 0, nextLeaf = 0, mistLive = 0, leavesLive = 0;

  function lift(wash: Downwash, budget: number) {
    // Where the sheet has gathered way: from under the blades' tips to twice as far.
    const angle = random() * Math.PI * 2, out = wash.radius * (.7 + 1.5 * random()), drop = wash.hub.y - wash.flow.z;
    const x = wash.hub.x + wash.flow.x * drop + Math.cos(angle) * out, z = wash.hub.z + wash.flow.y * drop + Math.sin(angle) * out;
    const y = around.water(x, z);
    if (y === null) return;
    downwashAt(wash, x, y + .1, z, air);
    const push = Math.hypot(air.x, air.z);
    if (push < LIFTS) return;
    const m = motes[nextMote++ % budget], curls = random() < .4;
    m.x = x; m.y = y + .15; m.z = z; m.age = 0;
    // Most of it skims the surface; some is thrown up into the curl round the edge of the wash.
    m.vx = air.x * AIR * .5; m.vz = air.z * AIR * .5; m.vy = curls ? (1.8 + random() * 2.6) * push : .25 + random() * .5;
    m.life = curls ? 1.7 + random() * 1.3 : .8 + random() * .8; m.size = curls ? 1.7 + random() * 1.5 : .8 + random() * .9;
    m.alpha = (curls ? .16 : .24) * Math.min(1, (push - LIFTS) * 1.5);
  }
  let mistBudget = 0, leafBudget = 0;
  /** A blast over water throws up a ring of it; every plant it reaches loses a few leaves at once. */
  function burst(x: number, y: number, z: number, reach: number, strength: number) {
    for (let i = 0, count = Math.round(mistBudget * Math.min(.5, .14 * strength)); i < count; i++) {
      const angle = random() * Math.PI * 2, out = reach * (.08 + .4 * random()), px = x + Math.cos(angle) * out, pz = z + Math.sin(angle) * out, surface = around.water(px, pz);
      if (surface === null || Math.abs(y - surface) > reach * .5) continue;
      const m = motes[nextMote++ % mistBudget], share = 1 - out / reach;
      m.x = px; m.y = surface + .2; m.z = pz; m.age = 0; m.life = .9 + random() * 1.3; m.size = 1.2 + random() * 1.6; m.alpha = .3 * share;
      m.vx = Math.cos(angle) * strength * 4 * share; m.vz = Math.sin(angle) * strength * 4 * share; m.vy = (1.5 + random() * 3) * strength * share;
    }
    let shed = 0;
    for (let i = 0, start = Math.floor(random() * planting.length); i < planting.length && shed < leafBudget * .35; i++) {
      const s = planting[(start + i) % planting.length], away = Math.hypot(s.x - x, s.y + s.height - y, s.z - z);
      if (away < reach * .8) { shake(s, (s.x - x) / Math.max(1, away) * strength * (1 - away / reach), .15, (s.z - z) / Math.max(1, away) * strength * (1 - away / reach)); shed++; }
    }
  }
  function tear() {
    let pick = random() * blownTotal;
    const found = blown.find(b => (pick -= b.push) <= 0); if (!found) return;
    const source = planting[found.at];
    airAt(scene, source.x, source.y + source.height * found.up, source.z, air); shake(source, air.x, air.y, air.z, found.up);
  }
  /** A leaf leaves this plant in air moving so; one lying under it, swept up by something passing, starts from the ground. */
  function shake(source: { x: number; y: number; z: number; height: number }, ax: number, ay: number, az: number, up = 1) {
    if (!leafBudget) return;
    const leaf = torn[nextLeaf++ % leafBudget];
    leaf.x = source.x; leaf.y = source.y + source.height * up; leaf.z = source.z; leaf.floor = around.ground(source.x, source.z);
    leaf.vx = ax * AIR * .3; leaf.vy = up < .5 ? 1.2 + random() * 1.6 : ay * AIR * .2; leaf.vz = az * AIR * .3;
    leaf.age = 0; leaf.life = 3 + random() * 2.5; leaf.size = .9 + random() * .5; leaf.spin = 5 + random() * 9; leaf.turn = random() * 6.3; leaf.tilt = random() * 6.3;
  }

  return {
    root, mist, leaves, burst,
    /** Live particles, for tests and smokes. */
    get counts() { return { mist: mistLive, leaves: leavesLive }; },
    /** `tint` is the air's own colour (the fog's), which darkens with the hour. */
    update(dt: number, options: { reduced: boolean; water: WorldDetail; plants: WorldDetail; mobile: boolean; tint: THREE.Color }) {
      const washes = options.reduced ? [] : downwashes(scene), stirred = options.reduced ? [] : airReaches(scene);
      if (options.reduced) { for (const m of motes) m.age = m.life; for (const l of torn) l.age = l.life; }
      const share = options.mobile ? .5 : 1; mistBudget = Math.round(MIST_COUNT[options.water] * share); leafBudget = Math.min(leafMax, Math.round(TORN_LEAVES[options.plants] * share));
      if (!stirred.length && motes.every(m => m.age >= m.life) && torn.every(l => l.age >= l.life)) { mist.visible = leaves.visible = false; mistLive = leavesLive = 0; mistDue = leafDue = 0; blown.length = 0; scan = 0; return; }

      mistDue += dt * MIST_RATE * mistBudget / MIST_COUNT.high * Math.max(0, ...washes.map(w => w.flow.w - LIFTS));
      for (let i = 0; mistDue >= 1; i++, mistDue--) if (washes.length) lift(washes[i % washes.length], mistBudget);
      mistLive = 0;
      for (let i = 0; i < mistMax; i++) {
        const m = motes[i]; if (m.age >= m.life) continue;
        m.age += dt;
        airAt(scene, m.x, m.y, m.z, air);
        const follow = 1 - Math.exp(-dt * 2.6);
        m.vx += (air.x * AIR * .75 - m.vx) * follow; m.vz += (air.z * AIR * .75 - m.vz) * follow; m.vy *= Math.exp(-dt * 1.1);
        m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt;
        const life = Math.min(1, m.age / m.life);
        positions.set([m.x, m.y, m.z], mistLive * 3);
        looks[mistLive * 2] = m.size * (1 + life * 1.9); looks[mistLive * 2 + 1] = m.alpha * Math.min(1, life * 7) * (1 - life) ** 1.3;
        mistLive++;
      }
      mist.visible = mistLive > 0; mistGeometry.setDrawRange(0, mistLive);
      if (mistLive) {
        mistGeometry.attributes.position.needsUpdate = mistGeometry.attributes.mist.needsUpdate = true;
        mistMaterial.color.copy(options.tint).multiplyScalar(1.12).addScalar(.03);
      }

      scan -= dt;
      if (scan <= 0 && leafBudget) {
        scan = .25; blown.length = 0; blownTotal = 0;
        if (stirred.length) for (let i = 0; i < planting.length && blown.length < 400; i++) {
          const s = planting[i]; if (!stirred.some(a => Math.abs(s.x - a.x) < a.reach && Math.abs(s.z - a.z) < a.reach)) continue;
          // In the crown, and among what has fallen beneath it.
          for (const up of [1, .06]) {
            const push = airAt(scene, s.x, s.y + s.height * up, s.z, air).length() * (up < 1 ? .5 : 1);
            if (push > TEARS) { blown.push({ at: i, push, up }); blownTotal += push; }
          }
        }
      }
      // A lone shrub sheds a few; a crown under the disc sheds all it can.
      if (blown.length && leafBudget) leafDue += dt * LEAF_RATE * leafBudget / TORN_LEAVES.high * Math.min(1, blownTotal / 8);
      for (; leafDue >= 1; leafDue--) if (blown.length) tear();
      leavesLive = 0;
      for (const l of torn) {
        if (l.age >= l.life) continue;
        l.age += dt;
        airAt(scene, l.x, l.y, l.z, air);
        const landed = l.y <= l.floor + .04, follow = 1 - Math.exp(-dt * (landed ? 2 : 3.5));
        l.vx += (air.x * AIR * (landed ? .35 : .7) - l.vx) * follow; l.vz += (air.z * AIR * (landed ? .35 : .7) - l.vz) * follow;
        // It falls slowly on its own, faster in the column, and the sheet's tumbling lifts it now and then.
        const flutter = Math.sin(l.age * l.spin + l.turn);
        l.vy += ((air.y * AIR * .5 - .9 + flutter * (.5 + Math.hypot(air.x, air.z) * 2.4)) - l.vy) * follow;
        l.x += l.vx * dt; l.z += l.vz * dt;
        if (landed) l.floor = around.ground(l.x, l.z);
        l.y = Math.max(l.floor + .03, l.y + l.vy * dt);
        const moving = Math.min(1, Math.hypot(l.vx, l.vy, l.vz) / 2);
        l.tilt += dt * l.spin * moving;
        turn.setFromEuler(euler.set(l.tilt, l.turn + l.tilt * .6, l.tilt * .35));
        const shown = l.size * Math.min(1, l.age * 8, (l.life - l.age) * 2.5);
        leaves.setMatrixAt(leavesLive++, matrix.compose(at.set(l.x, l.y, l.z), turn, scale.setScalar(Math.max(.001, shown))));
      }
      leaves.count = leavesLive; leaves.visible = leavesLive > 0;
      if (leavesLive) leaves.instanceMatrix.needsUpdate = true;
    },
    dispose() { root.removeFromParent(); leaves.dispose(); leafShape.dispose(); leafMaterial.dispose(); mistGeometry.dispose(); mistMaterial.dispose(); },
  };
}
