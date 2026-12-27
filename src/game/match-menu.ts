import { ARENA_DURATION, ARENA_KILL_LIMIT } from './arena-rules';
import { DEFAULT_FFA_AREA, matchRules, matchStory, STORY_NAMES, tdmArea, validArenaMatch, type ArenaMatch, type MatchStory } from './arena-match';
import { HARDPOINT_RULES } from './hardpoint';
import { stockRules } from './stock-take';
import { LADDER_RULES, LADDER_STEPS } from './weapon-ladder';
export const MATCH_MODES: readonly {mode:ArenaMatch['mode'];name:string;description:string;format:string}[] = [
  {mode:'team-deathmatch',name:'Team Deathmatch',description:'Work together. Each enemy elimination earns your team a point.',format:'4 vs 4 · 5 minutes'},
  {mode:'hardpoint',name:'Hardpoint',description:'Hold rotating control stations. Enemies inside stop scoring.',format:'4 vs 4 · 6 minutes'},
  {mode:'stock-take',name:'Stock take',description:'The audit is tomorrow. Carry off the other side’s stores and bring them home.',format:'4 vs 4 · 8 minutes'},
  {mode:'weapon-ladder',name:'Weapon ladder',description:'Two kills with each gun, then the next. The last one is with a knife.',format:`Individual · Up to ${LADDER_RULES.duration/60} minutes`},
  {mode:'free-for-all',name:'Free for all',description:'Every operator for themselves. Get the most eliminations.',format:'Individual · 3 minutes'},
];
/** The two stories (arena-match), as the menus put them, and what each is played as. */
export const MATCH_STORIES: Record<MatchStory, { name: string; description: string; hosted: string; modes: readonly ArenaMatch['mode'][] }> = {
  'war-games': { name: STORY_NAMES['war-games'], modes: ['team-deathmatch', 'hardpoint', 'stock-take', 'weapon-ladder', 'free-for-all'],
    description: 'Armed Forces against Armed Forces, in blue and yellow armbands.', hosted: 'An exercise. Your friends may be on the other side.' },
  'not-a-drill': { name: STORY_NAMES['not-a-drill'], modes: ['team-deathmatch', 'hardpoint'],
    description: 'Black Kite is here, and every named bot is on your side.', hosted: 'All of you together against Black Kite.' },
};
export const storyModes = (story: MatchStory) => MATCH_MODES.filter(mode => MATCH_STORIES[story].modes.includes(mode.mode));
export const defaultMatchFor=(mode:ArenaMatch['mode']):ArenaMatch=>mode==='hardpoint'?{mode,area:'smith-street'}:mode==='team-deathmatch'||mode==='stock-take'||mode==='weapon-ladder'?{mode,area:'dragon-courtyard'}:{mode:'free-for-all',area:DEFAULT_FFA_AREA};
export function matchSummary(match:ArenaMatch){
 const mode=MATCH_MODES.find(m=>m.mode===match.mode)!, sized=matchRules(match.area?tdmArea(match.area):undefined), side=sized.teamSize;
 const story=matchStory(match);
 return {...mode,story:STORY_NAMES[story],map:match.area?tdmArea(match.area)!.name:'Marina Bay',
  rules:match.mode==='weapon-ladder'?`${LADDER_STEPS.map(step=>step.name).join(' → ')} · ${LADDER_RULES.duration/60} minutes · 2 kills a gun, 1 with the knife`:match.mode==='hardpoint'?`${HARDPOINT_RULES.scoreLimit} points · ${HARDPOINT_RULES.duration/60} minutes · 1 point per uncontested second · Rotates every 60 seconds`:match.mode==='stock-take'?`First to ${stockRules(tdmArea(match.area)).scoreLimit} points · ${stockRules().duration/60} minutes · 1 point for a light item, 2 for a heavy one`:match.mode==='team-deathmatch'?`${sized.scoreLimit} team eliminations · ${sized.duration/60} minutes · Friendly fire off`:`${match.area?sized.ffaKillLimit:ARENA_KILL_LIMIT} eliminations · ${(match.area?sized.ffaDuration:ARENA_DURATION)/60} minutes`,
  capacity:match.mode==='free-for-all'||match.mode==='weapon-ladder'?(sized.large?`${sized.ffaBots+1} players · Up to 4 human players · Bots fill the rest`:'Up to 4 human players · Optional bots'):story==='not-a-drill'?`${side} vs ${side} · Up to 4 human players, all on one side · Bots fill both teams`:`${side} vs ${side} · Up to 4 human players · Bots fill both teams`};
}
export function readMatchPreference():ArenaMatch {try{const value=JSON.parse(localStorage.getItem('blockplay.match-choice')??'null');if(validArenaMatch(value))return value;}catch{/* Storage is optional. */}return defaultMatchFor('team-deathmatch');}
export function saveMatchPreference(match:ArenaMatch){try{localStorage.setItem('blockplay.match-choice',JSON.stringify(match));}catch{/* Storage is optional. */}}
