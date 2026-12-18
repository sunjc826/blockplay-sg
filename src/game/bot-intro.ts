/**
 * A named bot's introduction, as a script: the shots, where the camera is in
 * each, what the figure is doing, and the words that come up with it. It is
 * data and nothing is recorded: the stage (bot-stage) plays it with the game's
 * own figure, so a better rig, new kit or new lighting shows in every intro
 * the next time one is played.
 *
 * The house script (`botIntroScript`) is cut the way a team cuts a player's
 * card. The bot turns to the camera at the end of its own walk on (a
 * recording, motion-clip); three quick cuts build it up, with its names as big
 * as the frame; then it strikes a pose of its own (keyed by hand,
 * motion-poses) and holds it while the card comes up, with its name on
 * the wall behind it; there is a shot of where it is by day (`BOT_JOBS`); it sits for an interview in the corner of a studio,
 * says its line and has its figures read out; and the last shot is the pose
 * again, close. `BOT_MOVES` says which walk and
 * which pose; `BOT_INTRO_EDITS` changes the script for the ones that need it.
 */
import { BOT_CHARACTERS, isCrudeChat } from './bot-characters';
import { BOT_STYLES } from './bot-looks';
import { BOT_PROFILES } from './bot-profiles';
import { BOT_TALENTS, type BotTalent } from './bot-talent';
import type { CharacterDrive } from './character-rig';

/**
 * Where the camera is, round the figure: degrees off straight ahead of it, metres up and away, and the height it looks
 * at. `truck` slides the camera sideways, metres to its own right, which puts the figure off centre the other way.
 */
export interface IntroCamera { orbit: number; height: number; distance: number; look: number; fov?: number; truck?: number }
/**
 * How a shot is lit. A light's place is degrees round the figure from the camera: 0 lights what the camera sees, 90
 * comes from the camera's right, 180 from behind the figure. Because it is measured from the camera, a shot looks the
 * same wherever on the stage it is taken from.
 */
export interface IntroLight {
  /** The main light: how bright, where from, how high it stands (metres, from five out), and how much of the bot's own colour it takes. */
  key: number; keyFrom: number; keyHigh: number; tint: number;
  /** The light there is everywhere. Low, and the unlit side of the figure is black. */
  fill: number;
  /** The light from behind that draws its edge, in the bot's colour. With `rimTo` it travels over the shot. */
  rim: number; rimFrom: number; rimTo?: number;
  /** How bright the words on the wall are, and the shafts of light behind the figure. */
  wall: number; beams: number;
  /** How the shot arrives: out of black, or on a flash. And whether the main light comes up over the shot from nothing. */
  cut?: 'black' | 'white'; rise?: boolean;
}
/** The lighting at one moment: a shot's light with its travel and its arrival worked out. */
export interface IntroLit { key: number; keyFrom: number; keyHigh: number; tint: number; fill: number; rim: number; rimFrom: number; wall: number; beams: number; exposure: number; flash: number }
/** A stage with the house lights up: what a shot that says nothing gets, and a still for a card. */
export const HOUSE_LIGHT: IntroLight = { key: 3.6, keyFrom: -37, keyHigh: 5, tint: 0, fill: 1.5, rim: 4.2, rimFrom: 145, wall: .5, beams: 0 };

/** Words on the wall behind the figure: one name bigger than the wall, or the name over and over in rows. */
export interface IntroWall { text: string; style: 'huge' | 'rows' }
export interface IntroShot {
  /** Seconds into the intro this shot runs from and to. Shots do not overlap. */
  at: number; until: number;
  /** The camera eases from one to the other over the shot. */
  from: IntroCamera; to: IntroCamera;
  /** What the figure's own formulas do: all of it where there is no clip, and what shows if a clip could not be fetched. */
  drive?: CharacterDrive;
  /** Metres in front of its mark it starts the shot, walking in; and degrees it is turned from the camera's zero. */
  walkFrom?: number; turn?: number;
  /** A clip (motion-library), and the moment in it the shot starts on. It runs on from there and holds on its last moment. */
  motion?: { clip: string; from: number };
  wall?: IntroWall; light?: IntroLight;
  /** The place built on the stage for the shot (bot-sets), by name: the interview's corner of a studio, or where the bot is by day. */
  set?: string;
  /** Nobody is in the shot. */
  absent?: boolean;
}
/**
 * Where on the screen words go, and how they arrive. `fill` is as big as the frame, over everything, for a cut.
 * `place` is where a shot is and what is done there, the way a documentary stamps it in a corner. `lower` is the
 * strap an interview puts a name on, and `sub` what is being said, along the bottom.
 */
export type IntroSlot = 'over' | 'fill' | 'card' | 'place' | 'lower' | 'sub' | 'stats' | 'title';
export interface IntroCaption { at: number; until: number; slot: IntroSlot; text: string; arrive?: 'slam' | 'slide' | 'fade' | 'cut' }
export interface BotIntroScript { name: string; seconds: number; shots: readonly IntroShot[]; captions: readonly IntroCaption[] }

export const talentOf = (name: string): BotTalent | undefined => BOT_TALENTS.find(talent => talent.names.includes(name));
/** The line it greets a lobby with that is fit for a poster. */
export const botQuote = (name: string) => BOT_CHARACTERS[name]?.lines.join.find(line => !line.startsWith('~') && !isCrudeChat(line));

const percent = (share: number) => `${Math.round(share * 100)}%`;
/** Three figures off its talent, said the way a broadcast would. */
export function introStats(talent: BotTalent): string[] {
  const speed = talent.reaction <= 1 ? `${(1 / talent.reaction).toFixed(1)}× quicker on the trigger` : `${talent.reaction.toFixed(1)}× slower on the trigger`;
  const aim = talent.head ? `${percent(talent.head)} of bursts at the head` : talent.aim <= 1 ? `${percent(1 - talent.aim)} tighter aim` : `${percent(talent.aim - 1)} wider aim`;
  const nerve = talent.nerve < 1 ? `${percent(1 - talent.nerve)} harder to rattle` : talent.nerve > 1 ? `${percent(talent.nerve - 1)} easier to rattle` : `Spots a target ${talent.notice.toFixed(1)}× sooner`;
  return [speed, aim, nerve];
}

/** A recorded walk on (src/game/motion) and how long it runs: the intro opens on the end of it. The test holds these to the files. */
export interface IntroWalk { clip: string; seconds: number }
/**
 * How each of them comes on, and the pose it strikes. Naga has no walk: nobody sees Naga arrive. Helang has no pose:
 * it does not take its eye off the scope for a camera. Everybody sits for the interview, and how they sit says how
 * much they wanted to: talking with their hands, sat forward to get it over with, or arms folded.
 */
export const BOT_MOVES: Readonly<Record<string, { walk?: IntroWalk; pose?: string; sit: 'sit-talk' | 'sit-forward' | 'sit-closed' }>> = {
  Badang: { walk: { clip: 'walk-macho', seconds: 4.6 }, pose: 'pose-flex', sit: 'sit-forward' },
  Mahaguru: { walk: { clip: 'walk-plain', seconds: 4.3 }, pose: 'pose-thinking', sit: 'sit-talk' },
  Rajawali: { walk: { clip: 'walk-plain', seconds: 4.3 }, pose: 'pose-heart', sit: 'sit-talk' },
  Singa: { walk: { clip: 'walk-lavish', seconds: 4.2 }, pose: 'pose-crowd', sit: 'sit-talk' },
  Garuda: { walk: { clip: 'walk-cool', seconds: 4.6 }, pose: 'pose-folded', sit: 'sit-closed' },
  Naga: { pose: 'pose-hush', sit: 'sit-closed' },
  Harimau: { walk: { clip: 'walk-too-cool', seconds: 4.6 }, pose: 'pose-knuckles', sit: 'sit-forward' },
  Buaya: { walk: { clip: 'walk-sway', seconds: 4.6 }, pose: 'pose-guns', sit: 'sit-talk' },
  Kancil: { walk: { clip: 'walk-quick', seconds: 3.8 }, pose: 'pose-salute', sit: 'sit-talk' },
  Helang: { walk: { clip: 'walk-wary', seconds: 6.2 }, sit: 'sit-closed' },
  Sotong: { walk: { clip: 'walk-clumsy', seconds: 6 }, pose: 'pose-puzzled', sit: 'sit-talk' },
  Blur: { walk: { clip: 'walk-glum', seconds: 4.8 }, pose: 'pose-whatever', sit: 'sit-forward' },
};
/**
 * Where each of them is by day (bot-profiles has what pays the bills), as one shot between the card and the
 * interview: the set (bot-sets), what the figure is doing in it, which way it is turned, and where the camera is.
 * `dark` is a place lit by its own lamps and screens. Naga's stall has nobody in it.
 */
export interface IntroJob { set: string; clip?: string; from?: number; turn?: number; dark?: boolean; absent?: boolean; camera: readonly [IntroCamera, IntroCamera] }
const wide = (orbit: number, to = orbit * .8, distance = 5.4, look = 1.15, height = 1.45, truck = 0): readonly [IntroCamera, IntroCamera] =>
  [{ orbit, height, distance, look, fov: 32, truck }, { orbit: to, height, distance: distance - .4, look, fov: 32, truck }];
export const BOT_JOBS: Readonly<Record<string, IntroJob>> = {
  Badang: { set: 'movers', clip: 'job-carry', turn: -12, camera: wide(-22) },
  Mahaguru: { set: 'classroom', clip: 'job-teach', camera: wide(-10, -4, 5.6, 1.3, 1.5, -.5) },
  Rajawali: { set: 'court', clip: 'job-coach', turn: 10, camera: wide(16, 10, 4.9, 1.2) },
  Singa: { set: 'stream', clip: 'sit-talk', dark: true, camera: wide(14, 8, 4.6, 1.2, 1.3) },
  Garuda: { set: 'ward', clip: 'pose-folded', from: 3, turn: -58, camera: wide(-16, -8, 5, 1.25) },
  Naga: { set: 'stall', absent: true, dark: true, camera: wide(-12, 4, 5, 1.35, 1.5) },
  Harimau: { set: 'busstop', clip: 'pose-guns', from: 3, turn: -6, camera: wide(-12, -6, 5.2, 1.25, 1.4, -.5) },
  Buaya: { set: 'wedding', clip: 'job-emcee', dark: true, camera: wide(18, 10, 5.2, 1.25) },
  Kancil: { set: 'voiddeck', clip: 'job-phone', turn: 20, dark: true, camera: wide(-16, -8, 5.4, 1.2, 1.35) },
  Helang: { set: 'tower', clip: 'sit-closed', turn: -50, dark: true, camera: wide(-30, -22, 4.8, 1.15, 1.35) },
  Sotong: { set: 'office', clip: 'pose-puzzled', from: 3, turn: -24, camera: wide(-18, -10, 5, 1.2, 1.4) },
  Blur: { set: 'bedroom', clip: 'sit-forward', turn: -55, camera: wide(-28, -20, 4.8, 1.15, 1.35) },
};

/** The clips an intro plays, to fetch before it starts. */
export const introClips = (script: BotIntroScript) => [...new Set(script.shots.flatMap(shot => shot.motion ? [shot.motion.clip] : []))];

/**
 * When each part ends, in seconds: the turn to the camera, the three cuts of the build, the held pose with the card,
 * where it is by day, the interview wide and then tight, and the close-up. The same for everybody, so a lineup of intros keeps one beat.
 */
export const INTRO_BEATS = { on: 1.7, face: 2, side: 2.3, strike: 2.8, card: 5.6, job: 7.8, talk: 10, tight: 11.7, end: 14 } as const;
export type IntroBeats = typeof INTRO_BEATS;

/**
 * The light of each part, which does as much of the cutting as the camera does. It comes on as a shape against its
 * own name and the light finds it as it turns; its face is lit from one side in its own colour and nothing else; the
 * shoulder is an edge of light; the pose is struck over a light on the floor; and the card is properly lit, on a
 * flash, with the light behind it travelling. The interview has a studio's two lamps, and the close-up the stage's again.
 */
export const INTRO_LIGHTS = {
  on: { key: 2.8, keyFrom: -35, keyHigh: 4, tint: .15, fill: .1, rim: 6.5, rimFrom: 165, wall: 1, beams: .5, cut: 'black', rise: true },
  face: { key: 6, keyFrom: 78, keyHigh: 1.9, tint: 1, fill: .02, rim: 0, rimFrom: 180, wall: 0, beams: 0, cut: 'white' },
  side: { key: .3, keyFrom: -20, keyHigh: 3, tint: 0, fill: .08, rim: 8, rimFrom: 150, wall: 1, beams: .3, cut: 'black' },
  strike: { key: 3.6, keyFrom: 12, keyHigh: .25, tint: .55, fill: .08, rim: 5.5, rimFrom: 200, wall: .85, beams: .8, cut: 'black' },
  card: { key: 4, keyFrom: -48, keyHigh: 4, tint: .1, fill: .5, rim: 5, rimFrom: 135, rimTo: 220, wall: .55, beams: 1, cut: 'white' },
  // By day it is daylight, flat and from above; a place lit by its own lamps is left nearly to them.
  day: { key: 3.4, keyFrom: -40, keyHigh: 5, tint: 0, fill: 1.1, rim: 1.2, rimFrom: 150, wall: 0, beams: 0, cut: 'black' },
  night: { key: 1.6, keyFrom: 30, keyHigh: 3, tint: .2, fill: .32, rim: 3, rimFrom: 160, wall: 0, beams: 0, cut: 'black' },
  // The interview is lit the way one is: a big soft light beside the camera and a lamp behind for the hair, the same two from both angles.
  talk: { key: 3.4, keyFrom: -42, keyHigh: 2.7, tint: 0, fill: .42, rim: 3.4, rimFrom: -150, wall: 0, beams: 0, cut: 'black' },
  tight: { key: 3.4, keyFrom: 12, keyHigh: 2.7, tint: 0, fill: .42, rim: 3.4, rimFrom: -96, wall: 0, beams: 0, cut: 'black' },
  close: { key: 3.2, keyFrom: -32, keyHigh: 2.6, tint: .2, fill: .28, rim: 6.5, rimFrom: 172, wall: .7, beams: .6, cut: 'black' },
} as const satisfies Record<string, IntroLight>;

/** The house script. */
export function botIntroScript(name: string): BotIntroScript | undefined {
  const profile = BOT_PROFILES[name], style = BOT_STYLES[name], talent = talentOf(name);
  if (!profile || !style || !talent) return undefined;
  const quote = botQuote(name), edit = BOT_INTRO_EDITS[name], moves = BOT_MOVES[name], B = INTRO_BEATS;
  const job = BOT_JOBS[name];
  if (!moves || !job) return undefined;
  // What its own formulas hold where it has no keyed pose (and under one that has not arrived): its old gesture and stance.
  const stance: CharacterDrive = { gesture: style.gesture, ...style.stance }, still: CharacterDrive = { aim: .3 };
  // The pose is struck in the last cut of the build, and the shots after are further into holding it.
  const pose = (at: number) => moves.pose ? { clip: moves.pose, from: at - B.side } : undefined;
  const huge: IntroWall = { text: name, style: 'huge' }, rows: IntroWall = { text: name, style: 'rows' };
  const L = INTRO_LIGHTS;
  const shots: IntroShot[] = [
    // It is already nearly on its mark: the last steps of its walk, and the turn to the camera.
    moves.walk
      ? { at: 0, until: B.on, from: { orbit: -26, height: .45, distance: 4.3, look: 1.05 }, to: { orbit: -14, height: .7, distance: 3.6, look: 1.1 }, drive: still, motion: { clip: moves.walk.clip, from: moves.walk.seconds - B.on }, wall: huge, light: L.on }
      : { at: 0, until: B.on, from: { orbit: -14, height: .35, distance: 4.4, look: 1 }, to: { orbit: -6, height: .5, distance: 2.9, look: 1.1 }, drive: { velocity: { x: 0, z: -1.5 }, aim: .15 }, walkFrom: 2.4, wall: huge, light: L.on },
    // The build: its face, its shoulder from the side, and the pose being struck from low down.
    { at: B.on, until: B.face, from: { orbit: 8, height: 1.68, distance: 1.25, look: 1.66, fov: 22 }, to: { orbit: 5, height: 1.68, distance: 1.12, look: 1.66, fov: 22 }, drive: still, light: L.face },
    { at: B.face, until: B.side, from: { orbit: 74, height: 1.5, distance: 1.9, look: 1.42, fov: 26 }, to: { orbit: 66, height: 1.5, distance: 1.75, look: 1.42, fov: 26 }, drive: still, wall: rows, light: L.side },
    { at: B.side, until: B.strike, from: { orbit: 16, height: .55, distance: 2.9, look: 1.22 }, to: { orbit: 12, height: .6, distance: 2.6, look: 1.25 }, drive: stance, turn: style.turn / 2, motion: pose(B.side), wall: huge, light: L.strike },
    // Held, from the chest up and off to one side, with the card beside it.
    { at: B.strike, until: B.card, from: { orbit: -6, height: 1.42, distance: 3, look: 1.3, fov: 30, truck: -.55 }, to: { orbit: -2, height: 1.4, distance: 2.5, look: 1.3, fov: 30, truck: -.5 }, drive: stance, turn: style.turn / 2, motion: pose(B.strike), wall: huge, light: L.card },
    // By day: at work, or outside where it lives.
    { at: B.card, until: B.job, from: job.camera[0], to: job.camera[1], drive: {}, turn: job.turn, motion: job.clip ? { clip: job.clip, from: job.from ?? 0 } : undefined, set: job.set, absent: job.absent, light: job.dark ? L.night : L.day },
    // The interview: sat on a stool in the corner of a studio, wide enough to see the lights, then in close from the other side.
    { at: B.job, until: B.talk, from: { orbit: -30, height: 1.25, distance: 5, look: 1.12, fov: 30, truck: .3 }, to: { orbit: -27, height: 1.25, distance: 4.7, look: 1.12, fov: 30, truck: .28 }, drive: { seated: true }, motion: { clip: moves.sit, from: 0 }, set: 'interview', light: L.talk },
    { at: B.talk, until: B.tight, from: { orbit: 24, height: 1.42, distance: 2.6, look: 1.36, fov: 24, truck: -.22 }, to: { orbit: 20, height: 1.42, distance: 2.4, look: 1.36, fov: 24, truck: -.2 }, drive: { seated: true }, motion: { clip: moves.sit, from: B.talk - B.job }, set: 'interview', light: L.tight },
    // And back on the stage in its pose, for the last word.
    { at: B.tight, until: B.end, from: { orbit: 16, height: 1.6, distance: 1.9, look: 1.52, fov: 26 }, to: { orbit: 9, height: 1.58, distance: 1.6, look: 1.52, fov: 26 }, drive: { ...stance, gesture: style.gesture === 'wave' || style.gesture === 'point' ? 'idle' : style.gesture, crouch: 0 }, turn: style.turn / 3, motion: pose(B.tight), wall: huge, light: L.close },
  ];
  const captions: IntroCaption[] = [
    { at: .15, until: 1.5, slot: 'over', text: 'Blockplay Pro League presents', arrive: 'fade' },
    { at: B.on, until: B.face, slot: 'fill', text: profile.realName.replace(/[“”"]/g, ''), arrive: 'cut' },
    { at: B.strike + .1, until: B.card - .1, slot: 'card', text: `${name}\n${profile.realName} · ${profile.from}\n${profile.role} · ${profile.team}`, arrive: 'slide' },
    // The strap and what it says, as an interview is captioned; then what it can do.
    { at: B.card + .25, until: B.job - .1, slot: 'place', text: `${profile.from}\n${profile.dayJob}`, arrive: 'fade' },
    { at: B.job + .25, until: B.talk - .1, slot: 'lower', text: `${name}\n${profile.role} · ${profile.team}`, arrive: 'slide' },
    { at: B.job + .5, until: B.talk - .1, slot: 'sub', text: `“${quote?.replace('{you}', 'you') ?? style.tagline}”`, arrive: 'fade' },
    { at: B.talk + .15, until: B.tight - .1, slot: 'stats', text: introStats(talent).join('\n'), arrive: 'slide' },
    { at: B.tight + .1, until: B.end, slot: 'title', text: `${name}\n${talent.title} · ${talent.rating}\n${style.tagline}`, arrive: 'slam' },
  ];
  return { name, seconds: B.end, shots: edit?.shots?.(shots) ?? shots, captions: edit?.captions?.(captions, B) ?? captions };
}

/** Changes to the house script for the ones it does not suit. */
export const BOT_INTRO_EDITS: Readonly<Record<string, { shots?(shots: IntroShot[]): IntroShot[]; captions?(captions: IntroCaption[], beats: IntroBeats): IntroCaption[] }>> = {
  // Nobody sees Naga walk on: the stage is empty, and then it is not.
  Naga: {
    shots: shots => [{ ...shots[0], walkFrom: 0, drive: { crouch: .55, aim: .6 }, from: { orbit: 150, height: 1.3, distance: 3.6, look: 1 }, to: { orbit: 176, height: 1.2, distance: 2.4, look: 1 } }, ...shots.slice(1)],
    captions: captions => captions.map(caption => caption.slot === 'fill' ? { ...caption, text: 'Name not known' } : caption.slot === 'card' ? { ...caption, text: 'Naga\nName not known · Yishun, people think\n' + caption.text.split('\n')[2] } : caption.slot === 'sub' ? { ...caption, text: '“…”' } : caption),
  },
  Sotong: {
    captions: (captions, beats) => [...captions, { at: beats.strike + 1.2, until: beats.card - .1, slot: 'over', text: 'Longest life in a ranked match: 4 min 10 s', arrive: 'fade' }],
  },
  // Singa presents himself.
  Singa: {
    captions: captions => [...captions.map(caption => caption.slot === 'over' && caption.at < 1 ? { ...caption, text: 'Lion City Limelight, in association with himself, presents' } : caption)],
  },
  Blur: {
    captions: (captions, beats) => [...captions, { at: beats.strike + 1.2, until: beats.card - .1, slot: 'over', text: '214 teammates reported · 0 actions taken', arrive: 'fade' }],
  },
};

const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Everything the stage needs to draw the intro at one moment. */
export function introFrame(script: BotIntroScript, time: number) {
  const t = Math.max(0, Math.min(script.seconds, time));
  // The last moment belongs to the last shot.
  const shot = script.shots.find(candidate => t < candidate.until) ?? script.shots[script.shots.length - 1];
  const linear = Math.max(0, Math.min(1, (t - shot.at) / Math.max(.001, shot.until - shot.at)));
  // A cut of a third of a second has no time to ease: it drifts.
  const k = shot.until - shot.at < .6 ? linear : ease(linear);
  const camera: IntroCamera = { orbit: mix(shot.from.orbit, shot.to.orbit, k), height: mix(shot.from.height, shot.to.height, k), distance: mix(shot.from.distance, shot.to.distance, k), look: mix(shot.from.look, shot.to.look, k), fov: mix(shot.from.fov ?? 34, shot.to.fov ?? 34, k), truck: mix(shot.from.truck ?? 0, shot.to.truck ?? 0, k) };
  // A walk covers its ground evenly and stops on the mark a little before the cut.
  const walked = Math.min(1, linear / .85), forward = (shot.walkFrom ?? 0) * (1 - walked);
  const drive: CharacterDrive = shot.walkFrom && walked < 1 ? shot.drive ?? {} : { ...shot.drive, velocity: undefined };
  const light = shot.light ?? HOUSE_LIGHT, into = t - shot.at;
  const lit: IntroLit = {
    key: light.key * (light.rise ? ease(linear) : 1), keyFrom: light.keyFrom, keyHigh: light.keyHigh, tint: light.tint, fill: light.fill,
    rim: light.rim, rimFrom: mix(light.rimFrom, light.rimTo ?? light.rimFrom, linear), wall: light.wall, beams: light.beams,
    // Out of black in a sixth of a second; a flash is gone in a quarter.
    exposure: light.cut === 'black' ? ease(Math.min(1, into / (shot.at ? .16 : .5))) : 1, flash: light.cut === 'white' ? Math.max(0, 1 - into / .24) ** 2 : 0,
  };
  return {
    shot: script.shots.indexOf(shot), camera, drive, forward, turn: shot.turn ?? 0, wall: shot.wall, light: lit, set: shot.set, absent: !!shot.absent,
    motion: shot.motion ? { clip: shot.motion.clip, time: shot.motion.from + t - shot.at } : undefined,
    captions: script.captions.filter(caption => t >= caption.at && t < caption.until),
  };
}
