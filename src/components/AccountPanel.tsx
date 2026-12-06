import { useState, type FormEvent } from 'react';
import { changePassword, chooseSave, deleteAccount, dismissAccountNotice, forgotPassword, resetPassword, setEmail, setProfilePublic, signIn, signOut, syncNow, useAccount, viewProfile } from '../lib/account';
import { MIN_PASSWORD, NAME_RULE } from '../lib/account-save';
import { restoreProfile } from '../game/armory-state';
import { progression } from '../game/progression';
import FriendsPanel from './FriendsPanel';
import './account.css';

const levelOf = (raw: string | null) => raw ? `Level ${progression(restoreProfile(raw).xp).level}` : 'no progress yet';

/** Both this browser and the account hold progress, or the account has moved on: the player says which continues. */
function SaveChoice() {
  const account = useAccount();
  if (!account.choice && !account.stale) return null;
  const look = 'ui-button ui-button-secondary';
  return <div className="account-choice">
    {account.choice
      ? <p><strong>Which save continues?</strong> This device has {levelOf(account.choice.local)}; your account has {levelOf(account.choice.remote)}. The other one is replaced.</p>
      : <p><strong>Your account has a newer save</strong> from another device. Nothing is sent from here until you choose.</p>}
    <div className="account-actions">
      <button type="button" className={look} disabled={account.busy} data-account-choice="remote" onClick={() => void chooseSave('remote')}>{account.choice ? 'Use the account’s save' : 'Load it (reloads the page)'}</button>
      <button type="button" className={look} disabled={account.busy} data-account-choice="local" onClick={() => void chooseSave('local')}>Keep this device’s save</button>
    </div>
  </div>;
}

/** Open another player's profile by their exact name. There is no listing or partial search of names. */
export function FindPlayer({ look }: { look?: string }) {
  const [wanted, setWanted] = useState(''), [bad, setBad] = useState(false);
  return <form className="account-find" data-account-find onSubmit={event => { event.preventDefault(); event.stopPropagation(); setBad(!viewProfile(wanted)); }}>
    <label>Find a player by exact name<input autoCapitalize="none" spellCheck={false} maxLength={20} required value={wanted} aria-invalid={bad} onChange={event => { setWanted(event.target.value); setBad(false); }} /></label>
    <button type="submit" className={look}>View profile</button>
  </form>;
}

/**
 * Sign in, create an account, or manage the one signed in. `plain` leaves the buttons to the host's styling.
 * The Account page lays the signed-in controls out as separate cards, one `part` each.
 */
export default function AccountPanel({ plain = false, part = 'all' }: { plain?: boolean; part?: 'all' | 'identity' | 'profile' | 'security' }) {
  const account = useAccount();
  const [mode, setMode] = useState<'signin' | 'create' | 'forgot'>('signin'), [name, setName] = useState(''), [password, setPassword] = useState(''), [email, setEmailText] = useState('');
  const create = mode === 'create';
  const [current, setCurrent] = useState(''), [next, setNext] = useState(''), [confirm, setConfirm] = useState(''), [done, setDone] = useState(''), [mailPassword, setMailPassword] = useState('');
  // Fetched only once the section is opened; it opens itself when a request is waiting.
  const [friendsOpen, setFriendsOpen] = useState(account.friendRequests > 0);
  const primary = plain ? undefined : 'ui-button ui-button-primary', secondary = plain ? undefined : 'ui-button ui-button-secondary';
  if (!account.available) return <p className="account-note">Accounts need the online game. This copy keeps everything in this browser.</p>;
  const submit = async (event: FormEvent) => { event.preventDefault(); if (await signIn(name, password, create, email)) { setPassword(''); setEmailText(''); } };
  const forgot = async (event: FormEvent) => { event.preventDefault(); if (await forgotPassword(email)) setMode('signin'); };
  if (!account.name && mode === 'forgot') return <form className="account-panel" onSubmit={forgot} data-account="forgot">
    <p className="account-note">Enter the recovery address you confirmed for your account. A link to choose a new password is mailed to it. An account without a confirmed address cannot be reset.</p>
    <label>Recovery email<input name="email" type="email" autoComplete="email" maxLength={254} required value={email} onChange={event => setEmailText(event.target.value)} /></label>
    {account.problem && <p role="alert" className="account-problem">{account.problem}</p>}
    <div className="account-actions">
      <button type="submit" className={primary} disabled={account.busy}>{account.busy ? 'Working…' : 'Send reset link'}</button>
      <button type="button" className={secondary} disabled={account.busy} onClick={() => setMode('signin')}>Back to sign in</button>
    </div>
  </form>;
  if (!account.name) return <form className="account-panel" onSubmit={submit} data-account="signed-out">
    {(create || !plain) && <p className="account-note">{create
      ? 'Your progress on this device becomes the account’s save. An email address is optional: without a confirmed one, a forgotten password cannot be reset.'
      : 'Without an account everything stays in this browser, as it always has. An account keeps a copy online, so you can carry on from another device.'}</p>}
    <label>Name<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} required value={name} onChange={event => setName(event.target.value)} /></label>
    <label>Password<input name="password" type="password" autoComplete={create ? 'new-password' : 'current-password'} minLength={create ? MIN_PASSWORD : undefined} maxLength={128} required value={password} onChange={event => setPassword(event.target.value)} /></label>
    {create && <label>Recovery email (optional)<input name="email" type="email" autoComplete="email" maxLength={254} value={email} onChange={event => setEmailText(event.target.value)} /></label>}
    {create && <small>Name: {NAME_RULE}. Password: at least {MIN_PASSWORD} characters. The email address is used only to reset the password; a confirmation link is mailed to it.</small>}
    {account.problem && <p role="alert" className="account-problem">{account.problem}</p>}
    <div className="account-actions">
      <button type="submit" className={primary} disabled={account.busy}>{account.busy ? 'Working…' : create ? 'Create account' : 'Sign in'}</button>
      <button type="button" className={secondary} disabled={account.busy} onClick={() => setMode(create ? 'signin' : 'create')}>{create ? 'I have an account' : 'Create an account'}</button>
      {!create && <button type="button" className={secondary} disabled={account.busy} onClick={() => setMode('forgot')}>Forgot password</button>}
    </div>
  </form>;
  const change = async (event: FormEvent) => { event.preventDefault(); setDone(''); if (await changePassword(current, next)) { setCurrent(''); setNext(''); setDone('Password changed. Other devices need to sign in again.'); } };
  const recover = async (event: FormEvent) => { event.preventDefault(); if (await setEmail(email, mailPassword)) { setEmailText(''); setMailPassword(''); } };
  const forget = async () => { if (await setEmail(null, mailPassword)) setMailPassword(''); };
  const remove = async (event: FormEvent) => { event.preventDefault(); if (await deleteAccount(confirm)) setConfirm(''); };
  const show = (wanted: typeof part) => part === 'all' || part === wanted;
  return <div className="account-panel" data-account="signed-in" data-account-part={part}>
    {show('identity') && <>
    <p className="account-note">Signed in as <strong data-account-name>{account.name}</strong>. Progress and settings are copied to the account as you play{account.savedAt ? `; last checked ${new Date(account.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}. Graphics and performance settings stay with each device.</p>
    {(account.choice || account.stale) && <p className="account-note"><strong>Nothing is being copied yet.</strong> Choose which save continues, at the bottom of the screen.</p>}
    {account.problem && <p role="alert" className="account-problem">{account.problem}</p>}
    {done && <p className="account-note" role="status">{done}</p>}
    <div className="account-actions">
      <button type="button" className={secondary} disabled={account.busy} onClick={() => void syncNow()}>Sync now</button>
      <button type="button" className={secondary} disabled={account.busy} onClick={() => void signOut()}>Sign out</button>
    </div>
    <small>Signing out keeps this device’s save and stops copying it.{account.review ? ' It also removes level-review access from this browser.' : ''}</small>
    </>}
    {part === 'all' && <>
    <details data-account-friends open={friendsOpen} onToggle={event => setFriendsOpen(event.currentTarget.open)}><summary>Friends{account.friendRequests ? `: ${account.friendRequests} request${account.friendRequests > 1 ? 's' : ''} waiting` : ''}</summary>{friendsOpen && <FriendsPanel look={secondary} />}</details>
    <details data-account-profile><summary>Profile: {account.profilePublic ? 'visible to other players' : 'hidden'}</summary><div className="account-panel">
      <p className="account-note">In online rooms you go by your account name, marked as signed in. Other players can open your profile from there or by your name: it shows your name, rank, level, experience and the day you joined, nothing else.</p>
      <label className="account-check"><input type="checkbox" checked={account.profilePublic} disabled={account.busy} onChange={event => void setProfilePublic(event.target.checked)} />Let other players see my profile</label>
      <div className="account-actions"><button type="button" className={secondary} onClick={() => viewProfile(account.name!)}>View my profile</button></div>
      <FindPlayer look={secondary} />
    </div></details>
    </>}
    {part === 'profile' && <>
      <p className="account-note">In online rooms you go by your account name, marked as signed in. Other players can open your profile from there or by your name: it shows your name, rank, level, experience and the day you joined, nothing else.</p>
      <label className="account-check"><input type="checkbox" checked={account.profilePublic} disabled={account.busy} onChange={event => void setProfilePublic(event.target.checked)} />Let other players see my profile</label>
      <div className="account-actions"><button type="button" className={secondary} onClick={() => viewProfile(account.name!)}>View my profile</button></div>
      <FindPlayer look={secondary} />
    </>}
    {part !== 'all' && part !== 'identity' && account.problem && <p role="alert" className="account-problem">{account.problem}</p>}
    {show('security') && <>
      {part === 'security' && done && <p className="account-note" role="status">{done}</p>}
    <details data-account-email><summary>Recovery email{account.email ? `: ${account.email}` : account.emailPending ? ': waiting for confirmation' : ': none'}</summary><form onSubmit={recover}>
      <p className="account-note">{account.email ? <>A forgotten password can be reset through <strong>{account.email}</strong>. </> : 'Without a confirmed address a forgotten password cannot be reset. '}{account.emailPending && <>A confirmation link was mailed to <strong>{account.emailPending}</strong>; it works for a day. </>}Only a short hint of the address is kept, so it is typed again to reset.</p>
      <label>{account.email ? 'New recovery email' : 'Recovery email'}<input name="email" type="email" autoComplete="email" maxLength={254} required value={email} onChange={event => setEmailText(event.target.value)} /></label>
      <label>Password<input type="password" autoComplete="current-password" required value={mailPassword} onChange={event => setMailPassword(event.target.value)} /></label>
      <div className="account-actions">
        <button type="submit" className={secondary} disabled={account.busy}>Send confirmation link</button>
        {(account.email || account.emailPending) && <button type="button" className={secondary} disabled={account.busy || !mailPassword} onClick={() => void forget()}>Remove address</button>}
      </div>
    </form></details>
    <details><summary>Change password</summary><form onSubmit={change}>
      <label>Current password<input type="password" autoComplete="current-password" required value={current} onChange={event => setCurrent(event.target.value)} /></label>
      <label>New password<input type="password" autoComplete="new-password" minLength={MIN_PASSWORD} maxLength={128} required value={next} onChange={event => setNext(event.target.value)} /></label>
      <button type="submit" className={secondary} disabled={account.busy}>Change password</button>
    </form></details>
    <details><summary>Delete account</summary><form onSubmit={remove}>
      <p className="account-note">Removes the account and its online save for good. This device keeps its own save.</p>
      <label>Password<input type="password" autoComplete="current-password" required value={confirm} onChange={event => setConfirm(event.target.value)} /></label>
      <button type="submit" className={secondary} disabled={account.busy}>Delete account</button>
    </form></details>
    </>}
  </div>;
}

/** A link from a reset mail: choose the new password here, on whichever screen the link opened. */
function ResetPassword() {
  const account = useAccount(), [next, setNext] = useState('');
  return <form className="account-choice account-panel" data-account="reset" onSubmit={event => { event.preventDefault(); void resetPassword(next); }}>
    <p><strong>Choose a new password.</strong> Every device signed in to the account is signed out, and this one is signed in.</p>
    <label>New password<input type="password" autoComplete="new-password" minLength={MIN_PASSWORD} maxLength={128} required autoFocus value={next} onChange={event => setNext(event.target.value)} /></label>
    <div className="account-actions">
      <button type="submit" className="ui-button ui-button-primary" disabled={account.busy}>{account.busy ? 'Working…' : 'Change password'}</button>
      <button type="button" className="ui-button ui-button-secondary" disabled={account.busy} onClick={dismissAccountNotice}>Not now</button>
    </div>
  </form>;
}

/** On every screen: the save question cannot wait in a settings tab, because nothing is copied until it is answered. Mail links and their outcomes land here too. */
export function AccountNotice() {
  const account = useAccount();
  const reset = account.link?.kind === 'reset', saves = !!account.name && (!!account.choice || account.stale);
  if (!reset && !saves && !account.notice) return null;
  return <aside className="account-notice" aria-live="polite">
    {reset ? <ResetPassword /> : saves && <SaveChoice />}
    {account.notice && <div className="account-choice"><p role="status" data-account-notice>{account.notice}</p><div className="account-actions"><button type="button" className="ui-button ui-button-secondary" onClick={dismissAccountNotice}>OK</button></div></div>}
    {(reset || saves) && account.problem && <p role="alert" className="account-problem">{account.problem}</p>}
  </aside>;
}
