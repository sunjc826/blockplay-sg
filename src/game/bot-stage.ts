/**
 * The stage the named bots are shown on: the game's own figure (character-rig)
 * in each bot's look (bot-looks), lit and framed for a portrait, a name card,
 * or the intro (bot-intro). Nothing here is a recording, so the figure on a
 * card is always the one the game draws today.
 */
import * as THREE from 'three';
import { PLAYER_FACTION } from './arena-factions';
import { BOT_STYLES, namedBotLook } from './bot-looks';
import { introFrame, talentOf, type BotIntroScript, type IntroCamera, type IntroWall } from './bot-intro';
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
  const { width, height } = canvas, text = words.text.toUpperCase(), ink = `#${colour.clone().lerp(new THREE.Color('#ffffff'), .25).getHexString()}`;
  g.clearRect(0, 0, width, height); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = g.strokeStyle = ink;
  const font = (size: number) => { g.font = `900 ${size}px Manrope, system-ui, sans-serif`; };
  if (words.style === 'huge') {
    // The same width whatever the length of the name, and never taller than half the wall.
    font(400); const size = Math.min(height * .5, 400 * width * .62 / Math.max(1, g.measureText(text).width));
    font(size); g.globalAlpha = .5; g.fillText(text, width / 2, height * (WALL.height + WALL.tall / 2 - WALL.name) / WALL.tall);
  } else {
    const rows = 5, size = height / rows * .86; font(size); g.lineWidth = Math.max(2, size * .02);
    const step = g.measureText(`${text}  `).width;
    for (let row = 0; row < rows; row++) for (let x = -step + (row % 2 ? step / 2 : 0); x < width + step; x += step) {
      const y = (row + .5) * height / rows; g.globalAlpha = row % 2 ? .5 : .32;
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
  frame(dt: number, camera: IntroCamera, drive: CharacterDrive, forward?: number, turn?: number, travel?: { x: number; z: number }): void;
  /** Puts words on the wall behind the figure, or takes them off it. */
  wall(words: IntroWall | undefined): void;
  /** Plays the intro's moment `time`, having last drawn `dt` seconds before. */
  play(script: BotIntroScript, time: number, dt: number): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

export function createBotStage(renderer: THREE.WebGLRenderer): BotStage {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .05, 60);
  const sky = new THREE.HemisphereLight('#eef3ff', '#3a3830', 1.5); scene.add(sky);
  const key = new THREE.DirectionalLight('#fff1dd', 3.6); key.position.set(-3, 5, -4); scene.add(key);
  // The rim light and the floor take the bot's own colour.
  const rim = new THREE.DirectionalLight('#ffffff', 4.2); rim.position.set(2.5, 2.6, 3.5); scene.add(rim);
  const floorMaterial = new THREE.MeshStandardMaterial({ roughness: .9 }), floorGeometry = new THREE.CircleGeometry(6, 48);
  const floor = new THREE.Mesh(floorGeometry, floorMaterial); floor.rotation.x = -Math.PI / 2; floor.position.y = -.004; scene.add(floor);
  // A ring of light on the floor under the mark, as a stage has.
  const markMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: .55 }), markGeometry = new THREE.RingGeometry(.52, .6, 48);
  const mark = new THREE.Mesh(markGeometry, markMaterial); mark.rotation.x = -Math.PI / 2; mark.position.y = .002; scene.add(mark);
  let rig: CharacterRig | null = null;
  const colour = new THREE.Color(), travelFrame = new Float32Array(CLIP.stride);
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
      colour.set(BOT_STYLES[name]?.stage ?? '#5a6a60'); walled = '';
      scene.background = colour.clone().multiplyScalar(.1); scene.fog = new THREE.Fog(scene.background as THREE.Color, 7, 16);
      floorMaterial.color.copy(colour).multiplyScalar(.34); markMaterial.color.copy(colour); rim.color.copy(colour).lerp(new THREE.Color('#ffffff'), .35);
    },
    frame(dt, view, drive, forward = 0, turn = 0, travel) {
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
      renderer.render(scene, camera);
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
      stage.wall(now.wall);
      // A pose is made with empty hands; a walk keeps them on the weapon.
      if (clip && now.motion) stage.frame(dt, now.camera, { ...now.drive, velocity: undefined, motion: { clip, time: now.motion.time, hands: now.motion.clip.startsWith('pose-') } }, 0, now.turn, motionClipTravel(clip, now.motion.time, travelFrame));
      else stage.frame(dt, now.camera, now.drive, now.forward, now.turn);
    },
    resize(width, height) { renderer.setSize(Math.max(1, width), Math.max(1, height), false); aspect = camera.aspect = Math.max(1, width) / Math.max(1, height); camera.updateProjectionMatrix(); },
    dispose() { if (rig) { scene.remove(rig.root); rig.dispose(); rig = null; } floorGeometry.dispose(); floorMaterial.dispose(); markGeometry.dispose(); markMaterial.dispose(); wallGeometry.dispose(); wallMaterial.dispose(); wallTexture?.dispose(); },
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
