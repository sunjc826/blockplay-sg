import { useCallback, useRef, useState } from 'react';
import { Captions, X } from 'lucide-react';
import { castPersona, CAST_PERSONAS } from '../game/ai-cast-personas';
import { castResetTime, type CastQuota, type CastVoiceStatus } from '../lib/cast-client';
import { CastVoiceSwitch } from './CastVoiceSwitch';
import './fps-cast.css';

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
    <dialog ref={dialog} className="cast-panel commentary-dialog" aria-labelledby="commentary-title"
      onClose={() => setOpen(false)} onKeyDown={event => event.stopPropagation()}>
      <header><h2 id="commentary-title">AI commentary</h2>
        <button type="button" className="session-button" aria-label="Close AI commentary" onClick={() => dialog.current?.close()}><X size={18}/></button>
      </header>
      {open && <CommentaryControls {...controls}/>}
    </dialog>
  </>;
}
