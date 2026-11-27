import type { PilotContact } from './fps-pilot';

export type WallRead = 'on' | 'watching' | 'peek' | 'predicted-peek';

/** Identity stays with the pilot. Commentary receives only the state of a real wall read. */
export function wallPeekCommentary(silence: () => void, now = () => performance.now(), random = Math.random) {
  let watched: string | undefined, since = 0, revision = 0;
  let cue: 'peek' | 'predicted-peek' = 'peek';
  let cueUntil = -Infinity, nextCue = -Infinity;

  return {
    get quiet() { return watched !== undefined; },
    reset() { watched = undefined; cueUntil = -Infinity; revision++; },
    observe(selected: string | undefined, visible: readonly PilotContact[], covered: readonly PilotContact[], predictedPeek?: string) {
      const at = now();
      if (selected) {
        if (selected !== watched) {
          const entering = watched === undefined;
          watched = selected; since = at; cueUntil = -Infinity; revision++;
          if (entering) silence();
        }
      } else if (watched !== undefined) {
        const peek = visible.some(c => c.id === watched);
        if (!peek && covered.some(c => c.id === watched)) return;
        const anticipated = predictedPeek === watched;
        watched = undefined; revision++;
        if (peek && at - since >= 250 && at >= nextCue && random() < 1 / 3) {
          cue = anticipated ? 'predicted-peek' : 'peek';
          cueUntil = at + 10000;
          nextCue = at + 20000;
        }
      }
    },
    takeTurn() {
      const ticket = revision, expires = cueUntil;
      const state: WallRead = watched !== undefined ? 'watching' : now() < expires ? cue : 'on';
      cueUntil = -Infinity;
      return { state, canSpeak: () => ticket === revision && state !== 'watching' && (state === 'on' || now() < expires) };
    },
  };
}
