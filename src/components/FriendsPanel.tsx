import { useEffect, useState, type FormEvent } from 'react';
import { friendAction, loadFriends, recentPlayers, useAccount, viewProfile, type FriendAction, type Relation } from '../lib/account';
import { accountName } from '../lib/account-save';

const ACTIONS: Record<Relation, [FriendAction, string][]> = {
  self: [], none: [['add', 'Add friend'], ['block', 'Block']], outgoing: [['remove', 'Cancel request'], ['block', 'Block']],
  incoming: [['add', 'Accept'], ['remove', 'Decline'], ['block', 'Block']], friend: [['remove', 'Remove friend'], ['block', 'Block']], blocked: [['unblock', 'Unblock']],
};
/** What the signed-in player can do about another, given how they stand. */
export function FriendButtons({ name, relation, look, onDone }: { name: string; relation: Relation; look?: string; onDone?: () => void }) {
  const { busy } = useAccount();
  return <>{ACTIONS[relation].map(([action, label]) => <button key={action} type="button" className={look} disabled={busy} data-friend-action={action}
    onClick={() => void friendAction(name, action).then(ok => { if (ok) onDone?.(); })}>{label}</button>)}</>;
}

function Row({ name, relation, look }: { name: string; relation: Relation; look?: string }) {
  return <li data-friend={name} data-relation={relation}>
    <button type="button" className="player-name" onClick={() => viewProfile(name)}>{name}</button>
    <span className="account-actions"><FriendButtons name={name} relation={relation} look={look} /></span>
  </li>;
}

/** Friends, requests both ways, players met in rooms and the block list, for the signed-in account. */
export default function FriendsPanel({ look }: { look?: string }) {
  const account = useAccount(), lists = account.friends;
  const [wanted, setWanted] = useState(''), [recent, setRecent] = useState<string[]>([]);
  useEffect(() => { void loadFriends(); setRecent(recentPlayers()); }, [account.name]);
  const add = async (event: FormEvent) => { event.preventDefault(); if (await friendAction(wanted, 'add')) setWanted(''); };
  if (!lists) return <p className="account-note" role="status">Loading friends…</p>;
  const known = new Set([...lists.friends, ...lists.incoming, ...lists.outgoing, ...lists.blocked].map(accountName));
  const met = recent.filter(name => !known.has(accountName(name)));
  const section = (title: string, names: string[], relation: Relation, empty?: string) => (names.length || empty) && <section data-friend-list={relation}>
    <h4>{title}{names.length ? ` (${names.length})` : ''}</h4>
    {names.length ? <ul className="friend-list">{names.map(name => <Row key={name} name={name} relation={relation} look={look} />)}</ul> : <p className="account-note">{empty}</p>}
  </section>;
  return <div className="account-panel friends-panel">
    {section('Requests for you', lists.incoming, 'incoming')}
    {section('Friends', lists.friends, 'friend', 'No friends yet. Add a player by their exact name, or from a room you played in.')}
    <form className="account-find" data-friend-add onSubmit={add}>
      <label>Add a friend by exact name<input autoCapitalize="none" spellCheck={false} maxLength={20} required value={wanted} onChange={event => setWanted(event.target.value)} /></label>
      <button type="submit" className={look} disabled={account.busy}>Send request</button>
    </form>
    {section('Waiting for their answer', lists.outgoing, 'outgoing')}
    {section('Played with recently', met, 'none')}
    {section('Blocked', lists.blocked, 'blocked')}
    <small>A request can be accepted or declined; nobody is told when they are declined, removed or blocked. Someone you block cannot see your profile or send you requests. Recently played is kept in this browser only.</small>
  </div>;
}
