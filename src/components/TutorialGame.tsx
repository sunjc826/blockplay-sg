import { useConsoleGame } from '../lib/console-commands';
import { FpsGraphicsError } from '../game/fps-surface';
import { CastSession, CastCaption } from './FpsCast';
import { confirmAction, useNavigationGuard } from '../lib/navigation-guard';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Play, RotateCcw } from 'lucide-react';
import { createFpsEngine, initialFpsHud, type FpsEngine, type FpsHud } from '../game/fps-engine';
import { createProfile, resolveLoadout } from '../game/armory-state';
import { advanceCourse, COURSE_STEPS, COURSE_LAYOUT, startCourse } from '../game/tutorial-course';
import { useTouchControls } from '../game/use-touch-controls';
import { useGamepadFps } from '../game/use-gamepad-fps';
import { useFpsFullscreen } from '../game/use-fps-fullscreen';
import type { PlayLoadScreen } from '../game/play-load-stages';
import { returnToParent } from '../lib/route-transition';
import TouchControls from './TouchControls';
import FpsWeaponSlider from './FpsWeaponSlider';
import FpsWeaponHud from './FpsWeaponHud';
import { FpsPlayerTools } from './FpsPlayerTools';
import { PlayMenuButton, PlayPanel } from './PlayPanel';
import './tutorial.css';

export default function TutorialGame({ suspended, onStore, onLoaded, loadScreen }: {
  suspended: boolean; onStore: () => void; onLoaded: (ready: boolean) => void; loadScreen: PlayLoadScreen;
}) {
  const host = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), engine = useRef<FpsEngine | null>(null);
  const progress = useRef(startCourse());
  const [hud, setHud] = useState<FpsHud>(initialFpsHud), [step, setStep] = useState(0), [epoch, setEpoch] = useState(0);
  const [equipment] = useState(() => resolveLoadout(createProfile()));
  const touch = useTouchControls(hud.inputMode);
  useGamepadFps(engine.current, hud);
  useConsoleGame('tutorial', engine, hud);
  const fullscreen = useFpsFullscreen(stage, () => engine.current?.pause());
  const toggleFullscreen = useRef(fullscreen.toggle); toggleFullscreen.current = fullscreen.toggle;
  useEffect(() => {
    progress.current = startCourse(); setStep(0); setHud(initialFpsHud);
    try {
      engine.current = createFpsEngine(host.current!, next => {
        const advanced = advanceCourse(progress.current, next);
        if (advanced.step !== progress.current.step) { setStep(advanced.step); engine.current?.setTutorialStep(advanced.step); }
        progress.current = advanced; setHud(next);
      }, { tutorial: true, loadout: equipment, loadScreen, onFullscreen: () => { void toggleFullscreen.current(); } });
      engine.current.setTutorialStep(0);
    } catch (error) {
      console.error('Tutorial startup failed', error);
      setHud(h => ({ ...h, phase: 'error', message: error instanceof FpsGraphicsError ? error.message : 'The tutorial could not load. Retry to load it again.' }));
    }
    return () => { engine.current?.dispose(); engine.current = null; };
  }, [epoch, equipment, loadScreen]);
  const loadResult = hud.phase === 'loading' ? null : hud.phase !== 'error';
  useEffect(() => { if (loadResult !== null) onLoaded(loadResult); }, [loadResult, onLoaded]);
  useEffect(() => { if (suspended) engine.current?.pause(); }, [suspended]);
  const complete = step >= COURSE_STEPS.length, lesson = COURSE_STEPS[step];
  const playing = hud.phase === 'playing';
  useNavigationGuard(!complete && (playing || hud.phase === 'paused'), { title: 'Leave this lesson?', detail: 'Your course progress will reset. Credits and equipment stay saved.', onRequest: () => engine.current?.pause() });
  useEffect(() => { if (complete) { try { localStorage.setItem('blockplay.tutorial-complete', '1'); } catch { /* private browsing */ } } }, [complete]);
  useEffect(() => { if (complete) engine.current?.pause(); }, [complete]);
  const skip = () => { progress.current = { ...progress.current, step: step + 1, weapon: hud.weapon }; setStep(step + 1); engine.current?.setTutorialStep(step + 1, true); };
  const restart = () => setEpoch(n => n + 1);
  const begin = () => { if (touch) fullscreen.enter(); engine.current?.start(); };
  const toStore = () => { engine.current?.pause(); if (fullscreen.immersive) void fullscreen.toggle(); onStore(); };
  return <CastSession presentation={() => ({objective:lesson ? lesson.title+' · '+lesson.detail : 'Course complete',canFight:playing})} mode="tutorial" session={epoch} hud={hud} engine={engine}><div className={`fps-game tutorial-game${fullscreen.immersive ? ' is-immersive' : ''}`} ref={stage} data-phase={hud.phase} data-step={lesson?.id ?? 'complete'} data-touch={touch ? 'on' : undefined} data-player-x={hud.x} data-player-z={hud.z} data-player-yaw={hud.yaw} data-player-pitch={hud.pitch}>
    <div className="viewport fps-viewport">
      <div className="world" ref={host} />
      {fullscreen.notice && <div className="fps-screen-notice" role="status">{fullscreen.notice}</div>}
      <div className="fps-hud-layout"><div className="fps-subtitles"><CastCaption /></div></div>
      {playing && !complete && <>
        {!touch && <PlayMenuButton onMenu={() => engine.current?.pause()} />}
        <aside className="tutorial-lesson" aria-label="Current lesson">
          <span className="tutorial-eyebrow">FIELD SCHOOL · {String(step + 1).padStart(2, '0')} / {COURSE_STEPS.length}</span>
          <h2 aria-live="polite">{lesson.title}</h2><p>{lesson.detail}</p><strong>{touch ? lesson.touch : lesson.desktop}</strong>
          {'x' in lesson && <small>{Math.round(Math.hypot(hud.x - lesson.x, hud.z - lesson.z))} m to station {String(step).padStart(2, '0')}</small>}
          {lesson.id === 'sprint' && <small>{Math.min(COURSE_LAYOUT.sprintRequired, Math.floor(progress.current.sprintMetres))} / {COURSE_LAYOUT.sprintRequired} m sprinted</small>}
          <progress value={step} max={COURSE_STEPS.length} aria-label="Course progress" />
        </aside>
        {hud.mapExpanded && <div className="tutorial-course-map"><span className="tutorial-eyebrow">FIELD SCHOOL</span><svg viewBox="-58 -102 114 198" role="img" aria-label="Course map with your position, obstacle lane and firing range"><path d={`M${COURSE_LAYOUT.laneX} ${COURSE_LAYOUT.spawnZ}V${COURSE_LAYOUT.bendZ}H${COURSE_LAYOUT.rangeX}V-94`} fill="none" stroke="#789f7d" strokeWidth="7" />{[COURSE_LAYOUT.crouch, COURSE_LAYOUT.crawl].map((s, i) => <rect key={i} x={COURSE_LAYOUT.laneX - 4} y={s.exitZ} width="8" height={s.entryZ - s.exitZ} fill="#a59373" />)}{COURSE_STEPS.map(s => 'x' in s ? <circle key={s.id} cx={s.x} cy={s.z} r="2.4" fill="#e1bf7d" /> : null)}<circle cx={hud.x} cy={hud.z} r="3" fill="#ffffff" /></svg><p>White dot: you · Gold rings: stations</p><p>{touch ? 'Tap Map again to close.' : 'Press M again to close.'}</p></div>}
        <FpsWeaponSlider hud={hud} names={equipment.weapons.map(w => w.name)} canSwitch onSwitch={family => engine.current?.switchWeapon(family)} />
        <FpsWeaponHud hud={hud} weapon={equipment.weapons[hud.weapon]} canFight onUtility={() => {}} onInspect={look => engine.current?.inspectWeapon(look)} onScopeZoom={direction => engine.current?.adjustScopeZoom(direction)} touch={touch} />
        {lesson.id === 'map' && <button className="tutorial-map" aria-pressed={hud.mapExpanded} onClick={() => engine.current?.toggleMap()}>Map <kbd>M</kbd></button>}
        {touch && <TouchControls hud={hud} engine={engine.current} mode="range" onMenu={() => engine.current?.pause()} />}
      </>}
      {(!playing || complete) && <PlayPanel label={hud.phase === 'paused' && !complete ? 'Tutorial menu' : 'Field School'}
        paused={hud.phase === 'paused' && !complete} className="tutorial-card"
        navigation={<nav className="play-nav" aria-label="Tutorial navigation">
          <button className="play-nav-back tutorial-back" onClick={() => returnToParent('training-menu')}><ArrowLeft size={15} /> Training</button>
        </nav>}
        primary={complete
          ? <button className="primary-button" onClick={toStore}>Tour the store <ArrowRight size={17} /></button>
          : <button className={`primary-button${hud.phase === 'paused' ? ' pause-resume' : ''}`} disabled={hud.phase === 'loading' || suspended}
              onClick={hud.phase === 'error' ? restart : begin}><Play size={16} /> {hud.phase === 'loading' ? 'Loading…' : hud.phase === 'error' ? 'Retry course' : hud.phase === 'paused' ? 'Resume course' : 'Start course'} <ArrowRight size={17} /></button>}
        details={<>
          <FpsPlayerTools hud={hud} engine={engine.current} immersive={fullscreen.immersive} onFullscreen={() => { void fullscreen.toggle(); }} />
          {hud.phase === 'paused' && !complete && <button className="tutorial-secondary" onClick={skip}>Skip this lesson <ArrowRight size={14} /></button>}
          {!complete && <button className="tutorial-secondary" onClick={toStore}>Go straight to the Store tour</button>}
          {(hud.phase === 'paused' || complete) && <button className="tutorial-secondary" onClick={() => confirmAction({ title: 'Restart the course?', detail: 'You will return to the first lesson. Credits and equipment stay saved.', confirmLabel: 'Restart course', action: restart })}><RotateCcw size={14} /> Restart course</button>}
        </>}>
        <span className="eyebrow">TRAINING / FIELD SCHOOL</span>
        <h2>{complete ? 'Ready for your first deployment.' : hud.phase === 'loading' ? 'Setting up the yard…' : hud.phase === 'error' ? 'Course unavailable.' : hud.phase === 'paused' ? 'Tutorial menu.' : 'Learn by doing.'}</h2>
        <p>{complete ? 'You’ve reached the end of the control lessons. Next, find your way around the Store and prepare a loadout.' : hud.phase === 'error' ? hud.message : hud.phase === 'paused' ? `Next: ${lesson.title}. Your progress is saved while this course stays open.` : 'Practise movement and weapon controls in a short obstacle course, then take a guided tour of the Store.'}</p>
        {hud.message && hud.phase !== 'error' && <p role="alert">{hud.message}</p>}
        {!complete && hud.phase === 'ready' && <p className="fps-armor-note">Issued practice gear · No incoming fire · Your credits and supplies stay intact</p>}
      </PlayPanel>}
    </div>
  </div></CastSession>;
}
