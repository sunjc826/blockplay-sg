import { useSyncExternalStore } from 'react';
import { MenuSelect } from './MenuControls';
import './graphics-settings.css';
import { BOT_LOBBY_LIMITS, getBotLobbySettings, setBotLobbySettings, subscribeBotLobbySettings } from '../game/bot-lobby-setting';

const CHANCES = [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1];
const COUNTS = Array.from({ length: BOT_LOBBY_LIMITS.most + 1 }, (_, n) => n);
const LEVELS = [[1, 'Level 1: a good shot'], [2, 'Level 2: dangerous'], [3, 'Level 3: the best there is']] as const;
const percent = (share: number) => share === 0 ? 'Never' : share === 1 ? 'Always' : `${Math.round(share * 100)}%`;

/** Settings › Gameplay: how often a match's bots include a named star or a dud, how many, and how good. */
export default function BotLobbySettings() {
  const lobby = useSyncExternalStore(subscribeBotLobbySettings, getBotLobbySettings, getBotLobbySettings);
  return <div className="armory-settings-group graphics-settings bot-lobby-settings">
    <h2>Star and dud bots</h2>
    <p>Most bots in a match are ordinary. Now and then one is a star, far better than the rest whatever its role, or a dud, far worse. Each goes by a name of its own and shows its rating on the scoreboard. Applies to Team Deathmatch, Hardpoint and Free-for-All from the next match you start or host; the bots a match starts with stay for all of it.</p>
    <div className="graphics-rows">
      <label><span>Most stars in a match<small>Set to None for no stars at all.</small></span>
        <MenuSelect data-lobby="stars" value={lobby.stars} onChange={e => setBotLobbySettings({ stars: Number(e.target.value) })}>
          {COUNTS.map(n => <option key={n} value={n}>{n === 0 ? 'None' : n}</option>)}</MenuSelect></label>
      <label><span>Chance of each star<small>Each place for a star is filled, or not, on its own.</small></span>
        <MenuSelect data-lobby="star" value={lobby.star} disabled={!lobby.stars} onChange={e => setBotLobbySettings({ star: Number(e.target.value) })}>
          {CHANCES.map(c => <option key={c} value={c}>{percent(c)}</option>)}</MenuSelect></label>
      <label><span>Best a star can be<small>Higher levels are rarer and react, aim and spot faster.</small></span>
        <MenuSelect data-lobby="top" value={lobby.top} disabled={!lobby.stars} onChange={e => setBotLobbySettings({ top: Number(e.target.value) as 1 | 2 | 3 })}>
          {LEVELS.map(([level, name]) => <option key={level} value={level}>{name}</option>)}</MenuSelect></label>
      <label><span>Most duds in a match<small>Set to None for no duds at all.</small></span>
        <MenuSelect data-lobby="duds" value={lobby.duds} onChange={e => setBotLobbySettings({ duds: Number(e.target.value) })}>
          {COUNTS.map(n => <option key={n} value={n}>{n === 0 ? 'None' : n}</option>)}</MenuSelect></label>
      <label><span>Chance of each dud<small>Each place for a dud is filled, or not, on its own.</small></span>
        <MenuSelect data-lobby="dud" value={lobby.dud} disabled={!lobby.duds} onChange={e => setBotLobbySettings({ dud: Number(e.target.value) })}>
          {CHANCES.map(c => <option key={c} value={c}>{percent(c)}</option>)}</MenuSelect></label>
    </div>
  </div>;
}
