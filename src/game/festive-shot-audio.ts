import manifest from '../audio/festive/manifest.json';

/**
 * What a festive skin adds to the sound of a shot: sleigh bells, coins, a tabla. It is laid over the gun's own report and never in place of it, so a
 * rifle still sounds like that rifle, at the same loudness and distance. The recordings are ElevenLabs takes (scripts/festive-shot-sfx.mjs), and a
 * skin's are fetched only once somebody is carrying it.
 */
export interface FestiveShotSound {
  /** Said in the review page and the docs. */
  name: string;
  /** Loudness against the gun's report; the recordings are as loud as the gun's own. */
  level: number;
  /** Semitones from the recorded note, taken in turn, one for each shot, so a burst plays a phrase. Without them the takes alternate. */
  tune?: readonly number[];
}
export const FESTIVE_SHOT_SOUNDS: Readonly<Record<string, FestiveShotSound>> = {
  // Christmas's.
  'skin-jumper': { name: 'Sleigh bells', level: .6 },
  'skin-candy': { name: 'Candy cane snapping', level: .95 },
  'skin-giftwrap': { name: 'Paper tearing', level: .5 },
  'skin-lightup': { name: 'Glockenspiel, playing Jingle Bells', level: .5, tune: [0, 0, 0, 0, 0, 0, 0, 3, -4, -2, 0] },
  // Lunar New Year's.
  'skin-mandarin': { name: 'Orange squeezed', level: .7 },
  'skin-tart': { name: 'Pastry crunch', level: .65 },
  'skin-redpacket': { name: 'Coins', level: .6 },
  'skin-firecracker': { name: 'Firecrackers', level: .8 },
  // Hari Raya's.
  'skin-ketupat': { name: 'Angklung', level: .55, tune: [0, 4, 7, 4, 9, 7] },
  'skin-lapis': { name: 'Jelly wobbling', level: .6 },
  'skin-songket': { name: 'Gamelan gong', level: .5, tune: [0, 2, 5, 7, 10, 7, 5, 2] },
  'skin-pelita': { name: 'An oil lamp catching', level: .55 },
  // National Day's.
  'skin-flats': { name: 'The lift arriving', level: .5 },
  'skin-playground': { name: 'Tiles clinking', level: .6 },
  'skin-vanda': { name: 'Harp', level: .5, tune: [-5, -1, 2, 7, 11, 7, 2, -1] },
  'skin-fireworks': { name: 'A small rocket', level: .8 },
  // Deepavali's.
  'skin-murukku': { name: 'Murukku crunching', level: .65 },
  'skin-marigold': { name: 'Tabla', level: .5, tune: [0, 2, 0, -3, 0, 2, -3, -3] },
  'skin-saree': { name: 'Bangles', level: .6 },
  'skin-peacock': { name: 'Sitar', level: .5, tune: [-5, -1, 2, 6, 7, 6, 2, 0] },
  // Halloween's.
  'skin-lantern': { name: 'Knocking on a pumpkin', level: .65 },
  'skin-bones': { name: 'Bones, like a xylophone', level: .55, tune: [7, 3, 4, 0, 2, -1, 0, -3] },
  'skin-widow': { name: 'Plucked strings, creeping', level: .5, tune: [0, 1, 3, 6, 5, 4] },
  'skin-pontianak': { name: 'A wail, far off', level: .5 },
};
const files = manifest.skins as Record<string, { file: string; seconds: number }[]>;
/** Skins arrive over the network, so a name is only ever looked up as an entry of the table's own. */
const soundOf = (skin: string | undefined) => skin && Object.hasOwn(FESTIVE_SHOT_SOUNDS, skin) ? FESTIVE_SHOT_SOUNDS[skin] : undefined;
export const festiveShotUrls = (skin: string, base = import.meta.env.BASE_URL) => (files[skin] ?? []).map(take => `${base}audio/festive/${take.file}`);

export interface FestiveShot { buffer: AudioBuffer; rate: number; level: number }
/** The skins' recordings for one engine. Until a skin's have arrived, or if they never do, its shots are the plain gun's. */
export function createFestiveShots(fetcher: typeof fetch = (...a) => fetch(...a)) {
  let owner: BaseAudioContext | null = null;
  const takes = new Map<string, AudioBuffer[]>(), turns = new Map<string, number>();
  function load(context: BaseAudioContext, skin: string | undefined) {
    if (owner !== context) { owner = context; takes.clear(); turns.clear(); }
    if (!skin || takes.has(skin) || !soundOf(skin)) return Promise.resolve();
    const loaded: AudioBuffer[] = []; takes.set(skin, loaded);
    return Promise.all(festiveShotUrls(skin).map(async url => {
      try { const response = await fetcher(url); return response.ok ? await context.decodeAudioData(await response.arrayBuffer()) : null; } catch { return null; }
    })).then(all => { loaded.push(...all.filter((b): b is AudioBuffer => !!b)); });
  }
  return {
    load,
    /** The next sound for this shooter. Each shooter keeps their own place in the tune. */
    next(context: BaseAudioContext, skin: string | undefined, emitter: string): FestiveShot | undefined {
      const sound = soundOf(skin); if (!skin || !sound) return;
      void load(context, skin); const ready = takes.get(skin); if (!ready?.length) return;
      const turn = turns.get(emitter) ?? 0; turns.set(emitter, turn + 1);
      return { buffer: ready[turn % ready.length], rate: sound.tune ? 2 ** (sound.tune[turn % sound.tune.length] / 12) : 1, level: sound.level };
    },
    dispose() { owner = null; takes.clear(); turns.clear(); },
  };
}
