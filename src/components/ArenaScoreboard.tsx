import { scoreboardActors } from '../game/scoreboard-standing';
import { sidesOf } from '../game/match-sides';
import type { ArenaSnapshot } from '../game/arena-rules';
import { TEAM_NAMES, type ArenaTeam } from '../game/arena-match';
import { ladderStep, LADDER_STEPS } from '../game/weapon-ladder';
import { COMMANDER } from '../game/commander-arrival';
import './match-score.css';
import { ListOrdered } from 'lucide-react';
import type { CommsEntry } from '../game/fps-comms';
import { tapProps } from './touch-tap';
import { actorRating, actorTitle, kiteOperator } from '../game/kite-operators';
import { ratingTitle, usePlayerRating } from '../game/player-rating';
import { factionIdOf, listArenaFactions } from '../game/arena-factions';
export const holdTime=(seconds=0)=>`${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
export default function ArenaScoreboard({snapshot,selfId}:{snapshot:ArenaSnapshot;selfId:string}){
 const score=sidesOf(snapshot),stock=!!snapshot.stockTake,ladder=!!snapshot.freeForAll?.ladder,hp=!!snapshot.hardpoint,boss=!!snapshot.commander,self=snapshot.actors.find(a=>a.id===selfId),points=snapshot.score?.players;
 const pts=(a:{id:string})=>points?.[a.id]?.score??0;
 const actors=scoreboardActors(snapshot),own=usePlayerRating().rating,ownTitle=ratingTitle(own);
 const teams: (ArenaTeam|undefined)[]=score?['alpha','bravo']:[undefined];
 return <div className={`arena-scoreboard ${score?'has-teams':'is-ffa'} ${points?'has-score':''}`}><table><caption>{score?`ALPHA ${score.scores.alpha} : ${score.scores.bravo} BRAVO`:'MATCH STANDINGS'}<span>{score?(hp?'HOLD = time inside an uncontested active zone':stock?'Team totals count what was brought home':boss?`Eliminations count one, and Black Kite’s commander ${COMMANDER.worth.kills}`:'Team totals count enemy eliminations'):listArenaFactions().map(f=>[f,actors.filter(a=>factionIdOf(a)===f.id).length] as const).filter(([,n])=>n).map(([f,n])=>`${n} ${f.short}`).join(' · ')}</span></caption><thead><tr><th scope="col">OPERATOR</th>{hp?<th scope="col" title="Uncontested hold time">HOLD</th>:ladder?<th scope="col" title="Step of the ladder">ON</th>:!score?<th scope="col">ROLE</th>:null}{points&&<th scope="col" title="Match score">SCORE</th>}<th scope="col" title="Eliminations">K</th>{points&&<th scope="col" title="Assists">A</th>}<th scope="col" title="Deaths">D</th></tr></thead>
 {teams.map(team=><tbody key={team??'ffa'} data-score-team={team}>{team&&<tr className="arena-team-heading"><th colSpan={(hp?4:3)+(points?2:0)} scope="rowgroup">{TEAM_NAMES[team]}{self?.team===team?' · YOUR TEAM':''}<span>{score!.scores[team]} {hp||stock||boss?'points':'eliminations'}</span></th></tr>}{actors.filter(a=>!team||a.team===team).map((a,index)=><tr key={a.id} data-actor-id={a.id} className={a.id===selfId?'is-self':a.away?'is-away':''}><td><span className="arena-place">{index+1}</span>{a.name}{a.id===selfId&&<small>YOU</small>}{a.id===selfId&&!a.bot&&<small className={`arena-rating${ownTitle?' is-star':''}`} data-rating title="Your rating: moved by the result of each match and by how good the bots against you were">{ownTitle?`★ ${ownTitle} · `:''}{own}</small>}{a.bot&&<small>BOT</small>}{a.away?<small className="arena-away" data-away>left</small>:(a.sore||a.proud)&&a.talent!==undefined&&<small className="arena-mood" data-mood>in a mood</small>}{a.bot&&<small className={`arena-rating${a.operator?kiteOperator(a.operator)?.commander?' is-commander':' is-kite':a.talent===undefined?'':a.talent?' is-star':' is-dud'}`} data-rating title={a.operator?`${actorTitle(a)}: one of Black Kite's own ${kiteOperator(a.operator)?.commander?'commanders':'operators'}`:actorTitle(a)?`${actorTitle(a)}: a named bot, far ${a.talent?'better':'worse'} than the rest`:'Rating: how good this bot is, from its rank'}>{a.operator?`◆ ${actorTitle(a)} · `:a.talent?`★ ${actorTitle(a)} · `:''}{actorRating(a)}</small>}</td>{hp?<td>{holdTime(a.controlSeconds)}</td>:ladder?<td data-ladder>{(a.ladder?.step??0)+1}/{LADDER_STEPS.length} · {ladderStep(a.ladder).name}</td>:!score?<td>{a.role==='player'?'Operator':a.role}</td>:null}{points&&<td data-score>{pts(a)}</td>}<td>{a.kills}</td>{points&&<td>{points[a.id]?.assists??0}</td>}<td>{a.deaths}</td></tr>)}</tbody>)}
 </table></div>;
}

/** The touch chip that opens the live scoreboard, where a keyboard holds Tab. It stays up while the player is down. */
export function ScoreboardChip({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return <button type="button" className="touch-chip touch-scoreboard" data-touch-action="scoreboard" aria-label="Scoreboard" title="Scoreboard" aria-pressed={open}
    {...tapProps(onToggle)}><ListOrdered size={16} /></button>;
}
/** How many chat lines the touch scoreboard keeps under the table. */
export const SCOREBOARD_CHAT_LINES = 6;
/**
 * The match chat so far, under the touch scoreboard: a phone plays full screen, where the comms log below the scene
 * is not drawn, so a line that has left the strip would otherwise be gone. `since` is when this match began.
 */
export function ScoreboardChat({ entries, since }: { entries: readonly CommsEntry[]; since: number }) {
  const lines = entries.filter(entry => entry.channel === 'chat' && entry.at >= since).slice(-SCOREBOARD_CHAT_LINES);
  if (!lines.length) return null;
  return <div className="arena-scoreboard-chat" aria-label="Match chat">
    <strong>Chat</strong>
    {lines.map(entry => <p key={entry.id}><b>{entry.source}</b> {entry.text}</p>)}
  </div>;
}
