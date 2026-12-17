import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import BotGallery from './BotGallery';
import { BOT_CHARACTERS, BOT_RIVALRIES } from '../game/bot-characters';
import { BOT_TALENTS } from '../game/bot-talent';

it('shows every named bot with its rating, rival and lines, and the ordinary ranks beside them', () => {
  const html = renderToStaticMarkup(<BotGallery />);
  for (const talent of BOT_TALENTS) for (const name of talent.names) { expect(html).toContain(`data-bot="${name}"`); expect(html).toContain(`Everything ${name} says`); }
  expect(html.match(/data-bot=/g)).toHaveLength(Object.keys(BOT_CHARACTERS).length);
  for (const rating of [750, 1600, 1800, 2000, 2500, 3000, 900, 1000, 1100]) expect(html).toContain(`>${rating}<`);
  for (const { pair: [a, b] } of BOT_RIVALRIES) { expect(html).toContain(`rival of ${a}`); expect(html).toContain(`rival of ${b}`); }
  // The best come first, and no line shows the marks the match strips.
  expect(html.indexOf('data-bot="Badang"')).toBeLessThan(html.indexOf('data-bot="Kancil"')); expect(html.indexOf('data-bot="Kancil"')).toBeLessThan(html.indexOf('data-bot="Sotong"'));
  expect(html).not.toContain('{you}'); expect(html).not.toMatch(/<li[^>]*>~/);
  expect(html.match(/data-rank=/g)).toHaveLength(3); expect(html).toContain('Merlion'); expect(html).toContain('Rahman');
});
