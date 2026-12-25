import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { ArenaSnapshot } from '../game/arena-rules';
import { createLineupStage } from '../game/bot-stage';
import { lineupFrame, lineupScript, type LineupCard } from '../game/match-lineup';
import './bot-intro.css';

/** What says who is in a match, so the lineup plays once for each cast and not again when a score changes. */
export const lineupKey = (snapshot: ArenaSnapshot) => snapshot.actors.map(actor => `${actor.id}:${actor.team ?? ''}:${actor.talent ?? actor.operator ?? ''}`).join('|');

/**
 * The lineup before a match (match-lineup), over the ready screen: each side in a row with the camera travelling
 * along it, and a stop on each named bot with its name card. It takes no clicks, so the ready screen under it still
 * works and starting the match ends it; Space, Enter, Escape or the Skip button ends it sooner.
 */
export default function MatchLineup({ snapshot, selfId, onDone }: { snapshot: ArenaSnapshot; selfId: string; onDone: () => void }) {
  const host = useRef<HTMLDivElement>(null), done = useRef(onDone); done.current = onDone;
  const key = lineupKey(snapshot);
  // The cast as it stood when the lineup began: a later snapshot of the same cast must not start it again.
  const script = useMemo(() => lineupScript(snapshot, selfId), [key, selfId]); // eslint-disable-line react-hooks/exhaustive-deps
  const [view, setView] = useState<{ title: string; kind: string; card?: LineupCard; shot: number }>();
  useEffect(() => {
    const node = host.current;
    if (!script || !node) { done.current(); return; }
    let renderer: THREE.WebGLRenderer;
    // No 3D to spare: the ready screen's own name cards say who is here.
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { done.current(); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); node.prepend(renderer.domElement);
    const stage = createLineupStage(renderer, script);
    const resize = () => stage.resize(node.clientWidth, node.clientHeight);
    const observer = new ResizeObserver(resize); observer.observe(node); resize();
    let frame = 0, previous = performance.now(), time = 0, shown = -1;
    const draw = (now: number) => {
      const dt = Math.max(0, Math.min(.05, (now - previous) / 1000)); previous = now; time += dt;
      if (time >= script.seconds) { done.current(); return; }
      stage.play(time, dt);
      const live = lineupFrame(script, time);
      if (live.shot !== shown) { shown = live.shot; const row = script.rows[live.row]; setView({ title: row.title, kind: row.kind, card: live.card, shot: live.shot }); }
      node.dataset.time = time.toFixed(2);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    const skip = (event: KeyboardEvent) => {
      if (![' ', 'Enter', 'Escape'].includes(event.key) || event.repeat) return;
      event.preventDefault(); event.stopPropagation(); done.current();
    };
    window.addEventListener('keydown', skip, true);
    return () => { window.removeEventListener('keydown', skip, true); cancelAnimationFrame(frame); observer.disconnect(); stage.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove(); };
  }, [script]);
  if (!script) return null;
  return <div className="match-lineup" ref={host} data-match-lineup data-shot={view?.shot} aria-label="Match lineup">
    {view && !view.card && <p key={`row${view.shot}`} className="match-lineup-team" data-kind={view.kind}>{view.title.split(' · ').map((part, index) => <span key={index}>{part}</span>)}</p>}
    {view?.card && <div key={`card${view.shot}`} className="match-lineup-card" data-side={view.card.side === 'On your side' ? 'friendly' : 'enemy'} data-lineup-card={view.card.name}>
      <small>{view.card.side}</small><strong>{view.card.name}</strong><span>{view.card.star ? '★ ' : view.card.operator ? '◆ ' : ''}{view.card.title} · {view.card.rating}</span><em>{view.card.tagline}</em>
    </div>}
    <button type="button" className="match-lineup-skip" onClick={() => done.current()}>Skip <kbd>Space</kbd></button>
  </div>;
}
