import type { LanSession } from './lan-peer';
import { sameArenaMatch, validArenaMatch, type ArenaMatch } from './arena-match';

/**
 * Resolve host-owned terrain before the guest builds its scene. Retries cover late joins.
 * The host announces its match when this starts, and a guest reports each change,
 * so a room can move on to another arena between matches.
 */
export function connectArenaMatch(session: LanSession, selected: ArenaMatch, ready: (match:ArenaMatch)=>void) {
  const authority=session.role!=='guest', host=authority?session.id:session.getPeers()[0]?.id;
  let resolved:ArenaMatch|undefined;
  const unsubscribe=session.subscribe((from,payload)=>{
    if(!payload || typeof payload!=='object')return;
    const packet=payload as {type?:string;match?:unknown};
    if(authority && packet.type==='arena-config-request' && session.getPeers().some(p=>p.id===from)) session.send({type:'arena-config',match:selected},from);
    if(!authority && from===host && packet.type==='arena-config' && validArenaMatch(packet.match) && !(resolved && sameArenaMatch(resolved,packet.match))) {resolved=packet.match;ready(packet.match);}
  });
  const request=()=>{if(!authority&&!resolved)session.send({type:'arena-config-request'},host);};
  const timer=setInterval(request,1000); if(authority){ready(selected);session.send({type:'arena-config',match:selected});}else request();
  return ()=>{clearInterval(timer);unsubscribe();};
}
