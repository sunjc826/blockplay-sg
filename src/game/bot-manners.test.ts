import { describe, expect, it } from 'vitest';
import { TDM_AREAS } from './arena-match';
import { createArena, type ArenaEnvironment } from './arena-rules';
import { validArenaSnapshot } from './arena-runtime';
import { BOT_CHARACTERS } from './bot-characters';
import { DEFAULT_BOT_SIDE } from './bot-lobby-setting';
import { BLOCKING, NUDGE, RAGE_QUIT } from './bot-manners';
import { BOT_TALENTS } from './bot-talent';

const talentOf = (name: string) => BOT_TALENTS.find(t => t.names.includes(name))!;
/** A team match in an open field with `who` in it, on my side or the other. I stand there unless told otherwise. */
function field(who: string, mine: boolean, roll0 = 0) {
  const level = talentOf(who).level, line = (z: number) => [-15, -9, -3, 3, 9, 15].map(x => ({ x, z })), sides = { alpha: line(20), bravo: line(-20) }, bounds = { minX: -50, maxX: 50, minZ: -50, maxZ: 50 };
  const side = level ? { ...DEFAULT_BOT_SIDE, star: 1, stars: 1, dud: 0, duds: 0, from: level, to: level } : { ...DEFAULT_BOT_SIDE, star: 0, stars: 0, dud: 1, duds: 1 }, plain = { ...DEFAULT_BOT_SIDE, star: 0, dud: 0 };
  const environment = (roll: number) => ({ bounds, spawns: [...sides.alpha, ...sides.bravo], teamDeathmatch: { ...TDM_AREAS[0], bounds, spawns: sides, patrols: [{ x: 0, z: 14 }, { x: 8, z: 12 }] },
    move: (p: { x: number; z: number }, dx: number, dz: number) => ({ x: Math.max(-49, Math.min(49, p.x + dx)), z: mine ? p.z > 0 ? Math.max(1, Math.min(49, p.z + dz)) : Math.max(-49, Math.min(-1, p.z + dz)) : Math.max(-49, Math.min(49, p.z + dz)) }),
    lobby: { roll, enemy: mine ? plain : side, friendly: mine ? side : plain } }) as unknown as ArenaEnvironment, // With one of my own side to watch, a wall down the middle keeps the two apart.
    make = (roll: number) => createArena(mine ? [{ minX: -60, maxX: 60, minZ: -.5, maxZ: .5 }] : [], 0, 'mixed', environment(roll));
  let arena = make(roll0);
  for (let i = 1; !(arena.snapshot().actors.some(a => a.name.endsWith(who) && a.team === (mine ? 'alpha' : 'bravo'))); i++) { if (i > 400) throw new Error(`${who} never came`); arena = make((roll0 + i * .618) % 1); }
  arena.addPlayer('me', 'Mei');
  const all = () => arena.snapshot().actors, see = (id: string) => all().find(a => a.id === id)!, him = () => all().find(a => a.name.endsWith(who));
  return { arena, all, see, him, environment: environment(0), step: (yaw?: number) => { const me = see('me'); arena.setInput('me', { ...me, yaw: yaw ?? me.yaw, weapon: 0, playing: true }); arena.step(.05); },
    said: () => arena.snapshot().barks ?? [],
    shootAt: (id: string) => { const me = see('me'), it = see(id), d = { x: it.x - me.x, y: it.y - .5 - me.y, z: it.z - me.z }, l = Math.hypot(d.x, d.y, d.z); return arena.shoot('me', me, { x: d.x / l, y: d.y / l, z: d.z / l }, 0); } };
}

describe('who does what', () => {
  it('is only for people with a name, with something to type every time', () => {
    for (const table of [RAGE_QUIT.who, BLOCKING.who, NUDGE.who]) for (const [name, way] of Object.entries(table)) {
      expect(BOT_CHARACTERS[name], name).toBeDefined();
      for (const lines of Object.values(way).filter(Array.isArray)) expect(lines.length, name).toBeGreaterThan(1);
    }
    // To a teammate, and so for the team to read.
    for (const way of Object.values(BLOCKING.who)) for (const line of [...way.says, ...way.shot]) expect(line).toMatch(/^~/);
  });
});

describe('quitting in a rage', () => {
  it('leaves after a run of deaths, keeps its place in the match, and comes back once', () => {
    let left = false, back = false, times = 0;
    for (let match = 0; match < 6 && !back; match++) {
      const f = field('Blur', false, match / 7); let gone = 0, was = false; times = 0; left = false;
      for (let n = 0; n < 5600 && !f.arena.snapshot().finished; n++) {
        f.step(); const him = f.him()!, me = f.see('me');
        expect(him).toBeDefined();
        if (him.away) {
          if (!was) { times++; left = true; expect(f.arena.snapshot().feed.some(e => e.text === 'Blur left the match')).toBe(true); expect(validArenaSnapshot(f.arena.snapshot(), f.environment)).toBe(true); }
          gone += .05; expect(him.alive).toBe(false); expect(him.habit).toBe('quit');
        } else if (was) { back = true; expect(gone).toBeGreaterThan(RAGE_QUIT.away[0] / RAGE_QUIT.hurry - .5); expect(gone).toBeLessThan(RAGE_QUIT.away[1] + .5); expect(f.arena.snapshot().feed.some(e => e.text === 'Blur joined the match')).toBe(true); }
        was = !!him.away;
        if (him.alive && me.alive && !back) { f.arena.setPlayerVitals('me', { health: 100 }); f.shootAt(him.id); }
      }
    }
    expect(left).toBe(true); expect(back).toBe(true); expect(times).toBe(1);
  });
});

describe('getting in the way of a teammate', () => {
  /** Harimau on my side with nothing to do, and me doing badly, until he comes and stands in front of me. */
  function blocked() {
    for (let match = 0; match < 6; match++) {
      const f = field('Harimau', true, match / 7);
      for (let n = 0; n < 5; n++) { while (!f.see('me').alive) { f.step(); } if (n < 4) f.arena.eliminateActor('me', 'me'); }
      f.arena.placePlayer('me', { x: 4, y: 1.75, z: 17 });
      for (let n = 0; n < 3600; n++) { f.step(); const him = f.him()!, me = f.see('me'); if (him.habit === 'block' && Math.hypot(him.x - me.x, him.z - me.z) < 1.5) return f; }
    }
    throw new Error('he never came');
  }
  it('stands in front of whoever is doing badly, for a few seconds, and says why', () => {
    const f = blocked(), me = f.see('me'), him = f.him()!;
    // In front, and looking at me.
    const ahead = { x: -Math.sin(me.yaw), z: -Math.cos(me.yaw) }; expect((him.x - me.x) * ahead.x + (him.z - me.z) * ahead.z).toBeGreaterThan(.3);
    let stood = 0; for (let n = 0; n < 400; n++) { f.step(); const h = f.him()!, m = f.see('me'); if (Math.hypot(h.x - m.x, h.z - m.z) < 1.5) stood += .05; }
    expect(stood).toBeLessThan(BLOCKING.longest + 2);
  });
  it('is shifted by shooting him, which does him no harm', () => {
    const f = blocked(), health = f.him()!.health;
    for (let n = 0; n < 12; n++) { f.step(); }
    const at = f.him()!; f.shootAt(at.id); for (let n = 0; n < 24; n++) { f.step(); }
    const after = f.him()!; expect(after.health).toBe(health); expect(after.jolt).toBeDefined(); expect(Math.hypot(after.x - at.x, after.z - at.z)).toBeGreaterThan(.5);
  });
  it('is not done to somebody who is hurt', () => {
    const f = blocked(); f.arena.setPlayerVitals('me', { health: 30 });
    // Whatever he was doing there is over within a moment, and he is free to go.
    for (let n = 0; n < 60; n++) { f.arena.setPlayerVitals('me', { health: 30 }); f.step(); }
    const h = f.him()!, m = f.see('me'); expect(Math.hypot(h.x - m.x, h.z - m.z)).toBeGreaterThan(1.2);
  });
});

describe('a round in the back', () => {
  it('comes from Harimau when I will not move, and only makes me jump', () => {
    let jolted = false;
    for (let match = 0; match < 6 && !jolted; match++) {
      const f = field('Harimau', true, match / 7);
      for (let n = 0; n < 2400 && !jolted; n++) { f.step(); const me = f.see('me'); if (me.jolt && f.him()!.habit === 'nudge') { jolted = true; expect(me.health).toBe(100); expect(me.alive).toBe(true); } }
    }
    expect(jolted).toBe(true);
  });
});

describe('a wave across the line', () => {
  it('gets one back from Rajawali, who does not fire until it is done, and only once a life', () => {
    let waved = 0, asked = 0;
    for (let match = 0; match < 10; match++) {
      const f = field('Rajawali', false, match / 7), step = () => { f.arena.setPlayerVitals('me', { health: 100 }); f.step(); };
      const near = () => { const him = f.him()!, me = f.see('me'); return him.alive && me.alive && Math.hypot(him.x - me.x, him.z - me.z) < 36; };
      /** Waves, and watches him for three seconds: whether he waved, and whether he fired first without being hurt. */
      const wave = (after: number) => {
        for (let n = 0; n < after || n < 400 && !(f.him()!.alive && f.see('me').alive); n++) step();
        const at = f.him()!; f.arena.placePlayer('me', { x: Math.max(-48, Math.min(48, at.x)), y: 1.75, z: at.z + (at.z > 0 ? -18 : 18) }); step();
        const from = f.him()!; if (!near() || !f.arena.callout('me', 'wave')) return;
        let back = false, fired = false;
        for (let n = 0; n < 60; n++) { step(); const him = f.him()!; if (him.deaths !== from.deaths || him.health + him.armor < from.health + from.armor) break; back ||= him.gesture?.id === 'wave'; if (him.gesture && him.shots !== from.shots) fired = true; }
        return { back, fired, deaths: from.deaths };
      };
      const first = wave(2); // Before a shot is fired: nobody waves while rounds go past them.
      if (!first?.back) continue;
      waved++; expect(first.fired).toBe(false);
      const second = wave(60); if (second && second.deaths === first.deaths) { asked++; expect(second.back).toBe(false); }
    }
    expect(waved).toBeGreaterThan(0); expect(asked).toBeGreaterThan(0);
  });
});
