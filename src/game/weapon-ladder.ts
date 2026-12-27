import type { ArmamentChoice } from './arena-roles';

/**
 * The weapon ladder: everybody for themselves, everybody starting on a pistol, and two kills with each gun before the
 * next one. The last step is the knife, and one kill with it wins. Being killed with a knife costs a step.
 *
 * A step is a class of gun and not one gun: each player climbs with the versions they own, and the plain one of every
 * class is free. That a bought gun is better is the point of it (the owner, 2026-12-27), so nothing here evens it out.
 */
export interface LadderStep { id: string; name: string; /** The gun families that count as this step, the usual one first. */ families: readonly number[]; kills: number; knife?: true }
export const LADDER_STEPS: readonly LadderStep[] = [
  { id: 'pistol', name: 'P30', families: [2], kills: 2 },
  { id: 'smg', name: 'MP5', families: [19], kills: 2 },
  { id: 'rifle', name: 'Rifle', families: [0, 18], kills: 2 },
  { id: 'saw', name: 'Ultimax', families: [1], kills: 2 },
  { id: 'gpmg', name: 'FN MAG', families: [3], kills: 2 },
  { id: 'fifty', name: '.50', families: [4], kills: 2 },
  { id: 'knife', name: 'Knife', families: [2], kills: 1, knife: true },
];
export const LADDER_RULES = {
  /** Seconds. A large arena's match is as long: more people to shoot makes up for the longer walk. */
  duration: 600,
  /** Kills from the bottom to the top for somebody who is never knifed. */
  total: LADDER_STEPS.reduce((sum, step) => sum + step.kills, 0),
} as const;
/** Where somebody is: the step, and the kills made on it so far. */
export interface LadderPlace { step: number; kills: number }
export const LADDER_START: Readonly<LadderPlace> = Object.freeze({ step: 0, kills: 0 });
export const ladderStep = (place: LadderPlace | undefined): LadderStep => LADDER_STEPS[place?.step ?? 0];
/** Kills' worth of climbing done, which is what the board is ordered by. The winner has all of them. */
export const ladderClimbed = (place: LadderPlace | undefined) => !place ? 0
  : LADDER_STEPS.slice(0, place.step).reduce((sum, step) => sum + step.kills, 0) + place.kills;

/** One more kill. The knife's step is only ever finished with the knife; every other counts whatever did it, a knife included. */
export function ladderKill(place: LadderPlace, knifed: boolean): { place: LadderPlace; climbed: boolean; won: boolean } {
  const step = ladderStep(place);
  if (step.knife && !knifed) return { place, climbed: false, won: false };
  const kills = place.kills + 1;
  if (kills < step.kills) return { place: { step: place.step, kills }, climbed: false, won: false };
  if (place.step === LADDER_STEPS.length - 1) return { place: { step: place.step, kills: step.kills }, climbed: false, won: true };
  return { place: { step: place.step + 1, kills: 0 }, climbed: true, won: false };
}
/** Knifed: down to the start of the step before. Nobody goes below the first. */
export const ladderKnifed = (place: LadderPlace): LadderPlace => ({ step: Math.max(0, place.step - 1), kills: 0 });

/** The gun a step is climbed with: of a step with two, the one among `carried`, which is what the player set out with. */
export const ladderFamily = (step: LadderStep, carried: readonly number[]) => step.families.find(family => family !== step.families[0] && carried.includes(family)) ?? step.families[0];

/**
 * What the bots climb with: the exchange's own versions, drawn by rank as in the other War games, so a sergeant's is
 * better more often than a recruit's. The rarer tiers stay the players' own. Every .50 here is one that can be fired
 * standing: a bot does not know to lie down for the plain one.
 */
export const LADDER_BOT_GUNS: Readonly<Record<string, readonly ArmamentChoice[]>> = {
  pistol: [{ variant: 'p30-issued', weight: 5 }, { variant: 'p30-kopi', weight: 2 }, { variant: 'p30-sotong', weight: 2 }, { variant: 'p30-marksman', weight: 1 }],
  smg: [{ variant: 'mp5-post', weight: 5 }, { variant: 'mp5-ic', weight: 3 }, { variant: 'mp5-roadblock', weight: 1 }],
  rifle: [{ variant: 'sar-issued', weight: 5 }, { variant: 'sar-ranger', weight: 3 }, { variant: 'm16-service', weight: 2 }, { variant: 'sar-vanguard', weight: 1 }],
  saw: [{ variant: 'ult-issued', weight: 5 }, { variant: 'ult-patrol', weight: 2.5 }, { variant: 'ult-jalan', weight: 1.5 }, { variant: 'ult-centurion', weight: 1 }],
  gpmg: [{ variant: 'mag-issued', weight: 5 }, { variant: 'mag-chope', weight: 2 }, { variant: 'mag-tumpang', weight: 2 }, { variant: 'mag-jaga', weight: 1 }],
  fifty: [{ variant: 'cis50-tuas', weight: 3 }, { variant: 'cis50-merlion', weight: 1 }],
  knife: [{ variant: 'p30-issued', weight: 1 }],
};

export function validLadderPlace(value: unknown): value is LadderPlace {
  if (!value || typeof value !== 'object') return false;
  const { step, kills } = value as Record<string, unknown>;
  return Number.isInteger(step) && (step as number) >= 0 && (step as number) < LADDER_STEPS.length && Number.isInteger(kills) && (kills as number) >= 0
    && (kills as number) <= LADDER_STEPS[step as number].kills;
}
/** A step's gun in the middle of a sentence: the MP5, the rifle. */
export const ladderGun = (step: LadderStep) => `the ${step.id === 'rifle' || step.knife ? step.name.toLowerCase() : step.name}`;
