import { expect, it, vi } from 'vitest';
import { createPlayerPilot, type PilotContact } from './fps-pilot';
import { HITSCAN } from './fps-ballistics';
import { openingMemory } from './streamer-prediction';
import { wallPeekCommentary } from './streamer-wall-peek';

const opponent: PilotContact = { id:'runner', yawError:.3, pitchError:0, distance:20, angularRadius:.02 };
const other = { ...opponent, id:'other', yawError:-.7 };

function scenario(random = () => 0, predictive = false) {
  let time = 0;
  const silence = vi.fn(), hint = vi.fn(() => true);
  const read = wallPeekCommentary(silence, () => time * 1000, random);
  const memory = predictive ? openingMemory('Practiced',hint,()=>0) : undefined;
  const pilot = createPlayerPilot(undefined, 'Practiced', true, memory, read);
  function tick(at: number, contacts: PilotContact[] = [], covered: PilotContact[] = []) {
    time = at;
    return pilot.decide({time:at, alive:true, health:100,maxHealth:100, armor:0,
      magazine:30,reserve:90,reloading:false,aiming:false,weapon:0,yaw:0,pitch:0,position:{x:0,z:0},
      contacts,waypoints:[],travelPrompt:'',lootPrompt:'',ballistics:HITSCAN}, covered);
  }
  return {tick, read, silence, hint, pilot};
}

it('silences pending and active commentary and issues one cue for the tracked opponent emerging', () => {
  const { tick, read, silence } = scenario();
  const early = read.takeTurn();
  tick(1,[],[other,opponent]); tick(1.1,[],[opponent]);
  const muted = read.takeTurn();
  expect(muted.state).toBe('watching');
  expect(silence).toHaveBeenCalledTimes(1);
  tick(1.3,[other],[opponent]); // Another visible opponent is not this peek.
  expect(read.quiet).toBe(true);
  tick(1.5,[opponent,other]);
  const peek = read.takeTurn();
  expect(peek.state).toBe('peek');
  expect(peek.canSpeak()).toBe(true);
  expect(read.takeTurn().state).toBe('on');
  expect(early.canSpeak() || muted.canSpeak()).toBe(false);
  tick(1.6,[],[opponent]);
  expect(peek.canSpeak()).toBe(false);
  tick(2,[opponent]);
  expect(read.takeTurn().state).toBe('on');
});

it('ignores flicker, lost targets, unselected peeks, expired cues and resets', () => {
  const {tick, read, pilot} = scenario();
  tick(1,[],[opponent]); tick(1.1,[opponent]); expect(read.takeTurn().state).toBe('on');
  tick(2,[],[opponent]); tick(2.5,[other]); tick(3,[opponent]); expect(read.takeTurn().state).toBe('on');
  tick(4,[],[opponent]); pilot.reset(); tick(5,[opponent]); expect(read.takeTurn().state).toBe('on');
  tick(6,[],[opponent]); tick(7,[opponent]); tick(18,[opponent]); expect(read.takeTurn().state).toBe('on');
  const skipped = scenario(()=>.9);
  skipped.tick(1,[],[opponent]); skipped.tick(2,[opponent]); expect(skipped.read.takeTurn().state).toBe('on');
});

it('gives cover tracking priority while learning only from visible peeks and suppresses Lucky reads hints during tracking', () => {
  const {tick, hint, read} = scenario(()=>0,true);
  tick(1,[opponent]); tick(1.1,[],[opponent]); tick(1.7,[opponent]);
  expect(read.takeTurn().state).toBe('peek');
  const wall = tick(1.8,[],[other]);
  expect(wall.status).toBe('Watching opponent behind cover');
  expect(wall.action).toMatchObject({fire:false});
  expect(wall.action.lookX).toBeGreaterThan(0);
  // The wall cue vanishes. The learned hold still points to the previously visible opening.
  const hold = tick(2);
  expect(hold.status).toBe('Watching the last seen opening');
  expect(hold.action.lookX).toBeLessThan(0);
  tick(2.85,[],[other]); tick(3,[],[other]); tick(3.1,[opponent]);
  expect(hint).not.toHaveBeenCalled();
  expect(read.takeTurn().state).toBe('on');
  const unseen = scenario(()=>0,true);
  unseen.tick(1,[],[opponent]); unseen.tick(1.5,[],[opponent]); unseen.tick(2,[opponent]);
  expect(unseen.tick(2.1).status).not.toBe('Watching the last seen opening');
});

it('credits a prediction only when the same opponent emerges at the opening the pilot anticipated', () => {
  for (const matches of [false,true]) {
    const {tick,read} = scenario(()=>0,true);
    tick(1,[opponent]); tick(1.1); tick(1.7,[opponent]);
    tick(1.8,[],[opponent]);
    tick(2.2,[matches ? opponent : {...opponent,yawError:-.8}]);
    expect(read.takeTurn().state).toBe(matches ? 'predicted-peek' : 'peek');
  }
});
