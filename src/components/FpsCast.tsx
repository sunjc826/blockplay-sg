import { hudReadout, type HudPresentation } from '../game/cast-hud';
import { createCastVoice } from '../lib/cast-voice';
import { CommentaryControls, useCommentarySettings } from './CommentarySettings';
import { StreamerGame, StreamerCaption, useStreamerActive } from './StreamerMode';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { holdCaption } from '../game/caption-time';
import { castDirector, hudEvents } from '../game/ai-cast';
import { castPersona } from '../game/ai-cast-personas';
import type { CastMode } from '../game/cast-contract';
import type { FpsEngine, FpsHud } from '../game/fps-engine';
import { requestCast } from '../lib/cast-client';
import './fps-cast.css';

type Props = { hud:FpsHud; engine:RefObject<FpsEngine|null>; mode:CastMode; session:number; presentation:()=>HudPresentation };
function useCast({hud,engine,mode,session,presentation}:Props) {
  const streaming = useStreamerActive();
  const { settings:stored, update:saveSettings, status, setStatus, reason:panelError, refresh:refreshStatus } = useCommentarySettings();
  const settings = streaming ? {...stored,enabled:false} : stored;
  const [reason,report] = useState(''), [caption,setCaption] = useState<{name:string;text:string}|null>(null);
  const visibleCaption = useRef(caption);
  visibleCaption.current = caption;
  const [cost,setCost] = useState<number|null>(null), [tokens,setTokens] = useState(0);
  const latest = useRef(settings); latest.current = settings;
  const [player] = useState(() => createCastVoice());
  const audioEngine = engine.current;
  useEffect(() => {
    if (!settings.enabled || !settings.voice || !audioEngine) return;
    const off = audioEngine.onCastAudioStop(player.stop);
    return () => { off(); player.stop(); };
  },[audioEngine,settings.enabled,settings.voice,player]);
  const update = (patch:Partial<typeof stored>) => {
    const next = saveSettings(patch);
    latest.current = next;
    if (!next.enabled || !next.voice || next.personaId !== settings.personaId) player.stop();
    else if (patch.enabled || patch.voice) engine.current?.getCastAudio(true);
  };
  const [director] = useState(() => castDirector(Date.now,async (scene,events,memory,signal) => {
    const s = latest.current;
    const frame = s.screenshots ? await engine.current?.captureFrame() : undefined;
    signal.throwIfAborted();
    return requestCast('commentary',{...scene,events,memory,personaId:s.personaId,clean:s.clean,frame:frame || undefined},signal,({quota,voice,usage,costUsd}) => {
      setStatus(prev => prev && {...prev,quota,voice});
      if (typeof costUsd === 'number') setCost(c => (c ?? 0)+costUsd);
      if (usage) setTokens(n => n+usage.inputTokens+usage.outputTokens);
    },fetch,() => latest.current.voice ? player.permission(engine.current?.getCastAudio()) : undefined);
  },(text,audio) => {
    const name = castPersona(latest.current.personaId)!.name;
    const shown = {name,text};
    visibleCaption.current = shown; setCaption(shown);
    engine.current?.addCastLine(name,text);
    const personaId = latest.current.personaId;
    if (audio) {
      player.play(audio, engine.current?.getCastAudio() ?? null,
        () => visibleCaption.current === shown && latest.current.enabled && latest.current.voice && latest.current.personaId === personaId);
      return player.idle();
    }
  },report));
  const refresh = useCallback(async (action = 'status',passphrase?:string) => {
    if (await refreshStatus(action,passphrase) && action !== 'status') { director.resume(); report(''); }
  },[director,refreshStatus]);
  useEffect(() => { if (settings.enabled) void refresh(); },[settings.enabled,refresh]);
  useEffect(() => {
    if (!caption) return;
    return holdCaption(caption.text,() => player.idle(),() => setCaption(value => value === caption ? null : value));
  },[caption,player]);
  const [track] = useState(() => ({engine:null as FpsEngine|null, region:'', phase:'', diff:hudEvents(director.event), started:Date.now()}));
  useEffect(() => {
    director.reset(); setCaption(null); track.phase = ''; track.region = ''; track.diff = hudEvents(director.event);
    return () => { director.reset(); player.stop(); };
  },[director,player,settings.enabled,settings.personaId,session,track]);
  useEffect(() => { director.reset(true); player.stop(); setCaption(null); },[director,player,settings.clean,settings.screenshots]);
  useEffect(() => { track.started = Date.now(); setCost(null); setTokens(0); },[session,track]);
  useEffect(() => {
    const e = engine.current;
    if (!settings.enabled || !status?.available || !e) return;
    const active = hud.phase === 'playing', ended = hud.phase === 'complete' || hud.phase === 'defeated';
    const changed = track.engine !== e, region = e.castRegion;
    const respawning = hud.phase === 'deploying' && hud.deploymentIntro?.respawn;
    if (changed || (!respawning && !active && !ended && track.phase !== hud.phase)) {
      const restarted = hud.phase === 'ready' && track.region === region && track.phase !== 'deploying';
      director.reset(!restarted); player.stop();
      if (restarted) { track.started = Date.now(); setCost(null); setTokens(0); }
      track.diff = hudEvents(director.event); setCaption(null);
    }
    track.engine = e; track.phase = hud.phase;
    if (!active && !ended) return;
    if (region !== track.region) { director.event('Arrived in '+region,true); track.region = region; }
    track.diff(hud,Date.now());
    void director.tick(() => ({mode,regionId:region,snapshot:hudReadout(hud,{...presentation(),region,mode,weapons:e.getLoadout().weapons,seconds:(Date.now()-track.started)/1000})}),ended);
  },[hud,engine,mode,presentation,settings,status?.available,director,player,track]);
  return { settings,update,status,reason:panelError || reason,caption,cost,tokens,refresh };
}
const Cast = createContext<ReturnType<typeof useCast>|null>(null);
export function CastSession({children,...props}:Props & {children:ReactNode}) {
  const streaming = useStreamerActive();
  return <Cast.Provider value={useCast(props)}>{streaming && <StreamerGame {...props}/>}{children}</Cast.Provider>;
}
export function CastPanel() {
  const cast = useContext(Cast);
  const streaming = useStreamerActive();
  if (!cast || streaming) return null;
  const {settings:s,status,refresh} = cast;
  return <details className="cast-panel" onToggle={e => { if (e.target === e.currentTarget && e.currentTarget.open) void refresh(); }}>
    <summary>AI commentary{s.enabled && status?.available ? ' · On' : ''}</summary>
    <CommentaryControls {...cast}/>
  </details>;
}
export function CastCaption() {
  const cast = useContext(Cast);
  const streaming = useStreamerActive();
  if (streaming) return <StreamerCaption />;
  if (!cast?.settings.enabled) return null;
  return <div className="cast-caption" aria-live="polite">{cast.caption && <><b>{cast.caption.name}</b> {cast.caption.text}</>}</div>;
}
