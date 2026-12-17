/**
 * A named bot's introduction, as a script: the shots, where the camera is in
 * each, what the figure is doing, and the words that come up over it. It is
 * data and nothing is recorded: the stage (bot-stage) plays it with the game's
 * own figure, so a better rig, new kit or new lighting shows in every intro
 * the next time one is played. A bot gets the house script made from its own
 * card (`botIntroScript`); `BOT_INTRO_EDITS` changes it for the ones that
 * need their own.
 */
import { BOT_CHARACTERS, isCrudeChat } from './bot-characters';
import { BOT_STYLES } from './bot-looks';
import { BOT_PROFILES } from './bot-profiles';
import { BOT_TALENTS, type BotTalent } from './bot-talent';
import type { CharacterDrive } from './character-rig';

/** Where the camera is, round the figure: degrees off straight ahead of it, metres up and away, and the height it looks at. */
export interface IntroCamera { orbit: number; height: number; distance: number; look: number; fov?: number }
export interface IntroShot {
  /** Seconds into the intro this shot runs from and to. Shots do not overlap. */
  at: number; until: number;
  /** The camera eases from one to the other over the shot. */
  from: IntroCamera; to: IntroCamera;
  /** What the figure does: handed to the rig as it is. */
  drive?: CharacterDrive;
  /** Metres in front of its mark it starts the shot, walking in; and degrees it is turned from the camera's zero. */
  walkFrom?: number; turn?: number;
}
/** Where on the screen words go, and how they arrive. */
export type IntroSlot = 'over' | 'name' | 'left' | 'right' | 'line' | 'stats' | 'title';
export interface IntroCaption { at: number; until: number; slot: IntroSlot; text: string; arrive?: 'slam' | 'slide' | 'fade' }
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

/** The house script: walk on, a turn round the player, the signature pose, the close-up. */
export function botIntroScript(name: string): BotIntroScript | undefined {
  const profile = BOT_PROFILES[name], style = BOT_STYLES[name], talent = talentOf(name);
  if (!profile || !style || !talent) return undefined;
  const quote = botQuote(name), edit = BOT_INTRO_EDITS[name];
  const shots: IntroShot[] = [
    { at: 0, until: 2.3, from: { orbit: -14, height: .35, distance: 4.4, look: 1 }, to: { orbit: -6, height: .5, distance: 2.9, look: 1.1 }, drive: { velocity: { x: 0, z: -1.5 }, aim: .15 }, walkFrom: 3.4 },
    { at: 2.3, until: 5.1, from: { orbit: -48, height: 1.25, distance: 3.5, look: 1 }, to: { orbit: 46, height: 1.4, distance: 3.3, look: 1 }, drive: { aim: .3 } },
    { at: 5.1, until: 7.8, from: { orbit: 0, height: 1.2, distance: 4.1, look: .96 }, to: { orbit: 0, height: 1.2, distance: 3.3, look: .98 }, drive: { gesture: style.gesture, ...style.stance }, turn: style.turn },
    { at: 7.8, until: 10.5, from: { orbit: 16, height: 1.58, distance: 1.9, look: 1.5, fov: 26 }, to: { orbit: 9, height: 1.56, distance: 1.6, look: 1.5, fov: 26 }, drive: { gesture: style.gesture === 'wave' || style.gesture === 'point' ? 'idle' : style.gesture, ...style.stance, crouch: 0 }, turn: style.turn / 3 },
  ];
  const captions: IntroCaption[] = [
    { at: .2, until: 2.2, slot: 'over', text: 'Blockplay Pro League presents', arrive: 'fade' },
    { at: 1.1, until: 5, slot: 'name', text: name, arrive: 'slam' },
    { at: 2.5, until: 5, slot: 'left', text: `${profile.realName}\n${profile.from}`, arrive: 'slide' },
    { at: 3.1, until: 5, slot: 'right', text: `${profile.role}\n${profile.team}`, arrive: 'slide' },
    { at: 5.3, until: 7.7, slot: 'line', text: `“${quote?.replace('{you}', 'you') ?? style.tagline}”`, arrive: 'fade' },
    { at: 5.9, until: 7.7, slot: 'stats', text: introStats(talent).join('\n'), arrive: 'slide' },
    { at: 7.9, until: 10.5, slot: 'title', text: `${name}\n${talent.title} · ${talent.rating}\n${style.tagline}`, arrive: 'slam' },
  ];
  return { name, seconds: 10.5, shots: edit?.shots?.(shots) ?? shots, captions: edit?.captions?.(captions) ?? captions };
}

/** Changes to the house script for the ones it does not suit. */
export const BOT_INTRO_EDITS: Readonly<Record<string, { shots?(shots: IntroShot[]): IntroShot[]; captions?(captions: IntroCaption[]): IntroCaption[] }>> = {
  // Nobody sees Naga walk on: the stage is empty, and then it is not.
  Naga: {
    shots: shots => [{ ...shots[0], walkFrom: 0, drive: { crouch: .55, aim: .6 }, from: { orbit: 150, height: 1.3, distance: 3.6, look: 1 }, to: { orbit: 176, height: 1.2, distance: 2.4, look: 1 } }, ...shots.slice(1)],
    captions: captions => captions.map(caption => caption.slot === 'left' ? { ...caption, text: 'Name not known\nYishun, people think' } : caption.slot === 'line' ? { ...caption, text: '“…”' } : caption),
  },
  // Sotong reads the controls first.
  Sotong: {
    shots: shots => [{ ...shots[0], walkFrom: 1.2, drive: { velocity: { x: 0, z: -.5 }, gesture: 'wipe' } }, ...shots.slice(1)],
    captions: captions => [...captions, { at: 3.6, until: 5, slot: 'over', text: 'Longest life in a ranked match: 4 min 10 s', arrive: 'fade' }],
  },
  // Singa's intro is longer than everybody else's. He insisted.
  Singa: {
    captions: captions => [...captions.map(caption => caption.slot === 'over' && caption.at < 1 ? { ...caption, text: 'Lion City Limelight, in association with himself, presents' } : caption)],
  },
  Blur: {
    captions: captions => [...captions, { at: 3.6, until: 5, slot: 'over', text: '214 teammates reported · 0 actions taken', arrive: 'fade' }],
  },
};

const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Everything the stage needs to draw the intro at one moment. */
export function introFrame(script: BotIntroScript, time: number) {
  const t = Math.max(0, Math.min(script.seconds, time));
  // The last moment belongs to the last shot.
  const shot = script.shots.find(candidate => t < candidate.until) ?? script.shots[script.shots.length - 1];
  const linear = Math.max(0, Math.min(1, (t - shot.at) / Math.max(.001, shot.until - shot.at))), k = ease(linear);
  const camera: IntroCamera = { orbit: mix(shot.from.orbit, shot.to.orbit, k), height: mix(shot.from.height, shot.to.height, k), distance: mix(shot.from.distance, shot.to.distance, k), look: mix(shot.from.look, shot.to.look, k), fov: mix(shot.from.fov ?? 34, shot.to.fov ?? 34, k) };
  // A walk covers its ground evenly and stops on the mark a little before the cut.
  const walked = Math.min(1, linear / .85), forward = (shot.walkFrom ?? 0) * (1 - walked);
  const drive: CharacterDrive = shot.walkFrom && walked < 1 ? shot.drive ?? {} : { ...shot.drive, velocity: undefined };
  return { shot: script.shots.indexOf(shot), camera, drive, forward, turn: shot.turn ?? 0, captions: script.captions.filter(caption => t >= caption.at && t < caption.until) };
}
