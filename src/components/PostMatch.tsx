import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, RotateCcw, Timer } from 'lucide-react';
import Scoreboard, { holdTime } from './ArenaScoreboard';
import type { ArenaSnapshot } from '../game/arena-rules';
import { EXERCISE_HUD_COLORS, TEAM_NAMES, matchStory, tdmArea, type ArenaAreaId, type ArenaMatch, type MatchStory } from '../game/arena-match';
import { hardpointArena } from '../game/hardpoint';
import { sidesOf } from '../game/match-sides';
import { stockRooms } from '../game/stock-take';
import { getRegion } from '../game/regions';
import { minimapColor } from '../game/minimap-presentation';
import { matchAccolades, matchStanding } from '../game/match-accolades';
import { connectMapVote, MAP_VOTE, notePlayedArena, recentArenas, votableMatch, type MapVoteState } from '../game/map-vote';
import { matchSummary } from '../game/match-menu';
import type { LanSession } from '../game/lan-peer';
import { damageBill, dollars, type DamageItem } from '../game/damage-bill';
import { ratingTitle, type RatingChange } from '../game/player-rating';
import './post-match.css';

const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const HEADLINE = { victory: 'Victory', defeat: 'Defeat', draw: 'Draw' } as const;

/** Card art is about this much wider than tall; the plan shows enough of the district either side to fill it. */
const PLAN_ASPECT = 2.6;

/** The district's own schematic map around the arena, with the playable area lit and where each side starts. */
function ArenaPlan({ area, mode, story }: { area: ArenaAreaId; mode: ArenaMatch['mode']; story: MatchStory }) {
  const arena = tdmArea(area)!, district = getRegion(arena.region), { minX, maxX, minZ, maxZ } = arena.bounds;
  const width = maxX - minX, depth = maxZ - minZ, viewDepth = Math.max(depth * 1.18, width * 1.1 / PLAN_ASPECT), viewWidth = viewDepth * PLAN_ASPECT;
  const left = (minX + maxX) / 2 - viewWidth / 2, top = (minZ + maxZ) / 2 - viewDepth / 2, unit = viewDepth / 100;
  const sites = mode === 'hardpoint' ? hardpointArena(area)?.sites ?? [] : [];
  const stores = mode === 'stock-take' ? stockRooms(area) : undefined;
  const decor = (layer: 'under' | 'over') => district.decor.filter(shape => ((shape.fpsLayer ?? shape.layer) === 'over') === (layer === 'over')).map((shape, index) => shape.kind === 'rect'
    ? <rect key={`${layer}${index}`} x={shape.x} y={shape.z} width={shape.width} height={shape.depth} rx={shape.radius} fill={shape.fpsFill ?? minimapColor(shape.fill)} />
    : <path key={`${layer}${index}`} d={`M${shape.from.x} ${shape.from.z}L${shape.to.x} ${shape.to.z}`} fill="none" stroke={shape.fpsStroke ?? minimapColor(shape.stroke)} strokeWidth={shape.width} />);
  return <svg className="map-vote-plan" viewBox={`${left} ${top} ${viewWidth} ${viewDepth}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect x={left} y={top} width={viewWidth} height={viewDepth} fill="#27382f" />
    {decor('under')}
    {district.mapRoads.map((road, index) => <polyline key={index} points={road.points.map(p => `${p.x},${p.z}`).join(' ')} fill="none" stroke="#63766a" strokeWidth={Math.max(5, 4 * unit)} />)}
    {decor('over')}
    {/* Everything outside the playable area is dimmed. */}
    <path fillRule="evenodd" fill="#0b130f" opacity=".62" d={`M${left} ${top}h${viewWidth}v${viewDepth}h${-viewWidth}zM${minX} ${minZ}h${width}v${depth}h${-width}z`} />
    <rect x={minX} y={minZ} width={width} height={depth} fill="none" stroke="#f0eedf" strokeOpacity=".7" strokeWidth={1.1 * unit} />
    {arena.cover?.map((block, index) => <rect key={index} x={block.x - block.width / 2} y={block.z - block.depth / 2} width={block.width} height={block.depth} fill="#c9c4a8" opacity=".85" />)}
    {arena.patrols.map((point, index) => <circle key={index} cx={point.x} cy={point.z} r={1.1 * unit} fill="#f0eedf" opacity=".28" />)}
    {sites.map(site => <circle key={site.id} cx={site.x} cy={site.z} r={4.5 * unit} fill="#f0ce8c40" stroke="#f0ce8c" strokeWidth={1.2 * unit} />)}
    {stores && (['alpha', 'bravo'] as const).map(team => <rect key={team} x={stores[team].x - 4 * unit} y={stores[team].z - 4 * unit} width={8 * unit} height={8 * unit} fill={`${EXERCISE_HUD_COLORS[team]}55`} stroke={EXERCISE_HUD_COLORS[team]} strokeWidth={1.2 * unit} />)}
    {mode !== 'free-for-all' && mode !== 'weapon-ladder' && (['alpha', 'bravo'] as const).map(team => arena.spawns[team].map((spawn, index) => <circle key={`${team}${index}`} cx={spawn.x} cy={spawn.z} r={2.4 * unit} fill={story === 'war-games' ? EXERCISE_HUD_COLORS[team] : team === 'alpha' ? '#9fd58a' : '#8fb4ea'} />))}
  </svg>;
}

function useMapVote(session: LanSession, match: ArenaMatch, bots: readonly string[], enabled: boolean, resolved: (area: ArenaAreaId) => void) {
  const [state, setState] = useState<MapVoteState>();
  const vote = useRef<ReturnType<typeof connectMapVote> | null>(null), done = useRef(resolved); done.current = resolved;
  const botKey = bots.join(' ');
  useEffect(() => {
    if (!enabled || !votableMatch(match)) return;
    notePlayedArena(match.area);
    const connection = connectMapVote(session, match, botKey ? botKey.split(' ') : [], setState, area => done.current(area), { recent: recentArenas() });
    vote.current = connection;
    return () => { connection.dispose(); vote.current = null; setState(undefined); };
  }, [session, match.mode, match.area, botKey, enabled]); // eslint-disable-line react-hooks/exhaustive-deps
  return [state, (area: ArenaAreaId) => vote.current?.vote(area)] as const;
}

/** The vote as the host last counted it. Before the first count arrives it only says the vote is opening. */
export function MapVotePanel({ state, match, session, names, onVote }: { state?: MapVoteState; match: ArenaMatch; session: LanSession; names: ReadonlyMap<string, string>; onVote: (area: ArenaAreaId) => void }) {
  const guest = session.role === 'guest', selfId = session.id, mine = state?.votes[selfId];
  return <section className={`map-vote${state?.winner ? ' is-decided' : ''}`} aria-label="Vote for the next arena">
      <header>
        <h3>{state?.winner ? state.winner === match.area ? 'Rematch' : 'Up next' : 'Vote for the next arena'}</h3>
        <p role="status">{!state ? guest ? 'Waiting for the host to open the vote…' : 'Opening the vote…'
          : state.winner ? `${tdmArea(state.winner)!.name}${guest ? ' · waiting for the host' : state.winner === match.area ? ' · restarting' : ' · loading'}`
          : session.role === 'solo' ? 'Your pick decides. The bots only settle it if you sit this one out.' : 'Player votes decide. Bots only break a tie.'}</p>
        {state && !state.winner && <span className="map-vote-clock" aria-label={`${state.remaining} seconds left`}><Timer size={15} />{state.remaining}s</span>}
        {state && !state.winner && <i className="map-vote-bar" style={{ transform: `scaleX(${state.remaining / MAP_VOTE.seconds})` }} />}
      </header>
      <div className="map-vote-options" role="group" aria-label="Arenas">
        {(state?.options ?? []).map(option => {
          const arena = tdmArea(option)!, [districtName, title] = arena.name.split(' · '), replay = option === match.area;
          const humans = Object.entries(state!.votes).filter(([, vote]) => vote === option), squad = Object.values(state!.bots).filter(vote => vote === option).length;
          return <button key={option} type="button" data-ai-action={`vote-${option}`} data-ai-kind="select" data-vote-option={option} aria-pressed={mine === option}
            className={`map-vote-card${replay ? ' is-replay' : ''}${mine === option ? ' is-mine' : ''}${state!.winner === option ? ' is-winner' : ''}`}
            disabled={!!state!.winner} onClick={() => onVote(option)}>
            <span className="map-vote-art"><ArenaPlan area={option} mode={match.mode} story={matchStory(match)} />{replay && <b><RotateCcw size={12} /> PLAY AGAIN</b>}</span>
            <span className="map-vote-name"><small>{districtName}</small><strong>{title ?? districtName}</strong></span>
            <span className="map-vote-tally" aria-label={`${humans.length} player ${humans.length === 1 ? 'vote' : 'votes'}, ${squad} bot ${squad === 1 ? 'vote' : 'votes'}`}>
              {humans.map(([id]) => <i key={id} className={id === selfId ? 'is-self' : ''} title={id === selfId ? 'You' : names.get(id)}>{id === selfId ? <Check size={11} /> : (names.get(id) ?? '?').slice(0, 1).toUpperCase()}</i>)}
              {Array.from({ length: squad }, (_, index) => <i key={`bot${index}`} className="is-bot" />)}
              {!humans.length && !squad && <em>No votes yet</em>}
            </span>
          </button>;
        })}
      </div>
  </section>;
}

/**
 * The screen after a match: the result, who stood out, the board, and a vote
 * between a few other arenas (or this one again). The owner of the match (a
 * solo player or the room's host) acts on the vote through `onNextMatch` and
 * `onRematch`; a guest follows the host.
 */
/** What it would cost to put the place back. */
function Bill({ items }: { items: readonly DamageItem[] }) {
  const bill = useMemo(() => damageBill(items), [items]); if (!bill) return null;
  return <section className="post-match-bill" aria-label="Damage bill">
    <h3>Damage bill</h3>
    <table><tbody>{bill.lines.map(line => <tr key={line.id} data-bill={line.id}><td>{line.count > 0 && `${line.count.toLocaleString('en-SG')} `}{line.name}</td><td>{dollars(line.cost)}</td></tr>)}</tbody>
      <tfoot><tr><th scope="row">Total</th><td>{dollars(bill.total)}</td></tr></tfoot></table>
    <p>Charged to Encik.</p>
  </section>;
}

export default function PostMatch({ damage, snapshot, session, match, accuracy, earned, rating, promotion, navigation, onRematch, onNextMatch }: {
  snapshot: ArenaSnapshot; session: LanSession; match: ArenaMatch; accuracy: number;
  damage?: readonly DamageItem[]; earned: { credits: number; xp: number }; rating?: RatingChange; promotion?: string; navigation: ReactNode;
  onRematch: () => void; onNextMatch?: (match: ArenaMatch) => void;
}) {
  const guest = session.role === 'guest', selfId = session.id, info = matchSummary(match);
  const self = snapshot.actors.find(actor => actor.id === selfId), standing = matchStanding(snapshot, selfId);
  const accolades = useMemo(() => matchAccolades(snapshot), [snapshot]);
  const teams = sidesOf(snapshot), points = snapshot.score?.players[selfId];
  const bots = useMemo(() => snapshot.actors.filter(actor => actor.bot).map(actor => actor.id).sort(), [snapshot.actors]);
  const [state, cast] = useMapVote(session, match, bots, !!onNextMatch, area => { if (area === match.area) onRematch(); else onNextMatch?.({ ...match, area } as ArenaMatch); });
  const names = new Map(snapshot.actors.map(actor => [actor.id, actor.name]));
  for (const peer of session.getPeers()) names.set(peer.id, peer.name);
  const outcome = standing?.outcome ?? 'draw';
  const headline = !self ? snapshot.winner === 'Draw' ? 'Draw' : `${snapshot.winner || 'Match'} wins` : HEADLINE[outcome];
  const scoreline = teams ? `ALPHA ${teams.scores.alpha} : ${teams.scores.bravo} BRAVO` : snapshot.winner === 'Draw' ? 'TIED AT THE TOP' : `WINNER · ${snapshot.winner.toUpperCase()}`;
  const place = standing && (teams ? `${ordinal(standing.place)} on ${self?.team ? TEAM_NAMES[self.team] : 'your team'}` : `${ordinal(standing.place)} of ${standing.of}`);
  const kd = self ? self.deaths ? (self.kills / self.deaths).toFixed(2) : self.kills.toFixed(2) : '0.00';
  const stats: [string, string | number][] = self ? [
    ...(snapshot.hardpoint ? [['Hold', holdTime(self.controlSeconds)] as [string, string]] : []),
    ...(points ? [['Score', points.score] as [string, number]] : []),
    ['Eliminations', self.kills], ['Deaths', self.deaths], ...(points ? [['Assists', points.assists] as [string, number]] : []), ['K/D', kd], ['Accuracy', `${accuracy}%`],
  ] : [];
  return <div className="post-match" data-ai-screen="post-match" data-ai-title="Match complete" data-outcome={outcome} data-vote-winner={state?.winner}>
    <div className="post-match-scroll">
      <div className="post-match-nav">{navigation}</div>
      <header className="post-match-result">
        <span className="eyebrow">MATCH COMPLETE · {info.story.toUpperCase()} · {info.name.toUpperCase()} · {info.map.toUpperCase()}</span>
        <h2>{headline}</h2>
        <p><strong>{scoreline}</strong>{place && <span>You finished {place}</span>}</p>
      </header>
      <div className="post-match-body">
        <div className="post-match-side">
          {stats.length > 0 && <section className="post-match-you" aria-label="Your match">
            <h3>Your match</h3>
            <dl>{stats.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            {(earned.credits > 0 || earned.xp > 0 || promotion) && <p className="post-match-earned">+{earned.credits} CR · +{earned.xp} XP{promotion && <strong>{promotion}</strong>}</p>}
            {rating && <p className="post-match-rating" data-rating-change={rating.delta} title={`Against bots rated ${rating.opposition} on average. A result is worth more the better they are.`}>
              Rating <strong>{rating.rating}</strong><b className={rating.delta > 0 ? 'is-up' : rating.delta < 0 ? 'is-down' : ''}>{rating.delta > 0 ? '+' : rating.delta < 0 ? '\u2212' : '\u00b1'}{Math.abs(rating.delta)}</b>
              {ratingTitle(rating.rating) && <em>{'\u2605'} {ratingTitle(rating.rating)}</em>}{ratingTitle(rating.rating) !== ratingTitle(rating.rating - rating.delta) && rating.delta > 0 && <strong>NEW TITLE</strong>}
            </p>}
          </section>}
          {accolades.length > 0 && <section className="post-match-accolades" aria-label="Match honours">
            <h3>Honours</h3>
            <ul>{accolades.map(accolade => <li key={accolade.id} data-accolade={accolade.id} data-team={accolade.team} className={accolade.actor === selfId ? 'is-self' : ''}>
              <span>{accolade.title}</span><strong>{accolade.name}{accolade.actor === selfId && <small>YOU</small>}{accolade.bot && <small>BOT</small>}</strong><em>{accolade.detail}</em>
            </li>)}</ul>
          </section>}
          {damage && <Bill items={damage} />}
        </div>
        <Scoreboard snapshot={snapshot} selfId={selfId} />
      </div>
    </div>
    {onNextMatch && votableMatch(match) ? <MapVotePanel state={state} match={match} session={session} names={names} onVote={cast} /> : <section className="map-vote is-rematch-only">
      <button type="button" data-ai-action="enter-game" data-ai-kind="start" className="primary-button" disabled={guest} onClick={onRematch}><RotateCcw size={16} /> {guest ? 'Waiting for host rematch' : 'Start a rematch'}</button>
    </section>}
  </div>;
}
