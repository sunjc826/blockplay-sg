import { useStreamerActive } from './StreamerMode';
import { useEffect, useRef, useState } from 'react';
import { ARMORY_CATALOG, SHOP_PLATFORMS } from '../game/armory-catalog';
import { expireRentals, fittedVariantSpec, type ArmoryProfile } from '../game/armory-state';
import { EXTRA_SLOT_ID, isMainWeapon, SIDEARM_FAMILY } from '../game/armory-slots';
import { applyRespawnLoadout, selectedRespawnLoadout, type RespawnLoadoutSelection } from '../game/respawn-loadout';
import { hasItemAccess, rentalTimeLeft } from '../game/weapon-rentals';
import { armoryThumbnailFile } from '../game/armory-thumbnails';
import { orderStreaks, type StreakId, type StreakMode } from '../game/match-streaks';
import { StreakLoadoutSection, streakTitle, type StreakFieldEntry } from './MatchStreaks';
import { LADDER_STEPS, ladderFamily } from '../game/weapon-ladder';
import './respawn-loadout.css';

/** The match's streak rewards, chosen in the locker beside the weapons. */
export interface LockerStreaks { mode: StreakMode; loadout: StreakId[]; locked: boolean; field?: StreakFieldEntry[]; onSave: (ids: StreakId[]) => void }

export default function RespawnLoadoutSelector({ inventory, selected, onSave, onClose, deployment = false, streaks, ladder = false }: {
  /** A weapon ladder: which version of every step's gun to climb with, in place of what to carry. */ ladder?: boolean;
  deployment?: boolean; streaks?: LockerStreaks; inventory: ArmoryProfile; selected: ArmoryProfile;
  onSave: (selection: RespawnLoadoutSelection) => Promise<boolean>; onClose: () => void;
}) {
  const streaming = useStreamerActive();
  const [draft, setDraft] = useState(() => selectedRespawnLoadout(selected));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [rewards, setRewards] = useState(() => orderStreaks(streaks?.loadout ?? []));
  const choosing = !!streaks && !streaks.locked, short = choosing ? 3 - rewards.length : 0;
  const root = useRef<HTMLDivElement>(null), heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const ready = expireRentals(inventory), valid = !!applyRespawnLoadout(ready, draft);
  const availableWeapons = ARMORY_CATALOG.filter(item => item.category === 'weapon' && hasItemAccess(ready, item.id));
  const platforms = SHOP_PLATFORMS.filter(({ family }) => isMainWeapon(family) && availableWeapons.some(item => item.family === family));
  const chooseFamily = (slot: 'main' | 'extra', raw: string) => {
    const family = raw === '' ? null : Number(raw);
    setDraft(current => {
      const carry = { ...current.carry, [slot]: family };
      if (slot === 'main' && family === carry.extra) carry.extra = null;
      const variants = [...current.variants];
      if (family !== null && !hasItemAccess(ready, variants[family])) {
        const first = availableWeapons.find(item => item.family === family);
        if (!first) return current;
        variants[family] = first.id;
      }
      return { carry, variants };
    }); setError('');
  };
  const slot = (title: string, family: number | null, kind?: 'main' | 'extra') => <section className="loadout-choice" key={title}>
    <h3>{title}</h3>
    {kind && streaming && <div aria-label={title+' platform'}>{platforms.map(p => <button type="button" key={p.family}
      data-ai-action={'platform-'+kind+'-'+p.family} data-ai-kind="select" aria-pressed={family === p.family}
      disabled={busy || kind === 'extra' && p.family === draft.carry.main} onClick={()=>chooseFamily(kind,String(p.family))}>{p.name}</button>)}</div>}
    {kind && !streaming && <label>Platform<select disabled={busy} aria-label={`${title} platform`} value={family ?? ''} onChange={event => chooseFamily(kind, event.target.value)}>
      {kind === 'extra' && <option value="">Empty · travel lighter</option>}
      {platforms.map(platform => <option key={platform.family} value={platform.family} disabled={kind === 'extra' && platform.family === draft.carry.main}>{platform.name}</option>)}
    </select></label>}
    {family !== null && <div className="loadout-variants" role="group" aria-label={`${title} variant`}>{availableWeapons.filter(item => item.family === family).map(item => {
      const spec = fittedVariantSpec(item)!;
      return <button type="button" disabled={busy} key={item.id} data-ai-action={"variant-"+item.id} data-ai-kind="equip" data-loadout-variant={item.id} aria-pressed={draft.variants[family] === item.id} onClick={() => { setDraft(current => { const variants = [...current.variants]; variants[family] = item.id; return { ...current, variants }; }); setError(''); }}>
        <img src={`${import.meta.env.BASE_URL}images/armory/${armoryThumbnailFile(item, family)}`} alt="" width={480} height={240} />
        <strong>{item.name}</strong><span>{spec.damage} DMG · {spec.capacity} rounds</span>
        <small>{ready.owned.includes(item.id) ? 'Issued' : rentalTimeLeft(ready.rentals[item.id])}</small>
      </button>;
    })}</div>}
    {family !== null && !hasItemAccess(ready, draft.variants[family]) && <p role="alert">Rental expired. Choose an available weapon.</p>}
  </section>;
  /** One step of the ladder: every version of its gun they own, of either rifle where there are two. */
  const rung = (step: typeof LADDER_STEPS[number], index: number) => {
    const using = ladderFamily(step, [draft.carry.main, ...draft.carry.extra === null ? [] : [draft.carry.extra]]);
    const choose = (family: number, id: string) => { setError(''); setDraft(current => {
      const variants = [...current.variants], carry = { ...current.carry }; variants[family] = id;
      // Of two rifles, the ladder uses the one they carry.
      if (step.families.length > 1) {
        if (step.families.includes(carry.main) || family !== step.families[0]) carry.main = family;
        if (carry.extra !== null && step.families.includes(carry.extra)) carry.extra = null;
      }
      return { carry, variants };
    }); };
    return <section className="loadout-choice" key={step.id}><h3>{index + 1} · {step.name}</h3>
      <div className="loadout-variants" role="group" aria-label={`${step.name} version`}>{availableWeapons.filter(item => step.families.includes(item.family!)).map(item => <button type="button" disabled={busy} key={item.id} data-ai-action={'variant-' + item.id} data-ai-kind="equip"
        data-loadout-variant={item.id} aria-pressed={item.family === using && draft.variants[using] === item.id} onClick={() => choose(item.family!, item.id)}>
        <img src={`${import.meta.env.BASE_URL}images/armory/${armoryThumbnailFile(item, item.family!)}`} alt="" width={480} height={240} />
        <strong>{item.name}</strong><span>{fittedVariantSpec(item)!.damage} DMG · {fittedVariantSpec(item)!.capacity} rounds</span>
        <small>{ready.owned.includes(item.id) ? 'Issued' : rentalTimeLeft(ready.rentals[item.id])}</small>
      </button>)}</div></section>;
  };
  return <div data-ai-screen="loadout" data-ai-title="Deployment locker" ref={root} className="respawn-loadout-screen" role="dialog" aria-modal="true" aria-labelledby="loadout-screen-title" onKeyDown={event => {
    if (event.key === 'Escape') { event.stopPropagation(); onClose(); }
    if (event.key !== 'Tab') return;
    const controls = [...root.current!.querySelectorAll<HTMLElement>('button:not(:disabled), select:not(:disabled), summary')];
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === heading.current)) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }}>
    <div className="respawn-loadout-panel"><header><span>DEPLOYMENT LOCKER</span><h2 ref={heading} tabIndex={-1} id="loadout-screen-title">{ladder?'Choose your guns for the ladder':deployment?'Choose your starting loadout':'Choose your next loadout'}</h2>
      <p>{ladder?`Everybody climbs the same steps. You climb them with these${deployment?'.':', from your next respawn.'}`:deployment?(streaks?`These weapons and ${streakTitle(streaks.mode).toLowerCase()} are what you enter the match with.`:'These weapons are equipped when you enter the match.'):'Queued weapons arrive on your next respawn. Your current life keeps its gear. The fight and respawn timer continue.'}</p>
      <button type="button" data-ai-action="close-loadout" data-ai-kind="navigate" aria-label="Close loadout selector" onClick={onClose}>Close</button></header>
      <div className="respawn-loadout-columns">
        {ladder ? LADDER_STEPS.filter(step => !step.knife).map(rung) : <>
        {slot('Main weapon', draft.carry.main, 'main')}
        {hasItemAccess(ready, EXTRA_SLOT_ID) ? slot('Extra main', draft.carry.extra, 'extra') : <section className="loadout-choice loadout-slot-locked"><h3>Extra main</h3><p>Rent the extra main slot in the Store to carry a second main weapon.</p></section>}
        {slot('Sidearm', SIDEARM_FAMILY)}
        {streaks && <StreakLoadoutSection mode={streaks.mode} draft={rewards} locked={streaks.locked} busy={busy} field={streaks.field} onDraft={ids => { setRewards(ids); setError(''); }} />}
        </>}
      </div>
      <footer><div><p>{error || (!valid ? 'Select available weapons in each carried slot.' : short > 0 ? `${streakTitle(streaks!.mode)}: choose ${short} more.` : 'Only issued weapons and active rentals from your locker are shown.')}</p><small>Your Store loadout stays saved. These choices last for this session.{streaks && ` ${streakTitle(streaks.mode)} are remembered for this mode.`}</small></div>
        <button type="button" onClick={onClose}>Cancel</button><button type="button" data-ai-action="save-loadout" data-ai-kind="equip" data-testid="queue-loadout" disabled={busy || !valid || short > 0} onClick={async () => {
          setBusy(true); setError('');
          try { if (await onSave(draft)) { if (choosing) streaks.onSave(rewards); onClose(); } else setError(deployment ? 'Loadout could not be saved. Check your rental time and try again.' : 'Loadout could not be queued. Check your connection and rental time, then try again.'); }
          catch { setError('Loadout could not be queued. Try again.'); }
          finally { setBusy(false); }
        }}>{busy ? 'Saving…' : deployment ? 'Use for this match' : 'Use on next respawn'}</button></footer>
    </div>
  </div>;
}
