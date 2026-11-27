import { expect, it } from 'vitest';
import { readSkillOverrides, streamerSkill, withStreamerSkill } from './streamer-skill';
import type { StreamSettings } from './streamer-session';

const settings: StreamSettings = {personaId:'pro', clean:false, screenshots:true, knowledge:'knows well'};

it('assigns each streamer its own starting skill', () => {
  expect(streamerSkill(settings)).toBe('Expert');
  expect(streamerSkill({...settings, personaId:'rager'})).toBe('Practiced');
  expect(streamerSkill({...settings, personaId:'comic-streamer'})).toBe('Rookie');
});

it('keeps overrides with each persona and restores the default when selected again', () => {
  const pro = withStreamerSkill(settings, 'Rookie');
  const rager = withStreamerSkill({...pro, personaId:'rager'}, 'Expert');
  const back = {...rager, personaId:'pro'};
  expect(streamerSkill(back)).toBe('Rookie');
  const reset = withStreamerSkill(back, 'Expert');
  expect(reset.skillOverrides).toEqual({rager:'Expert'});
  expect(reset.knowledge).toBe('knows well');
  expect(streamerSkill(reset)).toBe('Expert');
});

it('restores valid overrides and migrates an older slider choice only for the saved streamer', () => {
  expect(readSkillOverrides({personaId:'pro', skill:'Practiced'})).toEqual({pro:'Practiced'});
  expect(readSkillOverrides({personaId:'pro'})).toEqual({});
  expect(readSkillOverrides({personaId:'pro', skill:'Rookie', skillOverrides:{}})).toEqual({});
  expect(readSkillOverrides({skillOverrides:{pro:'invalid', coach:'Expert', rager:'Expert'}})).toEqual({rager:'Expert'});
});
