import { describe, expect, it, vi } from 'vitest';
import { createArena, type ArenaEnvironment, type ArenaSimulation } from './arena-rules';
import { ARENA_TEAMS, OVERTIME, TDM_AREAS, TDM_RULES, type TeamDeathmatchArea } from './arena-match';
import { buildTeamDeathmatchWorld } from './team-deathmatch-world';
import { createRegionMovement } from './region-collision';
import { createVerticalMovement } from './vertical-movement';
import { createVerticalNavigator } from './vertical-navigation';
import { getPhysicalWalkSurfaces, getTraversalObstacles } from './vertical-routes';
import { createSceneCover } from './scene-cover';
import { accelerateInstancedRaycasts } from './instanced-raycast';
import { hostile } from './arena-factions';
import { validArenaSnapshot } from './arena-runtime';
import { shootAndLand } from './arena-test-shots';
import { FRIENDLY_FLINCH } from './fps-flinch';

const tick=(a:ArenaSimulation,n:number)=>{for(let t=0;t<n-1e-6;t+=.05)a.step(Math.min(.05,n-t));};
const actor=(a:ArenaSimulation,id:string)=>a.snapshot().actors.find(a=>a.id===id)!;
const bounds={minX:-200,maxX:200,minZ:-200,maxZ:200};
const area:TeamDeathmatchArea={...TDM_AREAS[0],bounds,spawns:{alpha:[-120,-80,-40,0,40,80].map(z=>({x:-100,z})),bravo:[-120,-80,-40,0,40,80].map(z=>({x:100,z}))},patrols:[{x:0,z:150}]};
function setup() {
  const environment:ArenaEnvironment={bounds,move:createRegionMovement(bounds).move,spawns:[...area.spawns.alpha,...area.spawns.bravo],teamDeathmatch:area};
  // Only the deliberately aimed human shot has clear cover; isolate scoring from bot combat.
  let firing=false;
  const cover=()=>firing?Infinity:0;
  const a=createArena([],0,'mixed',environment,undefined,undefined,cover);
  for(const id of ['one','two','three','four'])a.addPlayer(id,id,0,0,[{damage:200,interval:.06,capacity:100,reload:.4}]);
  const fire=(from:string,to:string)=>{
    firing=true;const shooter=actor(a,from);const target=actor(a,to),dx=target.x-shooter.x,dy=target.y-.6-shooter.y,dz=target.z-shooter.z,d=Math.hypot(dx,dy,dz);
    const result=shootAndLand(a,from,shooter,{x:dx/d,y:dy/d,z:dz/d},0);firing=false;return result;
  };
  return {a,environment,fire};
}

it('assigns humans alternately, fills four per team, and retains legacy hostility',()=>{
  const {a}=setup();
  expect(['one','two','three','four'].map(id=>actor(a,id).team)).toEqual(['alpha','bravo','alpha','bravo']);
  expect(hostile(actor(a,'one'),actor(a,'three'))).toBe(false);
  expect(hostile(actor(a,'one'),actor(a,'two'))).toBe(true);
  expect(hostile({bot:false},{bot:false})).toBe(true);
  expect(hostile({bot:false},{bot:true,faction:'armed-forces'})).toBe(false);
  a.addPlayer('fifth','No room');expect(a.snapshot().actors).toHaveLength(8);expect(actor(a,'fifth')).toBeUndefined();
  a.removePlayer('two');expect(a.snapshot().actors.filter(a=>a.team==='bravo')).toHaveLength(4);
  a.addPlayer('return','Return');expect(actor(a,'return').team).toBe('bravo');
});
it('blocks friendly fire, protects fresh enemies, and awards only enemy eliminations',()=>{
  const {a,fire}=setup();
  expect(fire('one','two').damage).toBe(0);
  expect(actor(a,'one').shield).toBeUndefined();
  tick(a,3.1);
  expect(fire('one','three').damage).toBe(0);expect(actor(a,'three').health).toBe(100);
  tick(a,.1);a.setPlayerVitals('two',{health:1});
  expect(fire('one','two').killed).toBe(true);
  expect(a.snapshot().teamDeathmatch?.scores).toEqual({alpha:1,bravo:0});
  a.removePlayer('one');expect(a.snapshot().teamDeathmatch?.scores.alpha).toBe(1);
  a.setPlayerVitals('three',{health:0});tick(a,3.1);
  expect(actor(a,'three')).toMatchObject({alive:true,health:100});
  expect(a.snapshot().teamDeathmatch?.scores).toEqual({alpha:1,bravo:0});
  a.reset();expect(a.snapshot().teamDeathmatch?.scores).toEqual({alpha:0,bravo:0});
  expect(a.snapshot().actors.every(a=>a.kills===0&&a.deaths===0&&a.alive)).toBe(true);
});
it('makes a teammate flinch without hurting them, and gives them a rest before the next',()=>{
  const {a,fire}=setup();
  // Fresh from a spawn they are left alone, as they are by the enemy.
  fire('one','three');expect(actor(a,'three').jolt).toBeUndefined();
  tick(a,3.1);const before=actor(a,'three');
  expect(fire('one','three')).toMatchObject({damage:0,killed:false});
  const hit=actor(a,'three'),shooter=actor(a,'one');
  expect(hit).toMatchObject({health:before.health,armor:before.armor,jolt:{strength:FRIENDLY_FLINCH.share}});
  expect(hit.jolt!.x).toBeCloseTo(shooter.x,0);expect(hit.jolt!.z).toBeCloseTo(shooter.z,0);
  // Not a wound: nothing for the damage arcs, the death recap or a grudge to read.
  expect(hit.hurtFrom).toBeUndefined();
  tick(a,.2);fire('one','three');expect(actor(a,'three').jolt!.serial).toBe(hit.jolt!.serial);
  tick(a,FRIENDLY_FLINCH.rest);fire('one','three');expect(actor(a,'three').jolt!.serial).not.toBe(hit.jolt!.serial);
  // The enemy is hurt as ever, and is not jolted as well.
  fire('one','two');expect(actor(a,'two').jolt).toBeUndefined();
  const snapshot=a.snapshot();expect(validArenaSnapshot(snapshot,setup().environment)).toBe(true);
  const spoiled=structuredClone(snapshot);spoiled.actors.find(m=>m.id==='three')!.jolt!.strength=9;
  expect(validArenaSnapshot(spoiled,setup().environment)).toBe(false);
});
it('ends at thirty team eliminations without using individual kill limits',()=>{
  const {a,fire}=setup();
  for(let i=0;i<240;i++){const p=actor(a,'one');a.setInput('one',{...p,x:Math.min(0,p.x+.5),playing:true});a.step(.05);}
  for(let n=0;n<TDM_RULES.scoreLimit;n++) {
    tick(a,6.2);a.setPlayerVitals('two',{health:1});
    const hit=fire('one','two');expect(hit.killed,`elimination ${n} ${JSON.stringify({hit,one:actor(a,'one'),two:actor(a,'two')})}`).toBe(true);
    expect(a.snapshot().finished).toBe(n===TDM_RULES.scoreLimit-1);
  }
  expect(a.snapshot()).toMatchObject({finished:true,winner:'Alpha',teamDeathmatch:{scores:{alpha:30,bravo:0}}});
  const before=a.snapshot();tick(a,2);expect(a.snapshot()).toEqual(before);
});
it('waits when every spawn is obstructed, then retries without awarding a point',()=>{
  const obstruction={minX:-1,maxX:1,minZ:-1,maxZ:1,maxY:4};
  const environment:ArenaEnvironment={bounds,move:createRegionMovement(bounds).move,spawns:[...area.spawns.alpha,...area.spawns.bravo],teamDeathmatch:area};
  const a=createArena([obstruction],0,'mixed',environment,undefined,undefined,()=>0);a.addPlayer('one','One');
  Object.assign(obstruction,{minX:-200,maxX:200,minZ:-200,maxZ:200});
  a.setPlayerVitals('one',{health:0});tick(a,4);
  expect(actor(a,'one').alive).toBe(false);expect(actor(a,'one').respawnIn).toBeGreaterThan(0);
  expect(a.snapshot().teamDeathmatch?.scores).toEqual({alpha:0,bravo:0});
  Object.assign(obstruction,{minX:-1,maxX:1,minZ:-1,maxZ:1});tick(a,.6);
  expect(actor(a,'one')).toMatchObject({alive:true,health:100});expect(actor(a,'one').shield).toBeGreaterThan(0);
});
it('plays on from a level score, and the next kill wins',()=>{
  const {a,environment,fire}=setup();
  tick(a,TDM_RULES.duration-1);expect(a.snapshot().overtime).toBeUndefined();
  // Claiming overtime before the clock has run out is refused, and so is running over without it.
  expect(validArenaSnapshot({...a.snapshot(),overtime:true},environment)).toBe(false);
  tick(a,5);const over=a.snapshot();
  expect(over).toMatchObject({overtime:true,finished:false});expect(over.elapsed).toBeGreaterThan(TDM_RULES.duration);
  expect(over.feed.some(event=>event.text==='Overtime · Next kill wins')).toBe(true);
  expect(over.weaponDrops?.some(drop=>drop.id.startsWith('central'))).toBe(false);
  expect(validArenaSnapshot(over,environment)).toBe(true);
  const {overtime:_,...plain}=over;expect(validArenaSnapshot(plain as typeof over,environment)).toBe(false);
  a.setPlayerVitals('two',{health:1});expect(fire('one','two').killed).toBe(true);tick(a,.1);
  expect(a.snapshot()).toMatchObject({finished:true,winner:'Alpha',teamDeathmatch:{scores:{alpha:1,bravo:0}}});
  a.reset();expect(a.snapshot().overtime).toBeUndefined();expect(a.snapshot().finished).toBe(false);
});
it('needs no overtime when a side is ahead at the whistle',()=>{
  const {a,fire}=setup();tick(a,3.1);a.setPlayerVitals('two',{health:1});expect(fire('one','two').killed).toBe(true);
  tick(a,TDM_RULES.duration);expect(a.snapshot()).toMatchObject({elapsed:TDM_RULES.duration,finished:true,winner:'Alpha'});expect(a.snapshot().overtime).toBeUndefined();
});
it('draws when a minute of overtime settles nothing, and rejects mismatched snapshots',()=>{
  const {a,environment}=setup();tick(a,TDM_RULES.duration+OVERTIME.seconds+1);
  expect(a.snapshot()).toMatchObject({elapsed:TDM_RULES.duration+OVERTIME.seconds,finished:true,winner:'Draw',overtime:true});
  expect(validArenaSnapshot(a.snapshot(),environment)).toBe(true);
  for(const mutate of [(s:ReturnType<typeof a.snapshot>)=>{s.teamDeathmatch!.area='smith-street';},(s:ReturnType<typeof a.snapshot>)=>{s.teamDeathmatch!.scores.alpha=NaN;},(s:ReturnType<typeof a.snapshot>)=>{delete s.actors[0].team;},(s:ReturnType<typeof a.snapshot>)=>{s.actors[0].team='bravo';}]) {
    const s=a.snapshot();mutate(s);expect(validArenaSnapshot(s,environment)).toBe(false);
  }
  expect(validArenaSnapshot(a.snapshot())).toBe(false);
});

describe.each(TDM_AREAS)('$name real district',area=>{
  it('has clear, connected spawns and bot combat with no expedition services',()=>{
    const world=buildTeamDeathmatchWorld(area.id);
    const clock=vi.spyOn(performance,'now').mockReturnValue(0);
    try {
      world.stamps.forEach(s=>s.visible=false);accelerateInstancedRaycasts(world.scene);
      const terrain={bounds:world.bounds,obstacles:world.obstacles,surfaces:getPhysicalWalkSurfaces(world.scene),traversalObstacles:getTraversalObstacles(world.scene)};
      const movement=createVerticalMovement(terrain),nav=createVerticalNavigator(terrain,world.environment.navigationAnchors),cover=createSceneCover(world.scene);
      for(const p of [...world.environment.spawns,...area.patrols])expect(movement.canOccupy(p.x,world.bounds.groundHeight?.(p.x,p.z)??0,p.z,.5,1.8),JSON.stringify(p)).toBe(true);
      for(let i=0;i<area.spawns.alpha.length;i++)expect(nav.route({...area.spawns.alpha[i],y:world.bounds.groundHeight?.(area.spawns.alpha[i].x,area.spawns.alpha[i].z)??0},{...area.spawns.bravo[i],y:world.bounds.groundHeight?.(area.spawns.bravo[i].x,area.spawns.bravo[i].z)??0}).length).toBeGreaterThan(0);
      const a=createArena(world.obstacles,0,'mixed',world.environment,undefined,terrain,cover.distance,undefined,cover.sightDistance);
      expect(a.snapshot().actors.every(a=>a.alive)).toBe(true);
      // FLAKY BY NATURE (outcome of one seeded match): the next two checks ask how a fight happened to go, not what
      // the map guarantees. The match is deterministic, so a rerun cannot change the answer; any change to bot
      // behaviour, spawns or cover can. A failure here means look at the match, not that the map is broken.
      // Two simulated minutes: three ran the eight-a-side arenas past this test's time limit on the deploy runner.
      const initial=a.snapshot();tick(a,120);const s=a.snapshot();
      // Somebody scored. Not "each team did": the code from before bot tactics already ran some arenas 3-11 and 4-18
      // to the same side in three minutes, and bots that press a hurt enemy turn that lean into a shut-out now and then.
      expect(ARENA_TEAMS.reduce((n,team)=>n+s.teamDeathmatch!.scores[team],0)).toBeGreaterThan(0);
      // All but one fired: in a replay of Katong a heavy gunner went round by the back lane, a row of shophouses
      // between it and the fight, and got its first rounds off as the two minutes ran out.
      expect(s.actors.filter(a=>a.shots===0).length).toBeLessThanOrEqual(1);
      expect(s.actors.some(a=>Math.hypot(a.x-initial.actors.find(p=>p.id===a.id)!.x,a.z-initial.actors.find(p=>p.id===a.id)!.z)>20)).toBe(true);
      for(const key of ['facilities','vehicles','transports','heat','reinforcementClocks','proxies'])expect(s).not.toHaveProperty(key);
      // Match Hunter streaks use drone events, and a map-changing collapse leaves its dust; expedition's event director stays absent.
      for(const event of s.events ?? []) {
        if (event.kind === 'collapse-dust') { expect(world.environment.levolution).toBeTruthy(); continue; }
        expect(event.kind).toBe('drone');
        expect(s.streaks?.effects.some(effect => effect.kind === 'hunter' && effect.event === event.id)).toBe(true);
      }
      expect(a.facilityAction('bot-1','anything')).toBe(false);expect(a.triggerEvent('mortar')).toBeNull();
      expect(validArenaSnapshot(s,world.environment)).toBe(true);
      for(const bot of s.actors)expect(bot.x>=area.bounds.minX&&bot.x<=area.bounds.maxX&&bot.z>=area.bounds.minZ&&bot.z<=area.bounds.maxZ).toBe(true);
      a.reset();expect(a.snapshot().actors.every(a=>a.alive)).toBe(true);
    }finally{clock.mockRestore();world.dispose();}
  // The Sands forecourt has the hotel's interior and the SkyPark's rails in it: its bots take about four times as long to simulate as any other arena's.
  },90000);
});
