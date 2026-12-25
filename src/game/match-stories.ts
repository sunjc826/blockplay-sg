/**
 * What a match is about. War games is an exercise, the Armed Forces against themselves: the same uniform on both
 * sides, told apart by a coloured ribbon and armbands. Not a Drill is the real thing: the Armed Forces, with every
 * player and every named bot among them, against Black Kite.
 *
 * In a file of its own, without imports, because the server reads the names too.
 */
export type MatchStory = 'war-games' | 'not-a-drill';
export const STORY_NAMES = { 'war-games': 'War games', 'not-a-drill': 'Not a Drill' } as const satisfies Record<MatchStory, string>;
