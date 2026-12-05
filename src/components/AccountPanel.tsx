import { useState, type FormEvent } from 'react';
import { changePassword, chooseSave, deleteAccount, signIn, signOut, syncNow, useAccount } from '../lib/account';
import { MIN_PASSWORD, NAME_RULE } from '../lib/account-save';
import { restoreProfile } from '../game/armory-state';
import { progression } from '../game/progression';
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

/** Sign in, create an account, or manage the one signed in. `plain` leaves the buttons to the host's styling. */
export default function AccountPanel({ plain = false }: { plain?: boolean }) {
  const account = useAccount();
  const [create, setCreate] = useState(false), [name, setName] = useState(''), [password, setPassword] = useState('');
  const [current, setCurrent] = useState(''), [next, setNext] = useState(''), [confirm, setConfirm] = useState(''), [done, setDone] = useState('');
  const primary = plain ? undefined : 'ui-button ui-button-primary', secondary = plain ? undefined : 'ui-button ui-button-secondary';
  if (!account.available) return <p className="account-note">Accounts need the online game. This copy keeps everything in this browser.</p>;
  const submit = async (event: FormEvent) => { event.preventDefault(); if (await signIn(name, password, create)) setPassword(''); };
  if (!account.name) return <form className="account-panel" onSubmit={submit} data-account="signed-out">
    {(create || !plain) && <p className="account-note">{create
      ? 'Your progress on this device becomes the account’s save. There is no email on an account, so a forgotten password cannot be reset: keep it somewhere safe.'
      : 'Without an account everything stays in this browser, as it always has. An account keeps a copy online, so you can carry on from another device.'}</p>}
    <label>Name<input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={20} required value={name} onChange={event => setName(event.target.value)} /></label>
    <label>Password<input name="password" type="password" autoComplete={create ? 'new-password' : 'current-password'} minLength={create ? MIN_PASSWORD : undefined} maxLength={128} required value={password} onChange={event => setPassword(event.target.value)} /></label>
    {create && <small>Name: {NAME_RULE}. Password: at least {MIN_PASSWORD} characters.</small>}
    {account.problem && <p role="alert" className="account-problem">{account.problem}</p>}
    <div className="account-actions">
      <button type="submit" className={primary} disabled={account.busy}>{account.busy ? 'Working…' : create ? 'Create account' : 'Sign in'}</button>
      <button type="button" className={secondary} disabled={account.busy} onClick={() => setCreate(!create)}>{create ? 'I have an account' : 'Create an account'}</button>
    </div>
  </form>;
  const change = async (event: FormEvent) => { event.preventDefault(); setDone(''); if (await changePassword(current, next)) { setCurrent(''); setNext(''); setDone('Password changed. Other devices need to sign in again.'); } };
  const remove = async (event: FormEvent) => { event.preventDefault(); if (await deleteAccount(confirm)) setConfirm(''); };
  return <div className="account-panel" data-account="signed-in">
    <p className="account-note">Signed in as <strong data-account-name>{account.name}</strong>. Progress and settings are copied to the account as you play{account.savedAt ? `; last checked ${new Date(account.savedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}. Graphics and performance settings stay with each device.</p>
    {(account.choice || account.stale) && <p className="account-note"><strong>Nothing is being copied yet.</strong> Choose which save continues, at the bottom of the screen.</p>}
    {account.problem && <p role="alert" className="account-problem">{account.problem}</p>}
    {done && <p className="account-note" role="status">{done}</p>}
    <div className="account-actions">
      <button type="button" className={secondary} disabled={account.busy} onClick={() => void syncNow()}>Sync now</button>
      <button type="button" className={secondary} disabled={account.busy} onClick={() => void signOut()}>Sign out</button>
    </div>
    <small>Signing out keeps this device’s save and stops copying it.{account.review ? ' It also removes level-review access from this browser.' : ''}</small>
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
  </div>;
}

/** On every screen: the save question cannot wait in a settings tab, because nothing is copied until it is answered. */
export function AccountNotice() {
  const account = useAccount();
  if (!account.name || !account.choice && !account.stale) return null;
  return <aside className="account-notice" aria-live="polite"><SaveChoice />{account.problem && <p role="alert" className="account-problem">{account.problem}</p>}</aside>;
}
