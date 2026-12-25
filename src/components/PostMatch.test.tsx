import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import PostMatch, { MapVotePanel } from './PostMatch';
import { createArena } from '../game/arena-rules';
import { tdmArea, type ArenaMatch } from '../game/arena-match';
import { createRegionMovement } from '../game/region-collision';
import { createSoloSession } from '../game/lan-peer';
import type { MapVoteState } from '../game/map-vote';

const match: ArenaMatch = { mode: 'team-deathmatch', area: 'smith-street' };
function finished() {
  const area = tdmArea('smith-street')!;
  const arena = createArena([], 0, 'mixed', { bounds: area.bounds, move: createRegionMovement(area.bounds).move, spawns: [...area.spawns.alpha, ...area.spawns.bravo], teamDeathmatch: area });
  // One of the eight stands in for the player.
  const snapshot = arena.snapshot(), self = snapshot.actors[0], session = { ...createSoloSession('Operator'), id: self.id };
  self.name = session.name; self.bot = false; self.kills = 12; self.deaths = 4; snapshot.finished = true; snapshot.winner = self.team === 'alpha' ? 'Alpha' : 'Bravo';
  snapshot.teamDeathmatch!.scores = { alpha: self.team === 'alpha' ? 30 : 21, bravo: self.team === 'alpha' ? 21 : 30 };
  return { session, snapshot, self };
}

it('shows the result, the player\'s match, honours and the board', () => {
  const { session, snapshot, self } = finished();
  const html = renderToStaticMarkup(<PostMatch snapshot={snapshot} session={session} match={match} accuracy={41} earned={{ credits: 120, xp: 300 }} promotion="LEVEL UP · LV 4" navigation={<nav>NAV</nav>} onRematch={() => {}} onNextMatch={() => {}} />);
  expect(html).toContain('data-outcome="victory"'); expect(html).toContain('<h2>Victory</h2>');
  expect(html).toContain(self.team === 'alpha' ? 'ALPHA 30 : 21 BRAVO' : 'ALPHA 21 : 30 BRAVO'); expect(html).toContain('You finished 1st on');
  expect(html).toContain('3.00'); expect(html).toContain('41%'); expect(html).toContain('+120 CR · +300 XP'); expect(html).toContain('LEVEL UP · LV 4');
  expect(html).toMatch(/data-accolade="mvp"[^>]*class="is-self"/); expect(html).toContain('NAV'); expect(html.match(/data-actor-id=/g)).toHaveLength(8);
  expect(html).toContain('Opening the vote'); expect(html).not.toContain('Start a rematch');
  snapshot.winner = self.team === 'alpha' ? 'Bravo' : 'Alpha';
  expect(renderToStaticMarkup(<PostMatch snapshot={snapshot} session={session} match={match} accuracy={0} earned={{ credits: 0, xp: 0 }} navigation={null} onRematch={() => {}} />)).toContain('data-outcome="defeat"');
});

it('offers only a rematch where no vote can run', () => {
  const { session, snapshot } = finished(), props = { snapshot, accuracy: 0, earned: { credits: 0, xp: 0 }, navigation: null, onRematch: () => {} };
  for (const html of [renderToStaticMarkup(<PostMatch {...props} session={session} match={match} />), renderToStaticMarkup(<PostMatch {...props} session={session} match={{ mode: 'free-for-all' }} onNextMatch={() => {}} />)]) {
    expect(html).toContain('Start a rematch'); expect(html).not.toContain('map-vote-options');
  }
  expect(renderToStaticMarkup(<PostMatch {...props} session={{ ...session, role: 'guest' }} match={match} />)).toMatch(/disabled=""[^>]*>.*Waiting for host rematch/);
});

it('draws a card for each arena with its plan and the votes on it', () => {
  const { session } = finished(), names = new Map([['ann', 'Ann']]);
  const state: MapVoteState = { options: ['dragon-courtyard', 'container-yard', 'bishan-court', 'smith-street'], current: 'smith-street', votes: { [session.id]: 'container-yard', ann: 'container-yard' }, bots: { b1: 'bishan-court', b2: 'bishan-court' }, remaining: 12 };
  const html = renderToStaticMarkup(<MapVotePanel state={state} match={match} session={session} names={names} onVote={() => {}} />);
  expect(html.match(/data-vote-option=/g)).toHaveLength(4); expect(html.match(/<svg class="map-vote-plan"/g)).toHaveLength(4);
  expect(html).toContain('Dragon courtyard'); expect(html).toContain('PLAY AGAIN'); expect(html).toContain('12s');
  expect(html).toMatch(/data-vote-option="container-yard" aria-pressed="true"/); expect(html).toContain('2 player votes, 0 bot votes'); expect(html).toContain('0 player votes, 2 bot votes'); expect(html).toContain('title="Ann"');
  const decided = renderToStaticMarkup(<MapVotePanel state={{ ...state, remaining: 0, winner: 'container-yard' }} match={match} session={{ ...session, role: 'guest' }} names={names} onVote={() => {}} />);
  expect(decided).toContain('Up next'); expect(decided).toContain('Container yard · waiting for the host'); expect(decided).toContain('is-winner'); expect(decided).not.toContain('map-vote-clock');
});

it('shows what was broken, and no bill when nothing was', () => {
  const { session, snapshot } = finished(), props = { snapshot, session, match, accuracy: 0, earned: { credits: 0, xp: 0 }, navigation: null, onRematch: () => {} };
  const html = renderToStaticMarkup(<PostMatch {...props} damage={[{ id: 'knocked:stool', count: 47 }, { id: 'live:gas', count: 1 }]} />);
  expect(html).toContain('Damage bill'); expect(html).toContain('47 stools'); expect(html).toContain('1 gas cylinder'); expect(html).toContain('$654');
  expect(renderToStaticMarkup(<PostMatch {...props} damage={[]} />)).not.toContain('Damage bill'); expect(renderToStaticMarkup(<PostMatch {...props} />)).not.toContain('Damage bill');
});
