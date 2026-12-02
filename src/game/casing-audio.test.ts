import { expect, it, vi } from 'vitest';
import { casingTone, createCasingAudio, CASING_FLOORS, CASING_QUIET_SPEED, CASING_SOUND_RANGE, MAX_CASING_VOICES } from './casing-audio';
import { advanceCasings, caseSize, ejectCasing, type Casing } from './fps-casings';

function fixture() {
  const sources: { buffer: unknown; playbackRate: { value: number }; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; onended: (() => void) | null }[] = [];
  const gains: { gain: { value: number } }[] = [], pans: { pan: { value: number } }[] = [], filters: { type: string; frequency: { value: number } }[] = [];
  const node = <T extends object>(extra: T) => { const made = { ...extra, connect: vi.fn(), disconnect: vi.fn() }; made.connect.mockImplementation((next: unknown) => next); return made; };
  const context = { currentTime: 10, state: 'running', sampleRate: 44100, destination: node({}),
    createBuffer: vi.fn((_channels: number, frames: number) => { const data = new Float32Array(frames); return { length: frames, getChannelData: () => data }; }),
    createBufferSource() { const source = node({ buffer: null as unknown, playbackRate: { value: 1 }, start: vi.fn(), stop: vi.fn(), onended: null as (() => void) | null }); sources.push(source); return source; },
    createBiquadFilter() { const filter = node({ type: '', frequency: { value: 0 }, Q: { value: 0 } }); filters.push(filter); return filter; },
    createGain() { const gain = node({ gain: { value: 0 } }); gains.push(gain); return gain; },
    createStereoPanner() { const pan = node({ pan: { value: 0 } }); pans.push(pan); return pan; },
  };
  let muted = false;
  const output = node({});
  const audio = createCasingAudio(() => context as unknown as AudioContext, () => muted, () => output as unknown as AudioNode);
  return { audio, context, sources, gains, pans, filters, mute() { muted = true; } };
}

it('rings a big case lower and louder than a rifle case, and a pistol case higher', () => {
  const rifle = casingTone(caseSize(5.56)), heavy = casingTone(caseSize(12.7)), general = casingTone(caseSize(7.62)), pistol = casingTone(caseSize(9));
  expect(rifle.rate).toBeCloseTo(1, 10);
  expect(heavy.pitch).toBeLessThan(rifle.pitch * .6); expect(heavy.level).toBeGreaterThan(rifle.level * 1.6);
  expect(general.pitch).toBeLessThan(rifle.pitch); expect(general.level).toBeGreaterThan(rifle.level);
  expect(pistol.pitch).toBeGreaterThan(rifle.pitch); expect(pistol.level).toBeLessThan(rifle.level);
  for (const tone of [rifle, heavy, general, pistol]) { expect(tone.level).toBeGreaterThan(0); expect(tone.level).toBeLessThanOrEqual(.5); }
});

it('is quieter from a slower landing and from further away, and silent past its range', () => {
  const size = caseSize(7.62);
  expect(casingTone(size, 1).level).toBeLessThan(casingTone(size, 3).level);
  expect(casingTone(size, CASING_QUIET_SPEED / 2).level).toBe(0);
  expect(casingTone(size, 3, 6).level).toBeLessThan(casingTone(size, 3, 2).level);
  expect(casingTone(size, 3, CASING_SOUND_RANGE).level).toBe(0);
  expect(casingTone(size, NaN, NaN).level).toBe(0);
  expect(casingTone(size, 3, 6).delay).toBeGreaterThan(0);
});

it('plays one panned voice per landing from a single synthesised ring', () => {
  const f = fixture();
  f.audio.land(caseSize(5.56), 3, 1.5, -.4); f.audio.land(caseSize(12.7), 3, 1.5, 2);
  expect(f.context.createBuffer).toHaveBeenCalledTimes(1);
  expect(f.sources).toHaveLength(2); expect(f.sources[0].buffer).toBe(f.sources[1].buffer);
  expect(f.sources[1].playbackRate.value).toBeLessThan(f.sources[0].playbackRate.value * .7);
  expect(f.gains[1].gain.value).toBeGreaterThan(f.gains[0].gain.value);
  expect(f.pans[0].pan.value).toBe(-.4); expect(f.pans[1].pan.value).toBe(1);
  expect(f.sources[0].start).toHaveBeenCalledOnce();
});

it('caps its voices, frees one when it ends, and goes silent when muted', () => {
  const f = fixture();
  for (let i = 0; i < MAX_CASING_VOICES + 4; i++) f.audio.land(caseSize(5.56), 3, 1);
  expect(f.sources).toHaveLength(MAX_CASING_VOICES);
  f.sources[0].onended!(); f.audio.land(caseSize(5.56), 3, 1);
  expect(f.sources).toHaveLength(MAX_CASING_VOICES + 1);
  // Nothing for a case that only settles, or one too far to hear.
  f.audio.clear(); const before = f.sources.length;
  f.audio.land(caseSize(5.56), .1, 1); f.audio.land(caseSize(5.56), 3, 40);
  expect(f.sources).toHaveLength(before);
  f.audio.land(caseSize(5.56), 3, 1); f.mute(); f.audio.update();
  expect(f.sources[f.sources.length - 1].stop).toHaveBeenCalledOnce();
  f.audio.land(caseSize(5.56), 3, 1); expect(f.sources).toHaveLength(before + 1);
});

it('hears every strike of a real case, each slower than the one before', () => {
  const list: Casing[] = [], strikes: number[] = [];
  ejectCasing(list, { x: 0, y: 1.4, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, undefined, () => .5);
  for (let t = 0; t < 3; t += 1 / 120) advanceCasings(list, 1 / 120, 0, (casing, speed) => { expect(casing).toBe(list[0]); strikes.push(speed); });
  expect(strikes.length).toBeGreaterThanOrEqual(2); expect(strikes.length).toBeLessThanOrEqual(3);
  for (let i = 1; i < strikes.length; i++) expect(strikes[i]).toBeLessThan(strikes[i - 1]);
  expect(casingTone(caseSize(5.56), strikes[0]).level).toBeGreaterThan(casingTone(caseSize(5.56), strikes[strikes.length - 1]).level);
});

it('rings on a hard floor and only pats on soft ground', () => {
  const size = caseSize(7.62), on = (surface: Parameters<typeof casingTone>[3]) => casingTone(size, 3, 1.5, surface);
  expect(on('concrete')).toEqual(casingTone(size, 3, 1.5));
  // Grass and dirt take the ring out (it sits above 2 kHz for every case) and most of the level.
  for (const soft of ['foliage', 'dirt', 'flesh'] as const) {
    expect(on(soft).cutoff).toBeLessThan(2000); expect(on(soft).cutoff).toBeLessThan(casingTone(caseSize(12.7)).pitch);
    expect(on(soft).level).toBeLessThan(on('concrete').level * .4); expect(on(soft).level).toBeGreaterThan(0);
  }
  for (const hard of ['concrete', 'metal', 'glass'] as const) expect(on(hard).cutoff).toBeGreaterThan(casingTone(caseSize(9)).pitch * 2);
  expect(on('metal').level).toBeGreaterThan(on('concrete').level);
  expect(on('wood').cutoff).toBeLessThan(on('concrete').cutoff); expect(on('wood').cutoff).toBeGreaterThan(on('dirt').cutoff);
  // The case still decides the pitch, and a .50 is still the loudest thing to land on grass.
  expect(on('foliage').rate).toBe(on('concrete').rate);
  expect(casingTone(caseSize(12.7), 3, 1.5, 'foliage').level).toBeGreaterThan(on('foliage').level);
  expect(Object.keys(CASING_FLOORS).sort()).toEqual(['concrete', 'dirt', 'flesh', 'foliage', 'glass', 'metal', 'wood']);
  const f = fixture();
  f.audio.land(size, 3, 1.5, 0, 'concrete'); f.audio.land(size, 3, 1.5, 0, 'foliage');
  expect(f.filters.map(filter => filter.type)).toEqual(['lowpass', 'lowpass']);
  expect(f.filters[1].frequency.value).toBeLessThan(f.filters[0].frequency.value / 8);
  expect(f.gains[1].gain.value).toBeLessThan(f.gains[0].gain.value * .4);
});
