import { useSyncExternalStore } from 'react';
import { MenuSelect } from './MenuControls';
import './graphics-settings.css';
import { BOT_LOBBY_LIMITS, getBotLobbySettings, setBotLobbySettings, subscribeBotLobbySettings, type BotSide } from '../game/bot-lobby-setting';
import { BOT_TALENTS } from '../game/bot-talent';
import { getBotChatMode, setBotChatMode, subscribeBotChatMode, type BotChatMode } from '../game/bot-chat-setting';

const CHANCES = [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1];
const COUNTS = Array.from({ length: BOT_LOBBY_LIMITS.most + 1 }, (_, n) => n);
const LEVELS = BOT_TALENTS.filter(talent => talent.level > 0);
const percent = (share: number) => share === 0 ? 'Never' : share === 1 ? 'Always' : `${Math.round(share * 100)}%`;
const SIDES: readonly (readonly [BotSide, string, string])[] = [
  ['enemy', 'Against you', 'The other team, and every bot in a free-for-all.'],
  ['friendly', 'On your side', 'Your own team. In a shared match, the host’s team.'],
];

/** Settings › Gameplay: how often each side's bots include a named star or a dud, how many, and how good. */
export default function BotLobbySettings() {
  const lobby = useSyncExternalStore(subscribeBotLobbySettings, getBotLobbySettings, getBotLobbySettings);
  const chat = useSyncExternalStore(subscribeBotChatMode, getBotChatMode, getBotChatMode);
  return <div className="armory-settings-group graphics-settings bot-lobby-settings">
    <h2>Star and dud bots</h2>
    <p>Most bots in a match are ordinary. Now and then one is a star, far better than the rest whatever its role, or a dud, far worse. Each goes by a name of its own and shows its rating on the scoreboard, from 1600 for a star up to 3000 for a world champion. Applies to Team Deathmatch, Hardpoint and Free-for-All from the next match you start or host; the bots a match starts with stay for all of it.</p>
    <div className="graphics-rows">
      <label><span>Bot chat<small>The named bots type into the match chat, and most of them trash talk. Clean hides the lines that swear or go for your mother.</small></span>
        <MenuSelect data-lobby="chat" value={chat} onChange={e => setBotChatMode(e.target.value as BotChatMode)}>
          <option value="full">Full</option><option value="clean">Clean</option><option value="off">Off</option></MenuSelect></label>
    </div>
    {SIDES.map(([side, title, note]) => { const s = lobby[side], set = (change: Parameters<typeof setBotLobbySettings>[1]) => setBotLobbySettings(side, change); return <div key={side} className="graphics-rows" data-lobby-side={side}>
      <h3>{title}<small> {note}</small></h3>
      <label><span>Most stars<small>Set to None for no stars at all.</small></span>
        <MenuSelect data-lobby="stars" value={s.stars} onChange={e => set({ stars: Number(e.target.value) })}>
          {COUNTS.map(n => <option key={n} value={n}>{n === 0 ? 'None' : n}</option>)}</MenuSelect></label>
      <label><span>Chance of each star<small>Each place for a star is filled, or not, on its own.</small></span>
        <MenuSelect data-lobby="star" value={s.star} disabled={!s.stars} onChange={e => set({ star: Number(e.target.value) })}>
          {CHANCES.map(c => <option key={c} value={c}>{percent(c)}</option>)}</MenuSelect></label>
      <label><span>Weakest a star can be<small>Stars are drawn from this level up to the strongest below; higher levels are rarer.</small></span>
        <MenuSelect data-lobby="from" value={s.from} disabled={!s.stars} onChange={e => set({ from: Number(e.target.value) })}>
          {LEVELS.map(t => <option key={t.level} value={t.level}>{t.rating} · {t.title}</option>)}</MenuSelect></label>
      <label><span>Strongest a star can be<small>Set both to the same level to always get that one.</small></span>
        <MenuSelect data-lobby="to" value={s.to} disabled={!s.stars} onChange={e => set({ to: Number(e.target.value) })}>
          {LEVELS.map(t => <option key={t.level} value={t.level}>{t.rating} · {t.title}</option>)}</MenuSelect></label>
      <label><span>Most duds<small>Set to None for no duds at all.</small></span>
        <MenuSelect data-lobby="duds" value={s.duds} onChange={e => set({ duds: Number(e.target.value) })}>
          {COUNTS.map(n => <option key={n} value={n}>{n === 0 ? 'None' : n}</option>)}</MenuSelect></label>
      <label><span>Chance of each dud<small>Each place for a dud is filled, or not, on its own.</small></span>
        <MenuSelect data-lobby="dud" value={s.dud} disabled={!s.duds} onChange={e => set({ dud: Number(e.target.value) })}>
          {CHANCES.map(c => <option key={c} value={c}>{percent(c)}</option>)}</MenuSelect></label>
    </div>; })}
  </div>;
}
