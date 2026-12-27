import type { ArenaSnapshot } from './arena-rules';
import { sidesOf } from './match-sides';
import { ladderClimbed } from './weapon-ladder';

export function scoreboardActors(snapshot:ArenaSnapshot) {
 const score=sidesOf(snapshot),hp=!!snapshot.hardpoint,points=snapshot.score?.players;
 const pts=(a:{id:string})=>points?.[a.id]?.score??0;
 return [...snapshot.actors].sort((a,b)=>(hp?(b.controlSeconds??0)-(a.controlSeconds??0):0)||(score&&points?pts(b)-pts(a):0)||ladderClimbed(b.ladder)-ladderClimbed(a.ladder)||b.kills-a.kills||(points?pts(b)-pts(a):0)||a.deaths-b.deaths||a.name.localeCompare(b.name));
}
