import { useCallback, useEffect, useState } from 'react';
import PublicLobby from './PublicLobby';
import ArenaMatchGame from './ArenaMatchGame';
import { matchRules, tdmArea, type ArenaMatch } from '../game/arena-match';
import type { ArmoryStore } from '../game/use-armory';
import { createSoloSession, type LanSession } from '../game/lan-peer';
import { transitionTo } from '../lib/route-transition';
import { DebugMode } from '../lib/debug-mode';
import { setMusicCue } from '../lib/music';
import type { RoomPresence } from '../game/room-presence';
import { saveMatchPreference } from '../game/match-menu';
import { useStreamerActive } from './StreamerMode';
import type { Route } from '../lib/routes';

/** Bot settings a solo player carries from one arena to the one voted next. */
let soloCarry: { area?: string; botCount: number; composition: string } | undefined;

type Props = {
  armory: ArmoryStore;
  onBack: (approved?: boolean) => void;
  backLabel: string;
  suspended?: boolean;
} & ({ kind: 'solo'; match: ArenaMatch } | { kind: 'online'; match?: ArenaMatch });

/** Load solo maps immediately; keep online arenas mounted when returning to a room. */
export default function MatchGame({ armory, kind, match, onBack, backLabel, suspended = false }: Props) {
  const [arena, setArena] = useState<{ session: LanSession; botCount: number; composition: string; match: ArenaMatch }>();
  const [inMatch, setInMatch] = useState(false);
  const [leaveRequest, setLeaveRequest] = useState(0);
  const [phase, setPhase] = useState('loading');
  const profile = armory.profile;
  const status: RoomPresence = !inMatch ? 'In room' : phase === 'loading' ? 'Loading' : phase === 'ready' ? 'Ready' : phase === 'complete' ? 'Match complete' : 'In match';
  const onPhase = useCallback((next: string) => setPhase(next), []);
  const sandbox = useStreamerActive();
  useEffect(() => setMusicCue(inMatch ? null : 'menu'), [inMatch]);
  useEffect(() => {
    if (kind !== 'solo' || !match) return;
    const session = createSoloSession('Operator');
    const carry = soloCarry, carried = carry && carry.area === match.area ? { botCount: carry.botCount, composition: carry.composition } : undefined;
    setArena({ session, botCount: match.mode === 'free-for-all' && match.area ? matchRules(tdmArea(match.area)).ffaBots : 3, composition: 'mixed', ...carried, match });
    setInMatch(true);
    return () => session.close();
  }, [kind, match]);
  const launch = (session: LanSession, botCount: number, composition: string, match: ArenaMatch) => {
    if (arena?.session !== session) {
      setPhase('loading');
      setArena({ session, botCount, composition, match });
    }
    setInMatch(true);
  };
  const disconnect = () => { setArena(undefined); setInMatch(false); };
  const leave = () => {
    if (kind === 'solo') {
      arena?.session.close();
      disconnect();
      onBack(true);
    } else {
      setInMatch(false);
      setLeaveRequest(n => n + 1);
    }
  };
  /** The vote after a match picked another arena. Solo follows its route; a room stays open and its host loads the arena for everyone. */
  const nextMatch = (next: ArenaMatch, bots?: { botCount: number; composition: string }) => {
    if (!sandbox) saveMatchPreference(next);
    if (kind === 'solo') {
      soloCarry = bots && { ...bots, area: next.area };
      transitionTo(`${next.mode === 'team-deathmatch' ? '' : `${next.mode}-`}${next.area}` as Route, true);
    } else { setPhase('loading'); setArena(current => current && { ...current, ...bots, match: next }); }
  };
  const setup = { active: !inMatch, hasMatch: !!arena, onBack, backLabel };

  return <div className={`game-screen game-screen-match ${inMatch ? 'has-match' : 'has-lobby'}`}>
    <main className="game-screen-body"><DebugMode.Provider value={false}>
      <div style={{ display: inMatch ? 'none' : 'contents' }}>
        {kind === 'online' && <PublicLobby {...setup} match={match} current={match && arena?.session.role === 'host' ? arena.match : undefined} status={status} leaveRequest={leaveRequest} onDisconnect={disconnect} onLaunch={launch} />}
      </div>
      {arena && <div style={{ display: inMatch ? 'contents' : 'none' }} aria-hidden={!inMatch}>
        <ArenaMatchGame key={arena.session.id} roomView={!inMatch} suspended={suspended || !inMatch} onPhaseChange={onPhase}
          onReturnRoom={kind === 'online' ? () => setInMatch(false) : undefined} region="marina-bay" arena={arena} profile={profile} onReward={armory.award}
          onElimination={armory.awardElimination} onConsume={armory.consume} onRentalTime={armory.advanceRentalTime}
          onOpenShop={() => transitionTo('store')} onLeaveArena={leave} onNextMatch={nextMatch} />
      </div>}
    </DebugMode.Provider></main>
  </div>;
}
