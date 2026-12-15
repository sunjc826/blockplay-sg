import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { closeGpuNotice, gpuNoticeClosed, gpuNoticeFor, readGameCard, type GpuNotice as Notice } from '../game/gpu-notice';
import './gpu-notice.css';

// `?gpu-notice=<name>` lets the notice be looked at on a machine that would never show it. Read as the page loads:
// the menus tidy the address before anything here runs.
const FORCED = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('gpu-notice');

/** Says so, once, when a Windows PC has started the browser on its built-in graphics (see `gpu-notice.ts`). */
export default function GpuNotice() {
  const [notice, setNotice] = useState<Notice | null>(null), [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (FORCED === null && gpuNoticeClosed()) return;
    const look = () => setNotice(gpuNoticeFor(FORCED || readGameCard(), navigator.userAgent));
    const idle = window.requestIdleCallback?.(look, { timeout: 2500 });
    const timer = idle === undefined ? window.setTimeout(look, 600) : undefined;
    return () => { if (idle !== undefined) window.cancelIdleCallback?.(idle); window.clearTimeout(timer); };
  }, []);
  useEffect(() => {
    // Out of the way while the mouse belongs to the game: it could not be clicked then anyway.
    const locked = () => setPlaying(!!document.pointerLockElement);
    document.addEventListener('pointerlockchange', locked);
    return () => document.removeEventListener('pointerlockchange', locked);
  }, []);

  if (!notice || playing) return null;
  return createPortal(<aside className="gpu-notice" role="status" aria-label="Graphics card notice">
    <strong>Running on built-in graphics</strong>
    <p>The browser gave the game <b>{notice.card}</b>. If this PC also has an NVIDIA or AMD graphics card, the game will run much faster on it.</p>
    <p>In Windows, open <b>Settings → System → Display → Graphics</b>, set <b>{notice.browser}</b> to <b>High performance</b>, then close and reopen the browser.</p>
    <button type="button" onClick={() => { closeGpuNotice(); setNotice(null); }}>Got it</button>
  </aside>, document.body);
}
