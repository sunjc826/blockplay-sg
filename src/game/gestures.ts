/**
 * Gestures: a wave, a thumbs up, a salute, and sitting down. Chosen from the callout wheel, shown by the host to
 * everybody (`actor.gesture`), and answered by bots who see one. They change nothing about the fight: whoever makes one has
 * let go of the gun, and firing, being hit, or getting up ends it.
 */
export type GestureId = 'wave' | 'thumbs' | 'salute' | 'sit';
export const GESTURE_IDS: readonly GestureId[] = ['wave', 'thumbs', 'salute', 'sit'];
export interface ActorGesture { id: GestureId; /** Match time it began. */ at: number }
/** How long each lasts. Sitting lasts until something ends it. */
export const GESTURE_SECONDS: Record<GestureId, number> = { wave: 2.4, thumbs: 1.9, salute: 2.2, sit: Infinity };
export const GESTURE = {
  /** Metres: how far off a teammate answers, and an enemy takes notice. */
  mate: 18, foe: 40,
  /** Seconds before an answer: at least, and up to this much more. */
  after: .55, more: .5,
  /** Sitting: seconds to get down, and then how far off the spot or up from it is getting up. */
  settle: .9, stray: .4, rise: .25,
} as const;
/** An enemy with manners waves back before anything else, once a life. The rest take a wave as cheek. */
export const GENTLEMEN: readonly string[] = ['Rajawali'];
/** What a teammate does back. Nobody sits down in a fight to keep somebody company, but they approve. */
export const answerTo = (id: GestureId): GestureId => id === 'sit' ? 'thumbs' : id;
export const isGesture = (value: unknown): value is GestureId => (GESTURE_IDS as readonly unknown[]).includes(value);
export function validGesture(value: unknown, now: number): value is ActorGesture {
  const g = value as ActorGesture | null;
  return !!g && typeof g === 'object' && isGesture(g.id) && typeof g.at === 'number' && Number.isFinite(g.at) && g.at >= 0 && g.at <= now + .01;
}
