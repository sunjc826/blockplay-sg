import { expect, it } from 'vitest';
import { LINEUP, lineupDepth, lineupDrive, lineupFrame, lineupRows, lineupScript, lineupStand } from './match-lineup';
import { BOT_STYLES } from './bot-looks';
import type { ArenaSnapshot } from './arena-rules';

const actor = (id: string, name: string, team: string | undefined, more: object = {}) => ({ id, name, team, bot: id !== 'me', role: 'assault', kills: 0, deaths: 0, ...more });
const team = { teamDeathmatch: { area: 'x', scores: { alpha: 0, bravo: 0 } } };
const cast = [
  actor('me', 'Me', 'bravo'), actor('a', 'Cpl Lim', 'bravo'), actor('b', 'Veteran Kancil', 'bravo', { talent: 1 }), actor('c', 'Pte Tan', 'bravo'),
  actor('d', 'Sgt Kumar', 'alpha'), actor('e', 'Veteran Badang', 'alpha', { talent: 5 }), actor('f', 'Recruit Sotong', 'alpha', { talent: 0 }), actor('g', 'Cpl Ong', 'alpha'),
];
const snapshot = (actors: object[], more: object = team) => ({ actors, ...more }) as unknown as ArenaSnapshot;

it('stands the player\'s side first and the other second, the named in the middle of their row', () => {
  const rows = lineupRows(snapshot(cast), 'me');
  expect(rows.map(row => [row.kind, row.title])).toEqual([['own', 'Bravo · your team'], ['enemy', 'Alpha · the opposition']]);
  expect(rows[0].members.map(member => member.named ?? member.name)).toEqual(['Me', 'Cpl Lim', 'Kancil', 'Pte Tan']);
  expect(rows[1].members.map(member => member.named ?? member.name)).toEqual(['Sgt Kumar', 'Badang', 'Sotong', 'Cpl Ong']);
  // Evenly spaced about the middle of the row.
  expect(rows[0].members.map(member => member.x)).toEqual([-1.5, -.5, .5, 1.5].map(x => x * LINEUP.spacing));
  expect(rows[0].members[0].self).toBe(true);
  // Without sides, everybody is one row.
  expect(lineupRows(snapshot(cast.map(a => ({ ...a, team: undefined })), { freeForAll: { area: 'x' } }), 'me').map(row => [row.kind, row.members.length])).toEqual([['all', 8]]);
  expect(lineupScript(snapshot([]), 'me')).toBeUndefined();
});

it('pans each row, then stops on each named bot in it with its card', () => {
  const script = lineupScript(snapshot(cast), 'me')!;
  expect(script.shots.map(shot => [shot.row, shot.focus])).toEqual([[0, undefined], [0, 2], [1, undefined], [1, 1], [1, 2]]);
  script.shots.forEach((shot, index) => expect(shot.at).toBeCloseTo(index ? script.shots[index - 1].until : 0));
  expect(script.seconds).toBeCloseTo(LINEUP.pan * 2 + LINEUP.focus * 3);
  // The two pans travel opposite ways.
  expect(Math.sign(script.shots[0].to.x - script.shots[0].from.x)).toBe(-Math.sign(script.shots[2].to.x - script.shots[2].from.x));
  const pan = lineupFrame(script, 1), own = lineupFrame(script, LINEUP.pan + 1), enemy = lineupFrame(script, LINEUP.pan * 2 + LINEUP.focus + 1), end = lineupFrame(script, 999);
  expect(pan.card).toBeUndefined(); expect(pan.focus).toBeUndefined();
  expect(own.card).toMatchObject({ name: 'Kancil', side: 'On your side', rating: 1600, star: true, tagline: BOT_STYLES.Kancil.tagline });
  expect(enemy.card).toMatchObject({ name: 'Badang', side: 'Against you', title: 'World champion' });
  expect(end.card).toMatchObject({ name: 'Sotong', star: false });
  // The camera closes in on the one it has stopped on.
  expect(script.shots[1].to.distance).toBeLessThan(script.shots[1].from.distance);
});

it('poses a named bot only while the camera is on it', () => {
  const [row] = lineupRows(snapshot(cast), 'me'), kancil = row.members[2];
  expect(lineupDrive(kancil, true).gesture).toBe(BOT_STYLES.Kancil.gesture); expect(lineupDrive(kancil, false).gesture).toBe('hip');
  // Somebody ordinary stands the same whether the camera is on them or not.
  expect(lineupDrive(row.members[1], true)).toEqual(lineupDrive(row.members[1], false));
});

it('stands each soldier its own way, the same way every time, weapon lowered', () => {
  const rows = lineupRows(snapshot(cast), 'me'), members = rows.flatMap(row => row.members);
  for (const member of members) {
    expect(lineupStand(member)).toEqual(lineupStand(member));
    expect(lineupDrive(member, false).aim).toBe(0); expect(lineupDrive(member, false).carry).toBeDefined();
    expect(Math.abs(lineupStand(member).turn)).toBeLessThanOrEqual(45);
  }
  expect(new Set(members.map(member => JSON.stringify(lineupStand(member)))).size).toBeGreaterThan(4);
  // A named bot's weapon is slung, which leaves its hands for its pose.
  expect(lineupStand(rows[0].members[2]).carry).toBe('sling');
  // The row is an arc: its middle is nearest the camera.
  expect(lineupDepth(0)).toBe(0); expect(lineupDepth(2)).toBeGreaterThan(lineupDepth(1)); expect(lineupDepth(40)).toBeLessThan(1);
});

it('keeps a long row to what a pan can show, the named always in it', () => {
  const many = [...Array.from({ length: 20 }, (_, i) => actor(`x${i}`, `Pte ${i}`, undefined)), actor('n', 'Veteran Naga', undefined, { talent: 3 })];
  const [row] = lineupRows(snapshot(many, { freeForAll: { area: 'x' } }), 'x0');
  expect(row.members).toHaveLength(LINEUP.longest); expect(row.members.some(member => member.named === 'Naga')).toBe(true);
});
