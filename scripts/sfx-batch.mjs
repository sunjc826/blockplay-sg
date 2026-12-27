// Paid generation is explicit. Each take is generated once and cached; ambiguous attempts never auto-retry.
// Usage: pnpm sfx:batch                      dry run, lists every take and nothing is sent
//        pnpm sfx:batch --generate [ids…]    generates (or reuses) the takes of those sounds, or of all
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { once, usage } from './encik-batch.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
export const cacheDirectory = path.join(root, '.cache/sfx-batch');
const ENDPOINT = 'https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128';
const DRY = 'recorded dry, no music, no voices, no background ambience';
/** One prompt per sound; `takes` generations of each give the game variants to rotate through. */
export const SOUNDS = [
  { id: 'rifle-556', takes: 4, seconds: 1, prompt: `A single 5.56mm assault rifle gunshot fired outdoors, close perspective beside the shooter: a sharp supersonic crack, a hard punchy blast and a short slap back off nearby concrete buildings. ${DRY}` },
  { id: 'pistol-9', takes: 4, seconds: 1, prompt: `A single 9mm handgun gunshot fired outdoors, close perspective: a sharp snappy pop with a tight punch and a short slap back off nearby concrete walls. ${DRY}` },
  { id: 'mg-762', takes: 4, seconds: 1, prompt: `A single 7.62mm general purpose machine gun shot fired outdoors, close perspective: a deep heavy blast with a loud crack and a rolling echo off nearby buildings. ${DRY}` },
  { id: 'hmg-127', takes: 4, seconds: 1.2, prompt: `A single .50 calibre heavy machine gun shot fired outdoors, close perspective: an enormous deep concussive boom with a booming low end and a long rolling echo off buildings. ${DRY}` },
  { id: 'suppressed', takes: 3, seconds: 0.6, prompt: `A single suppressed rifle gunshot, close perspective: a muffled thudding cough with the metallic clack of the bolt cycling, no loud crack. ${DRY}` },
  { id: 'distant-rifle', takes: 3, seconds: 2, prompt: `A single rifle gunshot heard from far away across a city, a dull distant pop followed by a long rolling echo off tall buildings. ${DRY}` },
  { id: 'distant-heavy', takes: 2, seconds: 2.5, prompt: `A single heavy machine gun shot heard from far away across a city, a deep distant boom followed by a long rumbling echo off tall buildings. ${DRY}` },
  // Sequences, not single steps: the game slices each into individual footfalls, so one take yields many variants.
  { id: 'walk-concrete', takes: 2, seconds: 6, prompt: `Footsteps of one soldier in rubber-soled combat boots walking at a steady pace on concrete pavement, close perspective, soft and natural, each step clearly separated. ${DRY}` },
  { id: 'run-concrete', takes: 2, seconds: 5, prompt: `Footsteps of one soldier in rubber-soled combat boots jogging on concrete pavement, close perspective, light gear rustle, each footfall clearly separated. ${DRY}` },
  // Reload stages, as the weapon motion names them.
  { id: 'mag-out', takes: 2, seconds: 0.6, prompt: `A rifle magazine release button pressed and an empty metal magazine sliding out of the magazine well, close perspective. ${DRY}` },
  { id: 'mag-in', takes: 2, seconds: 0.6, prompt: `A loaded metal rifle magazine sliding into the magazine well, close perspective. ${DRY}` },
  { id: 'mag-seat', takes: 2, seconds: 0.5, prompt: `A rifle magazine slapped firmly home and locking with a solid metallic click, close perspective. ${DRY}` },
  { id: 'bolt-back', takes: 2, seconds: 0.6, prompt: `A rifle charging handle pulled sharply back against its spring, a metallic scrape, close perspective. ${DRY}` },
  { id: 'bolt-release', takes: 2, seconds: 0.5, prompt: `A rifle bolt released and slamming forward to chamber a round, a sharp loud metallic clack, close perspective. ${DRY}` },
];
/** The newer model gets its own takes of every gunshot, so the two can be compared by ear. */
const V3 = SOUNDS.filter(s => /^(rifle|pistol|mg|hmg|suppressed|distant)/.test(s.id)).map(s => ({ ...s, id: s.id + '-v3', takes: s.id === 'rifle-556' ? 5 : Math.min(3, s.takes), model: 'eleven_text_to_sound_v3' }));
SOUNDS.push(...V3);
// Impacts are separate from the muzzle report: one strike, with a short material tail.
const IMPACTS = {
  concrete: 'a hard concrete wall: a sharp dry stone tick and gritty chips scattering',
  metal: 'a steel plate: a bright metallic ping with a short ringing resonance',
  wood: 'a timber plank: a woody hollow thock and brief splintering crack',
  glass: 'a glass pane: a brittle sharp crack and a brief tinkle of small shards',
  foliage: 'dense green leaves: a quick papery snap and soft leaf rustle',
  dirt: 'soft soil: a dull earthy thud and short scattering of grit',
  flesh: 'a clothed body: a muted solid thud with a brief fabric snap, restrained and non-graphic',
  water: 'water: a sharp small plip followed by a short splash of droplets',
};
SOUNDS.push(...Object.entries(IMPACTS).map(([surface, description]) => ({
  id: `impact-${surface}`, takes: 2, seconds: .7,
  prompt: `One single bullet hitting ${description}. Only the impact at close perspective, immediate attack, no gunshot or muzzle blast, no ricochet flyby, no repeated hits. ${DRY}`,
})));
SOUNDS.push({ id: 'bullet-pass', takes: 2, seconds: .5, model: 'eleven_text_to_sound_v3',
  prompt: `One supersonic rifle bullet passing very close beside the listener's head: an immediate razor sharp ballistic snap followed by a very short ripping air whiz. Only the projectile pass, dry close recording, under 200 ms then silence. No muzzle blast, gunshot from the weapon, impact, ricochet, repeated shots, echo, voices, music or background ambience.`,
});
SOUNDS.push({ id: 'bullet-crack', takes: 2, seconds: .5, model: 'eleven_text_to_sound_v3',
  prompt: `One isolated close ballistic shock-wave crack from a supersonic rifle bullet crossing a microphone. An explosive dry SNAP like a tiny whip crack: extremely short broadband pressure pop, abrupt attack, immediate decay under 35 milliseconds, then silence. No musical pitch, descending chirp, whistle, ringing, laser, sci-fi, ricochet, air whiz, muzzle blast or echo.`,
});
SOUNDS.push({ id: 'bullet-air', takes: 1, seconds: .5, model: 'eleven_text_to_sound_v3',
  prompt: `One very short soft broadband air rush as a fast small object passes the microphone. An airy unpitched rip, under 90 milliseconds then silence. Dry close recording. Only turbulent air noise: no crack, impact, musical pitch, whistle, descending chirp, laser, sci-fi, ricochet, gunshot, voices or echo.`,
});
// One reference per cue keeps automatic fire coherent. Reload clips are independent
// so each animation contact plays at natural speed on every rental tier.
export const M16_CUES = {
  'm16-shot': { seconds: .8, max: .32, prompt: 'One isolated vintage M16 arcade rifle report, close and dry. A bright papery CRACK right at the start with a tight hollow pop underneath and a faint springy metallic tick as it dies. Lean low end and short tail. Single shot, no burst, echo, impact or shell landing.' },
  'm16-distant': { seconds: 1, max: .65, prompt: 'One isolated distant version of a vintage M16 game rifle: a thin woody pop across an open field, with one soft airy wash behind it. One distinct onset. Quiet background, no second shot, voices or impact.' },
  'reload-m16-out': { seconds: .5, max: .18, prompt: 'M16 game reload foley, only the magazine leaving: a tiny bright latch tick and a hollow, light aluminium shick. One immediate close gesture.' },
  'reload-m16-in': { seconds: .5, max: .18, prompt: 'M16 game reload foley, only the magazine going in: a short raspy aluminium zip into a crisp click. Light and close, immediate onset.' },
  'reload-m16-seat': { seconds: .5, max: .12, prompt: 'M16 game reload foley, just one blunt palm pat on a hollow metal magazine base. A short tok with a tiny tinny ring. Immediate onset.' },
  'reload-m16-back': { seconds: .5, max: .19, prompt: 'M16 game reload foley, only the handle pull: a narrow metallic rasp rising to a light spring stop. One short close movement starting immediately.' },
  'reload-m16-release': { seconds: .5, max: .20, prompt: 'M16 game reload foley, only the final closure: a sharp steel chak with a brief pitched spring twang dying behind it. One compact gesture, immediate onset.' },
};
export const MP5_CUES = {
  'mp5-shot': { seconds: .8, max: .26, prompt: 'One isolated 9mm submachine gun report for a video game, close and dry. A tight snappy POP right at the start, rounder and softer than a rifle, with a light quick metallic clack of the bolt just behind it. Very short tail. Single shot, no burst, echo, impact or shell landing.' },
  'mp5-distant': { seconds: 1, max: .6, prompt: 'One isolated distant 9mm submachine gun shot across a housing estate: a small dull pop with one soft short wash off the blocks behind it. One distinct onset. Quiet background, no second shot, voices or impact.' },
  'reload-mp5-out': { seconds: .5, max: .18, prompt: 'Submachine gun game reload foley, only the magazine leaving: a small paddle latch click and a light curved steel magazine sliding out. One immediate close gesture.' },
  'reload-mp5-in': { seconds: .5, max: .18, prompt: 'Submachine gun game reload foley, only the magazine going in: a short light steel slide rising into a clean click. Close, immediate onset.' },
  'reload-mp5-seat': { seconds: .5, max: .12, prompt: 'Submachine gun game reload foley, just one palm tap on the base of a thin steel magazine. A short dry tock. Immediate onset.' },
  'reload-mp5-back': { seconds: .5, max: .19, prompt: 'Submachine gun game reload foley, only the cocking handle being pulled back along its tube: a quick smooth metallic zip ending in a notch click. One short close movement starting immediately.' },
  'reload-mp5-release': { seconds: .5, max: .20, prompt: 'Submachine gun game reload foley, only the cocking handle being slapped down: a palm slap and the bolt snapping forward in one bright steel clack. One compact gesture, immediate onset.' },
};
SOUNDS.push(...Object.entries({ ...M16_CUES, ...MP5_CUES }).map(([id, cue]) => ({
  id, takes: 1, seconds: cue.seconds, model: 'eleven_text_to_sound_v3',
  prompt: cue.prompt + ' Dry isolated video game sound effect. No music, voice, ambience or other actions.',
})));
export const settings = { model_id: 'eleven_text_to_sound_v2', prompt_influence: 0.5 };
export const takes = SOUNDS.flatMap(sound => Array.from({ length: sound.takes }, (_, i) => ({ id: `${sound.id}-${i + 1}`, sound: sound.id, request: { ...settings, ...sound.model && { model_id: sound.model }, text: sound.prompt, duration_seconds: sound.seconds } })));
const writeJson = (file, data) => fs.writeFile(file, JSON.stringify(data, null, 2) + '\n');

async function generate(key, only) {
  if (!key?.trim()) throw Error('ELEVENLABS_API_KEY is required in the private environment.');
  const chosen = takes.filter(take => !only.length || only.includes(take.sound) || only.includes(take.id));
  if (!chosen.length) throw Error(`No sound matches ${only.join(', ')}.`);
  await fs.mkdir(cacheDirectory, { recursive: true });
  const before = await usage(key);
  console.log(JSON.stringify({ takes: chosen.length, before }));
  const log = [];
  for (const [i, take] of chosen.entries()) {
    // The subscription endpoint rate-limits, so credits are only read before and after the whole run.
    const result = await once({ directory: cacheDirectory, id: take.id, request: take.request, endpoint: ENDPOINT, key, binary: true });
    log.push({ id: take.id, bytes: result.bytes });
    console.log(`[${i + 1}/${chosen.length}] ${take.id}: ${result.bytes} bytes`);
  }
  const after = await usage(key).catch(() => null);
  await writeJson(path.join(cacheDirectory, `run-${Date.now()}.json`), { before, after, log });
  console.log(JSON.stringify({ after, observedCreditChange: after ? after.used - before.used : null }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args.includes('--generate')) {
    try { await generate(process.env.ELEVENLABS_API_KEY, args.filter(a => !a.startsWith('--'))); } catch (error) { console.error(error.message); process.exitCode = 1; }
  } else console.log(JSON.stringify({ mode: 'dry-run; no requests', settings, takes: takes.map(t => ({ id: t.id, seconds: t.request.duration_seconds })) }, null, 2));
}
