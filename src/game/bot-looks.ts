/**
 * What each named bot looks like, and the pose it is known for. A named bot
 * keeps its side's uniform, camouflage and patches, so it reads as friend or
 * enemy like anybody else; what is its own is the person in the uniform: the
 * face, the hair, what is on the head, the build, and one or two things it
 * carries. The match (arena-runtime) and the showcase (bot-stage) both dress
 * it through `namedBotLook`, so the figure on its card is the one you meet.
 */
import type { CharacterDrive, CharacterGesture, CharacterLook } from './character-rig';
import { namedFigure } from './character-models';
import { kiteFigure, kiteOperator } from './kite-operators';

export interface BotStyle {
  /** Laid over the look its role, rank and side give it. */
  look: Partial<CharacterLook>;
  /** The pose on its name card: a gesture, and how it stands while making it. */
  gesture: CharacterGesture; stance?: Pick<CharacterDrive, 'crouch' | 'aim' | 'pitch'>;
  /** Degrees it is turned from facing the camera, for the card. */
  turn: number;
  /** One line under the name on a card. */
  tagline: string;
  /** The colour of its stage. */
  stage: string;
}

export const BOT_STYLES: Readonly<Record<string, BotStyle>> = {
  Badang: { look: { skin: '#8a5a3c', hairStyle: 'bald', headwear: 'none', build: 1.18, sleeves: 'short', towel: '#e8e2d0', eyewear: undefined, backpack: undefined },
    gesture: 'wave', turn: 12, tagline: 'Through the front. Always the front.', stage: '#c9a03c' },
  Mahaguru: { look: { skin: '#e0b48c', hair: '#8c8c88', hairStyle: 'short', headwear: 'none', build: 1.02, lanyard: '#b3261e', eyewear: '#2a2a2e', backpack: undefined },
    gesture: 'point', turn: -18, tagline: 'See me after class.', stage: '#7a2a24' },
  Rajawali: { look: { skin: '#c68e62', headwear: 'headscarf', headwearColor: '#5b7fa6', build: 1.04, lanyard: '#f2d14b', eyewear: undefined, backpack: undefined },
    gesture: 'clasp', turn: 8, tagline: 'gg wp, everybody.', stage: '#4d7396' },
  Singa: { look: { skin: '#e6bc96', hair: '#d8b44a', hairStyle: 'long', headwear: 'none', eyewear: '#c8a02a', gloves: '#f4f0e4', build: .98, backpack: undefined },
    gesture: 'wave', turn: 24, tagline: 'The crowd came for me.', stage: '#b0367a' },
  Garuda: { look: { skin: '#a8754e', hair: '#1c1a18', hairStyle: 'short', headwear: 'cap', headwearColor: '#e9ece8', gloves: '#9ec4d8', build: .97, eyewear: undefined, backpack: undefined },
    gesture: 'behind', turn: -10, tagline: 'From above, as usual.', stage: '#2f6f6a' },
  Naga: { look: { skin: '#b98a64', headwear: 'boonie', headwearColor: '#1b1d1c', eyewear: '#0c0c0d', gloves: '#141514', build: .95, backpack: undefined },
    gesture: 'idle', stance: { crouch: .55, aim: .6 }, turn: 38, tagline: '…', stage: '#3a2030' },
  Harimau: { look: { skin: '#e2b78f', hair: '#15130f', hairStyle: 'short', headwear: 'cap', headwearColor: '#d9772a', eyewear: '#101012', build: 1.06, backpack: undefined },
    gesture: 'point', turn: 6, tagline: 'Never lost. Only been failed.', stage: '#c4601c' },
  Buaya: { look: { skin: '#b9825a', hair: '#201a14', hairStyle: 'long', headwear: 'none', sleeves: 'short', build: 1, eyewear: undefined, backpack: undefined },
    gesture: 'offer', turn: -22, tagline: 'Hello. You come here often?', stage: '#2e7d4f' },
  Kancil: { look: { skin: '#c99a70', headwear: 'headscarf', headwearColor: '#d94f6a', build: .92, backpack: '#3fae6b', eyewear: undefined },
    gesture: 'talk', stance: { crouch: .25 }, turn: 30, tagline: 'There is always a faster way.', stage: '#c2475f' },
  Helang: { look: { skin: '#7d5236', hair: '#2a2622', headwear: 'boonie', build: .95, eyewear: undefined, backpack: undefined },
    gesture: 'idle', stance: { aim: 1, pitch: .08 }, turn: 62, tagline: 'One round.', stage: '#56606a' },
  Sotong: { look: { skin: '#eac4a0', hair: '#2b2620', hairStyle: 'short', headwear: 'helmet', build: 1.1, lanyard: '#2d6cdf', eyewear: undefined, backpack: '#6f7a86' },
    gesture: 'wipe', turn: -6, tagline: 'Which button is shoot?', stage: '#6f8f9c' },
  Blur: { look: { skin: '#dcae86', hair: '#3a2c1e', hairStyle: 'short', headwear: 'cap', headwearColor: '#7a3ad6', build: .92, sleeves: 'short', shorts: true, eyewear: undefined, backpack: undefined },
    gesture: 'talk', turn: 14, tagline: 'Team diff.', stage: '#6a3ab0' },
};

/** The look and the pose of anybody with a name of its own: a named bot, or one of Black Kite's operators. */
export const styleOf = (name: string | undefined): BotStyle | undefined => name ? BOT_STYLES[name] ?? kiteOperator(name)?.style : undefined;

/** A named bot's or an operator's own look over the one its role, rank and side give it; anybody else's look unchanged. */
export function namedBotLook(name: string | undefined, base: CharacterLook): CharacterLook {
  const style = styleOf(name);
  if (!style) return base;
  const model = BOT_STYLES[name!] ? namedFigure(name!) : kiteFigure(name!);
  // A named bot's own model, once it has one; until then the soldier model its side gives it.
  const look = { ...base, ...style.look, figure: model ?? base.figure, figureSkin: !!model };
  // Camouflage printed on a hat only fits the hat it was cut for.
  if (style.look.headwear && base.camo) look.camo = { ...base.camo, headwear: style.look.headwear === 'boonie' && !style.look.headwearColor };
  return look;
}
