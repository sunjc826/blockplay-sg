import { wallPeekCommentary } from '../game/streamer-wall-peek';
import type { ArmoryProfile } from '../game/armory-state';
import type { CamState } from '../game/facecam/scene';
import type { Signal } from '../game/facecam/acting';
import { LEVELS } from '../game/streamer-familiarity';
import { readAimMode } from '../game/streamer-prediction';
import { readSkillOverrides, streamerSkill } from '../game/streamer-skill';
import type { PilotAction, PilotObservation } from '../game/fps-pilot';
import { chosenDestination, destinationLabel, POLL_VOTE_SECONDS } from '../game/streamer-variety';
import { StreamerPoll, type PollCard } from './StreamerPoll';
import { gameRecorder } from '../game/streamer-game-record';
import { zoneSectors, sectorAt } from '../game/zone-sectors';
import { hudReadout, type HudPresentation } from '../game/cast-hud';
import { noteHudEvents } from '../game/streamer-notes';
import { holdCaption } from '../game/caption-time';
import { readWebcamQuality } from '../game/facecam/quality';
import { readMicQuality } from '../lib/streamer-mic';
import { createCastVoice } from '../lib/cast-voice';
import { CastVoiceSwitch } from './CastVoiceSwitch';
import { lazy, Suspense, createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { castPersona } from '../game/ai-cast-personas';
import { CastFailure, hudEvents } from '../game/ai-cast';
import type { CastMode } from '../game/cast-contract';
import type { RegionId } from '../game/region-ids';
import type { FpsEngine, FpsHud } from '../game/fps-engine';
import { streamerPilotStrategy, type StreamerDecision } from '../game/streamer-strategy';
import { phaseForHud, streamerSession } from '../game/streamer-session';
import { runMenu, waitFor } from '../game/streamer-menu';
import type { CastReply } from '../game/ai-cast';
import { castResetTime, requestCast, type CastAccounting } from '../lib/cast-client';
import { handleStreamerInput } from '../lib/streamer-input';
import { clickStreamerAction, readStreamerScreen } from '../lib/streamer-screen';
import { Radio } from 'lucide-react';
import { MicQualitySlider, WebcamQualitySlider, StreamerSetup, type StreamerStatus } from './StreamerSetup';
import { requestLeave } from '../lib/navigation-guard';
import { StreamerClip } from './StreamerClip';
import { createClipRecorder, type ClipState } from '../lib/streamer-clip';
import './streamer-mode.css';

const Facecam=lazy(()=>import('./StreamerFacecam'));
export function FacecamSlot({running,shown,...props}:React.ComponentProps<typeof Facecam>&{running:boolean;shown:boolean}) {
  return running && shown ? <Suspense fallback={null}><Facecam {...props}/></Suspense> : null;
}
const defaultCamera=()=>!!window.matchMedia?.('(min-width: 760px) and (min-height: 520px)').matches;
function controller() {
  const session = streamerSession();
  const key = 'blockplay-sg-streamer-v1';
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    session.settings = {personaId:castPersona(saved.personaId)?.role === 'streamer' ? saved.personaId : 'pro',
      webcamQuality:readWebcamQuality(saved.webcamQuality), micQuality:readMicQuality(saved.micQuality), aimbot:saved.aimbot === true, wallhacks:saved.wallhacks === true, aimMode:readAimMode(saved.aimMode), skillOverrides:readSkillOverrides(saved), knowledge:LEVELS.find(level => level === saved.knowledge),
      facecam:typeof saved.facecam==='boolean'?saved.facecam:undefined, clean:saved.clean === true, screenshots:saved.screenshots !== false, voice:saved.voice === true, keepLearning:saved.keepLearning === true};
  } catch { /* Use the session defaults. */ }
  const s = Object.assign(session, {
    face:null as {engine(e:FpsEngine|null):void;signal(s:Signal):void;hud(h:FpsHud):void;pilot(action:PilotAction,o:PilotObservation):void;click():void}|null,
    camState:null as {run:number;model:CamState}|null,
    engine:null as FpsEngine|null, menuAudio:null as AudioContext|null,
    save() { try { localStorage.setItem(key,JSON.stringify(s.settings)); } catch { /* session only */ } },
    player:createCastVoice(readMicQuality(session.settings.micQuality)),
    audioContext(): AudioContext | null {
      return s.engine?.castMuted ? null : s.engine?.getCastAudio() ?? s.menuAudio;
    },
    speechPermission(): AbortSignal | undefined {
      return s.settings.voice ? s.player.permission(s.audioContext()) : undefined;
    },
    unlock() {
      if (!s.settings.voice) return;
      try {
        s.engine?.getCastAudio(true);
        // Reserve a gesture-unlocked context for store visits after the game context closes.
        s.menuAudio ??= new AudioContext();
        void s.menuAudio.resume().catch(() => {});
      } catch { /* Captions work without Web Audio. */ }
    },
    closeAudio() { s.player.stop(); void s.menuAudio?.close().catch(() => {}); s.menuAudio = null; },
    dock: (_node:HTMLDivElement|null) => {},
    nextPlan:0, defaultFacecam:false, preparedProfile: undefined as ArmoryProfile | undefined,
    startRegion:undefined as RegionId | undefined,
    account: (_result:CastAccounting) => {},
    open: (_region?:RegionId) => {},
  });
  session.interrupt = s.player.stop;
  session.voiceLine = (_line,audio) => {
    const serial = s.snapshot().serial;
    s.player.play(audio,s.audioContext(),() =>
      s.snapshot().serial === serial && !!s.snapshot().caption && !s.signal().aborted && !!s.settings.voice);
  };
  return s;
}
export type StreamController=ReturnType<typeof controller>;
const Context = createContext<ReturnType<typeof controller>|null>(null);
export const SoloStreamer = createContext(false);
export const useStreamer = () => useContext(Context);
const idle = () => false, noop = () => () => {};
export function useStreamerActive() {
  const s = useStreamer();
  return useSyncExternalStore(s?.subscribe ?? noop,s ? () => s.snapshot().phase !== 'off' : idle,idle);
}

export function StreamerDock() {
  const s = useStreamer();
  return <div className="streamer-dock" ref={s?.dock}/>;
}

export function StreamerEntry({region}:{region?:RegionId}) {
  const s = useStreamer(), active = useStreamerActive(), solo = useContext(SoloStreamer);
  return s && solo && !active ? <button type="button" className="session-button streamer-entry" onClick={()=>s.open(region)}><Radio size={16} aria-hidden="true"/> Streamer mode</button> : null;
}

function learnFromHud(session:ReturnType<typeof streamerSession>,region:RegionId,hud:FpsHud,kind?:'fight'|'death'|'supply') {
  if (session.snapshot().phase !== 'play') return;
  const alive = hud.phase === 'playing' && hud.health > 0 && !hud.deathRecap && hud.arenaSelf?.alive !== false;
  session.observe(region,sectorAt(region,hud.x,hud.z),hud.elapsed,alive,kind);
}

/** Mounted only during a sandbox game. Engine changes across districts replace the binding. */
export function StreamerGame({hud,engine,mode,presentation}:{presentation:()=>HudPresentation;hud:FpsHud;engine:RefObject<FpsEngine|null>;mode:CastMode}) {
  const s = useStreamer()!, e = engine.current;
  const latest = useRef({hud,presentation});
  useLayoutEffect(() => { latest.current = {hud,presentation}; },[hud,presentation]);
  const [track] = useState(() => ({engine:null as FpsEngine|null, notes:null as ReturnType<typeof noteHudEvents>|null, diff:hudEvents((text,major) => { s.event(text); if (major) engine.current?.replanPilot(); })}));
  const [recordGame] = useState(() => gameRecorder(s.recordGame));
  const resumePlay = useRef(false), lastPhase = useRef<'menu'|'play'>('menu');
  useLayoutEffect(() => {
    if (!e) return;
    const name = castPersona(s.settings.personaId)!.name;
    const game = {
      pause() { resumePlay.current = s.snapshot().phase === 'paused' && lastPhase.current === 'play'; e.pause(); },
      resume() { if (resumePlay.current) e.startPilot(); resumePlay.current = false; },
      forgetPlan() { e.forgetPilotPlan(); },
      line(text:string) { e.addCastLine(name,text); },
    };
    s.game = game; s.engine = e; s.face?.engine(e);
    const off = e.onCastAudioStop(s.player.stop);
    const wallRead = s.settings.wallhacks ? wallPeekCommentary(() => {
      s.interrupt();
      if (s.snapshot().caption) s.dismissCaption();
    }) : undefined;
    const strategy = streamerPilotStrategy(async (observation,planSignal,current,target) => {
      // The first pilot tick can precede React's deployment hand-off.
      if (s.snapshot().phase !== 'play') throw new Error('Waiting for deployment');
      const signal = AbortSignal.any([planSignal,s.signal()]);
      if (s.settings.voice) await s.player.idle();
      if (Date.now() < s.nextPlan) await waitFor(s.nextPlan-Date.now(),signal);
      signal.throwIfAborted();
      s.nextPlan = Date.now()+3000;
      // The planner begins inside the pilot tick. Read its final tracking decision before dispatch.
      await Promise.resolve();
      const frame = s.settings.screenshots && !wallRead?.quiet ? await e.captureFrame() : null;
      signal.throwIfAborted();
      const waypoint = current?.waypointId && observation.waypoints.find(w => w.id === current.waypointId);
      const destinationSector = target?.sectorId ?? current?.sectorId ?? (waypoint ? sectorAt(e.castRegion,waypoint.x,waypoint.z)?.id : undefined);
      const arena = latest.current.hud.arena;
      const read = wallRead?.takeTurn();
      const decision = await requestCast<StreamerDecision>('streamer',{
        phase:'play',personaId:s.settings.personaId,clean:s.settings.clean,aimbot:s.settings.aimbot,wallhacks:read?.state,memory:s.memory.read(),regionId:e.castRegion,
        mode,hud:hudReadout(latest.current.hud,{...latest.current.presentation(),mode,region:e.castRegion,weapons:e.getLoadout().weapons,seconds:(Date.now()-s.started)/1000}),
        familiarity:s.levels(e.castRegion),destinationSector,destinationPlace:target?.id,
        arenaArea:mode === 'arena' ? arena?.hardpoint?.area ?? arena?.teamDeathmatch?.area ?? arena?.freeForAll?.area : undefined,
        notes:s.notes.read(Date.now(),e.castRegion),events:s.takeEvents(),observation,frame:read?.state === 'watching' ? undefined : frame || undefined,
      },signal,s.account,fetch,() => read && !read.canSpeak() ? undefined : s.speechPermission()).catch(error => {
        if (!signal.aborted && error instanceof CastFailure && !error.transient && (error.status === 429 || error.status === 503)) s.stop(error.message);
        throw error;
      });
      signal.throwIfAborted();
      return {...decision, canSpeak:read?.canSpeak};
    },s.speak,mode === 'tutorial' ? [] : zoneSectors(e.castRegion).map(s => s.id));
    const previousStrategy = latest.current.hud.pilotStrategy === 'llm' ? 'llm' : 'local';
    e.setPilotStrategy('streamer',strategy,streamerSkill(s.settings),s.settings.aimbot,s.settings.aimMode,s.settings.wallhacks,wallRead);
    const timer = mode !== 'tutorial' ? window.setInterval(() => learnFromHud(s,e.castRegion,latest.current.hud),1000) : undefined;
    return () => {
      window.clearInterval(timer); s.leaveSector();
      e.setPilotStrategy(previousStrategy);
      s.face?.engine(null);off(); s.player.stop();
      if (s.game === game) { s.game = null; s.engine = null; s.handoff('menu'); }
    };
  },[s,e,mode]);
  useEffect(() => {
    if (!e || s.snapshot().phase === 'paused' || s.snapshot().phase === 'off') return;
    if (hud.phase === 'error') { s.stop(hud.message || 'The game could not load.'); return; }
    if (track.engine !== e) {
      track.engine = e; track.notes = noteHudEvents(s.notes,e.castRegion,mode,latest.current.presentation().bounds,(h,kind) => {
        if (mode !== 'tutorial') learnFromHud(s,e.castRegion,h,kind);
      });
      track.diff = hudEvents((text,major) => { s.event(text); if (major) e.replanPilot(); },()=>s.face?.signal('damage')); s.face?.signal('district'); s.event('Arrived in '+e.castRegion); e.replanPilot();
    }
    recordGame(mode,e.castRegion,hud);
    track.notes?.(hud,Date.now());
    track.diff(hud,Date.now());s.face?.hud(hud);
    if (hud.phase === 'loading') return;
    const phase = phaseForHud(hud);
    lastPhase.current = phase;
    if (phase === "play" && s.snapshot().phase !== phase) e.replanPilot();
    s.handoff(phase);
    if (phase === 'play' && hud.phase === 'playing' && !hud.pilotEnabled) e.startPilot();
  },[hud,e,s,track,mode,recordGame]);
  return null;
}

export function StreamerHost({children}:{children:ReactNode}) {
  const [s] = useState(controller);
  return <Context.Provider value={s}>{children}<StreamerOverlay session={s}/></Context.Provider>;
}

function StreamerOverlay({session:s}:{session:ReturnType<typeof controller>}) {
  const state = useSyncExternalStore(s.subscribe,s.snapshot,s.snapshot);
  const [panel,setPanel] = useState(false), [settings,setSettings] = useState(s.settings);
  const [status,setStatus] = useState<StreamerStatus|null>(null);
  const [usage,setUsage] = useState({cost:0,tokens:0,priced:false});
  const [dock,setDock] = useState<HTMLDivElement|null>(null);
  s.dock = setDock;
  const [host,setHost] = useState<Element|null>(null), cursor = useRef<HTMLDivElement>(null);
  const [target,setTarget] = useState<HTMLElement|null>(null);
  const currentPoll = useRef<PollCard|null>(null);
  const [card,setCard] = useState<PollCard|null>(null);
  useEffect(() => {
    if (!card?.until) return;
    const timer = window.setTimeout(() => setCard(shown => shown === card ? null : shown),Math.max(0,card.until-Date.now()));
    return () => window.clearTimeout(timer);
  },[card]);
  const resumeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (state.phase === "paused") resumeButton.current?.focus(); },[state.phase]);
  const active = state.phase !== 'off';
  const [clip, setClip] = useState<ClipState>({phase:'idle'});
  const [recorder] = useState(() => createClipRecorder(setClip));
  useLayoutEffect(() => { if (!active) recorder.stop(); }, [active, recorder]);
  useEffect(() => () => recorder.dispose(), [recorder]);
  const clipVisible = clip.phase !== 'idle';
  s.open = region => {s.startRegion = ['/world','/training'].includes(window.location.pathname) ? region : undefined;setStatus(null);setPanel(true);};
  s.account = ({quota,voice,usage,costUsd}) => {
    setStatus(old => old && {...old,quota,voice});
    if (usage) setUsage(old => ({cost:old.cost+(costUsd ?? 0),priced:old.priced || typeof costUsd === 'number',tokens:old.tokens+usage.inputTokens+usage.outputTokens}));
  };
  useEffect(() => { if (active) return s.closeAudio; },[active,s]);
  useEffect(() => {
    if (!active && !panel && !state.reason && !clipVisible) return;
    const sync = () => setHost(document.fullscreenElement ?? document.body);
    sync(); document.addEventListener('fullscreenchange',sync);
    return () => document.removeEventListener('fullscreenchange',sync);
  },[active,panel,state.reason,clipVisible]);
  useEffect(() => {
    if (!active) return;
    const input = (ev:Event) => handleStreamerInput(ev,currentPoll.current,s);
    const events = ['keydown','pointerdown','pointermove','pointerup','click','wheel'];
    for (const event of events) window.addEventListener(event,input,{capture:true,passive:false});
    const blur = () => { if (!recorder.choosing()) s.pause(); };
    const leavePage = () => { recorder.stop(); s.pause(); };
    const visibility = () => { if (document.hidden) s.pause(); };
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('blur',blur); window.addEventListener('pagehide',leavePage);
    return () => { for (const event of events) window.removeEventListener(event,input,true); window.removeEventListener('blur',blur); window.removeEventListener('pagehide',leavePage); document.removeEventListener('visibilitychange',visibility); };
  },[active,s,recorder]);
  useEffect(() => {
    if (state.phase === 'off') {
      s.camState=null;currentPoll.current = null; setTarget(null); setCard(null);
    }
    if (state.phase !== 'menu') return;
    const abort = new AbortController(), signal = AbortSignal.any([s.signal(),abort.signal]);
    void runMenu({
      read:() => readStreamerScreen(document), now:Date.now, wait:waitFor, games:s.games,
      showPoll:poll => {
        const previous = currentPoll.current;
        if (!poll && previous?.chosen) return; // Keep the verdict through navigation.
        if (poll?.rows === previous?.rows && !poll?.voting && !previous?.voting) return;
        if (poll?.voting && !previous?.voting) setTarget(null);
        if(poll?.viewerVote && poll.viewerVote!==previous?.viewerVote)s.face?.signal('vote');
        currentPoll.current = poll;
        setCard(poll);
      },
      request:async (screen,note,signal,advice) => {
        if (!advice.poll && s.settings.voice) await s.player.idle();
        signal.throwIfAborted();
        const reply = await requestCast<CastReply & {actionId:string}>('streamer',{
          phase:'menu',screen,note:s.menuNote(note),...advice,wallet:s.wallet,wallhacks:s.settings.wallhacks ? 'on' : undefined,personaId:s.settings.personaId,clean:s.settings.clean,aimbot:s.settings.aimbot,memory:s.memory.read(),
        },signal,s.account,fetch,s.speechPermission);
        // The viewer can send the request during the last line. Let that caption and its voice
        // finish their normal lifetime before clicking into the next screen or speaking again.
        while (advice.poll && s.snapshot().caption) await waitFor(100,signal);
        return reply;
      },
      act:(screen,id,signal,onClick) => clickStreamerAction(document,screen,id,signal,(x,y,control) => {
        setTarget(control);
        if (cursor.current) cursor.current.style.transform = 'translate('+x+'px,'+y+'px)';
      },() => {
        const poll = currentPoll.current;
        if (poll?.screenId === screen.screenId) {
          const chosen = chosenDestination(screen,id);
          if (poll.chosen !== chosen) {
            s.face?.signal('poll');
            currentPoll.current = {...poll,chosen,until:Date.now()+3000};
            setCard(currentPoll.current);
          }
        }
        s.face?.click();onClick();
      }),
      speak:s.speak,
    },s.trip,signal).catch(err => { if (!signal.aborted) s.stop(err instanceof Error ? err.message : 'Menu connection interrupted.'); });
    return () => abort.abort();
  },[s,state.phase]);
  useEffect(() => {
    if (!state.caption) return;
    return holdCaption(state.caption,() => s.player.idle(),() => { if (s.snapshot().serial === state.serial) s.dismissCaption(); });
  },[state.caption,state.serial,s]);
  const setVoice = (voice: boolean) => {
    s.settings = {...s.settings,voice}; setSettings(s.settings); s.save();
    if (voice) s.unlock(); else s.closeAudio();
  };
  const voiceReady = !!status?.voice?.available, voiceOn = !!s.settings.voice && voiceReady;
  if (!host || !active && !panel && !state.reason && !clipVisible) return null;
  const showCamera=s.settings.facecam??s.defaultFacecam;
  const q = status?.quota, name = castPersona(s.settings.personaId)?.name;
  const keepLearning = (value:boolean) => {
    setSettings({...settings,keepLearning:value});
    s.keepLearning(value); s.save();
  };
  const usageLabel = usage.priced ? 'Est. $'+usage.cost.toFixed(4) : usage.tokens+' tokens';
  return <>{createPortal(<>
    {panel && <StreamerSetup status={status} onStatus={setStatus} settings={settings} onSettings={setSettings}
      memorySummary={s.savedSummary(settings.personaId)} onForget={()=>s.forget(settings.personaId)} onKeepLearning={keepLearning}
      usage={usageLabel} onClose={()=>setPanel(false)} onStart={profile=>{
        setPanel(false); requestLeave(() => {s.preparedProfile=profile; setUsage({cost:0,tokens:0,priced:false}); s.nextPlan=0; s.defaultFacecam=defaultCamera(); s.start(settings); s.player.setMicQuality(readMicQuality(settings.micQuality)); s.save(); s.unlock();});
      }}/>}
    {active && createPortal(<div className="streamer-chip" data-streamer-controls><strong>{name}</strong>
      {state.phase === 'paused' && <><span>Paused</span><button onClick={()=>s.stop()}>Take control</button><button ref={resumeButton} onClick={()=>{ s.unlock(); s.resume(); }}>Resume</button></>}
      <button onClick={()=>s.stop()}>Stop</button>
      {/* Switches, not buttons with a word on them: "Voice off" read as the action as often as the state. */}
      <button className="streamer-switch" role="switch" aria-checked={showCamera} title="Show the streamer\u2019s facecam" onClick={()=>{
        s.settings={...s.settings,facecam:!showCamera};setSettings(s.settings);s.save();
      }}><span>Cam</span><i aria-hidden="true"/></button>
      {/* One click, mid-match: off cuts the line being spoken, and captions carry on. */}
      <button className="streamer-switch streamer-voice" role="switch" aria-checked={voiceOn} disabled={!voiceReady}
        title={voiceReady ? 'The streamer\u2019s voice' : (status?.voice?.reason ?? 'Voice unavailable') + ' \u00b7 captions only'}
        onClick={()=>setVoice(!voiceOn)}><span>Voice</span><i aria-hidden="true"/></button>
      <StreamerClip clip={clip} recorder={recorder} persona={s.settings.personaId}/>
      {q && <details className="streamer-usage"><summary aria-label="Streamer AI usage">Usage</summary><div>
        <progress aria-label="Daily AI calls" value={q.used} max={Math.max(q.limit,1)}/>
        <span>{q.used} / {q.limit} calls · Resets at {castResetTime(q.resetsAt)}</span>
        <CastVoiceSwitch enabled={!!s.settings.voice} voice={status?.voice} change={setVoice}/>
        <MicQualitySlider value={s.settings.micQuality} change={micQuality => {
          s.settings = {...s.settings, micQuality}; s.player.setMicQuality(micQuality); setSettings(s.settings); s.save();
        }}/>
        <WebcamQualitySlider value={s.settings.webcamQuality} change={webcamQuality => {
          s.settings = {...s.settings, webcamQuality}; setSettings(s.settings); s.save();
        }}/>
        <div className="streamer-learning">
          <label><input type="checkbox" checked={!!settings.keepLearning} onChange={e=>keepLearning(e.target.checked)}/> Keep what it learns</label>
          <small>{s.savedSummary(settings.personaId)}</small> <button type="button" onClick={()=>s.forget(settings.personaId)}>Forget</button>
        </div>
        <span>{usageLabel}</span>
      </div></details>}
      {state.phase !== 'play' && state.caption && <div className="streamer-menu-caption cast-caption" aria-live="polite"><b>{name}</b> {state.caption}</div>}
    </div>,dock ?? host)}
    {active && <span className="streamer-poll-announcement" role="status" aria-live="polite">
      {card?.voting ? `Chat poll open for ${POLL_VOTE_SECONDS} seconds. Choose an option or press its number to vote.`
        : card?.viewerVote ? 'Your vote: '+destinationLabel(card.screenId,card.viewerVote) : ''}
    </span>}
    {active && card && <StreamerPoll card={card} target={target}/>}
    {state.phase === 'menu' && <div ref={cursor} className="streamer-cursor" aria-hidden="true"/>}
    {!active && !panel && clipVisible && <div className="streamer-chip streamer-clip-result" aria-label="Stream recording">
      <StreamerClip clip={clip} recorder={recorder} persona={s.settings.personaId}/>
    </div>}
    {!active && state.reason && <div className="streamer-chip" role="status">{state.reason}<button onClick={()=>s.stop()}>Dismiss</button></div>}
  </>,host)}<FacecamSlot host={host} running={active} shown={showCamera} s={s} name={name!} target={target} voting={!!card?.voting}/></>;
}

export function StreamerCaption() {
  const s = useStreamer()!;
  const state = useSyncExternalStore(s.subscribe,s.snapshot,s.snapshot);
  return state.phase === 'play' && state.caption ? <div className="cast-caption" aria-live="polite"><b>{castPersona(s.settings.personaId)?.name}</b> {state.caption}</div> : null;
}
