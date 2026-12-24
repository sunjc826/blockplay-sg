import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ArenaScoreboard, { ScoreboardChat, ScoreboardChip, SCOREBOARD_CHAT_LINES } from './ArenaScoreboard';
import { createArena } from '../game/arena-rules';
import { HARDPOINT_AREA, SMITH_CONTROL_SITES } from '../game/hardpoint';
import { createRegionMovement } from '../game/region-collision';
it('keeps team headings visible and ranks Hardpoint contribution before kills',()=>{
 const area=HARDPOINT_AREA,a=createArena([],0,'mixed',{bounds:area.bounds,move:createRegionMovement(area.bounds).move,spawns:[...area.spawns.alpha,...area.spawns.bravo],hardpoint:{area,sites:SMITH_CONTROL_SITES}});
 const s=a.snapshot(),[one,two]=s.actors.filter(a=>a.team==='alpha');one.controlSeconds=65;one.kills=0;two.controlSeconds=4;two.kills=10;
 const html=renderToStaticMarkup(<ArenaScoreboard snapshot={s} selfId={one.id}/>);
 expect(html).toContain('Alpha · YOUR TEAM');expect(html).toContain('Bravo');expect(html).toContain('1:05');expect(html).toContain('HOLD');expect(html.indexOf(`data-actor-id="${one.id}"`)).toBeLessThan(html.indexOf(`data-actor-id="${two.id}"`));expect(html.match(/data-actor-id=/g)).toHaveLength(8);
});
it('retains individual FFA standings without objective statistics',()=>{
 const a=createArena([],2),s=a.snapshot(),html=renderToStaticMarkup(<ArenaScoreboard snapshot={s} selfId="none"/>);expect(html).toContain('MATCH STANDINGS');expect(html).toContain('ROLE');expect(html).not.toContain('HOLD');expect(html).not.toContain('YOUR TEAM');
});
it('shows each bot its rating beside its name, a star marked out, and the player their own',()=>{
 const a=createArena([],2);a.addPlayer('me','Me');const s=a.snapshot(),[bot,star]=s.actors.filter(x=>x.bot);bot.rank=1;star.rank=3;star.talent=3;star.sore={id:'me',level:.5};
 const html=renderToStaticMarkup(<ArenaScoreboard snapshot={s} selfId="me"/>);
 expect(html.match(/data-rating/g)).toHaveLength(3);expect(html).toContain('>1000<');expect(html).toContain('>900<');expect(html).toContain('is-star');expect(html).toContain('2000');expect(html).toContain('Master');expect(html.match(/data-mood/g)).toHaveLength(1);
});
it('greys out a bot that has quit, and says so in place of its mood',()=>{
 const a=createArena([],2),s=a.snapshot(),[bot]=s.actors.filter(x=>x.bot);bot.proud=.8;bot.away=true;
 const html=renderToStaticMarkup(<ArenaScoreboard snapshot={s} selfId="none"/>);expect(html).toContain('is-away');expect(html).toContain('>left<');expect(html).not.toContain('data-mood');
});

it('gives a touchscreen a chip that opens the board, pressed while it is open',()=>{
 const shut=renderToStaticMarkup(<ScoreboardChip open={false} onToggle={()=>{}}/>),open=renderToStaticMarkup(<ScoreboardChip open onToggle={()=>{}}/>);
 expect(shut).toContain('data-touch-action="scoreboard"');expect(shut).toContain('aria-label="Scoreboard"');expect(shut).toContain('aria-pressed="false"');expect(open).toContain('aria-pressed="true"');
});
it('keeps this match\'s last chat lines under the touch board, and nothing else from the log',()=>{
 const entry=(id:number,channel:'chat'|'kills',at:number)=>({id,at,channel,source:`[ALL] Bot ${id}`,text:`line ${id}`});
 const entries=[entry(1,'chat',50),entry(2,'kills',200),...Array.from({length:8},(_,i)=>entry(3+i,'chat',200+i))];
 const html=renderToStaticMarkup(<ScoreboardChat entries={entries} since={100}/>);
 expect(html.match(/<p>/g)).toHaveLength(SCOREBOARD_CHAT_LINES);expect(html).toContain('line 10');expect(html).not.toContain('line 1<');expect(html).not.toContain('line 2<');expect(html).not.toContain('line 4<');
 expect(renderToStaticMarkup(<ScoreboardChat entries={[entry(1,'kills',200)]} since={100}/>)).toBe('');
});
