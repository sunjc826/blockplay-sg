import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import BotRoster, { headToHead } from './BotRoster';
import { clearBotMemory, saveMatchMemory } from '../game/bot-memory';
import { observeBotHabits } from '../game/bot-habits';
import { NAMED_BOTS } from '../game/bot-records';

it('gives every named bot a card with its story, best first', () => {
  const html = renderToStaticMarkup(<BotRoster global={{ Badang: { matches: 10, wins: 8, kills: 200, deaths: 50, slew: 120, fell: 30 } }} />);
  expect([...html.matchAll(/data-bot="(\w+)"/g)].map(match => match[1])).toHaveLength(NAMED_BOTS.length);
  expect(html.indexOf('data-bot="Badang"')).toBeLessThan(html.indexOf('data-bot="Sotong"'));
  expect(html).toContain('Secondary school maths teacher'); expect(html).toContain('Payroll executive');
  // Everybody's figures for the one on record, and a plain line for the rest.
  expect(html).toContain('80%'); expect(html).toContain('4.00'); expect(html).toContain('No finished matches on record yet.');
  expect(html).toContain('You have not met yet.');
});

it('says when the shared record cannot be reached', () => {
  expect(renderToStaticMarkup(<BotRoster global={null} />)).toContain('not reachable');
});

it('sums a head-to-head up in a few words', () => {
  const record = (slew: number, fell: number) => ({ matches: 3, wins: 1, kills: 9, deaths: 9, slew, fell });
  expect(headToHead(undefined)).toBe('You have not met yet.');
  expect(headToHead(record(0, 0))).toContain('never crossed paths');
  expect(headToHead(record(1, 6))).toBe('You own this one.');
  expect(headToHead(record(7, 2))).toBe('This one has your number.');
  expect(headToHead(record(2, 3))).toBe('You are ahead.'); expect(headToHead(record(3, 3))).toBe('Dead even.');
});

it('offers each of them an intro to watch', () => {
  const html = renderToStaticMarkup(<BotRoster global={null} />);
  expect([...html.matchAll(/data-intro="(\w+)"/g)]).toHaveLength(NAMED_BOTS.length);
  expect(html).toContain('See me after class.');
});

it('says who is sore at the player, for how long, and lets them be made to forget', () => {
  saveMatchMemory({ actors: [{ id: 'h', name: 'MSG Harimau', bot: true, talent: 2, sore: { id: 'me', level: .5 } }] as never }, 'me');
  const html = renderToStaticMarkup(<BotRoster global={null} />);
  expect([...html.matchAll(/data-sore="(\w+)"/g)].map(match => match[1])).toEqual(['Harimau']);
  expect(html).toContain('Hunting you. Two more matches'); expect(html).toContain('Make them forget');
  clearBotMemory(); expect(renderToStaticMarkup(<BotRoster global={null} />)).not.toMatch(/data-sore|Make them forget/);
});

it('leaves a habit blank until it has been seen, and has a face for how sore they are', () => {
  const blank = renderToStaticMarkup(<BotRoster global={null} />);
  expect(blank).not.toContain('data-habit='); expect(blank).toContain('none seen yet');
  const actor = (name: string, habit: string, x: number) => ({ id: name, name: `Cpl ${name}`, bot: true, talent: 1, x, y: 0, z: 0, habit });
  // Far away, only what the whole match hears about counts.
  observeBotHabits({ actors: [{ id: 'me', name: 'Me', x: 0, y: 0, z: 0 }, actor('Kancil', 'hop', 10), actor('Singa', 'dance', 90), actor('Harimau', 'quit', 90)] } as never, 'me');
  saveMatchMemory({ actors: [{ id: 's', name: 'Recruit Sotong', bot: true, talent: 0, sore: { id: 'me', level: .5 } }] } as never, 'me');
  const html = renderToStaticMarkup(<BotRoster global={null} />);
  expect([...html.matchAll(/data-habit="([\w-]+)"/g)].map(match => match[1]).sort()).toEqual(['hop', 'quit']);
  expect(html).toContain('Hops everywhere'); expect(html).toContain('you have seen them all'); expect(html).toContain('4 still to see'); expect(html).toContain('data-mood-face="scared"');
  clearBotMemory();
});
