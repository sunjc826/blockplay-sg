import { useRef, type ReactNode } from 'react';
import { Bomb, CarFront, Flame, Skull, TriangleAlert } from 'lucide-react';
import type { ArenaActor, ArenaFeed } from '../game/arena-rules';
import { ARMORY_CATALOG, itemById } from '../game/armory-catalog';
import { FPS_WEAPONS } from '../game/fps-rules';
import { advanceKillFeed, pruneKillFeed, visibleKillFeed, type FeedName, type FeedRow } from '../game/kill-feed';
import { STREAKS, type StreakId } from '../game/match-streaks';
import { icons as streakIcons } from './MatchStreaks';
import './kill-feed.css';

const KnifeIcon = () => <svg viewBox="0 0 40 14" width="40" height="14" aria-hidden="true"><path fill="currentColor" d="M1 5.2h10.2V3h2v2.2h13.4c4.9 0 8.9 1.2 12.4 3.9H13.2v2.2h-2V9.1H3.2C1.9 9.1 1 8.3 1 7.1z" /></svg>;
const HeadshotIcon = () => <svg className="kill-feed-headshot" viewBox="0 0 24 24" width="15" height="15" role="img" aria-label="headshot"><path fill="none" stroke="currentColor" strokeWidth="2" d="M12 1v5M12 18v5M1 12h5M18 12h5" /><path fill="currentColor" d="M12 5.5a6 6 0 0 0-6 6c0 2.1 1 3.7 2.5 4.7V18.5h7v-2.3c1.5-1 2.5-2.6 2.5-4.7a6 6 0 0 0-6-6zm-2.3 5a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6zm4.6 0a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z" /></svg>;

const grenades = new Set(ARMORY_CATALOG.filter(item => item.grenade).map(item => item.name));
/** What did it, as a picture with its name for whoever points at it or has it read out. */
function Means({ row }: { row: FeedRow }) {
  let name = row.cause ?? 'Vehicle', icon: ReactNode;
  const family = row.gun === undefined ? undefined : itemById(row.gun)?.family, streak = (Object.keys(STREAKS) as StreakId[]).find(id => STREAKS[id].name === row.cause);
  if (row.cause === 'Knife') icon = <KnifeIcon />;
  else if (family !== undefined && FPS_WEAPONS[family]) { name = itemById(row.gun!)!.name; icon = <img src={`${import.meta.env.BASE_URL}images/weapon-icons/${FPS_WEAPONS[family].id}.webp`} alt="" draggable={false} />; }
  else if (streak) { const Icon = streakIcons[streak]; icon = <Icon size={15} />; }
  else if (row.cause && grenades.has(row.cause)) icon = <Bomb size={15} />;
  else if (row.cause === 'Fire') icon = <Flame size={15} />;
  else if (!row.killer) icon = row.cause ? <TriangleAlert size={15} /> : <Skull size={15} />;
  else icon = <CarFront size={16} />;
  return <span className="kill-feed-means" role="img" aria-label={name} title={name}>{icon}</span>;
}
const Name = ({ who }: { who: FeedName }) => <b data-side={who.side} data-self={who.self}>{who.name}</b>;

/** Who, with what, whom: the newest at the bottom, and whatever is about you marked and left up longer. */
export default function KillFeed({ feed, actors, self }: { feed: readonly ArenaFeed[]; actors: readonly ArenaActor[]; self: string }) {
  const rows = useRef<FeedRow[]>([]), now = performance.now() / 1000;
  rows.current = pruneKillFeed(advanceKillFeed(rows.current, feed, actors, self, now), feed, now);
  return <div className="arena-kill-feed" aria-label="Kill feed">{visibleKillFeed(rows.current, now).map(row => row.victim
    ? <p key={row.id} className="kill-feed-row" data-own={row.own}>
      {row.killer ? <Name who={row.killer} /> : row.cause && <i>{row.cause}</i>}<Means row={row} />{row.headshot && <HeadshotIcon />}<Name who={row.victim} />
    </p>
    : <p key={row.id} className="kill-feed-note">{row.text}</p>)}</div>;
}
