import { existsSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createFestiveShots, FESTIVE_SHOT_SOUNDS, festiveShotUrls } from './festive-shot-audio';
import { FESTIVE_SHOTS } from './fps-effect-styles';
import { gunshotTone, playGunshot } from './gunshot-audio';
import { gunfireReports } from './gunfire-reports';

const clip = { duration: .5 } as AudioBuffer;
const listening = (decode = async () => ({ duration: .5 } as AudioBuffer)) => ({ decodeAudioData: vi.fn(decode) }) as unknown as BaseAudioContext;
const served = () => vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }) as Response);

describe('festive shot sounds', () => {
  it('gives every festive skin a sound whose recordings are in the build', () => {
    expect(Object.keys(FESTIVE_SHOT_SOUNDS).sort()).toEqual(Object.keys(FESTIVE_SHOTS).sort());
    for (const skin of Object.keys(FESTIVE_SHOT_SOUNDS)) {
      const urls = festiveShotUrls(skin, 'public/'); expect(urls.length, skin).toBeGreaterThan(0);
      for (const url of urls) expect(existsSync(url), url).toBe(true);
      if (FESTIVE_SHOT_SOUNDS[skin].tune) expect(urls, `${skin}: a tune needs one instrument`).toHaveLength(1);
    }
  });
  it('fetches a skin once, only when asked, and nothing for a plain gun', async () => {
    const fetcher = served(), shots = createFestiveShots(fetcher), context = listening();
    await shots.load(context, undefined); await shots.load(context, 'skin-jungle'); await shots.load(context, 'constructor');
    expect(fetcher).not.toHaveBeenCalled();
    await shots.load(context, 'skin-jumper'); await shots.load(context, 'skin-jumper');
    expect(fetcher).toHaveBeenCalledTimes(festiveShotUrls('skin-jumper').length);
    expect(shots.next(context, 'skin-jungle', 'own')).toBeUndefined();
  });
  it('leaves the plain shot alone until the recordings arrive, or if they never do', async () => {
    const shots = createFestiveShots(vi.fn(async () => { throw new Error('offline'); })), context = listening();
    expect(shots.next(context, 'skin-vanda', 'own')).toBeUndefined();
    await shots.load(context, 'skin-vanda'); await Promise.resolve();
    expect(shots.next(context, 'skin-vanda', 'own')).toBeUndefined();
  });
  it('plays the tune a note a shot, each shooter keeping their own place', async () => {
    const shots = createFestiveShots(served()), context = listening(), tune = FESTIVE_SHOT_SOUNDS['skin-lightup'].tune!;
    await shots.load(context, 'skin-lightup');
    const mine = tune.map((_, i) => { if (i === 3) shots.next(context, 'skin-lightup', 'them'); return shots.next(context, 'skin-lightup', 'own')!.rate; });
    expect(mine).toEqual(tune.map(n => 2 ** (n / 12)));
    expect(shots.next(context, 'skin-lightup', 'them')!.rate).toBe(2 ** (tune[1] / 12));
  });
});

describe('a skin in the shot', () => {
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() });
  function fire(distance: number, own = false, muzzle?: 'suppressor') {
    const make = () => ({ gain: param(), pan: param(), frequency: param(), Q: param(), playbackRate: param(), type: '', buffer: null as AudioBuffer | null, connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn(), onended: null as (() => void) | null });
    const nodes: ReturnType<typeof make>[] = [], node = () => { const n = make(); n.connect.mockImplementation((to: unknown) => to); nodes.push(n); return n; };
    const context = { createGain: node, createStereoPanner: node, createBiquadFilter: node, createBufferSource: node } as unknown as BaseAudioContext;
    const near = { duration: .3 } as AudioBuffer, onEnd = vi.fn(), tone = gunshotTone(5.56, 36, distance, own, muzzle); tone.festive = { buffer: clip, rate: 1, level: .5 };
    const voice = playGunshot(context, {} as AudioNode, near, tone, 10, 0, { get: () => near }, onEnd)!, source = nodes.find(n => n.buffer === clip);
    const gain = source ? (source.connect.mock.calls[0][0] as ReturnType<typeof make>).gain.setValueAtTime.mock.calls[0][0] as number : 0;
    return { voice, source, gain, onEnd, nodes, report: nodes.find(n => n.buffer === near)! };
  }
  it('is heard close by and not from across the street, and a silencer quietens it', () => {
    expect(fire(10).gain).toBeGreaterThan(0);
    expect(fire(200).source).toBeUndefined();
    expect(fire(0, true, 'suppressor').gain).toBeLessThan(fire(0, true).gain * .5);
  });
  it('rings on a moment under the next round, and lets go of everything once both have ended', () => {
    const { voice, source, report, onEnd, nodes } = fire(0, true);
    voice.fade(10.1);
    expect(source!.stop.mock.calls[0][0]).toBeCloseTo(10.3); expect(report.stop.mock.calls[0][0]).toBeCloseTo(10.165);
    report.onended!(); expect(onEnd).not.toHaveBeenCalled();
    source!.onended!(); expect(onEnd).toHaveBeenCalledOnce();
    expect(nodes.every(n => n.disconnect.mock.calls.length === 1)).toBe(true);
  });
  it('stops at once with the shot', () => {
    const { voice, source, onEnd } = fire(0, true); voice.stop();
    expect(source!.stop).toHaveBeenCalledOnce(); expect(onEnd).toHaveBeenCalledOnce();
  });
  it('comes with other people\'s shots', () => {
    const figure = (shots: number, skin?: string) => ({ id: 'them', x: 5, y: 0, z: 0, shots, weapon: 0, ...(skin ? { skin } : {}) }), last = new Map([['them', 1]]);
    expect(gunfireReports([figure(2, 'skin-saree')], last, 'me', { x: 0, y: 0, z: 0 })[0].skin).toBe('skin-saree');
    expect(gunfireReports([figure(3)], last, 'me', { x: 0, y: 0, z: 0 })[0]).not.toHaveProperty('skin');
  });
});
