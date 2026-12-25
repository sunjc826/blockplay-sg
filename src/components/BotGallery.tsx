import { useState } from 'react';
import { BOT_TALENTS, botRating, type BotTalent } from '../game/bot-talent';
import { BOT_CHARACTERS, BOT_RIVALRIES, CHAT_EVENTS, CHAT_LADDERS, isCrudeChat, type BotCharacter } from '../game/bot-characters';
import { BOT_RANKS } from '../game/arena-ranks';
import { KITE_COMMANDERS, KITE_OPERATORS, type KiteOperator } from '../game/kite-operators';
import { itemById } from '../game/armory-catalog';
import { CALLSIGNS, FORCES_NAMES } from '../game/bot-names';
import './bot-gallery.css';

type Filter = 'all' | 'stars' | 'duds' | 'kite' | 'ordinary';
const FILTERS: readonly (readonly [Filter, string])[] = [['all', 'Everyone'], ['stars', 'Stars'], ['duds', 'Duds'], ['kite', 'Black Kite'], ['ordinary', 'Ordinary']];
const NAMED = BOT_TALENTS.flatMap(talent => talent.names.map(name => ({ name, talent, character: BOT_CHARACTERS[name] }))).sort((a, b) => b.talent.rating - a.talent.rating);
const rivalOf = (name: string) => BOT_RIVALRIES.map(r => r.pair[0] === name ? r.pair[1] : r.pair[1] === name ? r.pair[0] : undefined).find(Boolean);
const rivalry = (name: string) => BOT_RIVALRIES.find(r => r.pair.includes(name))?.lines[name];
/** A line as written, with the marks the match strips made readable. */
const shown = (line: string) => line.replace(/^~/, '').replaceAll('{you}', 'YOU');

const MOMENTS: Readonly<Record<string, string>> = {
  join: 'Joining', kill: 'A kill', killPlayer: 'Killing a player', death: 'Dying', revenge: 'Getting one back', idle: 'Nothing going on', defend: 'Standing up for a teammate',
  leading: 'Well ahead', trailing: 'Well behind', won: 'Won', lost: 'Lost', taunted: 'Insulted by a player', praised: 'Praised by a player', hushed: 'Told to shut up',
  deathAgain: 'Killed by the same enemy again', dominate: 'Killing the same enemy again', streak: 'A run of kills', flame: 'Flaming a teammate', flamed: 'Being flamed',
};
const RUNGS: Readonly<Record<string, readonly string[]>> = {
  deathAgain: ['2nd time', '3rd', '4th', '5th', '6th and on'], dominate: ['2nd time', '3rd', '4th', '5th and on'], streak: ['3 kills', '5 kills', '8 kills'],
  flame: ['1st time', '2nd', '3rd and on'], flamed: ['1st time', '2nd', '3rd and on'],
};
const TRAITS: readonly (readonly [keyof Pick<BotCharacter, 'temper' | 'bravado' | 'chatty'>, string, string])[] = [
  ['temper', 'Temper', 'Tilts when the same enemy kills it again, and flames teammates'],
  ['bravado', 'Bravado', 'Plays bolder and leaves cover sooner'],
  ['chatty', 'Chatty', 'How often it has something to say'],
];
const times = (value: number) => `×${value.toFixed(2).replace(/0$/, '')}`;
const percent = (value: number) => `${Math.round(value * 100)}%`;
/** What sets a talent apart from an ordinary bot, in the order a player would feel it. */
const skill = (t: BotTalent): readonly (readonly [string, string])[] => [
  ['First shot delay', times(t.reaction)], ['Aim error', times(t.aim)], ['Spots a target', times(t.notice)],
  ['Head shots', t.head ? `${percent(t.head)} of bursts` : 'none'], ['Recoil felt', percent(t.control)], ['Aim lost moving', percent(t.moving)],
  ['Rattled by fire', percent(t.nerve)], ['Hears footsteps', times(t.ears)], ['Waits its turn', t.eager ? 'no' : 'yes'],
];

function Lines({ lines }: { lines: readonly string[] }) {
  return <ul className="bot-lines">{lines.map(line => <li key={line} data-team={line.startsWith('~') || undefined} data-crude={isCrudeChat(line) || undefined}>{shown(line)}</li>)}</ul>;
}

function NamedBot({ name, talent, character }: typeof NAMED[number]) {
  const rival = rivalOf(name), words = rivalry(name), star = talent.level > 0;
  return <article className="bot-card" data-bot={name} data-level={talent.level}>
    <header>
      <span className="bot-face" aria-hidden="true">{name[0]}</span>
      <div><h3>{name}</h3><p>{star ? '★ ' : ''}{talent.title}{star ? ` · level ${talent.level}` : ''}{rival ? ` · rival of ${rival}` : ''}</p></div>
      <strong className="bot-rating" title="Shown beside its name on the scoreboard">{talent.rating}</strong>
    </header>
    <p className="bot-quote">“{shown(character.lines.join[0])}”</p>
    <div className="bot-traits">{TRAITS.map(([key, label, detail]) => <div key={key} title={detail}><span>{label}</span><meter min={0} max={1} value={character[key]} aria-label={`${label} ${percent(character[key])}`} /><em>{percent(character[key])}</em></div>)}</div>
    <dl className="bot-skill">{skill(talent).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <details className="bot-words"><summary>Everything {name} says</summary>
      {CHAT_EVENTS.map(event => <section key={event}><h4>{MOMENTS[event]}</h4><Lines lines={character.lines[event]} /></section>)}
      {CHAT_LADDERS.map(event => <section key={event}><h4>{MOMENTS[event]}</h4>{character.ladders[event].map((pool, rung) => <div key={rung} className="bot-rung"><span>{RUNGS[event][rung]}</span><Lines lines={pool} /></div>)}</section>)}
      {rival && words && <section><h4>About {rival}</h4><div className="bot-rung"><span>Kills them</span><Lines lines={words.kill} /></div><div className="bot-rung"><span>Killed by them</span><Lines lines={words.death} /></div></section>}
    </details>
  </article>;
}

const CALLS: Readonly<Record<string, string>> = { contact: 'Seeing somebody', reloading: 'Reloading', hurt: 'Hit', kill: 'A kill', retreat: 'Falling back', idle: 'Nothing going on' };
function Operator({ operator }: { operator: KiteOperator }) {
  const { name, title, skill: talent, about, lines, style, armament, call, takes, commander } = operator;
  return <article className="bot-card" data-operator={name}>
    <header>
      <span className="bot-face" aria-hidden="true">{name[0]}</span>
      <div><h3>{name}</h3><p>◆ {title} · {armament.map(choice => itemById(choice.variant)?.name).join(', ')}</p></div>
      <strong className="bot-rating" title="Shown beside its name on the scoreboard">{talent.rating}</strong>
    </header>
    <p className="bot-quote">“{style.tagline}”</p>
    <p>{about}</p>
    <dl className="bot-skill">{skill(talent).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <details className="bot-words"><summary>Everything {name} says</summary>
      {call && <section><h4>Before opening fire</h4><Lines lines={[call.line]} /></section>}
      {commander && <><section><h4>First landing</h4><Lines lines={[commander.arrives]} /></section><section><h4>Coming back</h4><Lines lines={commander.returns} /></section>{commander.orders && <section><h4>Picking somebody out</h4><Lines lines={commander.orders} /></section>}</>}
      {takes && <section><h4>Taking a player’s gun</h4><Lines lines={takes.says} /></section>}
      {Object.entries(lines).map(([event, pool]) => pool?.length ? <section key={event}><h4>{CALLS[event] ?? event}</h4><Lines lines={pool} /></section> : null)}
    </details>
  </article>;
}

/** Debug › Bot gallery: every named bot with its skill, character and lines, and what the ordinary ones are. */
export default function BotGallery() {
  const [filter, setFilter] = useState<Filter>('all');
  const named = NAMED.filter(bot => filter === 'all' || (filter === 'stars' ? bot.talent.level > 0 : filter === 'duds' && bot.talent.level === 0));
  return <div className="bot-gallery">
    <header className="bot-gallery-head">
      <div><h2>Bot gallery</h2><p>The {NAMED.length} named bots that can turn up in a Team Deathmatch, Hardpoint or Free-for-All match, best first, and the ordinary ones around them. <span className="bot-key" data-team>Green</span> lines go to the bot's own team only; <span className="bot-key" data-crude>underlined</span> ones are hidden by the Clean chat setting. YOU stands for the other party.</p></div>
      <div role="group" aria-label="Show">{FILTERS.map(([id, label]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}</div>
    </header>
    {named.length > 0 && <div className="bot-cards">{named.map(bot => <NamedBot key={bot.name} {...bot} />)}</div>}
    {(filter === 'all' || filter === 'kite') && <section className="bot-ordinary" aria-label="Black Kite’s operators">
      <h3>Black Kite’s operators</h3>
      <p>Who the Armed Forces meet in Not a Drill: one or two of them in a small match, two or three in a large one, each in an ordinary soldier’s place. They talk on the radio and never type in the chat.</p>
      <div className="bot-cards">{KITE_OPERATORS.map(operator => <Operator key={operator.name} operator={operator} />)}</div>
      <h3>Black Kite’s commanders</h3>
      <p>One of them comes into every Not a Drill match about a third of the way through, usually Shrike. He takes the place of a soldier who has just been killed, and when he is killed himself he is back half a minute later. For ten seconds after that Black Kite’s aim is off.</p>
      <div className="bot-cards">{KITE_COMMANDERS.map(operator => <Operator key={operator.name} operator={operator} />)}</div>
    </section>}
    {(filter === 'all' || filter === 'ordinary') && <section className="bot-ordinary" aria-label="Ordinary bots">
      <h3>Ordinary bots</h3>
      <p>Everybody else. They have a rank, which sets their rating and their aim, and a callsign with the rank's title in front. They shout in a fight but never type in the chat, and none has a character of its own.</p>
      <div className="bot-cards">{BOT_RANKS.map(rank => <article key={rank.id} className="bot-card" data-rank={rank.id}>
        <header><span className="bot-face" aria-hidden="true">{rank.title.opposition[0]}</span><div><h3>{rank.title.opposition}</h3><p>{rank.title.forces} in the Armed Forces</p></div><strong className="bot-rating">{botRating(rank.grade, undefined)}</strong></header>
        <dl className="bot-skill">{([['Aim error', times(rank.aim)], ['First shot delay', `${rank.reaction >= 0 ? '+' : '−'}${Math.abs(rank.reaction).toFixed(2)} s`], ['Leads a mover', percent(rank.lead)], ['Armour', times(rank.armor)], ['Dressings', String(rank.medkits)]] as const).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </article>)}</div>
      <dl className="bot-names"><div><dt>Callsigns</dt><dd>{CALLSIGNS.join(', ')}</dd></div><div><dt>Armed Forces names</dt><dd>{FORCES_NAMES.join(', ')}</dd></div></dl>
    </section>}
  </div>;
}
