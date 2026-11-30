import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { installConsoleCommands } from '../lib/console-commands';
import { getWatch, subscribeWatch } from '../lib/console-watch';
import { completeConsole, consolePrint, executeConsole, getConsoleHistory, getConsoleState, setConsoleOpen, subscribeConsole, toggleConsole } from '../lib/game-console';
import './game-console.css';

const editable = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select'));

/**
 * The drop-down console, on every screen: ` (the key under Esc) opens and
 * closes it. Drawn inside the fullscreen element when there is one. While open
 * it keeps the keyboard, so nothing typed reaches the game or the menus.
 */
export default function GameConsole() {
  const { open, lines, prompt, busy } = useSyncExternalStore(subscribeConsole, getConsoleState, getConsoleState);
  const [value, setValue] = useState('');
  const watch = useSyncExternalStore(subscribeWatch, getWatch, getWatch), watching = !!watch;
  const [host, setHost] = useState<Element | null>(null);
  const input = useRef<HTMLInputElement>(null), log = useRef<HTMLDivElement>(null);
  /** How far back ↑ has gone, and the line being typed before it did. */
  const recall = useRef<{ at: number; draft: string } | null>(null);

  useEffect(() => installConsoleCommands(), []);
  const current = useRef(value); current.current = value;
  const edit = (next: string) => { current.current = next; setValue(next); };
  const browse = (step: number) => {
    const history = getConsoleHistory();
    const at = Math.min(history.length, Math.max(0, (recall.current?.at ?? history.length) + step));
    if (at === history.length) { edit(recall.current?.draft ?? current.current); recall.current = null; return; }
    recall.current = { at, draft: recall.current?.draft ?? current.current };
    edit(history[at]);
  };
  /** A key while open. Typing is left to the input; everything else is ours. */
  const command = (event: KeyboardEvent) => {
    const key = event.key;
    if (key === 'Escape') setConsoleOpen(false);
    else if (key === 'Enter') { const line = current.current; edit(''); recall.current = null; void executeConsole(line); }
    else if (key === 'ArrowUp') browse(-1);
    else if (key === 'ArrowDown') browse(1);
    else if (key === 'PageUp' || key === 'PageDown') log.current?.scrollBy({ top: (key === 'PageUp' ? -1 : 1) * log.current.clientHeight * .8 });
    else if (key === 'Tab') {
      const completion = completeConsole(current.current);
      edit(completion.value);
      if (completion.options.length) consolePrint(completion.options.join('   '));
    } else return;
    event.preventDefault();
  };
  const handle = useRef(command); handle.current = command;
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      const isOpen = getConsoleState().open;
      // The physical key under Esc on any layout; synthetic input may carry only the character.
      if ((event.code === 'Backquote' || !event.code && event.key === '`') && !event.ctrlKey && !event.metaKey && !event.altKey) {
        // A backtick typed into some other field is just a backtick.
        if (!isOpen && editable(event.target)) return;
        event.preventDefault(); event.stopImmediatePropagation();
        if (!event.repeat) toggleConsole();
      } else if (isOpen) {
        // Capture-phase and so ahead of the game and the menus, which never see these.
        event.stopImmediatePropagation(); handle.current(event);
      }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, []);
  useLayoutEffect(() => {
    if (!open) return;
    edit(''); recall.current = null;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (document.pointerLockElement) document.exitPointerLock();
    const swallow = (event: KeyboardEvent) => event.stopImmediatePropagation();
    const refocus = (event: FocusEvent) => { if (event.target !== input.current) input.current?.focus({ preventScroll: true }); };
    window.addEventListener('keyup', swallow, true); document.addEventListener('focusin', refocus);
    return () => {
      window.removeEventListener('keyup', swallow, true); document.removeEventListener('focusin', refocus);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  // Inside the fullscreen element when there is one, for the console and for a watch panel left up without it.
  useLayoutEffect(() => {
    if (!open && !watching) return;
    const place = () => setHost(document.fullscreenElement ?? document.body);
    place(); document.addEventListener('fullscreenchange', place);
    return () => document.removeEventListener('fullscreenchange', place);
  }, [open, watching]);
  useLayoutEffect(() => { if (open && host) input.current?.focus({ preventScroll: true }); }, [open, host]);
  useLayoutEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [lines, open, host]);

  if (!host || !open && !watch) return null;
  return createPortal(<>
    {watch && <div className="game-console-watch" data-console={open ? 'open' : 'closed'} role="status" aria-live="off" aria-label={`Watching ${watch.line}`}>
      <div className="game-console-watch-title">watch · {watch.line}</div>
      <div>{watch.text || ' '}</div>
    </div>}
    {open && <div className="game-console-layer" onPointerDown={event => { if (event.target === event.currentTarget) setConsoleOpen(false); }}>
      <div className="game-console" role="dialog" aria-label="Console" onPointerDown={event => { if (event.target !== input.current) { event.preventDefault(); input.current?.focus({ preventScroll: true }); } }}>
        <div className="game-console-log" ref={log} role="log" aria-live="polite" aria-busy={busy}>
          {lines.map(line => <div key={line.id} data-tone={line.tone}>{line.text || ' '}</div>)}
        </div>
        <label className="game-console-entry"><span aria-hidden="true">{prompt}</span>
          <input ref={input} value={value} onChange={event => { edit(event.target.value); recall.current = null; }}
            aria-label="Console command" spellCheck={false} autoComplete="off" autoCorrect="off" autoCapitalize="off" enterKeyHint="go" /></label>
      </div>
    </div>}
  </>, host);
}
