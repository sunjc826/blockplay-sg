import { expect, it, vi } from 'vitest';
import { HITSCAN } from './fps-ballistics';
import { createPlayerPilot, type PilotContact, type PilotObservation, type PilotSkill } from './fps-pilot';
import { openingMemory, readAimMode } from './streamer-prediction';

const first = {id:'one',distance:20,yawError:.1,pitchError:0,angularRadius:.02};
function run(aimbot:boolean, skill:PilotSkill, memory?:ReturnType<typeof openingMemory>) {
  const pilot = createPlayerPilot(undefined, skill, aimbot, memory);
  return (time:number, contacts:PilotContact[] = [], patch:Partial<PilotObservation> = {}) =>
    pilot.decide({time, contacts, position:{x:0,z:0}, yaw:0, pitch:0, alive:true, aiming:false,
      health:100,maxHealth:100,armor:0,weapon:0,magazine:30,reserve:90,reloading:false,
      ballistics:HITSCAN,waypoints:[],lootPrompt:'',travelPrompt:'',...patch});
}

it('defaults missing or obsolete saved levels to Predictive', () => {
  for (const v of [undefined,null,'invalid',1]) expect(readAimMode(v)).toBe('Predictive');
  for (const v of ['Reactive','Predictive','Lucky reads']) expect(readAimMode(v)).toBe(v);
});

it.each([true,false])('uses repeat appearances to pre-scope the observed spot with Aimbot %s', aimbot => {
  const step = run(aimbot,'Practiced',openingMemory('Practiced'));
  step(1,[first]); step(1.1,[first]);
  expect(step(1.2).action.aim).toBe(false);
  step(1.9,[first]);
  const holding = step(2,[],{yaw:-.2});
  expect(holding.action).toMatchObject({aim:true,fire:false});
  expect(holding.action.lookX).toBeLessThan(0);
  expect(holding.snapAim).toBeUndefined();
  const visible = step(2.1,[{...first,id:'two',yawError:-.5}],{aiming:true});
  expect(visible.status).toBe('Engaging visible target');
  expect(!!visible.snapAim).toBe(aimbot);
  const reactive = run(aimbot,'Practiced');
  reactive(1,[first]); reactive(1.2); reactive(1.9,[first]);
  expect(reactive(2).action.aim).toBe(false);
});

it('extends only an existing prediction, in the same direction, once per disappearance', () => {
  for (const [occupied,roll,extended] of [[true,0,true],[false,0,false],[true,.95,false]] as const) {
    const hint = vi.fn(() => occupied);
    const step = run(false,'Practiced',openingMemory('Practiced',hint,()=>roll));
    step(1); step(2,[first]); step(2.1);
    expect(hint).not.toHaveBeenCalled();
    step(2.9,[first]);
    const guess = step(3);
    expect(guess.status).toBe('Watching the last seen opening');
    expect(hint).not.toHaveBeenCalled();
    expect(step(4.1).action.aim).toBe(true);
    expect(step(4.3).action).toMatchObject({aim:extended,fire:false});
    expect(step(5.5).action.aim).toBe(false);
    expect(hint).toHaveBeenCalledTimes(roll ? 0 : 1);
  }
});

it('drops a guess for urgent gameplay, a new opening, expired memory or a reset', () => {
  for (const patch of [{health:10},{reserve:5},{position:{x:8,z:0}},{alive:false},{reloading:true},{magazine:0},
    {grenades:[{x:0,z:0,radius:2,remaining:1}]}]) {
    const step = run(false,'Rookie',openingMemory('Rookie',undefined,()=>0));
    step(1,[first]); expect(step(1.1).action.aim).toBe(true);
    expect(step(1.2,[],patch).action.aim).toBe(false);
    expect(step(1.3).action.aim).toBe(false);
  }
  const step = run(false,'Practiced',openingMemory('Practiced'));
  step(1,[first]); step(1.1); step(2,[{...first,yawError:1}]);
  expect(step(2.1).action.aim).toBe(false);
  step(10,[first]); expect(step(10.1).action.aim).toBe(false);
});

it('gives Expert a reason to abandon an inconsistent pattern that Practiced still trusts', () => {
  for (const skill of ['Practiced','Expert'] as const) {
    const step = run(false,skill,openingMemory(skill));
    step(1,[first]); step(1.1); step(1.5,[first]); step(1.6); step(3.5,[first]);
    expect(step(3.6).action.aim).toBe(skill === 'Practiced');
  }
});

it('never consults a pending hint when a new visible target or session reset interrupts the hold', () => {
  const hint = vi.fn(() => true);
  const memory = openingMemory('Rookie', hint, () => 0);
  const step = run(false,'Rookie',memory);
  step(1,[first]);
  expect(step(1.1).action.aim).toBe(true);
  expect(step(2.6,[{...first,id:'other',yawError:-.8}]).status).toBe('Engaging visible target');
  step(2.7);
  memory.clear();
  expect(step(4.3).action.aim).toBe(false);
  expect(hint).not.toHaveBeenCalled();
});
