import { useState } from 'react';
import type { ArmoryStore } from '../game/use-armory';
import { progression } from '../game/progression';
import { rankInsignia } from '../game/rank-insignia';
import { guestName, setGuestName, useAccount, usePlayer } from '../lib/account';
import AccountPanel, { FindPlayer } from './AccountPanel';
import FriendsPanel from './FriendsPanel';
import RankBadge from './RankBadge';
import './account.css';

/**
 * The Account page. Everyone has an account here: a guest's lives in this
 * browser only, and signing in keeps a copy online and adds friends and a
 * profile other players can open.
 */
export default function AccountScreen({ store }: { store: ArmoryStore }) {
  const account = useAccount(), player = usePlayer();
  const level = progression(store.profile.xp), rank = rankInsignia(level.level, store.profile.rankSet);
  const [roomName, setRoomName] = useState(guestName);
  const look = 'ui-button ui-button-secondary';
  return <div className="armory-settings account-screen" data-account-screen={player.guest ? 'guest' : 'account'}>
    <section className="armory-settings-group account-identity">
      <div className="account-identity-head">
        <span className="account-identity-badge" aria-hidden="true"><RankBadge insignia={rank} size={52} /></span>
        <div><h2 data-player-name>{player.name}</h2><p>{player.guest ? 'Guest account' : 'Online account'} · {rank.label} · Level {level.level}</p></div>
      </div>
      {player.guest ? <div className="account-panel">
        <p className="account-note">You are playing as a guest. Your rank, credits, loadouts and settings are saved in this browser only, and stay here whether or not you ever sign in.</p>
        <label>Name shown in online rooms<input autoComplete="nickname" maxLength={20} placeholder="Operator" value={roomName} onChange={event => { setRoomName(event.target.value); setGuestName(event.target.value); }} /></label>
        <small>A guest name is not reserved: anyone can type the same one. Signed-in players are marked in rooms.</small>
      </div> : <AccountPanel part="identity" />}
    </section>
    {!account.available ? <section className="armory-settings-group"><h2>Online account</h2><p>This copy of the game has no account server. Everything stays in this browser.</p></section>
    : player.guest ? <>
      <section className="armory-settings-group"><h2>Sign in or create an account</h2><p>Carry this save to another device, add friends, and get a profile other players can open.</p><AccountPanel /></section>
      <section className="armory-settings-group"><h2>Players</h2><p>Open another player’s profile.</p><div className="account-panel"><FindPlayer look={look} /></div></section>
    </> : <>
      <section className="armory-settings-group" data-account-friends><h2>Friends{account.friendRequests ? ` · ${account.friendRequests} request${account.friendRequests > 1 ? 's' : ''} waiting` : ''}</h2><p>Add players by exact name, or after a room you played in together.</p><FriendsPanel look={look} /></section>
      <section className="armory-settings-group" data-account-profile><h2>Profile</h2><p>{account.profilePublic ? 'Visible to other players.' : 'Hidden from other players, except your friends.'}</p><AccountPanel part="profile" /></section>
      <section className="armory-settings-group"><h2>Security</h2><p>Recovery email, password, and deleting the account.</p><AccountPanel part="security" /></section>
    </>}
  </div>;
}
