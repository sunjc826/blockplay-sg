import { CAST_PERSONAS, castPersona } from './ai-cast-personas';
import { DEFAULT_PILOT_SKILL, PILOT_SKILLS, type PilotSkill } from './fps-pilot';
import type { StreamSettings } from './streamer-session';

export type SkillOverrides = Partial<Record<string, PilotSkill>>;

export function personaDefaultSkill(id: string): PilotSkill {
  const persona = castPersona(id);
  return persona?.role === 'streamer' ? persona.defaultSkill : DEFAULT_PILOT_SKILL;
}

export function streamerSkill({personaId, skillOverrides}: StreamSettings): PilotSkill {
  return skillOverrides?.[personaId] ?? personaDefaultSkill(personaId);
}

export function withStreamerSkill(settings: StreamSettings, skill: PilotSkill): StreamSettings {
  const skillOverrides = {...settings.skillOverrides};
  if (skill === personaDefaultSkill(settings.personaId)) delete skillOverrides[settings.personaId];
  else skillOverrides[settings.personaId] = skill;
  return {...settings, skillOverrides};
}

export function readSkillOverrides(saved: {personaId?:unknown; skill?:unknown; skillOverrides?:unknown}): SkillOverrides {
  const overrides: SkillOverrides = {};
  // Earlier settings stored a single explicit skill alongside the selected persona.
  const entries = saved.skillOverrides ?? (typeof saved.personaId === 'string' ? {[saved.personaId]:saved.skill} : {});
  if (typeof entries !== 'object') return overrides;
  for (const persona of CAST_PERSONAS) {
    if (persona.role !== 'streamer') continue;
    const value = (entries as Record<string, unknown>)[persona.id];
    const skill = PILOT_SKILLS.find(level => level === value);
    if (skill && skill !== persona.defaultSkill) overrides[persona.id] = skill;
  }
  return overrides;
}
