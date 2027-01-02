import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createArenaRuntime } from './arena-runtime';
import { createArena, type ArenaInput } from './arena-rules';
import { createSimClient } from './sim-client';
import { createSimHost } from './sim-host';
import { INFANTRY_SPEED, movementFrameSteps } from './fps-movement';
import type { LanSession } from './lan-peer';

/** Slow frames and frozen hosts must not pull anybody back: see docs/MULTIPLAYER-PERFORMANCE.md, "Hitches". */
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });
const environment = { bounds: { minX: -4000, maxX: 4000, minZ: -4000, maxZ: 4000 }, move: (p: { x: number; z: number }, dx: number, dz: number) => ({ x: p.x + dx, z: p.z + dz }), spawns: [{ x: 0, z: 0 }, { x: 0, z: 50 }], endless: true };
const at = (x: number, z: number): ArenaInput => ({ x, y: 1.75, z, yaw: 0, pitch: 0, weapon: 0, playing: true });
const solo = { id: 'me', role: 'solo', name: 'Me', send() {}, subscribe: () => () => {}, getPeers: () => [], onPeers: () => () => {}, close() {} } as unknown as LanSession;
/** Every 50 ms timer a runtime starts, fired by hand: a browser that is behind runs it once, not once for each it missed. */
function timers() {
  const fire: (() => void)[] = [];
  vi.spyOn(globalThis, 'setInterval').mockImplementation(((wake: () => void) => { fire.push(wake); return 1; }) as never);
  return fire;
}
function sprinter(runtime: ReturnType<typeof createArenaRuntime>) {
  const run = { x: 0, z: 0, corrections: 0, frame(ms: number) {
    const frame = runtime.update(ms / 1000, at(run.x, run.z));
    if (frame.spawn && frame.self) { run.x = frame.self.x; run.z = frame.self.z; }
    else if (frame.correction) { run.corrections++; run.x = frame.correction.x; run.z = frame.correction.z; }
    for (const dt of movementFrameSteps(ms / 1000)) run.z -= INFANTRY_SPEED.sprint * dt;
  } };
  return run;
}

describe('a sprint through hitches', () => {
  it.each([[300, 1], [500, 1], [200, 2], [500, 2]])('is never pulled back by %i ms frames, %i in a row, in a solo game', (hitch, row) => {
    let now = 0; vi.spyOn(performance, 'now').mockImplementation(() => now);
    const fire = timers(), runtime = createArenaRuntime({ scene: new THREE.Scene(), obstacles: [], botCount: 0, session: solo, environment }), run = sprinter(runtime);
    for (let n = 0, last = 0; n < 300; n++) {
      const late = n % 60 >= 60 - row, ms = late ? hitch : 33; now += ms;
      // The timer gets no turn between two slow frames.
      if (now - last >= 50 && !(late && row > 1)) { last = now; fire[0](); }
      run.frame(ms);
    }
    runtime.dispose(); expect(run.corrections).toBe(0); expect(run.z).toBeLessThan(-80);
  });

  it.each([[250, 0], [5, 500]])('is never pulled back by a background simulation %i ms behind and frozen for %i ms', (lag, freeze) => {
    let now = 0, wake = () => {}; vi.spyOn(performance, 'now').mockImplementation(() => now); timers();
    const toHost: { at: number; message: unknown }[] = [], toClient: { at: number; message: unknown }[] = [];
    let host: (message: never) => void = () => {}, client: (message: never) => void = () => {};
    const arena = createArena([], 0, undefined, environment);
    const simulation = createSimHost(arena, 'me', { post: message => toClient.push({ at: now + lag, message: structuredClone(message) }), listen: handler => { host = handler as never; } }, { now: () => now, every: (_ms, next) => { wake = next; return () => {}; } });
    const remote = createSimClient({ post: message => toHost.push({ at: now + 1, message: structuredClone(message) }), listen: handler => { client = handler as never; } }, 'me', simulation.first() as never, arena.navigationGraphStatus());
    const runtime = createArenaRuntime({ scene: new THREE.Scene(), obstacles: [], botCount: 0, session: solo, environment, remote }), run = sprinter(runtime);
    for (; now < 10_000; now++) {
      if (now % 4000 < 2000 || now % 4000 >= 2000 + freeze) { while (toHost[0]?.at <= now) host(toHost.shift()!.message as never); if (now % 50 === 0) wake(); }
      while (toClient[0]?.at <= now) client(toClient.shift()!.message as never);
      if (now % 33 === 0) run.frame(33);
    }
    runtime.dispose(); expect(run.corrections).toBe(0); expect(run.z).toBeLessThan(-80);
  });

  it('still puts a solo player back where the simulation has them after a move it refused', () => {
    let now = 0; vi.spyOn(performance, 'now').mockImplementation(() => now);
    const fire = timers(), runtime = createArenaRuntime({ scene: new THREE.Scene(), obstacles: [], botCount: 0, session: solo, environment });
    const spawn = runtime.update(.016, at(0, 0)).self!;
    runtime.update(.016, at(spawn.x + 50, spawn.z)); now += 50; fire[0]();
    const frame = runtime.update(.016, at(spawn.x + 50, spawn.z));
    runtime.dispose();
    expect(frame.hardCorrection).toBe(true); expect(frame.correction!.x).toBeLessThan(spawn.x + 15);
  });

  it('corrects a guest once after the host froze, rather than back and forth', () => {
    vi.useFakeTimers({ toFake: ['performance', 'Date', 'setTimeout', 'clearTimeout'] });
    const fire = timers(), handlers = [new Set<(from: string, payload: unknown) => void>(), new Set<(from: string, payload: unknown) => void>()], waiting: (() => void)[] = [];
    let frozen = false;
    const [hosting, joining] = [0, 1].map(i => ({ id: i ? 'guest' : 'host', role: i ? 'guest' : 'host', name: i ? 'Guest' : 'Host',
      send(payload: unknown) { const copy = structuredClone(payload); setTimeout(() => { const arrive = () => handlers[1 - i].forEach(handler => handler(i ? 'guest' : 'host', copy)); if (i && frozen) waiting.push(arrive); else arrive(); }, 40); },
      subscribe(handler: (from: string, payload: unknown) => void) { handlers[i].add(handler); return () => {}; }, getPeers: () => [{ id: i ? 'host' : 'guest', name: 'Peer' }], onPeers: () => () => {}, close() {} })) as unknown as LanSession[];
    const host = createArenaRuntime({ scene: new THREE.Scene(), obstacles: [], botCount: 0, session: hosting, environment });
    const guest = createArenaRuntime({ scene: new THREE.Scene(), obstacles: [], botCount: 0, session: joining, environment });
    let x = 0, z = 50, hard = 0;
    for (let n = 0; n < 1000; n++) {
      vi.advanceTimersByTime(10); frozen = n >= 500 && n < 620;
      if (!frozen) { waiting.splice(0).forEach(arrive => arrive()); host.update(.01, at(9, 0)); if (n % 5 === 0) fire[0](); }
      const frame = guest.update(.01, at(x, z));
      if (frame.spawn && frame.self) { x = frame.self.x; z = frame.self.z; } else if (frame.correction) { if (frame.hardCorrection) hard++; x = frame.correction.x; z = frame.correction.z; }
      if (n > 200) z -= INFANTRY_SPEED.sprint * .01;
    }
    host.dispose(); guest.dispose(); expect(hard).toBeLessThanOrEqual(1);
  });

  it('tells how many inputs each state of a background simulation follows from', () => {
    let wake = () => {}, now = 0, host: (message: never) => void = () => {}, client: (message: never) => void = () => {};
    const arena = createArena([], 0, undefined, environment); arena.addPlayer('me', 'Me');
    const simulation = createSimHost(arena, 'me', { post: message => client(message as never), listen: handler => { host = handler as never; } }, { now: () => now, every: (_ms, next) => { wake = next; return () => {}; } });
    const remote = createSimClient({ post: message => host(message as never), listen: handler => { client = handler as never; } }, 'me', simulation.first() as never, arena.navigationGraphStatus());
    remote.setRunning(true); remote.arena.setInput('me', at(0, 0)); remote.arena.setInput('me', at(0, 0));
    expect(remote.inputsTaken('me')).toBe(0);
    now = 50; wake(); expect(remote.inputsTaken('me')).toBe(2); expect(remote.inputsTaken('guest')).toBe(0);
  });
});
