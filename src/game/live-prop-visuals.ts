/** Draws the street's live props from what the host says happened to them (live-props). Nothing here decides anything. */
import * as THREE from 'three';
import { PROP_BURSTS } from './grenade-catalog';
import { boxEdge, canPoint, drumLevel, livePropPoint, LIVE_PROP, LIVE_PROPS, shutterClosed, type LivePropSite, type LivePropState } from './live-props';
import { SLAT } from './live-prop-shutter';
import { durians, poseDurian, rackPose } from './live-prop-durians';
import { carSkin } from './live-prop-machines';
import { createLivePropModels, DUST } from './live-prop-models';
import { fbm } from './prop-parts';
import { batchStreetProps } from './street-prop-batches';

const PUFF = 64, PATCH = 128, DRUM_RADIUS = .292;
const wobble = (i: number, k = 0) => { const n = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return n - Math.floor(n); };
function texture(size: number, alpha: (u: number, v: number) => number, shade: (u: number, v: number) => number) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const u = (x + .5) / size * 2 - 1, v = (y + .5) / size * 2 - 1, i = (y * size + x) * 4; data[i] = data[i + 1] = data[i + 2] = Math.max(0, Math.min(1, shade(u, v))) * 255; data[i + 3] = Math.max(0, Math.min(1, alpha(u, v))) * 255; }
  const map = new THREE.DataTexture(data, size, size); map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.needsUpdate = true; return map;
}
interface Shown { state: LivePropState; root: THREE.Group; update(now: number, state: LivePropState): void; shade(level: number): void; dispose(): void }

export function createLivePropVisuals(scene: THREE.Scene, sites: readonly LivePropSite[]) {
  const models = createLivePropModels(), root = new THREE.Group(); root.name = 'Live props'; root.userData.fpsEffect = true;
  const standing = sites.map((site, i) => { const m = site.kind === 'shutter' ? models.shutterFrame(site.wide ?? 3, site.tall ?? 3, site.wall ?? .2) : models.whole(site.kind, i); m.position.set(site.x, site.y + LIVE_PROPS[site.kind].base, site.z); m.rotation.y = site.yaw; m.userData.fpsEffect = true; root.add(m); return m; });
  const batch = batchStreetProps(standing, 'Live prop instances', true);
  for (const site of sites) if (site.kind === 'extinguisher') { const s = models.sign(); s.position.set(site.x - Math.sin(site.yaw) * .085, site.y + 1.62, site.z - Math.cos(site.yaw) * .085); s.rotation.y = site.yaw; s.castShadow = false; root.add(s); }
  root.add(batch.root); scene.add(root);
  const puffMaps = [0, 1].map(k => texture(PUFF, (u, v) => { const n = fbm(u * 2.6 + k * 9 + 5, v * 2.6 + k * 5 + 5), a = Math.max(0, Math.min(1, (1 - Math.hypot(u, v)) * 1.9 - (1 - n) * .95)); return a * a * (3 - 2 * a); }, (u, v) => .88 + (fbm(u * 2.6 + k * 9 + 5, v * 2.6 + k * 5 + 5) - .5) * .35 + v * .08));
  const soft = texture(PUFF, (u, v) => { const a = Math.max(0, 1 - Math.hypot(u, v)); return a * a; }, () => 1);
  const blot = texture(PATCH, (u, v) => (.72 - Math.hypot(u, v) + (fbm(u * 3 + 9, v * 3 + 4) - .47) * .7) / .22, () => 1);
  const mark = texture(PUFF, (u, v) => { const r = Math.hypot(u, v); return r < .3 ? 1 : (1 - r) * 1.1; }, (u, v) => { const r = Math.hypot(u, v); return r < .28 ? .02 : r < .42 ? .85 : .45; });
  // Cracks running out from where a round went in, and rings round it.
  const cracks = texture(256, (u, v) => { const r = Math.hypot(u, v), a = Math.atan2(v, u) + (fbm(u * 3 + 4, v * 3 + 4) - .47) * .5, spoke = Math.abs(((a / Math.PI * 11) % 1 + 1) % 1 - .5), ring = Math.min(...[.16, .32, .55].map(k => Math.abs(r - k * (.9 + wobble(Math.floor(a / Math.PI * 11), k) * .25)))); return r > .98 ? 0 : r < .05 ? 1 : (spoke < .02 / Math.max(.12, r) * .55 ? .8 : 0) * (1 - r * .8) + (ring < .009 ? .6 : 0) + (1 - r) * .06; }, (u, v) => Math.hypot(u, v) < .05 ? .02 : .95);
  const card = new THREE.PlaneGeometry(1, 1), drop = new THREE.MeshStandardMaterial({ map: mark, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: .6 }), dull = new THREE.MeshBasicMaterial({ map: cracks, color: '#4d5c66', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), star = new THREE.MeshStandardMaterial({ map: cracks, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: .2 });
  const flat = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), disc = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), dot = new THREE.CircleGeometry(.011, 8);
  const water = new THREE.MeshStandardMaterial({ color: '#5d7f86', roughness: .06 }), stream = new THREE.MeshStandardMaterial({ color: '#dcecf2', roughness: .08, transparent: true, opacity: .62, depthWrite: false }), black = new THREE.MeshBasicMaterial({ color: '#06090c' });
  // An open drum shows its water, whether or not anybody has shot it.
  const surfaces = sites.map((site, i) => { if (site.kind !== 'drum' || !(i % 2)) return undefined; const m = new THREE.Mesh(disc, water); m.position.set(site.x, site.y + LIVE_PROP.water, site.z); m.scale.setScalar(.262); root.add(m); return m; });
  const shown = new Map<number, Shown>(), dirty: THREE.Group[] = [];
  const hide = (i: number, hidden: boolean) => { const scale = hidden ? 0 : 1; if (standing[i].scale.x !== scale) { standing[i].scale.setScalar(scale); dirty.push(standing[i]); } };
  /** Everything that belongs to one spent or leaking prop, and goes with it. */
  function kit() {
    const group = new THREE.Group(), own: { dispose(): void }[] = [], dust: { m: { color: THREE.Color }; base?: THREE.Color }[] = []; root.add(group); let lit = 1;
    return { group, own,
      /** Dust and smoke take no light of their own, so they are told how much there is. */
      shade(level: number) { if (Math.abs(level - lit) < .01) return; lit = level; for (const d of dust) d.m.color.copy(d.base ??= d.m.color.clone()).multiplyScalar(level); },
      puff(add = false) { const m = new THREE.SpriteMaterial({ map: puffMaps[own.length % 2], transparent: true, depthWrite: false, rotation: wobble(own.length, 3) * 6.3, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, toneMapped: !add }); own.push(m); if (!add) dust.push({ m }); const s = new THREE.Sprite(m); group.add(s); return s; },
      /** Drops in the air, all drawn at once; `size` across. */
      drops(count: number, size: number, opacity: number) { const g = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(new Float32Array(count * 3), 3), m = new THREE.PointsMaterial({ map: soft, color: '#eef5f7', size, transparent: true, opacity, depthWrite: false }); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', at); own.push(g, m); dust.push({ m }); const p = new THREE.Points(g, m); p.frustumCulled = false; group.add(p); return { at, m }; },
      decal(material: THREE.Material, size: number) { const d = new THREE.Mesh(card, material); d.scale.setScalar(size); group.add(d); return d; },
      patch(colour: string, opacity: number, radius: number, gloss = .95) { const m = new THREE.MeshStandardMaterial({ map: blot, color: colour, roughness: gloss, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); own.push(m); const p = new THREE.Mesh(flat, m); p.position.y = .012; p.scale.setScalar(radius); p.receiveShadow = true; group.add(p); return p; },
      dispose() { group.removeFromParent(); own.forEach(o => o.dispose()); } };
  }
  function cloud(k: ReturnType<typeof kit>, site: LivePropSite, start: number, height: number) {
    const effect = PROP_BURSTS.find(b => b.id === LIVE_PROPS[site.kind].burst)?.grenade?.effects.find(e => e.kind === 'cloud'); if (effect?.kind !== 'cloud') return () => {};
    const [light, dark] = DUST[site.kind]!.map(c => new THREE.Color(c)), R = effect.radius;
    const puffs = Array.from({ length: 34 }, (_, n) => { const s = k.puff(), a = n * 2.39996, r = Math.sqrt((n + .5) / 34) * R * .78, size = R * (.5 + wobble(n, 4) * .35), y = Math.max(size * .4, wobble(n, 1) * Math.sqrt(Math.max(.08, 1 - (r / R) ** 2)) * R * .95); s.material.color.copy(dark).lerp(light, Math.min(1, .3 + y / R * .7 + wobble(n, 2) * .2)); return { s, x: Math.cos(a) * r, y, z: Math.sin(a) * r, size }; });
    return (now: number) => {
      const age = now - start, grow = 1 - Math.exp(-age * 3.2), fade = Math.min(1, Math.max(0, (effect.seconds - age) / 2));
      for (const p of puffs) { p.s.visible = fade > 0 && age >= 0; if (!p.s.visible) continue; p.s.position.set(p.x * grow, height * (1 - grow) + p.y * grow + age * .03, p.z * grow); p.s.scale.setScalar(p.size * (.25 + grow * .75) * (1 + (1 - fade) * .35)); p.s.material.opacity = .8 * fade; }
    };
  }
  function leakingGas(site: LivePropSite, state: LivePropState, i: number): Shown {
    const k = kit(), body = models.whole('gas', i); body.rotation.y = site.yaw; k.group.add(body); hide(i, true);
    const [angle, height] = state.holes![0], flies = !!state.to, out = flies ? (state.heading ?? 0) + Math.PI : angle, dx = Math.sin(out), dz = Math.cos(out);
    const jet = Array.from({ length: 20 }, (_, n) => { const smoke = n > 16, s = k.puff(!smoke), t = smoke ? .85 + (n - 17) * .2 : n / 17; if (smoke) s.material.color.set('#5a544e'); else if (t < .12) s.material.color.set('#7fb2ff'); else s.material.color.setHSL(.105 - t * .075, 1, .56 - t * .16); return { s, t, smoke }; });
    return { state, root: k.group, shade: k.shade, dispose: k.dispose, update(now) {
      const at = livePropPoint(site, state, now), shake = Math.min(1, (now - state.at) / LIVE_PROP.fuse); k.group.position.set(at.x, at.y, at.z);
      body.position.set(Math.sin(now * 61) * .006 * (1 + shake), 0, Math.cos(now * 53) * .006 * (1 + shake));
      // Knocked flying it lies on its side, tail first.
      if (flies) { body.quaternion.setFromAxisAngle(new THREE.Vector3(dz, 0, -dx), Math.PI / 2 * Math.min(1, (now - state.at) * 5)); body.position.y = .16 * Math.min(1, (now - state.at) * 5); }
      const long = .75 + shake * .5, y = flies ? .17 : height, base = flies ? .55 : .16;
      jet.forEach(({ s, t, smoke }, n) => { const flick = wobble(n, Math.floor(now * 24)), reach = base + t * long; s.position.set(dx * reach + (flick - .5) * t * .12, y + t * t * .22 + (smoke ? (t - .8) * .8 : 0) + (flick - .5) * t * .08, dz * reach + (wobble(n, Math.floor(now * 24) + 7) - .5) * t * .12); s.scale.setScalar((.05 + t * .3) * (.85 + flick * .3) * (smoke ? 1.3 : 1)); s.material.opacity = smoke ? .3 : t < .12 ? .85 : .7 * (1 - t * .55); });
    } };
  }
  function leakingDrum(site: LivePropSite, state: LivePropState, i: number): Shown {
    const k = kit(), holes = state.holes!; k.group.position.set(site.x, site.y, site.z);
    const mean = holes.reduce((v, [a]) => v.add(new THREE.Vector3(Math.sin(a), 0, Math.cos(a))), new THREE.Vector3()).divideScalar(holes.length);
    const puddle = k.patch('#26282a', .6, .1, .08); puddle.position.set(mean.x * .75, .012, mean.z * .75);
    const jets = holes.map(([a, h]) => { const hole = new THREE.Mesh(dot, black), r = DRUM_RADIUS + .003 - Math.abs(h - .46) * .06; hole.position.set(Math.sin(a) * r, h, Math.cos(a) * r); hole.rotation.y = a; const mesh = new THREE.Mesh(new THREE.BufferGeometry(), stream), splash = k.puff(); mesh.frustumCulled = false; splash.material.color.set('#eef6f8'); k.group.add(hole, mesh); return { a, h, mesh, splash, speed: -1 }; });
    k.own.push({ dispose: () => jets.forEach(j => j.mesh.geometry.dispose()) });
    return { state, root: k.group, shade: k.shade, dispose: k.dispose, update(now) {
      const level = drumLevel(holes, now); if (surfaces[i]) surfaces[i]!.position.y = site.y + level;
      puddle.scale.setScalar(.25 + Math.sqrt(LIVE_PROP.water - level) * 1.35);
      for (const j of jets) {
        const speed = level - j.h > .008 ? Math.sqrt(2 * 9.8 * (level - j.h)) * .75 : 0, fall = Math.sqrt(2 * j.h / 9.8), end = DRUM_RADIUS + speed * fall; j.mesh.visible = j.splash.visible = speed > 0; if (!speed) continue;
        if (Math.abs(speed - j.speed) > .05) { j.speed = speed; j.mesh.geometry.dispose(); j.mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, n) => { const t = fall * n / 8, d = DRUM_RADIUS + speed * t; return new THREE.Vector3(Math.sin(j.a) * d, Math.max(.01, j.h - 4.9 * t * t), Math.cos(j.a) * d); })), 12, .0075, 5); }
        j.splash.position.set(Math.sin(j.a) * end, .05, Math.cos(j.a) * end); j.splash.scale.setScalar(.16 + wobble(j.h, Math.floor(now * 20)) * .1); j.splash.material.opacity = .55;
      }
    } };
  }
  function spent(site: LivePropSite, state: LivePropState, i: number): Shown {
    const k = kit(), body = models.spent(site.kind), heading = state.heading ?? 0; hide(i, true); if (surfaces[i]) surfaces[i]!.visible = false; k.group.add(body); k.group.position.set(site.x, site.y, site.z);
    const done = (update: (now: number) => void): Shown => ({ state, root: k.group, shade: k.shade, dispose: k.dispose, update });
    if (site.kind === 'gas') {
      const at = livePropPoint(site, state, state.at + 99); k.group.position.set(at.x, at.y, at.z); body.rotation.y = wobble(i) * 6; const scorch = k.patch('#0d0b0a', .9, 1.5); scorch.rotation.y = wobble(i, 2) * 6;
      const fires = Array.from({ length: 12 }, (_, n) => { const s = k.puff(true); s.material.color.setHSL(.06 + wobble(n) * .05, 1, .5); return { s, a: Math.floor(n / 3) * 2.1 + wobble(Math.floor(n / 3)), r: .3 + wobble(Math.floor(n / 3), 1) * .35, up: n % 3 }; }), smoke = Array.from({ length: 7 }, () => { const s = k.puff(); s.material.color.set('#4a4541'); return s; });
      return done(now => { const age = now - state.at, burn = Math.max(0, Math.min(1, (9 - age) / 4)), haze = Math.max(0, Math.min(1, (16 - age) / 6));
        fires.forEach(({ s, a, r, up }, n) => { s.visible = burn > 0; const f = wobble(n, Math.floor(now * 14)); s.position.set(Math.sin(a) * r + (f - .5) * .03, .06 + up * .07 * burn, Math.cos(a) * r); s.scale.setScalar((.2 - up * .045) * (.6 + burn * .4) * (.85 + f * .3)); s.material.opacity = .75 * burn; });
        smoke.forEach((s, n) => { s.visible = haze > 0; const t = ((now * .28 + n / 7) % 1); s.position.set(Math.sin(n * 4) * .08 + t * t * .3, .2 + t * 1.7, Math.cos(n * 4) * .08); s.scale.setScalar(.22 + t * .55); s.material.opacity = .3 * haze * (1 - t) * Math.min(1, t * 6); }); });
    }
    if (site.kind === 'drum') {
      const drained = LIVE_PROP.water - drumLevel(state.holes, state.at), H = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading)), axle = H.clone().cross(new THREE.Vector3(0, 1, 0)), tilt = new THREE.Quaternion(), roll = new THREE.Quaternion();
      const mean = (state.holes ?? []).reduce((v, [a]) => v.add(new THREE.Vector3(Math.sin(a), 0, Math.cos(a))), new THREE.Vector3()).divideScalar(Math.max(1, state.holes?.length ?? 0)); const first = k.patch('#26282a', .6, .25 + Math.sqrt(drained) * 1.35, .08); first.position.set(mean.x * .75, .012, mean.z * .75);
      const spill = k.patch('#26282a', .6, .1, .08), left = LIVE_PROP.water - drained;
      return done(now => { const age = Math.max(0, now - state.at), fall = Math.min(1, age / .45) ** 2, p = livePropPoint(site, state, now), x = p.x - site.x, z = p.z - site.z;
        tilt.setFromAxisAngle(H, Math.PI / 2 * fall); roll.setFromAxisAngle(axle, -Math.hypot(x, z) / DRUM_RADIUS); body.quaternion.copy(roll).multiply(tilt); body.position.set(x - axle.x * .47 * fall, DRUM_RADIUS * fall, z - axle.z * .47 * fall);
        spill.position.set(x + axle.x * .5, .013, z + axle.z * .5); spill.scale.setScalar(Math.max(.01, Math.sqrt(left) * 1.35 * Math.min(1, Math.max(0, age - .3)))); });
    }
    const [light] = DUST[site.kind]!, extinguisher = site.kind === 'extinguisher', powder = k.patch(light, .8, extinguisher ? 1.1 : .85), burst = cloud(k, site, state.at, extinguisher ? 1.1 : .5); k.group.rotation.y = site.yaw;
    powder.position.z = extinguisher ? .35 : .15;
    return done(now => { burst(now); if (extinguisher) { const t = Math.min(1, (now - state.at) / .42); body.position.set(-.2 * t, LIVE_PROPS.extinguisher.base * (1 - t * t) + .075 * t, .3 * t); body.rotation.set(0, .4 * t, -Math.PI / 2 * t); } });
  }
  /** An outlet gone and the water leaving by it, in an arc along the pavement; later only a dribble. */
  function brokenHydrant(site: LivePropSite, state: LivePropState, i: number): Shown {
    const k = kit(), heading = state.heading ?? site.yaw + Math.PI / 2, side = Math.sin(heading - site.yaw) >= 0 ? 1 : -1, body = models.burstHydrant(side, i); hide(i, true); body.rotation.y = site.yaw; k.group.add(body); k.group.position.set(site.x, site.y, site.z);
    const began = state.phase === 'leak' ? state.at : state.at - LIVE_PROP.flow, dx = Math.sin(heading), dz = Math.cos(heading), mouth = .24, high = .765, fine = k.drops(520, .055, .95), mist = k.drops(260, .55, .42);
    const mass = Array.from({ length: 54 }, (_, n) => { const s = k.puff(); s.material.color.set(n % 2 ? '#f6fbfc' : '#dfebef'); return s; }), wet = k.patch('#26282a', .6, .1, .08), under = k.patch('#26282a', .55, .1, .08); wet.position.set(dx * 2.7, .012, dz * 2.7); under.position.set(dx * .35, .013, dz * .35);
    const fly = (out: { x: number; y: number; z: number }, t: number, n: number, power: number, spread: number) => { const wide = (.3 + t * 1.5) * spread, along = 3.3 * power + (wobble(n, 1) - .5) * wide, up = 3.7 * power + (wobble(n, 2) - .5) * wide, across = (wobble(n, 3) - .5) * wide; out.x = dx * (mouth + along * t) + dz * across * t; out.y = high + up * t - 4.9 * t * t; out.z = dz * (mouth + along * t) - dx * across * t; };
    // Some of it falls short, which fills the arc in: nobody sees through under it either.
    const p = { x: 0, y: 0, z: 0 }, thrown = (n: number) => 1 - wobble(n, 4) ** 1.6 * .62;
    return { state, root: k.group, shade: k.shade, dispose: k.dispose, update(now, s) {
      const age = now - began, left = LIVE_PROP.flow - age, power = s.phase === 'leak' ? Math.min(1, age * 4) * Math.min(1, .3 + Math.max(0, left) / 2.5) : .16;
      for (const [set, every] of [[fine, 1.05], [mist, .9]] as const) { for (let n = 0; n < set.at.count; n++) { const t = (now * every + wobble(n, set === fine ? 5 : 6)) % 1 * .95; fly(p, t, n, power * thrown(n), set === fine ? 1 : 1.25); set.at.setXYZ(n, p.x, s.phase === 'leak' || n % 4 === 0 ? Math.max(.02, p.y) : -9, p.z); } set.at.needsUpdate = true; }
      mist.m.opacity = s.phase === 'leak' ? .42 : 0;
      // The body of the water, which is what hides whoever is behind it, and where it lands.
      mass.forEach((m, n) => { m.visible = s.phase === 'leak'; if (!m.visible) return; const lands = n > 37, f = wobble(n, Math.floor(now * 16)); if (lands) { m.position.set(dx * 3.05 * power + (wobble(n, 7) - .5) * 1.2, .12 + f * .3, dz * 3.05 * power + (wobble(n, 8) - .5) * 1.2); m.scale.setScalar(.6 + f * .4); m.material.opacity = .42; } else { const t = (now * 1.05 + wobble(n, 9)) % 1 * .95; fly(p, t, n, power * thrown(n), .6); m.position.set(p.x, Math.max(.15, p.y), p.z); m.scale.setScalar(.18 + t * 1.15); m.material.opacity = .62 - t * .2; } });
      wet.scale.setScalar(.2 + Math.min(1, age / 8) * 1.7); under.scale.setScalar(.15 + Math.min(1, age / 10) * .6);
    } };
  }
  /** A parked car after somebody shot it, or near it: lamps flashing while the alarm sounds, a window gone, the holes. */
  function shakenCar(site: LivePropSite, state: LivePropState, i: number): Shown {
    const k = kit(), [hull] = LIVE_PROPS.car.boxes!, lamps = models.carLamps(); k.group.position.set(site.x, site.y, site.z); k.group.rotation.y = site.yaw; k.group.add(lamps);
    const glows = [-1, 1].flatMap(s => [[s * .62, .61, -2.36], [s * .6, .785, 2.36]]).flatMap(([x, y, z]) => [1.1, .3].map(size => { const g = k.puff(true); g.material.color.set(size > 1 ? '#ff7a10' : '#ffc060'); g.material.map = soft; g.material.opacity = size > 1 ? .55 : .9; g.position.set(x, y, z); g.scale.setScalar(size); return g; }));
    (state.holes ?? []).forEach(([bearing, y], n) => {
      const e = boxEdge(hull, bearing - site.yaw), s = e.x < 0 ? -1 : 1; if (!n) k.group.add(models.carGap(i, s));
      if (y > .9) return; const low = Math.max(.4, y), h = k.decal(drop, .075); h.castShadow = false;
      if (e.side) { h.position.set(s * (carSkin(e.z, low) + .006), low, e.z); h.rotation.y = s * Math.PI / 2; } else { h.position.set(e.x, low, Math.sign(e.z) * 2.275); h.rotation.y = e.z < 0 ? Math.PI : 0; }
    });
    return { state, root: k.group, shade: k.shade, dispose: k.dispose, update(now, s) { const on = now < (s.until ?? 0) && (now - s.at) * 1.7 % 1 < .55; lamps.visible = on; for (const g of glows) g.visible = on; } };
  }
  /** A drinks machine with its window cracked and its cans on the floor, each until somebody picks it up. */
  function shotVending(site: LivePropSite, state: LivePropState, i: number): Shown {
    const k = kit(), dark = state.phase === 'gone', [body] = LIVE_PROPS.vending.boxes!, front = body.d / 2; k.group.position.set(site.x, site.y, site.z); k.group.rotation.y = site.yaw; hide(i, dark); if (dark) k.group.add(models.spent('vending'));
    (state.holes ?? []).forEach(([bearing, y], n) => { const e = boxEdge(body, bearing - site.yaw), faces = !e.side && e.z > 0, x = faces ? Math.max(-.4, Math.min(.4, e.x)) : (wobble(i, n) - .5) * .7, high = faces ? Math.max(.2, Math.min(1.7, y)) : 1 + wobble(i, n + 4) * .6; if (high > .95) { const c = k.decal(dark ? star : dull, .75); c.position.set(x * .7, Math.max(1.3, Math.min(1.4, high)), front + .008 + n * .001); c.rotation.z = n * 1.3; } const h = k.decal(drop, .06); h.position.set(x, high, front + .014); });
    const cola = k.patch('#4a2411', .5, .1, .15); cola.position.set(.1, .012, .85);
    const cans = Array.from({ length: LIVE_PROP.cans }, (_, n) => { const at = canPoint(site, n), c = models.can(i + n), x = (at.x - site.x) * Math.cos(site.yaw) - (at.z - site.z) * Math.sin(site.yaw), z = (at.x - site.x) * Math.sin(site.yaw) + (at.z - site.z) * Math.cos(site.yaw); k.group.add(c); return { c, x, z, fell: state.holes?.[Math.floor(n / LIVE_PROP.drop)]?.[2] ?? 0, turn: wobble(i, n) * 6 }; });
    return { state, root: k.group, shade: k.shade, dispose: k.dispose, update(now, s) {
      cola.scale.setScalar(.2 + Math.min(1, (now - (s.holes?.[0]?.[2] ?? now)) / 6) * .45);
      cans.forEach(({ c, x, z, fell, turn }, n) => { c.visible = !!((s.cans ?? 0) & 1 << n); if (!c.visible) return; const t = Math.max(0, Math.min(1, (now - fell) / .5)), out = 1 - (1 - t) ** 2; c.position.set(x * out, .034 + .28 * (1 - t * t) + Math.abs(Math.sin(t * Math.PI * 2)) * .05 * (1 - t), front + (z - front) * out); c.rotation.set(Math.PI / 2, 0, turn + out * 4); });
    } };
  }
  /** A shutter's curtain, as far down as it is, with the holes in it. Its frame stays where it is. */
  function drawnShutter(site: LivePropSite, first: LivePropState): Shown {
    const k = kit(), w = site.wide ?? 3, h = site.tall ?? 3, hang = new THREE.Group(), rail = models.rail(w); k.group.position.set(site.x, site.y, site.z); k.group.rotation.y = site.yaw; k.group.add(hang); hang.add(rail);
    let curtain: THREE.Mesh | undefined, tear = '', scars = '', marks: THREE.Mesh[] = [], count = -1; const steps = { of: [] as number[] };
    const cut = (state: LivePropState) => {
      const key = state.tear?.join() ?? 'whole'; if (curtain && key === tear) return; tear = key; curtain?.removeFromParent(); count = -1; scars = '';
      if (state.tear) { const t = models.tornCurtain(w, h, state.tear); k.own.push(t.curtain.geometry, t.rags.geometry); curtain = t.curtain; hang.add(t.curtain, t.rags); const scrap = models.scrap(1.2, 10, 1.3); scrap.position.x = state.tear[0]; k.group.add(scrap); }
      // Its own copy of the shared slats, since how many of them show is the shape's to say.
      else { curtain = models.curtain(w, h); curtain.geometry = curtain.geometry.clone(); k.own.push(curtain.geometry); hang.add(curtain); }
      steps.of = (state.tear ? curtain : models.curtain(w, h)).geometry.userData.steps as number[];
    };
    if (first.phase === 'gone') { hang.visible = false; k.group.add(models.scrap(w, 26, 2.4)); return { state: first, root: k.group, shade: k.shade, dispose: k.dispose, update() {} }; }
    return { state: first, root: k.group, shade: k.shade, dispose: k.dispose, update(now, state) {
      cut(state); const closed = shutterClosed(state, now), edge = h * (1 - closed), show = Math.max(0, Math.min(steps.of.length, Math.ceil((h - .2 - edge) / SLAT)));
      hang.position.y = edge; hang.visible = closed > .06; if (show !== count) { count = show; curtain!.geometry.setDrawRange(0, show ? steps.of[show - 1] : 0); }
      const last = state.holes?.map(q => q[2]).join() ?? ''; if (last !== scars) {
        scars = last; marks.forEach(m => m.removeFromParent());
        marks = (state.holes ?? []).filter(q => !state.tear || Math.hypot(q[0] - state.tear[0], q[1] - state.tear[1]) > LIVE_PROP.tear + .03).flatMap(([x, y]) => [1, -1].map(s => { const m = k.decal(drop, .085); m.position.set(x, y, s > 0 ? .022 : -.006); if (s < 0) m.rotation.y = Math.PI; hang.add(m); return m; }));
      }
      for (const m of marks) m.visible = edge + m.position.y < h - .4;
    } };
  }
  /** The rack tips over the counter and the durians come down in front, where they stay. */
  function spilt(site: LivePropSite, state: LivePropState, i: number): Shown {
    const k = kit(), { counter, rack, fruit } = models.stall(), pose = new THREE.Object3D(), list = durians(), went = state.phase === 'leak' ? state.at : state.at - LIVE_PROP.give; let still = false;
    hide(i, true); k.group.position.set(site.x, site.y, site.z); k.group.rotation.y = site.yaw; k.group.add(counter, rack, fruit); k.own.push(fruit);
    return { state, root: k.group, shade: k.shade, dispose: k.dispose, update(now) {
      const t = now - went; if (still && t > 2) return; still = t > 2;
      // It creaks forward first; the fruit lets go near the end of that.
      const give = Math.min(1, Math.max(0, t / LIVE_PROP.give)); rackPose(rack, give * give * .4 + Math.min(1, Math.max(0, (t - LIVE_PROP.give) / .35)) * .6);
      list.forEach((d, n) => { poseDurian(pose, d, t - LIVE_PROP.give * .55); pose.updateMatrix(); fruit.setMatrixAt(n, pose.matrix); }); fruit.instanceMatrix.needsUpdate = true;
    } };
  }
  const show = (site: LivePropSite, state: LivePropState, i: number): Shown => site.kind === 'hydrant' ? brokenHydrant(site, state, i) : site.kind === 'car' ? shakenCar(site, state, i) : site.kind === 'vending' ? shotVending(site, state, i) : site.kind === 'durian' ? spilt(site, state, i) : site.kind === 'shutter' ? drawnShutter(site, state)
    : state.phase === 'gone' ? spent(site, state, i) : site.kind === 'gas' ? leakingGas(site, state, i) : leakingDrum(site, state, i);
  let light: (at: THREE.Vector3) => number = () => 1;
  function restore(i: number) { shown.get(i)?.dispose(); shown.delete(i); hide(i, false); const s = surfaces[i]; if (s) { s.visible = true; s.position.y = sites[i].y + LIVE_PROP.water; } }
  const same = (a: LivePropState, b: LivePropState) => a.phase === b.phase && a.at === b.at && (a.holes?.length ?? 0) === (b.holes?.length ?? 0);
  return {
    sites,
    /** How bright it is at a point, 0 to 1. */
    lightBy(at: (point: THREE.Vector3) => number) { light = at; },
    /** `live` is the host's own list of props, which may be only those of this scene inside its arena; states count in it. */
    update(live: readonly LivePropSite[], states: ReadonlyMap<number, LivePropState>, now: number) {
      const wanted = new Set<number>();
      for (const state of states.values()) {
        const i = sites.indexOf(live[state.i]); if (i < 0) continue; wanted.add(i);
        const old = shown.get(i); if (!old || !(sites[i].kind === 'shutter' ? old.state.phase === state.phase : same(old.state, state))) { old?.dispose(); shown.set(i, show(sites[i], state, i)); } else old.state = state;
      }
      for (const i of [...shown.keys()]) if (!wanted.has(i)) restore(i);
      for (const s of shown.values()) { s.update(now, s.state); s.shade(light(s.root.position)); }
      if (dirty.length) batch.sync(dirty.splice(0));
    },
    reset() { for (const i of [...shown.keys()]) restore(i); if (dirty.length) batch.sync(dirty.splice(0)); },
    dispose() { for (const s of shown.values()) s.dispose(); shown.clear(); batch.dispose(); root.removeFromParent(); models.dispose(); [...puffMaps, soft, blot, mark, cracks, card, drop, star, dull, flat, disc, dot, water, stream, black].forEach(o => o.dispose()); },
  };
}
export type LivePropVisuals = ReturnType<typeof createLivePropVisuals>;
