import { expect, it } from 'vitest';
import { BOT_JOBS, BOT_MOVES, botIntroScript, HOUSE_LIGHT, INTRO_BEATS, INTRO_LIGHTS, introClips, introFrame, introStats, talentOf } from './bot-intro';
import { KEYED_MOTIONS } from './motion-poses';
import { BOT_PROFILES } from './bot-profiles';
import { STAGE_SETS } from './bot-sets';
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
  expect(start.camera.distance).toBeCloseTo(script.shots[0].from.distance);
  // The pose is struck in the last cut of the build and the next shot is further into the same clip.
  expect(strike.shot).toBe(3); expect(strike.motion!.clip).toBe('pose-salute'); expect(strike.motion!.time).toBeCloseTo(.2);
  expect(held.shot).toBe(4); expect(held.motion!.time).toBeCloseTo(B.strike + 1 - B.side); expect(held.wall).toEqual({ text: 'Kancil', style: 'huge' });
  expect(held.drive.gesture).toBe(BOT_STYLES.Kancil.gesture); expect(held.turn).toBe(BOT_STYLES.Kancil.turn / 2);
  // Off to one side for the card, and closing in.
  expect(held.camera.truck).toBeLessThan(0); expect(held.camera.distance).toBeLessThan(script.shots[4].from.distance); expect(held.captions.map(caption => caption.slot)).toEqual(['card']);
  // Then it is sat down for the interview: the strap and what it says in the wide shot, its figures in the tight one, the same clip running on.
  const wide = introFrame(script, B.talk - .3), tight = introFrame(script, B.tight - .3);
  expect(wide.set).toBe('interview'); expect(wide.captions.map(caption => caption.slot)).toEqual(['lower', 'sub']); expect(wide.motion!.clip).toBe(BOT_MOVES.Kancil.sit); expect(wide.motion!.time).toBeCloseTo(B.talk - .3 - B.job);
  expect(tight.set).toBe('interview'); expect(tight.captions.map(caption => caption.slot)).toEqual(['stats']); expect(tight.motion!.time).toBeCloseTo(B.tight - .3 - B.job);
  expect(wide.wall).toBeUndefined(); expect(wide.light.wall).toBe(0); expect(held.set).toBeUndefined();
  // The same two lamps light both angles: the main one stays where it is in the room when the camera crosses over.
  expect(script.shots[6].from.orbit - INTRO_LIGHTS.talk.keyFrom).toBeCloseTo(script.shots[7].from.orbit - INTRO_LIGHTS.tight.keyFrom, 0);
  expect(introFrame(script, B.on + .1).captions.map(caption => caption.slot)).toEqual(['fill']);
  expect(end.shot).toBe(script.shots.length - 1); expect(end.camera.distance).toBeCloseTo(script.shots.at(-1)!.to.distance);
});

it('lights each shot its own way, and lands the cuts on the light', () => {
  const script = botIntroScript('Badang')!, B = INTRO_BEATS, L = INTRO_LIGHTS;
  // It comes up out of black as a shape against its name, and the light finds it as it turns.
  const first = introFrame(script, 0).light, turned = introFrame(script, B.on - .01).light;
  expect(first.exposure).toBe(0); expect(first.key).toBe(0); expect(first.rim).toBe(L.on.rim); expect(first.wall).toBe(1);
  expect(turned.exposure).toBe(1); expect(turned.key).toBeCloseTo(L.on.key, 1);
  // The face is one light from the side in its own colour, arriving on a flash that is gone in a quarter of a second.
  const face = introFrame(script, B.on).light;
  expect(face.flash).toBe(1); expect(face.tint).toBe(1); expect(face.fill).toBeLessThan(.05); expect(introFrame(script, B.on + .25).light.flash).toBe(0);
  // A cut out of black is back to full in a sixth of a second.
  expect(introFrame(script, B.face).light.exposure).toBe(0); expect(introFrame(script, B.face + .17).light.exposure).toBe(1);
  // On the card the light behind it travels.
  expect(introFrame(script, B.strike).light.rimFrom).toBe(L.card.rimFrom); expect(introFrame(script, B.card - .001).light.rimFrom).toBeCloseTo(L.card.rimTo, 0);
  for (const shot of script.shots) expect(shot.light).toBeDefined();
  // A shot that says nothing has the house lights, which is what a card's picture is taken under.
  const plain = introFrame({ ...script, shots: script.shots.map(({ light: _, ...shot }) => shot) }, 3).light;
  expect(plain).toMatchObject({ key: HOUSE_LIGHT.key, fill: HOUSE_LIGHT.fill, exposure: 1, flash: 0 });
});

it('shows each where it is by day, between the card and the interview', () => {
  const B = INTRO_BEATS;
  expect(Object.keys(BOT_JOBS).sort()).toEqual([...NAMED_BOTS].sort());
  // Twelve places, no two the same, each one a set that can be built and a clip that is there.
  expect(new Set(Object.values(BOT_JOBS).map(job => job.set)).size).toBe(NAMED_BOTS.length);
  for (const [name, job] of Object.entries(BOT_JOBS)) {
    expect(STAGE_SETS, name).toContain(job.set); if (job.clip) expect(KEYED_MOTIONS[job.clip], name).toBeDefined();
    const script = botIntroScript(name)!, shot = script.shots[5], now = introFrame(script, B.card + 1);
    expect(shot.at).toBe(B.card); expect(shot.until).toBe(B.job); expect(shot.set).toBe(job.set);
    expect(now.set).toBe(job.set); expect(now.wall).toBeUndefined(); expect(now.turn).toBe(job.turn ?? 0);
    // The corner says where, and what pays the bills there.
    const place = now.captions.find(caption => caption.slot === 'place')!.text.split('\n'); expect(place).toEqual([BOT_PROFILES[name].from, BOT_PROFILES[name].dayJob]);
    // A place with its own lamps is left to them.
    expect(now.light.fill).toBe(job.dark ? INTRO_LIGHTS.night.fill : INTRO_LIGHTS.day.fill);
  }
  // Naga is believed to run a stall. Nobody is in it.
  const stall = introFrame(botIntroScript('Naga')!, B.card + 1); expect(stall.absent).toBe(true); expect(stall.motion).toBeUndefined();
  expect(introFrame(botIntroScript('Naga')!, B.job + .5).absent).toBe(false); expect(introFrame(botIntroScript('Badang')!, B.card + 1).absent).toBe(false);
  expect(STAGE_SETS).toContain('interview');
});

it('gives each its own walk and pose, and leaves Naga unseen and Helang on its scope', () => {
  const badang = botIntroScript('Badang')!, naga = botIntroScript('Naga')!, helang = botIntroScript('Helang')!;
  expect(introClips(badang)).toEqual(['walk-macho', 'pose-flex', 'job-carry', 'sit-forward']); expect(introClips(naga)).toEqual(['pose-hush', 'sit-closed']); expect(introClips(helang)).toEqual(['walk-wary', 'sit-closed']);
  // Naga is found crouched with its back to the camera; nobody walks.
  expect(naga.shots[0].motion).toBeUndefined(); expect(introFrame(naga, .5).forward).toBe(0); expect(introFrame(naga, .5).drive.crouch).toBeGreaterThan(0);
  expect(naga.captions.find(caption => caption.slot === 'card')!.text).toContain('Name not known');
  // Helang holds its aim through every shot the others pose in.
  for (const shot of helang.shots.slice(3).filter(shot => !shot.set)) { expect(shot.motion).toBeUndefined(); expect(shot.drive!.aim).toBe(1); }
  // Everybody sits for the interview, on a clip that is there.
  for (const [name, moves] of Object.entries(BOT_MOVES)) { expect(KEYED_MOTIONS[moves.sit], name).toBeDefined(); expect(botIntroScript(name)!.shots.filter(shot => shot.set === 'interview')).toHaveLength(2); }
  expect(new Set(Object.values(BOT_MOVES).flatMap(moves => moves.pose ? [moves.pose] : [])).size).toBe(11);
  for (const moves of Object.values(BOT_MOVES)) if (moves.pose) expect(KEYED_MOTIONS[moves.pose], moves.pose).toBeDefined();
  // A walk is long enough to open on its last steps.
  for (const moves of Object.values(BOT_MOVES)) if (moves.walk) expect(moves.walk.seconds).toBeGreaterThan(INTRO_BEATS.on);
});

it('says a talent the way a broadcast would, for a dud too', () => {
  expect(introStats(talentOf('Badang')!)).toEqual(['2.9× quicker on the trigger', '70% of bursts at the head', '80% harder to rattle']);
  expect(introStats(talentOf('Sotong')!)).toEqual(['1.4× slower on the trigger', '50% wider aim', '50% easier to rattle']);
});
