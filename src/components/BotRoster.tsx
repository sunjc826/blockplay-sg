import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { BOT_CHARACTERS, BOT_RIVALRIES, isCrudeChat } from '../game/bot-characters';
import { BOT_PROFILES } from '../game/bot-profiles';
import { BOT_TALENTS, type BotTalent } from '../game/bot-talent';
import { fetchGlobalBotRecords, getBotRecords, subscribeBotRecords, type BotRecord, type BotRecords } from '../game/bot-records';
import { clearBotMemory, getBotMemory, soreLine, subscribeBotMemory } from '../game/bot-memory';
import { Play } from 'lucide-react';
import { BOT_HABIT_LINES, getBotHabits, subscribeBotHabits } from '../game/bot-habits';
import type { BotHabit } from '../game/bot-manners';
import MoodFace from './MoodFace';
import BotIntro, { BotFace, useBotCards } from './BotIntro';
import { BOT_STYLES } from '../game/bot-looks';
import './bot-roster.css';

const NAMES = BOT_TALENTS.flatMap(talent => talent.names);
const ratio = (kills: number, deaths: number) => deaths ? (kills / deaths).toFixed(2) : kills ? `${kills}.00` : '0.00';
const share = (part: number, whole: number) => whole ? `${Math.round(part / whole * 100)}%` : '0%';
const rivalOf = (name: string) => BOT_RIVALRIES.find(rivalry => rivalry.pair.includes(name))?.pair.find(other => other !== name);

/** How the player here stands against one of them, in a few words. */
export function headToHead(record: BotRecord | undefined) {
  if (!record) return 'You have not met yet.';
  const { slew, fell } = record;
  if (!slew && !fell) return 'You have shared a match and never crossed paths.';
  if (fell >= slew * 2 && fell >= 3) return 'You own this one.';
  if (slew >= fell * 2 && slew >= 3) return 'This one has your number.';
  return fell > slew ? 'You are ahead.' : slew > fell ? 'You are behind.' : 'Dead even.';
}

function Figures({ record, own }: { record: BotRecord | undefined; own?: boolean }) {
  // The heading already says so for the player's own record.
  if (!record) return own ? null : <p className="roster-none">No finished matches on record yet.</p>;
  return <dl className="roster-figures">
    <div><dt>Matches</dt><dd>{record.matches}</dd></div>
    <div><dt>Won</dt><dd>{share(record.wins, record.matches)}</dd></div>
    <div><dt>K / D</dt><dd>{ratio(record.kills, record.deaths)}</dd></div>
    <div><dt>{own ? 'Got you' : 'Players killed'}</dt><dd>{record.slew}</dd></div>
    <div><dt>{own ? 'You got them' : 'Killed by players'}</dt><dd>{record.fell}</dd></div>
  </dl>;
}

/** What the player has caught this one doing, and how many more there are to find. */
function Habits({ name, seen }: { name: string; seen: readonly BotHabit[] }) {
  const all = Object.entries(BOT_HABIT_LINES[name] ?? {}) as [BotHabit, string][], left = all.filter(([habit]) => !seen.includes(habit)).length;
  if (!all.length) return null;
  return <section className="roster-habits" aria-label={`${name}’s bad habits`}>
    <h3>Bad habits <small>{left ? left === all.length ? 'none seen yet' : `${left} still to see` : 'you have seen them all'}</small></h3>
    <ul>{all.map(([habit, line]) => seen.includes(habit) ? <li key={habit} data-habit={habit}>{line}</li> : <li key={habit} className="is-unseen">Not seen yet</li>)}</ul>
  </section>;
}

function Card({ name, talent, sore, soreness, habits, mine, career, careers, picture, onIntro }: { name: string; talent: BotTalent; sore: string | undefined; soreness: number; habits: readonly BotHabit[]; mine: BotRecord | undefined; career: BotRecord | undefined; careers: 'loading' | 'ready' | 'offline'; picture: string | null | undefined; onIntro: () => void }) {
  const profile = BOT_PROFILES[name], rival = rivalOf(name), quote = BOT_CHARACTERS[name]?.lines.join.find(line => !line.startsWith('~') && !isCrudeChat(line));
  return <article className="roster-card" data-bot={name} data-level={talent.level}>
    <header>
      <BotFace name={name} picture={picture} className="roster-face" />
      <div><h2>{name}</h2><p>{talent.level ? '★ ' : ''}{talent.title} · {profile.role}</p></div>
      <strong className="roster-rating" title="Rating">{talent.rating}</strong>
    </header>
    <p className="roster-id">{profile.realName} · {/^\d+$/.test(profile.age) ? `${profile.age} years old` : `age ${profile.age.toLowerCase()}`} · {profile.from}</p>
    {sore && <p className="roster-sore" data-sore={name}><MoodFace name={name} sore={soreness} size={26} /><span>{sore}</span></p>}
    <p className="roster-tagline">{BOT_STYLES[name]?.tagline}</p>
    {quote && <p className="roster-quote">“{quote.replace('{you}', 'you')}”</p>}
    <button type="button" className="roster-intro" data-intro={name} onClick={onIntro}><Play size={14} aria-hidden="true" /> Watch {name}’s intro</button>
    <p className="roster-story">{profile.story}</p>
    <dl className="roster-facts">
      <div><dt>Day job</dt><dd>{profile.dayJob}</dd></div>
      <div><dt>Team</dt><dd>{profile.team}</dd></div>
      <div><dt>Known for</dt><dd>{profile.signature}</dd></div>
      <div><dt>Setup</dt><dd>{profile.setup}</dd></div>
      <div><dt>Winnings</dt><dd>{profile.earnings}</dd></div>
      {rival && <div><dt>Rival</dt><dd>{rival}</dd></div>}
    </dl>
    <Habits name={name} seen={habits} />
    <section aria-label={`${name} against you`}>
      <h3>Against you <small>{headToHead(mine)}</small></h3>
      <Figures record={mine} own />
    </section>
    <section aria-label={`${name}, all players`}>
      <h3>Career <small>every player’s matches</small></h3>
      {careers === 'ready' ? <Figures record={career} /> : <p className="roster-none">{careers === 'loading' ? 'Fetching the record…' : 'The record is not reachable right now.'}</p>}
    </section>
    <details>
      <summary>Career notes</summary>
      <ul>{profile.highlights.map(line => <li key={line}>{line}</li>)}</ul>
      <p><b>Would rather forget:</b> {profile.lowlight}</p>
      <p><b>Also:</b> {profile.fact}</p>
    </details>
  </article>;
}

/**
 * The named bots as a league would present its players: a made-up card each (bot-profiles), and the real figures
 * beside it (bot-records): how each has done against the player here, and over everybody's matches.
 */
export default function BotRoster({ global }: { global?: BotRecords | null }) {
  const mine = useSyncExternalStore(subscribeBotRecords, getBotRecords, getBotRecords);
  const memory = useSyncExternalStore(subscribeBotMemory, getBotMemory, getBotMemory), sore = Object.keys(memory).length;
  const habits = useSyncExternalStore(subscribeBotHabits, getBotHabits, getBotHabits);
  // `global` is given by a test or a preview; otherwise it is fetched once the screen opens.
  const [fetched, setFetched] = useState<BotRecords | null | undefined>(global);
  useEffect(() => {
    if (global !== undefined) return;
    const abort = new AbortController();
    void fetchGlobalBotRecords(abort.signal).then(records => { if (!abort.signal.aborted) setFetched(records ?? null); });
    return () => abort.abort();
  }, [global]);
  const [show, setShow] = useState<'all' | 'stars' | 'duds'>('all');
  const players = useMemo(() => [...BOT_TALENTS].sort((a, b) => b.rating - a.rating).flatMap(talent => talent.names.map(name => ({ name, talent })))
    .filter(player => show === 'all' || (show === 'stars') === player.talent.level > 0), [show]);
  const pictures = useBotCards(NAMES, 'portrait');
  // `/roster?intro=Kancil` opens straight on an intro, and `&at=6` holds it on one moment: for a link, a capture or a test.
  const [intro, setIntro] = useState<string | null>(() => { const asked = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('intro'); return asked && NAMES.includes(asked) ? asked : null; });
  const held = useMemo(() => { const at = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('at'); return at === null || !Number.isFinite(Number(at)) ? undefined : Number(at); }, []);
  const careers = fetched === undefined ? 'loading' : fetched ? 'ready' : 'offline';
  const met = Object.values(mine).reduce((sum, record) => sum + record.matches, 0);
  return <div className="bot-roster">
    <div className="roster-head">
      <p>Twelve players have a name of their own, and one or two of them may walk into any Team Deathmatch, Hardpoint or Free-for-All match. The stories are theirs. The figures are real: counted from finished matches, yours on this device and everybody’s on the server.{met ? '' : ' Finish a match with one of them in it and your own record starts.'}</p>
      <div role="group" aria-label="Show">
        {([['all', 'Everyone'], ['stars', 'Stars'], ['duds', 'Duds']] as const).map(([id, label]) => <button key={id} type="button" aria-pressed={show === id} onClick={() => setShow(id)}>{label}</button>)}
      </div>
    </div>
    {sore > 0 && <p className="roster-grudges">{sore === 1 ? 'One of them remembers' : `${sore} of them remember`} your last matches, and may come looking for you. <button type="button" onClick={clearBotMemory}>Make them forget</button></p>}
    <div className="roster-cards">
      {players.map(({ name, talent }) => <Card key={name} name={name} talent={talent} sore={soreLine(name, memory[name]?.sore)} soreness={memory[name]?.sore ?? 0} habits={habits[name] ?? []} mine={mine[name]} career={fetched?.[name]} careers={careers} picture={pictures[name]} onIntro={() => setIntro(name)} />)}
    </div>
    {intro && <BotIntro name={intro} at={held} onClose={() => setIntro(null)} />}
  </div>;
}
