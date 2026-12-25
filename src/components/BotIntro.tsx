import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw, X } from 'lucide-react';
import { botIntroScript, introClips, introFrame, type IntroCaption } from '../game/bot-intro';
import { loadMotionClip } from '../game/motion-library';
import { createBotStage, renderBotCards, type BotCardKind } from '../game/bot-stage';
import { BOT_STYLES, styleOf } from '../game/bot-looks';
import { castName, kiteOperator } from '../game/kite-operators';
import MoodFace from './MoodFace';
import { talentOf } from '../game/bot-intro';
import { BOT_GRUDGES } from '../game/bot-memory';
import type { ArenaSnapshot } from '../game/arena-rules';
import './bot-intro.css';

/** A named bot's picture, drawn by the game; a letter where it cannot be drawn. Pictures are made after the first paint. */
export function useBotCards(names: readonly string[], kind: BotCardKind, size = 256) {
  const [cards, setCards] = useState<Record<string, string | null>>({});
  const key = names.join(',');
  useEffect(() => {
    if (!key) return;
    const timer = window.setTimeout(() => setCards(renderBotCards(key.split(','), kind, size, size)), 0);
    return () => window.clearTimeout(timer);
  }, [key, kind, size]);
  return cards;
}
export function BotFace({ name, picture, className = '' }: { name: string; picture: string | null | undefined; className?: string }) {
  return picture ? <img className={`bot-face-picture ${className}`} src={picture} alt="" draggable={false} /> : <span className={`bot-face-letter ${className}`} aria-hidden="true">{name[0]}</span>;
}

/**
 * Plays a named bot's intro (bot-intro) over the screen: the stage draws the figure, and the words are laid over it
 * here. `at` freezes it on one moment, for a still or a test.
 */
export default function BotIntro({ name, onClose, at }: { name: string; onClose: () => void; at?: number }) {
  const host = useRef<HTMLDivElement>(null), [captions, setCaptions] = useState<readonly IntroCaption[]>([]), [ended, setEnded] = useState(false), [run, setRun] = useState(0);
  const [failed, setFailed] = useState(false);
  const script = botIntroScript(name);
  useEffect(() => {
    const node = host.current;
    if (!node || !script) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); node.prepend(renderer.domElement);
    // Somebody who has asked for less motion gets the lighting without the flashes.
    const stage = createBotStage(renderer, { cinematic: true, calm: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches }); stage.show(name);
    const resize = () => stage.resize(node.clientWidth, node.clientHeight);
    const observer = new ResizeObserver(resize); observer.observe(node); resize();
    let frame = 0, previous = performance.now(), time = 0, shown = '';
    setEnded(false);
    const draw = (now: number) => {
      const dt = Math.max(0, Math.min(.05, (now - previous) / 1000)); previous = now;
      time = at ?? Math.min(script.seconds, time + dt);
      stage.play(script, time, dt);
      const live = introFrame(script, time).captions, id = live.map(caption => `${caption.slot}${caption.at}`).join('|');
      if (id !== shown) { shown = id; setCaptions(live); }
      node.dataset.time = time.toFixed(2);
      if (at === undefined && time >= script.seconds) setEnded(true);
      frame = requestAnimationFrame(draw);
    };
    // The recorded movement is fetched first, so the walk on is the recorded one from its first step; without it the rig's own plays.
    // The lens and the sets come with it: each is a file of its own, and an intro without them still plays, on the bare stage.
    let gone = false;
    void Promise.all([import('../game/bot-stage-post').then(lens => { if (!gone) stage.lens(lens.createStagePost); }), import('../game/bot-sets').then(sets => { if (!gone) stage.dress(sets.buildStageSet); }), ...introClips(script).map(loadMotionClip)]).catch(() => undefined).then(() => { if (!gone) { previous = performance.now(); frame = requestAnimationFrame(draw); } });
    return () => { gone = true; cancelAnimationFrame(frame); observer.disconnect(); stage.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); };
  }, [name, run, at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [onClose]);
  if (!script) return null;
  return <div className="bot-intro" role="dialog" aria-modal="true" aria-label={`${name}: player intro`} data-bot-intro={name} ref={host} style={{ '--stage-ink': `color-mix(in srgb, ${BOT_STYLES[name]?.stage ?? '#ffe2a0'} 45%, #fff)` } as React.CSSProperties}>
    {failed && <p className="bot-intro-failed">This device cannot draw the intro.</p>}
    {captions.map(caption => <p key={`${caption.slot}${caption.at}`} className="bot-intro-caption" data-slot={caption.slot} data-arrive={caption.arrive ?? 'fade'}>
      {caption.text.split('\n').map((line, index) => <span key={index}>{line}</span>)}
    </p>)}
    <div className="bot-intro-controls">
      {ended && <button type="button" onClick={() => setRun(value => value + 1)}><RotateCcw size={15} aria-hidden="true" /> Again</button>}
      <button type="button" aria-label="Close intro" onClick={onClose}><X size={16} aria-hidden="true" /></button>
    </div>
  </div>;
}

/**
 * Before a match: a name card for each named bot in it, in its signature pose, and which side it is on. Nothing is
 * drawn for a match of ordinary bots.
 */
export function BotLobbyCards({ snapshot, selfId }: { snapshot: ArenaSnapshot; selfId: string }) {
  const self = snapshot.actors.find(actor => actor.id === selfId);
  const named = snapshot.actors.flatMap(actor => { const name = castName(actor); return name ? [{ name, actor }] : []; });
  const pictures = useBotCards(named.map(entry => entry.name), 'pose', 320);
  if (!named.length) return null;
  return <section className="bot-lobby-cards" aria-label="Named players in this match">
    <h3>In this lobby</h3>
    <div>{named.map(({ name, actor }) => {
      const operator = kiteOperator(name), talent = operator?.skill ?? talentOf(name), side = !actor.team || !self?.team ? 'Against you' : actor.team === self.team ? 'On your side' : 'Against you';
      return <article key={actor.id} className="bot-lobby-card" data-lobby-bot={name} data-sore={actor.sore?.id === selfId || undefined} data-side={side === 'On your side' ? 'friendly' : 'enemy'} style={{ '--stage': styleOf(name)?.stage } as React.CSSProperties}>
        <BotFace name={name} picture={pictures[name]} />
        <div><small>{side}</small><strong>{name}</strong><span>{operator ? '◆ ' : talent?.level ? '★ ' : ''}{talent?.title} · {talent?.rating}</span><em>{actor.sore?.id === selfId && <MoodFace name={name} sore={actor.sore.level} size={18} />}{actor.sore?.id === selfId ? `${BOT_GRUDGES[name].mood}, from last time` : styleOf(name)?.tagline}</em></div>
      </article>;
    })}</div>
  </section>;
}
