import { GAME_GPU } from './graphics-settings';

/**
 * Tells a Windows player when the game has been given the built-in graphics of the processor.
 *
 * A laptop with two graphics cards starts the browser on the slower one unless Windows has been told otherwise, and
 * a page cannot change that: Chrome and Edge there ignore what `GAME_GPU` asks for, in WebGL and in WebGPU alike.
 * The page can read the name of the card it got, though. It cannot tell whether a faster one is fitted, so this is
 * worded as "if this PC has one", shown once in the menus and not again after it is closed.
 */
export interface GpuNotice { card: string; browser: string }

const DISMISSED_KEY = 'blockplay-gpu-notice-closed';

/** The card's own name out of what the browser reports, e.g. `ANGLE (Intel, Intel(R) UHD Graphics (0x0000A788) Direct3D11 vs_5_0 ps_5_0, D3D11-…)`. */
export function cardName(renderer: string) {
  const inner = /^ANGLE \((.*)\)$/.exec(renderer.trim())?.[1], field = inner ? inner.split(', ')[1] ?? inner : renderer;
  return field.replace(/\s*\(0x[0-9a-f]+\)/i, '').replace(/\s*Direct3D.*$/i, '').replace(/\((R|TM)\)/gi, '').replace(/\s+/g, ' ').trim();
}

/** Whether the name is a processor's built-in graphics on Windows: Intel's, bar its Arc cards, and AMD's unnumbered Radeon. */
export function builtInOnWindows(renderer: string) {
  if (!/Direct3D/i.test(renderer)) return false;
  if (/NVIDIA|GeForce|Quadro|RTX|GTX/i.test(renderer)) return false;
  if (/Intel/i.test(renderer)) return !/Arc\((TM)\)\s+(Pro\s+)?[AB]\d{3}/i.test(renderer);
  return /Radeon/i.test(renderer) && /Radeon(\(TM\))?\s+(Graphics|Vega|R\d\s+Graphics|\d{3}M)/i.test(renderer);
}

export function browserName(userAgent: string) {
  return /\bEdg\//.test(userAgent) ? 'Microsoft Edge' : /\bOPR\//.test(userAgent) ? 'Opera' : /\bFirefox\//.test(userAgent) ? 'Firefox' : /\bChrome\//.test(userAgent) ? 'Google Chrome' : 'your browser';
}

export function gpuNoticeFor(renderer: string, userAgent: string): GpuNotice | null {
  return builtInOnWindows(renderer) ? { card: cardName(renderer), browser: browserName(userAgent) } : null;
}

/** The name of the card a game here would draw on, from a context made the way the game makes its own. */
export function readGameCard() {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
  const gl = canvas.getContext('webgl2', { powerPreference: GAME_GPU }) ?? canvas.getContext('webgl', { powerPreference: GAME_GPU });
  if (!gl) return '';
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return name;
}

export function gpuNoticeClosed() { try { return localStorage.getItem(DISMISSED_KEY) === '1'; } catch { return false; } }
export function closeGpuNotice() { try { localStorage.setItem(DISMISSED_KEY, '1'); } catch { /* Private mode: it comes back next visit. */ } }
