import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, X } from 'lucide-react';
import { fetchProfile, useAccount, viewProfile, type PlayerCard } from '../lib/account';
import { progression } from '../game/progression';
import { rankInsignia } from '../game/rank-insignia';
import RankBadge from './RankBadge';
import './account.css';

/** A name the room server vouches for: opens that player's profile. Guests' typed names stay plain text. */
export function PlayerName({ name, account }: { name: string; account?: boolean }) {
  if (!account) return <>{name}</>;
  return <button type="button" className="player-name" data-player={name} title={`${name} is signed in. View profile`} onClick={() => viewProfile(name)}>{name} <BadgeCheck size={14} aria-label="Signed-in account" /></button>;
}

/** The profile opened with `viewProfile`, over whichever screen is showing. */
export default function PlayerProfile() {
  const { viewing } = useAccount();
  const [card, setCard] = useState<PlayerCard | null>(null), [problem, setProblem] = useState(''), [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    setCard(null); setProblem(''); setCopied(false);
    if (!viewing) return;
    let current = true;
    fetchProfile(viewing).then(result => { if (current) setCard(result); }, error => { if (current) setProblem(error instanceof Error ? error.message : 'That profile could not be loaded.'); });
    return () => { current = false; };
  }, [viewing]);
  useEffect(() => { if (viewing && !dialog.current?.open) dialog.current?.showModal(); }, [viewing]);
  if (!viewing) return null;
  const level = card && progression(card.xp), rank = card && level && rankInsignia(level.level, card.rankSet || undefined);
  const link = `${window.location.origin}/?player=${encodeURIComponent(card?.name ?? viewing)}`;
  const copy = async () => { try { await navigator.clipboard.writeText(link); setCopied(true); } catch { setCopied(false); } };
  return <dialog ref={dialog} className="player-profile" aria-label="Player profile" data-profile={card?.name ?? ''} onClose={() => viewProfile(null)} onClick={event => { if (event.target === dialog.current) dialog.current?.close(); }}>
    <button type="button" className="player-profile-close" aria-label="Close profile" onClick={() => dialog.current?.close()}><X size={18} /></button>
    {!card && !problem && <p role="status">Loading profile…</p>}
    {problem && <p role="alert" data-profile-problem>{problem}</p>}
    {card && level && rank && <>
      <div className="player-profile-head">
        <span className="player-profile-badge" aria-hidden="true"><RankBadge insignia={rank} size={56} /></span>
        <div><h2>{card.name}</h2><p>{rank.label} · Level {level.level}</p></div>
      </div>
      <dl>
        <div><dt>Experience</dt><dd>{card.xp.toLocaleString('en')} XP</dd></div>
        <div><dt>Joined</dt><dd>{new Date(card.joined).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })}</dd></div>
      </dl>
      {card.own && <p className="account-note">{card.hidden ? 'Only you can see this. Your profile is hidden from other players (Settings → Account).' : 'This is what other players see. You can hide it in Settings → Account.'}</p>}
      {!card.hidden && <div className="account-actions"><button type="button" className="ui-button ui-button-secondary" onClick={() => void copy()}>{copied ? 'Link copied' : 'Copy profile link'}</button></div>}
    </>}
  </dialog>;
}
