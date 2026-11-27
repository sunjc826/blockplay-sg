import { useEffect, useLayoutEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AudioLines, Brain, Camera, Check, Crosshair, Eye, Flame, KeyRound, MessageSquare, Mic, Play, Radio, ShieldCheck, X } from 'lucide-react';
import ArmoryInventory from './ArmoryInventory';
import ArmoryShop from './ArmoryShop';
import { useArmory } from '../game/use-armory';
import { MAX_PROFILE_BALANCE, type ArmoryProfile } from '../game/armory-state';
import { MAX_LEVEL, progression } from '../game/progression';
import { DEFAULT_WEBCAM, WEBCAM_QUALITIES, type WebcamQuality } from '../game/facecam/quality';
import { MIC_QUALITIES, DEFAULT_MIC, type MicQuality } from '../lib/streamer-mic';
import { CAST_PERSONAS } from '../game/ai-cast-personas';
import { AIM_MODES, DEFAULT_AIM_MODE } from '../game/streamer-prediction';
import { personaDefaultSkill, streamerSkill, withStreamerSkill } from '../game/streamer-skill';
import { PILOT_SKILLS } from '../game/fps-pilot';
import { LEVELS } from '../game/streamer-familiarity';
import type { StreamSettings } from '../game/streamer-session';
import { castResetTime, type CastQuota, type CastVoiceStatus } from '../lib/cast-client';
import { useModalFocus } from '../lib/use-modal-focus';
import { CastVoiceBudget } from './CastVoiceSwitch';
import { MenuButton, MenuItemCard } from './MenuControls';
import './streamer-setup.css';

export interface StreamerStatus {
  available: boolean;
  model: string;
  provider: string;
  admin: boolean;
  quota: CastQuota;
  voice?: CastVoiceStatus;
}
type Props = {
  status: StreamerStatus | null;
  onStatus: (value: StreamerStatus) => void;
  settings: StreamSettings;
  onSettings: (value: StreamSettings) => void;
  memorySummary: string;
  onForget: () => void;
  onKeepLearning: (keep: boolean) => void;
  usage: string;
  onClose: () => void;
  onStart: (profile: ArmoryProfile) => void;
};
const personas = CAST_PERSONAS.filter(persona => persona.role === 'streamer');
const personaIcons = { pro: Crosshair, rager: Flame, 'comic-streamer': Mic };

async function readStatus(signal: AbortSignal, action = 'status', passphrase?: string): Promise<StreamerStatus> {
  const init: RequestInit = { signal, cache: 'no-store' };
  if (action !== 'status') {
    init.method = 'POST';
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify({passphrase});
  }
  const response = await fetch('/api/ai/' + action, init);
  const data = await response.json().catch(() => null);
  if (!response.ok || typeof data?.streamer?.available !== 'boolean' || !data.quota) {
    throw new Error((data?.error || 'Streamer service unavailable.') + (data?.resetsAt ? ' · Resets at ' + castResetTime(data.resetsAt) : ''));
  }
  return { ...data.streamer, admin: data.admin, quota: data.quota, voice: data.voice };
}

function Setting({icon, title, detail, checked, disabled, change}: {
  icon: ReactNode; title: string; detail?: ReactNode; checked: boolean; disabled?: boolean; change: (value: boolean) => void;
}) {
  return <label className="stream-setup-row">
    {icon}<span><strong>{title}</strong>{detail && <small>{detail}</small>}</span>
    <input type="checkbox" role="switch" aria-label={title} checked={checked} disabled={disabled} onChange={e => change(e.target.checked)} />
  </label>;
}

function SettingSlider({label, names, value, detail, onChange}: {
  label:string; names:readonly string[]; value:number; detail:string; onChange:(index:number) => void;
}) {
  const detailId = useId();
  return <label className="stream-experience-slider">
    <span><strong>{label}</strong><b>{names[value]}</b></span>
    <input type="range" min={0} max={names.length - 1} step={1} value={value}
      aria-label={label} aria-valuetext={names[value]} aria-describedby={detailId}
      onKeyDown={event => event.stopPropagation()} onChange={event => onChange(event.currentTarget.valueAsNumber)}/>
    <small id={detailId}>{detail}</small>
  </label>;
}

export function MicQualitySlider({value = DEFAULT_MIC, change}: {value?: MicQuality; change:(quality: MicQuality) => void}) {
  return <SettingSlider label="Mic quality" names={MIC_QUALITIES} value={MIC_QUALITIES.indexOf(value)}
    detail={{'Budget headset':'Early YouTube sound. Hiss, cable crackle and clipped loud syllables.', 'USB mic':'A little less bass and treble.', Studio:'Full-range streamer voice.'}[value]}
    onChange={index => change(MIC_QUALITIES[index])}/>;
}

export function WebcamQualitySlider({value = DEFAULT_WEBCAM, change}: {value?: WebcamQuality; change:(quality: WebcamQuality) => void}) {
  return <SettingSlider label="Webcam quality" names={WEBCAM_QUALITIES} value={WEBCAM_QUALITIES.indexOf(value)}
    detail={{Budget:'Grainy 240p webcam at 10 fps.', Standard:'Softer picture at up to 18 fps.', Studio:'Clean picture at up to 24 fps.'}[value]}
    onChange={index => change(WEBCAM_QUALITIES[index])}/>;
}

export function StreamerSetup({status, onStatus, settings, onSettings, memorySummary, onForget, onKeepLearning, usage, onClose, onStart}: Props) {
  const dialog = useRef<HTMLElement>(null);
  const armory = useArmory(true);
  const [gearView, setGearView] = useState<'inventory' | 'store' | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);
  const profileForm = useRef<HTMLFormElement>(null);
  const manage = useRef<HTMLButtonElement>(null), back = useRef<HTMLButtonElement>(null);
  const wasManaging = useRef(false);
  useModalFocus(dialog, true, gearView ? () => setGearView(null) : onClose);
  useLayoutEffect(() => {
    if (gearView && !wasManaging.current) back.current?.focus();
    if (!gearView && wasManaging.current) manage.current?.focus();
    wasManaging.current = !!gearView;
  }, [gearView]);

  function applyProfile() {
    const form = profileForm.current;
    if (!form || !form.reportValidity()) return;
    const fields = new FormData(form);
    return armory.setStartingValues(Number(fields.get('level')), Number(fields.get('credits')), Number(fields.get('tokens')));
  }
  const [showLogin, setShowLogin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const accountButton = useRef<HTMLButtonElement>(null);
  const pending = useRef<AbortController | null>(null);

  useEffect(() => {
    const request = new AbortController();
    pending.current = request;
    void readStatus(request.signal).then(onStatus).catch(error => {
      if (!request.signal.aborted) setProblem(error.message);
    });
    return () => pending.current?.abort();
  }, [onStatus]);

  async function authenticate(passphrase?: string) {
    pending.current?.abort();
    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    setProblem('');
    try {
      const next = await readStatus(request.signal, passphrase === undefined ? 'admin/logout' : 'admin/login', passphrase);
      if (request.signal.aborted) return;
      onStatus(next);
      setShowLogin(false);
      accountButton.current?.focus();
    } catch (error) {
      if (!request.signal.aborted) setProblem(error instanceof Error ? error.message : 'Admin sign-in unavailable.');
    } finally {
      if (!request.signal.aborted) setBusy(false);
    }
  }

  const aimMode = settings.aimMode ?? DEFAULT_AIM_MODE;
  const knowledge = LEVELS.indexOf(settings.knowledge ?? LEVELS[0]);
  const quota = status?.quota;
  const limitReached = !!quota && quota.used >= quota.limit;
  const voice = status?.voice;
  if (gearView) return <div className="stream-setup-backdrop"><section className="stream-armory" role="dialog" aria-modal="true" aria-labelledby="stream-armory-title" ref={dialog}>
    <header className="stream-armory-header">
      <MenuButton ref={back} onClick={() => setGearView(null)}>Back to setup</MenuButton>
      <h2 id="stream-armory-title">Streamer armory</h2>
      <div role="group" aria-label="Streamer equipment views">{(['inventory', 'store'] as const).map(view =>
        <MenuButton key={view} aria-pressed={gearView === view} onClick={() => setGearView(view)}>{view === 'store' ? 'Store' : 'Inventory'}</MenuButton>)}</div>
    </header>
    <div className="stream-armory-body" key={gearView}>{gearView === 'inventory'
      ? <ArmoryInventory store={armory} nav={<strong>Inventory</strong>} stateKey="streamer.prep.inventory"/>
      : <ArmoryShop store={armory} nav={<strong>Store</strong>} stateKey="streamer.prep.store"/>}</div>
  </section></div>;
  return <div className="stream-setup-backdrop"><section className="stream-setup" role="dialog" aria-modal="true" aria-labelledby="stream-setup-title" ref={dialog}>
    <div className="stream-setup-scroll">
      <header className="stream-setup-header">
        <MenuButton className="stream-setup-close" aria-label="Close streamer mode" onClick={onClose}><X size={19}/></MenuButton>
        <Radio className="stream-setup-mark" size={27} aria-hidden="true"/>
        <h2 id="stream-setup-title">Streamer mode</h2>
        <p>Watch your streamer play solo with its own wallet and loadout.</p>
      </header>
      <div className="stream-setup-account">
        <div className="stream-account-line">
          <div><ShieldCheck size={19}/><strong>{status ? status.admin ? 'Admin access' : 'Guest access' : 'AI access'}</strong></div>
          <MenuButton ref={accountButton} aria-expanded={status?.admin ? undefined : showLogin} aria-disabled={busy} onClick={() => {
            if (busy) return;
            if (status?.admin) void authenticate();
            else setShowLogin(!showLogin);
          }}><KeyRound size={15}/>{status?.admin ? 'Sign out' : 'Admin sign-in'}</MenuButton>
        </div>
        {quota && <div className="stream-account-quota">
          <span><b>{quota.used.toLocaleString()} / {quota.limit.toLocaleString()}</b> daily AI calls</span>
          <small>{limitReached ? 'Limit reached · ' : ''}Resets at {castResetTime(quota.resetsAt)}</small>
          <progress aria-label="Daily AI calls" value={quota.used} max={Math.max(1, quota.limit)}/>
        </div>}
        {showLogin && <form className="stream-account-login" onSubmit={event => {
          event.preventDefault();
          if (busy) return;
          const form = event.currentTarget;
          const pass = new FormData(form).get('passphrase');
          if (typeof pass === 'string' && pass) { form.reset(); void authenticate(pass); }
        }}>
          <label>Admin passphrase<input name="passphrase" type="password" autoComplete="current-password" autoFocus required /></label>
          <MenuButton type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</MenuButton>
        </form>}
        {problem && <p className="stream-setup-error" role="alert">{problem}</p>}
      </div>
      <div className="stream-setup-columns">
        <section aria-labelledby="stream-persona-title">
          <h3 id="stream-persona-title">Choose your streamer</h3>
          <div className="stream-personas">{personas.map(persona => {
            const Icon = personaIcons[persona.id as keyof typeof personaIcons] ?? Radio;
            const selected = settings.personaId === persona.id;
            return <MenuItemCard className="stream-persona" key={persona.id} aria-pressed={selected} onClick={() => onSettings({...settings, personaId: persona.id})}>
              <span className="stream-persona-icon"><Icon size={20}/></span>
              <span><strong>{persona.name}</strong><small>{persona.blurb}</small></span>
              <span className="stream-persona-check">{selected && <Check size={12}/>}</span>
            </MenuItemCard>;
          })}</div>
          <fieldset className="stream-experience">
            <legend>Starting experience</legend>
            <SettingSlider label="Playing skill" names={PILOT_SKILLS} value={PILOT_SKILLS.indexOf(streamerSkill(settings))}
              detail={`Starts at ${personaDefaultSkill(settings.personaId)}. Adjust how quickly this streamer tracks and reacts to opponents.`}
              onChange={index => onSettings(withStreamerSkill(settings, PILOT_SKILLS[index]))}/>
            <SettingSlider label="Map knowledge" names={['Newcomer', 'Familiar', 'Local expert']} value={knowledge}
              detail={['Starts with the district layout. Can learn landmarks as it explores.', 'Recognizes local landmarks and supply spots on arrival.', 'Also knows shortcuts, lookouts and routes between sectors.'][knowledge]}
              onChange={index => onSettings({...settings, knowledge:LEVELS[index]})}/>
          </fieldset>
          <form ref={profileForm} onChange={() => setProfileSaved(false)} onSubmit={event => {
            event.preventDefault();
            if (applyProfile()) setProfileSaved(true);
          }}>
            <fieldset className="stream-experience stream-profile">
              <legend>Starting profile</legend>
              <div className="stream-profile-fields">
                <label>Level<input name="level" type="number" min={1} max={MAX_LEVEL} required defaultValue={progression(armory.profile.xp).level}/></label>
                <label>Credits<input name="credits" type="number" min={0} max={MAX_PROFILE_BALANCE} required defaultValue={armory.profile.credits}/></label>
                <label>Tokens<input name="tokens" type="number" min={0} max={MAX_PROFILE_BALANCE} required defaultValue={armory.profile.tokens}/></label>
              </div>
              <small>All three streamers share this wallet and locker.</small>
              <div className="stream-profile-actions">
                <MenuButton type="submit">Save profile</MenuButton>
                <MenuButton ref={manage} onClick={() => { if (applyProfile()) { setProfileSaved(false); setGearView('inventory'); } }}>Manage inventory</MenuButton>
              </div>
              <small role="status">{armory.saveError ? 'Browser storage is unavailable. Changes last for this session.' : profileSaved ? 'Streamer profile saved.' : ''}</small>
            </fieldset>
          </form>
        </section>
        <section aria-labelledby="stream-settings-title">
          <h3 id="stream-settings-title">Session settings</h3>
          <label className="stream-setup-row stream-aimbot">
            <Crosshair/><span><strong>Aimbot</strong><small id="stream-aimbot-detail">Snaps onto visible opponents. Your streamer tries to play it cool.</small></span>
            <input type="checkbox" aria-label="Aimbot" aria-describedby="stream-aimbot-detail" checked={!!settings.aimbot} onChange={event => onSettings({...settings, aimbot:event.target.checked})}/>
          </label>
          <Setting icon={<Eye/>} title="Wallhacks" checked={!!settings.wallhacks}
            detail="Marks opponents behind cover and tracks them until they come into view."
            change={value => onSettings({...settings, wallhacks:value})}/>
          <SettingSlider label="Predictive aiming" names={AIM_MODES} value={AIM_MODES.indexOf(aimMode)}
            detail={{
              Reactive:'Briefly holds the scope when a target disappears.',
              Predictive:'Watches openings based on recent sightings and playing skill.',
              'Lucky reads':'Predicts normally. The game occasionally hints when to hold a chosen spot a little longer.',
            }[aimMode]}
            onChange={index => onSettings({...settings, aimMode:AIM_MODES[index]})}/>
          <Setting icon={<AudioLines/>} title="Voice" checked={!!settings.voice && !!voice?.available} disabled={!voice?.available}
            detail={voice?.available ? settings.voice ? <CastVoiceBudget voice={voice}/> : 'Captions only' : (voice?.reason ?? (problem || status ? 'Voice unavailable' : 'Checking voice availability…'))}
            change={value => onSettings({...settings, voice:value})}/>
          <MicQualitySlider value={settings.micQuality} change={micQuality => onSettings({...settings, micQuality})}/>
          <WebcamQualitySlider value={settings.webcamQuality} change={webcamQuality => onSettings({...settings, webcamQuality})}/>
          <Setting icon={<MessageSquare/>} title="Clean language" checked={settings.clean} change={value => onSettings({...settings, clean:value})}/>
          <Setting icon={<Camera/>} title="Send gameplay screenshots" checked={settings.screenshots} change={value => onSettings({...settings, screenshots:value})}/>
          <Setting icon={<Brain/>} title="Keep what it learns" detail={memorySummary} checked={!!settings.keepLearning} change={onKeepLearning}/>
          <button className="stream-forget" type="button" onClick={onForget}>Forget saved learning</button>
        </section>
      </div>
      <p className="stream-setup-privacy">The AI provider receives menu choices, game state, past lines and any screenshots you enable. With voice on, the voice provider receives the streamer's lines.</p>
    </div>
    <footer className="stream-setup-footer">
      <div role="status"><strong>{status ? status.available ? status.provider + ' · ' + status.model : 'Streamer provider unavailable' : problem ? 'Service unavailable' : 'Checking availability…'}</strong>
        {quota && <small>Session usage · {usage}</small>}</div>
      <MenuButton variant="primary" disabled={!status?.available || limitReached || busy} onClick={() => { const profile = applyProfile(); if (profile) onStart(profile); }}><Play size={16} fill="currentColor"/>Start streamer</MenuButton>
    </footer>
  </section></div>;
}
