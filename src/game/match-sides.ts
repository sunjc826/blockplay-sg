import type { ArenaSnapshot } from './arena-rules';

/** The two sides' scores in whichever team match this is, or nothing where everybody is out for themselves. */
export const sidesOf = (snapshot: Pick<ArenaSnapshot, 'hardpoint' | 'teamDeathmatch' | 'stockTake'>) => snapshot.hardpoint ?? snapshot.teamDeathmatch ?? snapshot.stockTake;
/** Whether this is a match with an arena of its own, and not the open world or a whole district's free-for-all. */
export const arenaMatchIn = (snapshot: Pick<ArenaSnapshot, 'hardpoint' | 'teamDeathmatch' | 'stockTake' | 'freeForAll'>) => !!(sidesOf(snapshot) ?? snapshot.freeForAll);
