/**
 * Anonymous usage counts, sent to `/api/telemetry` (cloudflare/telemetry.js):
 * how long the page is open and in view, and for each game its mode, district
 * and the time each weapon is in hand.
 *
 * Nothing identifies the player. The id is random, made for this page load and
 * kept only in memory. Nothing is sent from a development build, an automated
 * browser, or a browser that asks not to be tracked.
 */
export interface PlayReport { mode: string; map: string; online: boolean; start: boolean; seconds: number; weapons: Record<string, [seconds: number, first: 0 | 1]> }
export interface TelemetryReport { id: string; page: number; plays: PlayReport[] }
export interface PlayMeter {
  /** Call whenever the game's phase or the weapon in hand may have changed. */
  sample(playing: boolean, weapon: string): void;
  end(): void;
}
interface Play { mode: string; map: string; online: boolean; playing: boolean; weapon: string; started: boolean; reported: boolean; seconds: number; held: Map<string, number>; seen: Set<string>; ended: boolean }

export function createTelemetry(id: string, now: () => number, send: (report: TelemetryReport) => void, visible = true) {
  let last = now(), page = 0;
  const plays = new Set<Play>();
  /** Credit the time since the last look to the page and to whatever each game was doing. */
  const settle = () => {
    const time = now(), elapsed = visible ? Math.max(0, (time - last) / 1000) : 0;
    last = time; page += elapsed;
    for (const play of plays) if (play.playing) { play.seconds += elapsed; play.held.set(play.weapon, (play.held.get(play.weapon) ?? 0) + elapsed); }
  };
  const flush = () => {
    settle();
    const report: TelemetryReport = { id, page: Math.round(page), plays: [] };
    for (const play of plays) {
      if (play.ended) plays.delete(play);
      // A game that never left its loading screen is not a game played.
      if (!play.started) continue;
      const weapons: PlayReport['weapons'] = {};
      for (const [weapon, held] of play.held) if (held >= 1 || !play.seen.has(weapon)) { weapons[weapon] = [Math.round(held), play.seen.has(weapon) ? 0 : 1]; play.seen.add(weapon); play.held.delete(weapon); }
      const seconds = Math.round(play.seconds);
      if (play.reported && !seconds && !Object.keys(weapons).length) continue;
      report.plays.push({ mode: play.mode, map: play.map, online: play.online, start: !play.reported, seconds, weapons });
      play.reported = true; play.seconds = 0;
    }
    if (!report.page && !report.plays.length) return;
    page = 0; send(report);
  };
  return {
    flush,
    setVisible(next: boolean) { if (next === visible) return; if (next) { last = now(); visible = true; } else { flush(); visible = false; } },
    play(mode: string, map: string, online: boolean): PlayMeter {
      const play: Play = { mode, map, online, playing: false, weapon: '', started: false, reported: false, seconds: 0, held: new Map(), seen: new Set(), ended: false };
      plays.add(play);
      return {
        sample(playing, weapon) {
          if (play.ended || playing === play.playing && weapon === play.weapon) return;
          settle(); play.playing = playing; play.weapon = weapon; play.started ||= playing;
        },
        end() { if (play.ended) return; settle(); play.playing = false; play.ended = true; flush(); },
      };
    },
  };
}

const idle: PlayMeter = { sample() {}, end() {} };
let telemetry: ReturnType<typeof createTelemetry> | undefined;

/** Starts counting this page load. Does nothing where reports are unwanted. */
export function startTelemetry() {
  if (telemetry || !import.meta.env.PROD || typeof navigator === 'undefined' || navigator.webdriver) return;
  if (navigator.doNotTrack === '1' || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return;
  const send = (report: TelemetryReport) => {
    const body = JSON.stringify(report);
    // A beacon outlives the page; it is the only request a closing tab reliably makes.
    try { if (navigator.sendBeacon?.('/api/telemetry', body)) return; } catch { /* fall through */ }
    void fetch('/api/telemetry', { method: 'POST', body, keepalive: true }).catch(() => { /* counts are best-effort */ });
  };
  const current = telemetry = createTelemetry(crypto.randomUUID(), () => performance.now(), send, document.visibilityState === 'visible');
  document.addEventListener('visibilitychange', () => current.setVisible(document.visibilityState === 'visible'));
  window.addEventListener('pagehide', () => current.flush());
  // A long sitting still shows up if the tab is later killed without a goodbye.
  window.setInterval(() => current.flush(), 5 * 60_000);
}

/** A meter for one game. Idle when telemetry is off. */
export const meterPlay = (mode: string, map: string, online: boolean): PlayMeter => telemetry?.play(mode, map, online) ?? idle;
