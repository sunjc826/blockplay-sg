import { STORY_NAMES, type MatchStory } from './match-stories';
import { DISTRICT_TEAM_ARENAS } from './district-team-arenas';
import ARENA_CATALOG from './arena-catalog.json';
import type { TeamArenaCover } from './team-arena-cover';
import type { StructureLayout, StructureProp } from './structure-types';
import type { WorldZoneId } from './world-zones';
import type { Position2D, RegionBounds } from './region-collision';

export type ArenaTeam = 'alpha' | 'bravo';
export const ARENA_TEAMS = ['alpha', 'bravo'] as const;
export const TEAM_NAMES = { alpha: 'Alpha', bravo: 'Bravo' } as const;
export const TDM_RULES = { teamSize: 4, scoreLimit: 30, duration: 300, respawnSeconds: 3, shieldSeconds: 3 } as const;
/** A level score at the end of the clock plays on for up to this long. The first to go ahead wins; nobody by then is a draw. */
export const OVERTIME = { seconds: 60 } as const;
export const FFA_RULES = { killLimit: 15, duration: 180 } as const;
/**
 * A large arena (docs/LARGE-MATCHES.md) plays the same three modes with twice the people: eight a side, or sixteen
 * alone. Team Deathmatch's limit asks a little less of each player a minute than the small game, since there is
 * further to walk; Hardpoint keeps its own rules for now.
 */
export const LARGE_RULES = { teamSize: 8, scoreLimit: 75, duration: 480, ffaPlayers: 16, ffaKillLimit: 25, ffaDuration: 300 } as const;
/** The rules an arena plays by, from its size. Every place that used a fixed team size, limit or length asks this. */
export function matchRules(area?: { size?: 'large' } | null) {
  const large = area?.size === 'large';
  return { large, teamSize: large ? LARGE_RULES.teamSize : TDM_RULES.teamSize, scoreLimit: large ? LARGE_RULES.scoreLimit : TDM_RULES.scoreLimit, duration: large ? LARGE_RULES.duration : TDM_RULES.duration,
    ffaKillLimit: large ? LARGE_RULES.ffaKillLimit : FFA_RULES.killLimit, ffaDuration: large ? LARGE_RULES.ffaDuration : FFA_RULES.duration,
    /** Bots a solo Free for All starts with, beside the player. */
    ffaBots: large ? LARGE_RULES.ffaPlayers - 1 : 3 };
}
/** The most bots a match of everybody for themselves takes: six, or enough to fill a large arena. */
export const mostBots = (area?: { size?: 'large' } | null) => Math.max(6, matchRules(area).ffaBots);
export type ArenaAreaId = keyof typeof ARENA_CATALOG;
export const ARENA_AREA_IDS = Object.keys(ARENA_CATALOG) as ArenaAreaId[];
export type HardpointAreaId = ArenaAreaId;
export { STORY_NAMES, type MatchStory };
/** What each side ties on for an exercise: the colours the scoreboard and the control rings already give the two. */
export const EXERCISE_COLORS = { alpha: '#2f7fe0', bravo: '#f2c230' } as const satisfies Record<ArenaTeam, string>;
/** The same colours where they are words and marks on a dark screen, lighter so that they can be read. */
export const EXERCISE_HUD_COLORS = { alpha: '#8cc4ff', bravo: '#ffd27a' } as const satisfies Record<ArenaTeam, string>;
/** A match with no story of its own is War games. Free for All is always that, since nobody is on a side in it, and so are Stock take, where it is the Armed Forces' own stores that are short, and the weapon ladder. */
export type ArenaMatch = { mode: 'free-for-all'; area?: ArenaAreaId } | { mode: 'team-deathmatch'; area: ArenaAreaId; story?: 'not-a-drill' } | {mode:'hardpoint';area:HardpointAreaId;story?:'not-a-drill'} | { mode: 'stock-take' | 'weapon-ladder'; area: ArenaAreaId; story?: undefined };
export const matchStory = (match: ArenaMatch): MatchStory => match.mode !== 'free-for-all' && match.story || 'war-games';
/** Another arena or mode in the same story, where that mode has it. */
export const inStory = <T extends ArenaMatch>(match: T, story: MatchStory): T => {
  if (match.mode === 'free-for-all' || match.mode === 'stock-take' || match.mode === 'weapon-ladder') return match;
  const { story: _was, ...rest } = match;
  return { ...rest, ...(story === 'not-a-drill' ? { story } : {}) } as T;
};
/** Area-less FFA remains the legacy debug/LAN arena. New menu matches always select an area. */
export const DEFAULT_FFA_AREA: ArenaAreaId = 'marina-gardens';
export const DEFAULT_ARENA_MATCH: ArenaMatch = { mode: 'free-for-all' };
export interface TeamDeathmatchArea {
  id: Extract<ArenaMatch, {mode:'team-deathmatch'}>['area']; name: string; region: WorldZoneId;
  description?: string; layout?: StructureLayout; cover?:readonly TeamArenaCover[];
  /** A large arena plays eight a side (`matchRules`). */
  size?: 'large';
  bounds: RegionBounds; spawns: Record<ArenaTeam, readonly Position2D[]>; patrols: readonly Position2D[];
}
const points = (pairs: number[][]): Position2D[] => pairs.map(([x,z]) => ({x,z}));
const coverLayout = (id:string, props:readonly [number,number,StructureProp['kind'],number?,number?][]):StructureLayout => ({
  id:`arena:${id}`,structures:[{id:`${id}-cover`,name:'Arena cover',x:0,y:0,z:0,props:props.map(([x,z,kind,yaw=0,y=0])=>({x,z,kind,yaw,y}))}],
});
/** Fixed, authored slices of existing scenery. No expedition camps or objectives. */
export const TDM_AREAS: readonly TeamDeathmatchArea[] = [
  { id:'dragon-courtyard', name:ARENA_CATALOG['dragon-courtyard'].name, region:ARENA_CATALOG['dragon-courtyard'].region as WorldZoneId,
    description:'Loop around the dragon playground. Push the open centre or flank through the courtyard edges.',
    bounds:{minX:0,maxX:100,minZ:-100,maxZ:0},
    spawns:{alpha:points([[10,-90],[20,-85],[35,-90],[65,-90],[80,-85],[90,-90]]),
      bravo:points([[10,-10],[20,-5],[40,-10],[60,-10],[80,-5],[90,-10]])},
    patrols:points([[10,-75],[90,-75],[10,-50],[90,-50],[10,-25],[90,-25],[40,-80],[50,-10]]) },
  { id:'smith-street', name:ARENA_CATALOG['smith-street'].name, region:ARENA_CATALOG['smith-street'].region as WorldZoneId,
    description:'Close shophouse lanes, market crossings and quick side passages. Keep moving between cover.',
    bounds:{minX:-65,maxX:45,minZ:42,maxZ:118},
    spawns:{alpha:points([[-61,50],[-61,60],[-61,75],[-61,85],[-61,100],[-61,110]]),
      bravo:points([[35,50],[35,60],[35,75],[35,85],[35,100],[35,110]])},
    patrols:points([[-40,65],[0,65],[-40,80],[0,80],[-40,95],[0,95],[-61,80],[35,80]]) },
  // Tuas's container port (tuas-scene.ts), redrawn with the district in December 2026: four blocks of boxes under two
  // rail gantries, the apron the lorries use on the gate's side and the one between the blocks and the quay cranes. The
  // teams start at the two ends of the blocks. The rings are in the lane between the middle blocks and one on each
  // apron, each on the side no gantry falls on. The boxes, the lorries and the stackers are its cover: there are no
  // match-only slabs. The same id as before.
  { id:'container-yard', name:ARENA_CATALOG['container-yard'].name, region:ARENA_CATALOG['container-yard'].region as WorldZoneId,
    description:'Thread the lanes between the container blocks, or go wide along the lorry apron or under the quay cranes. Both gantries can come down.',
    bounds:{minX:-134,maxX:18,minZ:91,maxZ:179},
    spawns:{alpha:points([[-131,126],[-131,130],[-131,134],[-127,126],[-127,132],[-127,138]]),bravo:points([[14,134],[14,130],[14,126],[10,134],[10,128],[10,122]])},
    patrols:points([[-108,107],[-69.6,104],[-98,119],[-22,104],[-92,130],[-58,130],[-24,130],[-94,156],[-18,141],[-46.4,156],[-8,153],[-58,168]]),
    cover:[] },
  // Woodlands Waterfront Park (woodlands-scene.ts), redrawn with the district in December 2026: the jetty's plaza on the
  // sea wall, the pavilion at the jetty's foot, the lawn south of them, the ship playground and the event lawn, between
  // the promenade and Admiralty Road West. One team starts west of the playground and the other on the event lawn; the
  // three rings are in a row down the middle, from the sea wall to the lawn. Its cover is the place itself: there are no match-only slabs. The same id as before.
  { id:'woodlands-park', name:ARENA_CATALOG['woodlands-park'].name, region:ARENA_CATALOG['woodlands-park'].region as WorldZoneId,
    description:'The waterfront between the playground and the event lawn. Hold the sea wall, the kiosk court and the lawn behind them, coming along the promenade, past the pavilion or through the park.',
    bounds:{minX:-78,maxX:114,minZ:-172,maxZ:-110},
    spawns:{alpha:points([[-65,-150],[-65,-144],[-65,-138],[-65,-130],[-65,-124],[-65,-118]]),bravo:points([[88,-141],[88,-138],[88,-135],[88,-132],[88,-129],[88,-126]])},
    patrols:points([[16,-155],[16,-139],[16,-122],[41,-146],[-40,-152],[-30,-118],[-50,-120],[66,-150],[70,-118],[85,-134],[0,-116],[16,-140],[-18,-158],[52,-160]]),
    cover:[] },
  // The shelter court (bishan-scene.ts), redrawn with the district in December 2026: the shade court between three blocks
  // of flats, the lawn north of it with a playground and a pavilion of stone tables, and Avenue 1 on its south side
  // with the bus stop. One team starts on the lawn by Marymount Road, behind the west block; the other on the lawn
  // behind the east block. They come in under the void decks and round the ends of the blocks. All three rings are on
  // the line between them. Its cover is the place itself: there are no match-only slabs.
  { id:'bishan-court', name:ARENA_CATALOG['bishan-court'].name, region:ARENA_CATALOG['bishan-court'].region as WorldZoneId,
    description:'A shade court between three blocks of flats, with a lawn behind it and Avenue 1 in front. Come in under the void decks, round the blocks or along the road.',
    bounds:{minX:-132,maxX:12,minZ:-200,maxZ:-100},
    spawns:{alpha:points([[-126,-172],[-126,-164],[-126,-156],[-126,-146],[-126,-138],[-126,-130]]),bravo:points([[5,-174],[5,-166],[5,-158],[5,-148],[5,-140],[5,-132]])},
    patrols:points([[-60,-140],[-60,-170],[-60,-109],[-100,-140],[-20,-140],[-112,-162],[-8,-164],[-96,-112],[-24,-112],[-74,-188],[-104,-118],[-40,-170],[-80,-160]]),
    cover:[] },
  { id:'tampines-hub', name:ARENA_CATALOG['tampines-hub'].name, region:ARENA_CATALOG['tampines-hub'].region as WorldZoneId,
    description:'An open sports court surrounded by sheltered concourses. Contest the ground floor while watching the galleries above.',
    bounds:{minX:5,maxX:105,minZ:-90,maxZ:10},
    spawns:{alpha:points([[12,-84],[26,-84],[42,-84],[68,-84],[84,-84],[98,-84]]),bravo:points([[12,4],[26,4],[42,4],[68,4],[84,4],[98,4]])},
    patrols:points([[18,-65],[55,-68],[92,-65],[18,-20],[55,-40],[92,-20],[55,-12],[44,-52],[66,-28]]),
    cover:[{x:55,z:-55,width:6,depth:2,height:2.5,color:'#b27b5b'},{x:55,z:-25,width:6,depth:2,height:2.5,color:'#b27b5b'}],
    layout:coverLayout('tampines-hub',[[44,-55,'barricade',0,.7],[66,-25,'barricade',0,.7],[50,-76,'stores',0,.18],[60,-4,'stores',0,.18],[18,-52,'barricade',0,.18],[92,-28,'barricade',0,.18]]) },
  ...DISTRICT_TEAM_ARENAS,
];
export const tdmArea = (id: string) => TDM_AREAS.find(area => area.id === id);
export interface FreeForAllArea extends Omit<TeamDeathmatchArea,'spawns'> { spawns: readonly Position2D[] }
/** Shared combat scenery, with neutral spawn pockets around both edges and the interior. */
export const FFA_AREAS: readonly FreeForAllArea[] = TDM_AREAS.map(area=>({
  ...area, spawns:[...area.spawns.alpha.flatMap((p,i)=>[p,area.spawns.bravo[i]]),...area.patrols,...(area.id==='marina-gardens' ? points([[-26,68],[0,108],[25,108],[-26,108]]) : [])],
}));
export const ffaArea = (id:string) => FFA_AREAS.find(area=>area.id===id);
export function validArenaMatch(value: unknown): value is ArenaMatch {
  if (!value || typeof value !== 'object') return false;
  const m=value as Record<string,unknown>;
  if (m.story!==undefined && (m.story!=='not-a-drill' || m.mode==='free-for-all' || m.mode==='stock-take' || m.mode==='weapon-ladder')) return false;
  if (m.mode==='stock-take' || m.mode==='weapon-ladder') return typeof m.area==='string' && !!tdmArea(m.area);
  return m.mode==='hardpoint' && typeof m.area==='string' && !!tdmArea(m.area) && ARENA_CATALOG[m.area as ArenaAreaId].hardpoint || m.mode==='free-for-all' && (m.area===undefined || typeof m.area==='string' && !!ffaArea(m.area)) || m.mode==='team-deathmatch' && typeof m.area==='string' && !!tdmArea(m.area);
}
export const sameArenaMatch = (a: ArenaMatch, b: ArenaMatch) => a.mode===b.mode && a.area===b.area && matchStory(a)===matchStory(b);
/** Whose uniform a team wears: both the Armed Forces in an exercise. */
export const teamFaction = (team: ArenaTeam, story?: MatchStory) => team === 'alpha' || story === 'war-games' ? 'armed-forces' : 'mercenaries';
/** What settles overtime, in a few words for the feed and the HUD. */
export const overtimeRule = (mode: ArenaMatch['mode']) => mode === 'hardpoint' ? 'Next point wins' : mode === 'stock-take' ? 'Next item home wins' : mode === 'team-deathmatch' ? 'Next kill wins' : 'Break the tie to win';
export function teamWinner(scores: Record<ArenaTeam,number>) { return scores.alpha===scores.bravo ? 'Draw' : TEAM_NAMES[scores.alpha>scores.bravo?'alpha':'bravo']; }

/** Bots a match starts with. A large arena is filled round the `others` already in the room; team matches fill their own sides. */
export function startingBots(match: ArenaMatch, others = 0) {
  const rules = matchRules(match.area && (match.mode === 'free-for-all' || match.mode === 'weapon-ladder') ? tdmArea(match.area) : undefined);
  return rules.large ? Math.max(0, rules.ffaBots - others) : rules.ffaBots;
}
