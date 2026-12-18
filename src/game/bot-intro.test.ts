import { expect, it } from 'vitest';
import { BOT_MOVES, botIntroScript, INTRO_BEATS, introClips, introFrame, introStats, talentOf } from './bot-intro';
import { KEYED_MOTIONS } from './motion-poses';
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
    expect(script.captions.find(caption => caption.slot === 'card')!.text.split('\n')[0]).toBe(name);
    expect(script.seconds).toBe(INTRO_BEATS.end);
    expect(script.captions.find(caption => caption.slot === 'title')!.text).toContain(String(talentOf(name)!.rating));
  }
  expect(botIntroScript('Cpl Lim')).toBeUndefined();
});

it('reads a moment off a script: the shot, the camera part way along it, the clip and where in it', () => {
  const script = botIntroScript('Kancil')!, B = INTRO_BEATS, walk = BOT_MOVES.Kancil.walk!;
  const start = introFrame(script, 0), turn = introFrame(script, 1), strike = introFrame(script, B.side + .2), held = introFrame(script, B.strike + 1), end = introFrame(script, 99);
  // It opens on the end of the walk: the turn to the camera finishes as the shot does.
  expect(start.shot).toBe(0); expect(start.motion).toEqual({ clip: walk.clip, time: walk.seconds - B.on }); expect(turn.motion!.time).toBeCloseTo(walk.seconds - B.on + 1);
  expect(start.camera.distance).toBeCloseTo(script.shots[0].from.distance); expect(start.wall).toBeUndefined();
  // The pose is struck in the last cut of the build and the next shot is further into the same clip.
  expect(strike.shot).toBe(3); expect(strike.motion!.clip).toBe('pose-salute'); expect(strike.motion!.time).toBeCloseTo(.2);
  expect(held.shot).toBe(4); expect(held.motion!.time).toBeCloseTo(B.strike + 1 - B.side); expect(held.wall).toEqual({ text: 'Kancil', style: 'huge' });
  expect(held.drive.gesture).toBe(BOT_STYLES.Kancil.gesture); expect(held.turn).toBe(BOT_STYLES.Kancil.turn / 2);
  // Off to one side for the card, and closing in.
  expect(held.camera.truck).toBeLessThan(0); expect(held.camera.distance).toBeLessThan(script.shots[4].from.distance); expect(held.captions.map(caption => caption.slot)).toEqual(['card']);
  expect(introFrame(script, B.line - .5).captions.map(caption => caption.slot)).toEqual(expect.arrayContaining(['line', 'stats']));
  expect(introFrame(script, B.on + .1).captions.map(caption => caption.slot)).toEqual(['fill']);
  expect(end.shot).toBe(script.shots.length - 1); expect(end.camera.distance).toBeCloseTo(script.shots.at(-1)!.to.distance);
});

it('gives each its own walk and pose, and leaves Naga unseen and Helang on its scope', () => {
  const badang = botIntroScript('Badang')!, naga = botIntroScript('Naga')!, helang = botIntroScript('Helang')!;
  expect(introClips(badang)).toEqual(['walk-macho', 'pose-flex']); expect(introClips(naga)).toEqual(['pose-hush']); expect(introClips(helang)).toEqual(['walk-wary']);
  // Naga is found crouched with its back to the camera; nobody walks.
  expect(naga.shots[0].motion).toBeUndefined(); expect(introFrame(naga, .5).forward).toBe(0); expect(introFrame(naga, .5).drive.crouch).toBeGreaterThan(0);
  expect(naga.captions.find(caption => caption.slot === 'card')!.text).toContain('Name not known');
  // Helang holds its aim through every shot the others pose in.
  for (const shot of helang.shots.slice(3)) { expect(shot.motion).toBeUndefined(); expect(shot.drive!.aim).toBe(1); }
  expect(new Set(Object.values(BOT_MOVES).flatMap(moves => moves.pose ? [moves.pose] : [])).size).toBe(11);
  for (const moves of Object.values(BOT_MOVES)) if (moves.pose) expect(KEYED_MOTIONS[moves.pose], moves.pose).toBeDefined();
  // A walk is long enough to open on its last steps.
  for (const moves of Object.values(BOT_MOVES)) if (moves.walk) expect(moves.walk.seconds).toBeGreaterThan(INTRO_BEATS.on);
});

it('says a talent the way a broadcast would, for a dud too', () => {
  expect(introStats(talentOf('Badang')!)).toEqual(['2.9× quicker on the trigger', '70% of bursts at the head', '80% harder to rattle']);
  expect(introStats(talentOf('Sotong')!)).toEqual(['1.4× slower on the trigger', '50% wider aim', '50% easier to rattle']);
});
