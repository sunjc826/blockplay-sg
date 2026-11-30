import { useCallback, useRef, useState, type ReactNode } from 'react';
import { AudioLines, Camera, Captions, Check, Crosshair, Frown, Heart, KeyRound, MessageSquare, Mic, ShieldCheck, X, type LucideIcon } from 'lucide-react';
import { castPersona, CAST_PERSONAS } from '../game/ai-cast-personas';
import { castResetTime, type CastQuota, type CastVoiceStatus } from '../lib/cast-client';
import { CastVoiceBudget, CastVoiceSwitch } from './CastVoiceSwitch';
import { MenuButton, MenuItemCard } from './MenuControls';
import './fps-cast.css';
import './streamer-setup.css';

const voices = CAST_PERSONAS.filter(p => p.role === 'commentator');
const defaults = { enabled:false, voice:false, personaId:voices[0].id, clean:false, screenshots:true };
type Settings = typeof defaults;
const key = 'blockplay-sg-cast-v1';
function saved(): Settings {
  try {
    const s = JSON.parse(localStorage.getItem(key) || '{}');
    return {voice:s.voice === true, enabled:s.enabled === true, clean:s.clean === true, screenshots:s.screenshots !== false,
      personaId:castPersona(s.personaId)?.role === 'commentator' ? s.personaId : defaults.personaId};
  } catch { return defaults; }
}
interface Status { available:boolean; admin:boolean; model:string; provider:string; quota:CastQuota; voice?:CastVoiceStatus }
export function useCommentarySettings() {
  const [settings, setSettings] = useState(saved);
  const [status, setStatus] = useState<Status|null>(null);
  const [reason, panelReport] = useState('');
  const update = (patch: Partial<Settings>) => {
    const next = {...settings, ...patch};
    setSettings(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* session only */ }
    return next;
  };
  const refresh = useCallback(async (action = 'status',passphrase?:string) => {
    try {
      const res = await fetch('/api/ai/'+action,action === 'status' ? {cache:'no-store'} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({passphrase})});
      const data = await res.json();
      if (!res.ok) { panelReport((data.error || 'Cast unavailable')+(data.resetsAt ? ' · resets '+castResetTime(data.resetsAt) : '')); return false; }
      if (typeof data.available !== 'boolean') throw new Error();
      setStatus(data); panelReport('');
      return true;
    } catch { panelReport('Cast server unavailable'); setStatus(null); return false; }
  },[]);
  return {settings, update, status, setStatus, reason, refresh};
}

type ControlsProps = Pick<ReturnType<typeof useCommentarySettings>, 'settings' | 'status' | 'reason'> & {
  update: (patch: Partial<Settings>) => void;
  refresh: (action?: string, passphrase?: string) => void;
  cost?: number | null;
  tokens?: number;
};

export function CommentaryControls({settings:s, update, status, reason, refresh, cost, tokens}: ControlsProps) {
  const [pass, setPass] = useState('');
  const q = status?.quota;
  return <>
    <p>Enabling commentary sends game state and, with screenshots on, a small picture of the game view to the AI provider. With Voice on, the cast’s lines go to the voice provider.</p>
    <label><input type="checkbox" checked={s.enabled && status?.available === true} disabled={!status?.available} onChange={e=>update({enabled:e.target.checked})}/> Live commentary</label>
    <CastVoiceSwitch voice={status?.voice} enabled={s.voice} change={voice=>update({voice})}/>
    <label>Commentator <select value={s.personaId} onChange={e=>update({personaId:e.target.value})}>{voices.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
    <small>{castPersona(s.personaId)?.blurb}</small>
    <label><input type="checkbox" checked={s.clean} onChange={e=>update({clean:e.target.checked})}/> Clean language</label>
    <label><input type="checkbox" checked={s.screenshots} onChange={e=>update({screenshots:e.target.checked})}/> Send screenshots</label>
    {status && <small>{status.available ? status.provider+' · '+status.model : 'Cast provider unavailable'}</small>}
    {q && <><progress aria-label="Daily AI calls" value={q.used} max={Math.max(1,q.limit)}/><small>{q.used} / {q.limit} calls · {q.used >= q.limit ? 'Limit reached, resets at ' : 'Resets at '}{castResetTime(q.resetsAt)}{tokens !== undefined && ' · '+(cost == null ? tokens+' tokens' : 'Est. $'+cost.toFixed(4))}</small></>}
    {reason && <p role="status">{reason}</p>}
    <details><summary>{status?.admin ? 'Admin' : 'Admin sign-in'}</summary>
      {status?.admin ? <button type="button" onClick={()=>void refresh('admin/logout')}>Sign out</button> :
        <form onSubmit={e=>{e.preventDefault(); void refresh('admin/login',pass); setPass('');}}>
          <label>Passphrase <input type="password" autoComplete="off" value={pass} onChange={e=>setPass(e.target.value)}/></label><button>Sign in</button>
        </form>}
    </details>
  </>;
}

const personaIcons: Record<string, LucideIcon> = { coach:Crosshair, parent:Frown, duo:Heart, comic:Mic };

function Row({icon, title, detail, checked, disabled, change}: {
  icon:ReactNode; title:string; detail?:ReactNode; checked:boolean; disabled?:boolean; change:(value:boolean) => void;
}) {
  return <label className="stream-setup-row">
    {icon}<span><strong>{title}</strong>{detail && <small>{detail}</small>}</span>
    <input type="checkbox" role="switch" aria-label={title} checked={checked} disabled={disabled} onChange={e => change(e.target.checked)}/>
  </label>;
}

/** The home-menu dialog. It shares the Streamer mode setup's panel, rows and buttons. */
function CommentaryPanel({settings:s, update, status, reason, refresh, close}: ControlsProps & {close:() => void}) {
  const [showLogin, setShowLogin] = useState(false);
  const q = status?.quota, voice = status?.voice;
  return <section className="stream-setup">
    <div className="stream-setup-scroll">
      <header className="stream-setup-header">
        <MenuButton className="stream-setup-close" aria-label="Close AI commentary" onClick={close}><X size={19} aria-hidden="true"/></MenuButton>
        <Captions className="stream-setup-mark" size={27} aria-hidden="true"/>
        <h2 id="commentary-title">AI commentary</h2>
        <p>A commentator calls your match in captions, or out loud with Voice on.</p>
      </header>
      <div className="stream-setup-account">
        <div className="stream-account-line">
          <div><ShieldCheck size={19} aria-hidden="true"/><strong>{status ? status.admin ? 'Admin access' : 'Guest access' : 'AI access'}</strong></div>
          <MenuButton aria-expanded={status?.admin ? undefined : showLogin} onClick={() => {
            if (status?.admin) void refresh('admin/logout');
            else setShowLogin(!showLogin);
          }}><KeyRound size={15} aria-hidden="true"/>{status?.admin ? 'Sign out' : 'Admin sign-in'}</MenuButton>
        </div>
        {q && <div className="stream-account-quota">
          <span><b>{q.used.toLocaleString()} / {q.limit.toLocaleString()}</b> daily AI calls</span>
          <small>{q.used >= q.limit ? 'Limit reached · ' : ''}Resets at {castResetTime(q.resetsAt)}</small>
          <progress aria-label="Daily AI calls" value={q.used} max={Math.max(1, q.limit)}/>
        </div>}
        {showLogin && !status?.admin && <form className="stream-account-login" onSubmit={event => {
          event.preventDefault();
          const form = event.currentTarget;
          const pass = new FormData(form).get('passphrase');
          if (typeof pass === 'string' && pass) { form.reset(); setShowLogin(false); void refresh('admin/login', pass); }
        }}>
          <label>Admin passphrase<input name="passphrase" type="password" autoComplete="current-password" autoFocus required/></label>
          <MenuButton type="submit">Sign in</MenuButton>
        </form>}
        {reason && <p className="stream-setup-error" role="alert">{reason}</p>}
      </div>
      <div className="commentary-body">
        <section aria-labelledby="commentary-settings-title">
          <h3 id="commentary-settings-title">Commentary</h3>
          <Row icon={<Captions aria-hidden="true"/>} title="Live commentary"
            detail={status && !status.available ? 'Cast provider unavailable' : 'Captions during your matches'}
            checked={s.enabled && status?.available === true} disabled={!status?.available} change={enabled => update({enabled})}/>
          <Row icon={<AudioLines aria-hidden="true"/>} title="Voice"
            detail={!voice?.available ? (voice?.reason ?? 'Voice unavailable')+' · Captions only'
              : s.voice ? <CastVoiceBudget voice={voice}/> : 'Speak the lines aloud'}
            checked={s.voice && !!voice?.available} disabled={!voice?.available} change={value => update({voice:value})}/>
          <Row icon={<MessageSquare aria-hidden="true"/>} title="Clean language" detail="Keep every commentator family friendly"
            checked={s.clean} change={clean => update({clean})}/>
          <Row icon={<Camera aria-hidden="true"/>} title="Send screenshots" detail="A small picture of the game view with each call"
            checked={s.screenshots} change={screenshots => update({screenshots})}/>
        </section>
        <section aria-labelledby="commentary-persona-title">
          <h3 id="commentary-persona-title">Choose your commentator</h3>
          <div className="stream-personas">{voices.map(persona => {
            const Icon = personaIcons[persona.id] ?? Captions;
            const selected = s.personaId === persona.id;
            return <MenuItemCard className="stream-persona" key={persona.id} aria-pressed={selected} onClick={() => update({personaId:persona.id})}>
              <span className="stream-persona-icon"><Icon size={20} aria-hidden="true"/></span>
              <span><strong>{persona.name}</strong><small>{persona.blurb}</small></span>
              <span className="stream-persona-check">{selected && <Check size={12} aria-hidden="true"/>}</span>
            </MenuItemCard>;
          })}</div>
        </section>
      </div>
      <p className="stream-setup-privacy">Enabling commentary sends game state and, with screenshots on, a small picture of the game view to the AI provider. With Voice on, the cast’s lines go to the voice provider.</p>
    </div>
    <footer className="stream-setup-footer">
      <div>{status ? status.available ? status.provider+' · '+status.model : 'Cast provider unavailable' : reason ? '' : 'Checking the cast…'}</div>
      <MenuButton variant="primary" onClick={close}>Done</MenuButton>
    </footer>
  </section>;
}

export function CommentaryEntry() {
  const controls = useCommentarySettings();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="session-button commentary-entry" aria-haspopup="dialog" onClick={() => {
      dialog.current?.showModal();
      setOpen(true);
      void controls.refresh();
    }}><Captions size={16} aria-hidden="true"/> AI commentary</button>
    <dialog ref={dialog} className="commentary-dialog" aria-labelledby="commentary-title"
      onClose={() => setOpen(false)} onKeyDown={event => event.stopPropagation()}>
      {open && <CommentaryPanel {...controls} close={() => dialog.current?.close()}/>}
    </dialog>
  </>;
}
