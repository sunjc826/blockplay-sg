import { expect, it } from 'vitest';
import { botIntroScript, introFrame, introStats, talentOf } from './bot-intro';
import { BOT_STYLES, namedBotLook } from './bot-looks';
import { NAMED_BOTS } from './bot-records';
import { arenaCharacterLook } from './character-looks';

it('gives every named bot a look and a pose of its own, and leaves its side\'s uniform on it', () => {
  expect(Object.keys(BOT_STYLES).sort()).toEqual([...NAMED_BOTS].sort());
  const base = arenaCharacterLook({ bot: true, role: 'assault', id: 'x', faction: 'mercenaries', rank: 3 });
  for (const name of NAMED_BOTS) {
    const look = namedBotLook(name, base);
    // Friend or enemy is read off these, so no named bot may change them.
    expect(look.uniform).toBe(base.uniform); expect(look.top).toBe(base.top); expect(look.bottom).toBe(base.bottom); expect(look.patches).toBe(base.patches); expect(look.accent).toBe(base.accent); expect(look.weapon).toBe(base.weapon);
    expect(look).not.toEqual(base);
  }
  expect(new Set(NAMED_BOTS.map(name => JSON.stringify(BOT_STYLES[name].look))).size).toBe(NAMED_BOTS.length);
  expect(namedBotLook(undefined, base)).toBe(base); expect(namedBotLook('Cpl Lim', base)).toBe(base);
});

it('scripts an intro for each of them: shots end to end, words inside the running time', () => {
  for (const name of NAMED_BOTS) {
    const script = botIntroScript(name)!;
    expect(script.shots[0].at).toBe(0); expect(script.shots.at(-1)!.until).toBe(script.seconds);
    script.shots.forEach((shot, index) => { if (index) expect(shot.at).toBe(script.shots[index - 1].until); expect(shot.until).toBeGreaterThan(shot.at); });
    for (const caption of script.captions) { expect(caption.at).toBeGreaterThanOrEqual(0); expect(caption.until).toBeLessThanOrEqual(script.seconds); expect(caption.text.length).toBeGreaterThan(0); }
    expect(script.captions.some(caption => caption.slot === 'name' && caption.text === name)).toBe(true);
    expect(script.captions.find(caption => caption.slot === 'title')!.text).toContain(String(talentOf(name)!.rating));
  }
  expect(botIntroScript('Cpl Lim')).toBeUndefined();
});

it('reads a moment off a script: the shot, an eased camera, a walk that stops on its mark', () => {
  const script = botIntroScript('Kancil')!;
  const start = introFrame(script, 0), mid = introFrame(script, 1), cut = introFrame(script, 2.29), pose = introFrame(script, 6), end = introFrame(script, 99);
  expect(start.shot).toBe(0); expect(start.forward).toBeCloseTo(script.shots[0].walkFrom!); expect(start.camera.distance).toBeCloseTo(script.shots[0].from.distance);
  expect(mid.forward).toBeLessThan(start.forward); expect(mid.drive.velocity).toBeDefined();
  // On its mark before the cut, and standing still.
  expect(cut.forward).toBe(0); expect(cut.drive.velocity).toBeUndefined();
  expect(pose.shot).toBe(2); expect(pose.drive.gesture).toBe(BOT_STYLES.Kancil.gesture); expect(pose.turn).toBe(BOT_STYLES.Kancil.turn);
  expect(end.shot).toBe(script.shots.length - 1); expect(end.camera.distance).toBeCloseTo(script.shots.at(-1)!.to.distance);
  expect(pose.captions.map(caption => caption.slot)).toEqual(expect.arrayContaining(['line', 'stats']));
});

it('says a talent the way a broadcast would, for a dud too', () => {
  expect(introStats(talentOf('Badang')!)).toEqual(['2.9× quicker on the trigger', '70% of bursts at the head', '80% harder to rattle']);
  expect(introStats(talentOf('Sotong')!)).toEqual(['1.4× slower on the trigger', '50% wider aim', '50% easier to rattle']);
});
