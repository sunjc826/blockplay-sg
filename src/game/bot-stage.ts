/**
 * The stage the named bots are shown on: the game's own figure (character-rig)
 * in each bot's look (bot-looks), lit and framed for a portrait, a name card,
 * or the intro (bot-intro). Nothing here is a recording, so the figure on a
 * card is always the one the game draws today.
 */
import * as THREE from 'three';
import { PLAYER_FACTION } from './arena-factions';
import { BOT_STYLES, namedBotLook } from './bot-looks';
import { BOT_PROFILES } from './bot-profiles';
import { KEYED_MOTIONS } from './motion-poses';
import { HOUSE_LIGHT, introFrame, talentOf, type BotIntroScript, type IntroCamera, type IntroLit, type IntroWall } from './bot-intro';
import type { StagePost } from './bot-stage-post';
import { arenaCharacterLook } from './character-looks';
import { createCharacterRig, type CharacterDrive, type CharacterRig } from './character-rig';
import { CLIP, motionClipTravel } from './motion-clip';
import { motionClip } from './motion-library';
import { lineupDepth, lineupDrive, lineupFrame, lineupStand, type LineupRow, type LineupScript } from './match-lineup';

/** The job each is shown doing on the stage: in a match it may be handed any. */
const STAGE_ROLE: Readonly<Record<string, string>> = { Helang: 'sniper', Naga: 'sniper', Badang: 'tank' };
/** The look a named bot has on the stage: its own side's uniform at its own rank. */
export function stageLook(name: string) {
  const look = namedBotLook(name, arenaCharacterLook({ bot: true, role: STAGE_ROLE[name] ?? 'assault', id: `stage-${name}`, faction: PLAYER_FACTION, rank: talentOf(name)?.grade ?? 2 }));
  // A wave or a pointed finger needs the hands: the ones whose pose is a gesture leave the weapon in the armoury.
  return BOT_STYLES[name] && BOT_STYLES[name].gesture !== 'idle' ? { ...look, weapon: null } : look;
}

/**
 * The wall, in metres: its size, how far behind the mark it stands (past the edge of the floor, so that it rises from
 * the horizon and no words lie on the ground), how high its middle is, and the height a single name is centred at.
 */
const WALL = { width: 22, tall: 7, behind: 6.6, height: 3, name: 1.75 } as const;
/** Paints a wall's words in the bot's own colour: one name too big for the wall, or the name in rows, every other row hollow. */
function paintWall(canvas: HTMLCanvasElement, words: IntroWall, colour: THREE.Color) {
  const g = canvas.getContext('2d'); if (!g) return;
  const { width, height } = canvas, text = words.text.toUpperCase(), hsl = colour.getHSL({ h: 0, s: 0, l: 0 });
  // The bot's own hue, light enough to glow whatever the colour it started as.
  const ink = `#${new THREE.Color().setHSL(hsl.h, Math.max(.4, hsl.s), .66).getHexString()}`;
  g.clearRect(0, 0, width, height); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = g.strokeStyle = ink;
  const font = (size: number) => { g.font = `900 ${size}px Manrope, system-ui, sans-serif`; };
  if (words.style === 'huge') {
    // The same width whatever the length of the name, and never taller than half the wall.
    font(400); const size = Math.min(height * .5, 400 * width * .62 / Math.max(1, g.measureText(text).width));
    font(size); g.fillText(text, width / 2, height * (WALL.height + WALL.tall / 2 - WALL.name) / WALL.tall);
  } else {
    const rows = 5, size = height / rows * .86; font(size); g.lineWidth = Math.max(2, size * .02);
    const step = g.measureText(`${text}  `).width;
    for (let row = 0; row < rows; row++) for (let x = -step + (row % 2 ? step / 2 : 0); x < width + step; x += step) {
      const y = (row + .5) * height / rows; g.globalAlpha = row % 2 ? 1 : .64;
      if (row % 2) g.strokeText(text, x, y); else g.fillText(text, x, y);
    }
  }
  g.globalAlpha = 1;
}

export interface BotStage {
  /** Puts this bot on the stage, in place of whoever was there. */
  show(name: string): void;
  /**
   * Advances the figure by `dt` seconds and draws it. `travel` is where recorded movement has carried it from its
   * mark, in its own frame; the camera then follows it part of the way.
   */
  frame(dt: number, camera: IntroCamera, drive: CharacterDrive, forward?: number, turn?: number, travel?: { x: number; z: number }, light?: IntroLit, time?: number): void;
  /** Gives the stage a lens (bot-stage-post) to draw through from now on. The stage disposes of it. */
  lens(make: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => StagePost): void;
  /** Builds the interview's corner of a studio round the mark, or strikes it. */
  set(kind: 'interview' | undefined): void;
  /** Puts words on the wall behind the figure, or takes them off it. */
  wall(words: IntroWall | undefined): void;
  /** Plays the intro's moment `time`, having last drawn `dt` seconds before. */
  play(script: BotIntroScript, time: number, dt: number): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

/**
 * The corner of a studio an interview is filmed in, round a stool on the mark: a backdrop with a pool of the bot's
 * colour on it, the team's banner on its stand, the big soft lamp that is in every such shot, a bulb on a pole, and a
 * microphone on a boom over the top. The figure faces -z; a camera there has +x on its left.
 */
function buildInterviewSet(name: string, colour: THREE.Color) {
  const group = new THREE.Group(), owned: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(thing: T) => { owned.push(thing); return thing; };
  const dark = keep(new THREE.MeshStandardMaterial({ color: '#15171a', roughness: .6, metalness: .3 })), steel = keep(new THREE.MeshStandardMaterial({ color: '#8d9299', roughness: .35, metalness: .8 }));
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) => {
    const mesh = new THREE.Mesh(keep(geometry), material); mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };
  const painted = (width: number, height: number, paint: (g: CanvasRenderingContext2D) => void) => {
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
    const g = canvas.getContext('2d'); if (g) paint(g);
    const texture = keep(new THREE.CanvasTexture(canvas)); texture.colorSpace = THREE.SRGBColorSpace; return texture;
  };
  const hue = colour.getHSL({ h: 0, s: 0, l: 0 }), tone = (l: number, s = hue.s) => `#${new THREE.Color().setHSL(hue.h, s, l).getHexString()}`;
  // The backdrop: grey paper with a soft pool of light on it behind the head.
  const paper = painted(512, 256, g => {
    g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, 512, 256);
    const pool = g.createRadialGradient(270, 118, 6, 270, 118, 190); pool.addColorStop(0, tone(.2, Math.min(.55, hue.s))); pool.addColorStop(.5, tone(.07, Math.min(.45, hue.s))); pool.addColorStop(1, 'rgba(11,12,14,0)');
    g.fillStyle = pool; g.fillRect(0, 0, 512, 256);
  });
  add(new THREE.PlaneGeometry(9, 4.4), keep(new THREE.MeshBasicMaterial({ map: paper, fog: false })), .2, 2.1, 2.9).rotation.y = Math.PI;
  // The team's banner, the kind that pulls up out of its own foot.
  const team = BOT_PROFILES[name]?.team ?? 'Blockplay', banner = painted(256, 640, g => {
    g.fillStyle = tone(.2); g.fillRect(0, 0, 256, 640); g.fillStyle = tone(.52); g.fillRect(0, 0, 256, 14); g.fillRect(0, 560, 256, 4);
    g.fillStyle = '#f4f4e9'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 15px ui-monospace, monospace'; g.fillText('BLOCKPLAY PRO LEAGUE', 128, 44);
    // Down the banner, as long as it has to be.
    g.save(); g.translate(128, 300); g.rotate(-Math.PI / 2); g.font = '900 96px Manrope, system-ui, sans-serif';
    const wide = g.measureText(team.toUpperCase()).width; g.scale(Math.min(1, 470 / wide), 1); g.fillText(team.toUpperCase(), 0, 0); g.restore();
    g.font = '900 30px Manrope, system-ui, sans-serif'; g.fillStyle = tone(.7); g.fillText(name.toUpperCase(), 128, 600);
  });
  const stand = new THREE.Group(); stand.position.set(-1.25, 0, 2.1); stand.rotation.y = Math.PI + .3; group.add(stand);
  add(new THREE.PlaneGeometry(.85, 2.1), keep(new THREE.MeshStandardMaterial({ map: banner, roughness: .8, side: THREE.DoubleSide })), 0, 1.12, 0, stand);
  add(new THREE.BoxGeometry(.9, .07, .16), steel, 0, .035, 0, stand); add(new THREE.CylinderGeometry(.012, .012, 2.1, 6), steel, 0, 1.1, .03, stand);
  // The soft lamp: a black box with a bright face, on a stand, turned to the stool.
  const lamp = new THREE.Group(); lamp.position.set(1.95, 0, 1.05); group.add(lamp);
  add(new THREE.CylinderGeometry(.018, .018, 1.9, 8), dark, 0, .95, 0, lamp);
  for (let leg = 0; leg < 3; leg++) { const foot = add(new THREE.CylinderGeometry(.012, .012, .7, 6), dark, Math.cos(leg * 2.094) * .22, .2, Math.sin(leg * 2.094) * .22, lamp); foot.rotation.set(Math.sin(leg * 2.094) * .75, 0, -Math.cos(leg * 2.094) * .75); }
  const box = new THREE.Group(); box.position.set(0, 1.95, 0); lamp.add(box); box.lookAt(0, 1.3, 0);
  add(new THREE.BoxGeometry(.78, 1, .3), dark, 0, 0, -.16, box);
  add(new THREE.PlaneGeometry(.72, .94), keep(new THREE.MeshBasicMaterial({ color: '#fff6e6', fog: false, toneMapped: false })), 0, 0, .002, box).castShadow = false;
  // A bare bulb on a pole, the far side, for something warm in the back of the frame.
  add(new THREE.CylinderGeometry(.014, .014, 1.55, 6), dark, -2.2, .775, 1.5); add(new THREE.SphereGeometry(.06, 12, 8), keep(new THREE.MeshBasicMaterial({ color: '#ffc47a', fog: false, toneMapped: false })), -2.2, 1.6, 1.5).castShadow = false;
  // The microphone, on a boom that comes in over the top from the lamp's side.
  const boom = new THREE.Group(); boom.position.set(.18, 1.86, -.3); boom.rotation.set(.1, 0, -1.2); group.add(boom);
  add(new THREE.CylinderGeometry(.011, .011, 3.2, 6), dark, 0, 1.75, 0, boom); add(new THREE.CapsuleGeometry(.038, .17, 4, 10), keep(new THREE.MeshStandardMaterial({ color: '#3b3e42', roughness: 1 })), 0, .04, 0, boom);
  // The stool: a round seat on a post, a ring to rest the feet on.
  add(new THREE.CylinderGeometry(.17, .16, .05, 20), dark, 0, STOOL.seat, 0); add(new THREE.CylinderGeometry(.024, .024, STOOL.seat, 8), steel, 0, STOOL.seat / 2, 0);
  add(new THREE.CylinderGeometry(.21, .23, .025, 20), steel, 0, .0125, 0); add(new THREE.TorusGeometry(.2, .012, 6, 24), steel, 0, STOOL.ring, 0).rotation.x = Math.PI / 2;
  return { group, dispose() { owned.forEach(thing => thing.dispose()); } };
}
/** The stool's seat and foot ring, in metres up: the seated poses (motion-poses) are keyed to sit on one and rest on the other. */
const STOOL = { seat: .665, ring: .25 } as const;

const HOUSE: IntroLit = { ...HOUSE_LIGHT, exposure: 1, flash: 0 };
/** A soft round dot, or a shaft of light that fades down its length and to its sides: painted once each. */
function glowTexture(shaft: boolean) {
  const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = shaft ? 256 : 64;
  const g = canvas.getContext('2d')!;
  if (shaft) for (let y = 0; y < 256; y++) {
    // Narrow and bright at the lamp (the top), wide and faint at the floor.
    const down = y / 255, half = 5 + down * 27, across = g.createLinearGradient(32 - half, 0, 32 + half, 0), a = (1 - down) ** 1.6;
    across.addColorStop(0, 'rgba(255,255,255,0)'); across.addColorStop(.5, `rgba(255,255,255,${a})`); across.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = across; g.fillRect(0, y, 64, 1);
  } else {
    const round = g.createRadialGradient(32, 32, 0, 32, 32, 32); round.addColorStop(0, 'rgba(255,255,255,1)'); round.addColorStop(.35, 'rgba(255,255,255,.35)'); round.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = round; g.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(canvas);
}
/** The shafts of light behind the figure: where along the back each hangs, how it leans, and how it sways. */
const SHAFTS = [{ x: -2.6, lean: .32, sway: .9, phase: 0 }, { x: -.9, lean: .1, sway: .6, phase: 2.1 }, { x: 1.1, lean: -.14, sway: .75, phase: 4 }, { x: 2.8, lean: -.36, sway: 1, phase: 5.3 }] as const;
const MOTES = 90;

/**
 * `cinematic` is the stage an intro plays on: the figure casts a shadow, shafts of light stand behind it and dust
 * hangs in them. Without it the stage is the plain one a card's picture is taken on. `calm` leaves out what flashes.
 */
export function createBotStage(renderer: THREE.WebGLRenderer, options: { cinematic?: boolean; calm?: boolean } = {}): BotStage {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .05, 60);
  const sky = new THREE.HemisphereLight('#eef3ff', '#3a3830', 1.5); scene.add(sky);
  const key = new THREE.DirectionalLight('#fff1dd', 3.6); key.position.set(-3, 5, -4); scene.add(key); scene.add(key.target);
  const cinematic = !!options.cinematic && typeof document !== 'undefined', warm = new THREE.Color('#fff1dd'), tinted = new THREE.Color(), behind = new THREE.Group();
  let post: StagePost | null = null, built: ReturnType<typeof buildInterviewSet> | null = null, playing = '', dressed = false;
  const extras: { dispose(): void }[] = [];
  const shafts: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  let motes: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial> | null = null;
  if (cinematic) {
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0006; key.shadow.normalBias = .02;
    Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3.4, bottom: -1.2, near: .5, far: 14 });
    scene.add(behind);
    const shaftTexture = glowTexture(true), dotTexture = glowTexture(false), shaftGeometry = new THREE.PlaneGeometry(2.2, 7.5).translate(0, -3.75, 0);
    extras.push(shaftTexture, dotTexture, shaftGeometry);
    for (const spec of SHAFTS) {
      const material = new THREE.MeshBasicMaterial({ map: shaftTexture, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, opacity: 0 });
      // Hung from above the frame, so that only the widening shaft is seen.
      const shaft = new THREE.Mesh(shaftGeometry, material); shaft.position.set(spec.x, 7.2, 0); shaft.renderOrder = -1; behind.add(shaft); shafts.push(shaft); extras.push(material);
    }
    const places = new Float32Array(MOTES * 3), dust = new THREE.BufferGeometry(); dust.setAttribute('position', new THREE.BufferAttribute(places, 3));
    const dustMaterial = new THREE.PointsMaterial({ map: dotTexture, size: .075, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0, sizeAttenuation: true });
    motes = new THREE.Points(dust, dustMaterial); motes.frustumCulled = false; scene.add(motes); extras.push(dust, dustMaterial);
  }
  // The rim light and the floor take the bot's own colour.
  const rim = new THREE.DirectionalLight('#ffffff', 4.2); rim.position.set(2.5, 2.6, 3.5); scene.add(rim);
  const floorMaterial = new THREE.MeshStandardMaterial({ roughness: .9 }), floorGeometry = new THREE.CircleGeometry(6, 48);
  const floor = new THREE.Mesh(floorGeometry, floorMaterial); floor.rotation.x = -Math.PI / 2; floor.position.y = -.004; floor.receiveShadow = cinematic; scene.add(floor);
  // A ring of light on the floor under the mark, as a stage has.
  const markMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: .55 }), markGeometry = new THREE.RingGeometry(.52, .6, 48);
  const mark = new THREE.Mesh(markGeometry, markMaterial); mark.rotation.x = -Math.PI / 2; mark.position.y = .002; scene.add(mark);
  let rig: CharacterRig | null = null;
  const colour = new THREE.Color(), studioFloor = new THREE.Color('#1b1d20'), travelFrame = new Float32Array(CLIP.stride);
  // The wall: words painted on a sheet that stands behind the figure wherever the camera goes, as a studio's screen
  // does. It is lit by nothing and hidden by no fog, so it reads the same in every shot.
  const wallCanvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  const wallTexture = wallCanvas ? new THREE.CanvasTexture(wallCanvas) : null;
  if (wallCanvas) { wallCanvas.width = 2048; wallCanvas.height = Math.round(2048 * WALL.tall / WALL.width); }
  if (wallTexture) wallTexture.colorSpace = THREE.SRGBColorSpace;
  const wallMaterial = new THREE.MeshBasicMaterial({ map: wallTexture, transparent: true, fog: false, toneMapped: false, depthWrite: false }), wallGeometry = new THREE.PlaneGeometry(WALL.width, WALL.tall);
  const wall = new THREE.Mesh(wallGeometry, wallMaterial); wall.visible = false; wall.renderOrder = -1; scene.add(wall);
  let walled = '', aspect = 1;
  const stage: BotStage = {
    show(name) {
      if (rig) { scene.remove(rig.root); rig.dispose(); }
      rig = createCharacterRig(stageLook(name), `stage-${name}`); scene.add(rig.root);
      if (cinematic) rig.root.traverse(part => { if ((part as THREE.Mesh).isMesh) part.castShadow = true; });
      colour.set(BOT_STYLES[name]?.stage ?? '#5a6a60'); walled = ''; playing = name;
      if (built) { scene.remove(built.group); built.dispose(); built = null; }
      scene.background = colour.clone().multiplyScalar(.1); scene.fog = new THREE.Fog(scene.background as THREE.Color, 7, 16);
      floorMaterial.color.copy(colour).multiplyScalar(.34); markMaterial.color.copy(colour); rim.color.copy(colour).lerp(new THREE.Color('#ffffff'), .35);
      for (const shaft of shafts) shaft.material.color.copy(rim.color);
      motes?.material.color.copy(rim.color).lerp(new THREE.Color('#ffffff'), .5);
    },
    frame(dt, view, drive, forward = 0, turn = 0, travel, light = HOUSE, time = 0) {
      if (!rig) return;
      // The figure faces -z; walking on, it starts further up the stage and comes down to its mark.
      const angle = turn * Math.PI / 180, x = travel ? travel.x * Math.cos(angle) + travel.z * Math.sin(angle) : 0, z = travel ? travel.z * Math.cos(angle) - travel.x * Math.sin(angle) : forward;
      rig.root.position.set(x, 0, z); rig.root.rotation.y = angle;
      rig.update(dt, drive);
      const orbit = view.orbit * Math.PI / 180;
      // A truck slides the camera and what it looks at together; on a narrow screen there is less room to put the figure off centre.
      const truck = (view.truck ?? 0) * Math.min(1, aspect / 1.6), tx = -Math.cos(orbit) * truck, tz = -Math.sin(orbit) * truck;
      camera.fov = view.fov ?? 34; camera.position.set(Math.sin(orbit) * view.distance + tx, view.height, (travel ? 0 : forward * .35) - Math.cos(orbit) * view.distance + tz);
      camera.lookAt((travel ? x * .6 : 0) + tx, view.look, z * .6 + tz); camera.updateProjectionMatrix();
      if (wall.visible) {
        // Behind the mark from wherever the camera is, square to it.
        wall.position.set(-Math.sin(orbit) * WALL.behind, WALL.height, Math.cos(orbit) * WALL.behind); wall.rotation.y = Math.PI - orbit;
      }
      // Lights are placed from the camera, round the figure: 90 is the camera's right.
      const round = (from: number, out: number, high: number, target: THREE.Vector3) => { const a = orbit - from * Math.PI / 180; return target.set(x + Math.sin(a) * out, high, z - Math.cos(a) * out); };
      round(light.keyFrom, 5, light.keyHigh, key.position); key.target.position.set(x, 1, z);
      round(light.rimFrom, 4.3, 2.6, rim.position);
      key.intensity = light.key; key.color.copy(warm).lerp(tinted.copy(colour).lerp(warm, .25), light.tint); sky.intensity = light.fill; rim.intensity = light.rim;
      wallMaterial.opacity = light.wall;
      const calm = !!options.calm;
      renderer.toneMappingExposure = calm ? 1 : light.exposure;
      if (cinematic) {
        // The shafts stand between the figure and the wall, square to the camera, and lean a little to and fro.
        behind.position.set(-Math.sin(orbit) * 3.6, 0, Math.cos(orbit) * 3.6); behind.rotation.y = Math.PI - orbit;
        shafts.forEach((shaft, index) => { const spec = SHAFTS[index]; shaft.rotation.z = spec.lean + Math.sin(time * spec.sway + spec.phase) * .13; shaft.material.opacity = light.beams * (.42 + .16 * Math.sin(time * 1.3 + spec.phase)); });
        if (motes) {
          const places = motes.geometry.attributes.position as THREE.BufferAttribute;
          // Each mote's place is worked out from the time, so a held moment is the same picture every time.
          for (let i = 0; i < MOTES; i++) {
            const a = i * 2.399963, r = .8 + (i * .618034 % 1) * 3.4, rise = (i * .381966 + time * (.02 + (i % 7) * .006)) % 1;
            places.setXYZ(i, Math.cos(a + time * .05) * r, .15 + rise * 3.2, Math.sin(a + time * .05) * r);
          }
          places.needsUpdate = true; motes.material.opacity = light.beams * .55;
        }
      }
      if (post) post.render(calm ? 0 : light.flash, time); else renderer.render(scene, camera);
    },
    lens(make) {
      post?.dispose(); post = make(renderer, scene, camera);
      const size = renderer.getSize(new THREE.Vector2()); post.resize(size.x, size.y, renderer.getPixelRatio());
    },
    set(kind) {
      dressed = !!kind && cinematic;
      if (dressed && !built) { built = buildInterviewSet(playing, colour); scene.add(built.group); }
      if (built) built.group.visible = dressed;
      // A studio's floor is not painted in anybody's colours, and has no mark on it.
      mark.visible = !dressed; floorMaterial.color.copy(colour).multiplyScalar(dressed ? .07 : .34); if (dressed) floorMaterial.color.lerp(studioFloor, .7);
    },
    wall(words) {
      const key = words ? `${words.style}:${words.text}` : '';
      wall.visible = !!words && !!wallCanvas;
      if (key === walled || !words || !wallCanvas || !wallTexture) return;
      walled = key; paintWall(wallCanvas, words, colour); wallTexture.needsUpdate = true;
    },
    play(script, time, dt) {
      const now = introFrame(script, time), clip = now.motion && motionClip(now.motion.clip);
      // A clip that has not arrived leaves the shot to the rig's own walk and gestures.
      stage.wall(now.wall); stage.set(now.set);
      // A pose keyed by hand is made with empty hands; a recorded walk keeps them on the weapon.
      if (clip && now.motion) stage.frame(dt, now.camera, { ...now.drive, velocity: undefined, motion: { clip, time: now.motion.time, hands: Object.hasOwn(KEYED_MOTIONS, now.motion.clip) } }, 0, now.turn, motionClipTravel(clip, now.motion.time, travelFrame), now.light, time);
      else stage.frame(dt, now.camera, now.drive, now.forward, now.turn, undefined, now.light, time);
    },
    resize(width, height) { renderer.setSize(Math.max(1, width), Math.max(1, height), false); post?.resize(Math.max(1, width), Math.max(1, height), renderer.getPixelRatio()); aspect = camera.aspect = Math.max(1, width) / Math.max(1, height); camera.updateProjectionMatrix(); },
    dispose() { if (rig) { scene.remove(rig.root); rig.dispose(); rig = null; } floorGeometry.dispose(); floorMaterial.dispose(); markGeometry.dispose(); markMaterial.dispose(); wallGeometry.dispose(); wallMaterial.dispose(); wallTexture?.dispose(); post?.dispose(); post = null; extras.forEach(extra => extra.dispose()); built?.dispose(); built = null; },
  };
  return stage;
}

/** A still for a card: `portrait` is head and shoulders, `pose` the whole figure in its signature pose. */
export type BotCardKind = 'portrait' | 'pose';
const CARD_CAMERA: Record<BotCardKind, IntroCamera> = {
  portrait: { orbit: 12, height: 1.6, distance: 1.35, look: 1.55, fov: 26 },
  pose: { orbit: 0, height: 1.15, distance: 3.5, look: .95, fov: 32 },
};
const cards = new Map<string, string | null>();
/**
 * A picture of a named bot, as a data URL, or null where the device cannot draw one. Drawn once with a renderer made
 * for the purpose and let go of straight after: a page of twelve cards must not hold twelve 3D contexts.
 */
export function renderBotCards(names: readonly string[], kind: BotCardKind, width = 256, height = 256): Record<string, string | null> {
  const want = names.filter(name => !cards.has(`${kind}:${name}:${width}x${height}`));
  if (want.length && typeof document !== 'undefined') {
    let renderer: THREE.WebGLRenderer | undefined;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, canvas: document.createElement('canvas') }); } catch { /* No 3D here: the cards fall back to a letter. */ }
    if (renderer) {
      const stage = createBotStage(renderer); stage.resize(width, height);
      for (const name of want) {
        const style = BOT_STYLES[name];
        stage.show(name);
        const drive: CharacterDrive = kind === 'pose' ? { gesture: style?.gesture, ...style?.stance } : { aim: .2 };
        // Long enough for the pose to settle, and to stop on the same beat of a moving gesture every time.
        for (let i = 0; i < 48; i++) stage.frame(1 / 30, CARD_CAMERA[kind], drive, 0, kind === 'pose' ? style?.turn ?? 0 : (style?.turn ?? 0) / 3);
        cards.set(`${kind}:${name}:${width}x${height}`, renderer.domElement.toDataURL('image/webp', .86));
      }
      stage.dispose(); renderer.dispose(); renderer.forceContextLoss();
    } else for (const name of want) cards.set(`${kind}:${name}:${width}x${height}`, null);
  }
  return Object.fromEntries(names.map(name => [name, cards.get(`${kind}:${name}:${width}x${height}`) ?? null]));
}

const ROW_COLOUR: Record<LineupRow['kind'], string> = { own: '#2f7f8a', enemy: '#9a4a2a', all: '#6a6a4a' };
export interface LineupStage { play(time: number, dt: number): void; resize(width: number, height: number): void; dispose(): void }
/** The rows of a match's lineup (match-lineup), each soldier as the match will draw it; one row is lit at a time. */
export function createLineupStage(renderer: THREE.WebGLRenderer, script: LineupScript): LineupStage {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .05, 80);
  scene.add(new THREE.HemisphereLight('#eef3ff', '#3a3830', 1.5));
  const key = new THREE.DirectionalLight('#fff1dd', 3.6); key.position.set(-3, 5, -4); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffffff', 3.6); rim.position.set(2.5, 2.6, 3.5); scene.add(rim);
  const floorMaterial = new THREE.MeshStandardMaterial({ roughness: .9 }), floorGeometry = new THREE.PlaneGeometry(60, 24);
  const floor = new THREE.Mesh(floorGeometry, floorMaterial); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -.004, 4); scene.add(floor);
  const rows = script.rows.map(row => {
    const group = new THREE.Group(); group.visible = false; scene.add(group);
    const rigs = row.members.map(member => {
      const rig = createCharacterRig(namedBotLook(member.named, arenaCharacterLook(member.actor)), `lineup-${member.id}`, { skinned: true });
      const stand = lineupStand(member);
      // Each starts somewhere else in its breathing and its shifting of weight, turned its own way.
      rig.root.position.set(member.x, 0, lineupDepth(member.x)); rig.root.rotation.y = stand.turn * Math.PI / 180; rig.age(stand.age); group.add(rig.root);
      return rig;
    });
    return { group, rigs, colour: new THREE.Color(ROW_COLOUR[row.kind]) };
  });
  let lit = -1;
  const eye = new THREE.Vector3();
  return {
    play(time, dt) {
      const now = lineupFrame(script, time), row = rows[now.row];
      if (lit !== now.row) {
        lit = now.row; rows.forEach((entry, index) => { entry.group.visible = index === lit; });
        scene.background = row.colour.clone().multiplyScalar(.1); scene.fog = new THREE.Fog(scene.background as THREE.Color, 8, 22);
        floorMaterial.color.copy(row.colour).multiplyScalar(.3); rim.color.copy(row.colour).lerp(new THREE.Color('#ffffff'), .35);
      }
      camera.position.set(now.camera.x, now.camera.height, -now.camera.distance); camera.lookAt(now.camera.lookX, now.camera.look, 0);
      // Heads follow the camera along the row.
      row.rigs.forEach((rig, index) => rig.update(dt, { ...lineupDrive(script.rows[now.row].members[index], now.focus === index), lookAt: rig.root.worldToLocal(eye.copy(camera.position)) }));
      renderer.render(scene, camera);
    },
    resize(width, height) { renderer.setSize(Math.max(1, width), Math.max(1, height), false); camera.aspect = Math.max(1, width) / Math.max(1, height); camera.updateProjectionMatrix(); },
    dispose() { for (const row of rows) for (const rig of row.rigs) rig.dispose(); floorGeometry.dispose(); floorMaterial.dispose(); },
  };
}
