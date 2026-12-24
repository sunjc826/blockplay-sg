import { describe, expect, it } from 'vitest';
import { createArena, type ArenaEnvironment, type ArenaSimulation } from './arena-rules';
import { BOT_TACTICS } from './bot-tactics';
import { FPS_WEAPONS } from './fps-rules';
import { BOT_TALENTS, botRating, castBotLobby } from './bot-talent';
import { DEFAULT_BOT_LOBBY } from './bot-lobby-setting';
import { shootAndLand } from './arena-test-shots';
import { TDM_AREAS, type TeamDeathmatchArea } from './arena-match';
import { createRegionMovement } from './region-collision';
import { validArenaSnapshot } from './arena-runtime';

const environment = (bot: { x: number; z: number }, player: { x: number; z: number }): ArenaEnvironment => ({
  bounds: { minX: 900, maxX: 1100, minZ: 900, maxZ: 1100 }, spawns: [bot],
  move: (p, dx, dz, radius) => ({ x: Math.max(900 + radius, Math.min(1100 - radius, p.x + dx)), z: Math.max(900 + radius, Math.min(1100 - radius, p.z + dz)) }),
  endless: true, playerSpawn: { ...player, yaw: 0, pitch: 0 },
});
const find = (arena: ArenaSimulation, id: string) => arena.snapshot().actors.find(a => a.id === id)!;
const tactic = (arena: ArenaSimulation) => arena.tacticStatus().find(t => t.id === 'bot-1')!;
/** Fires from the player at the bot's chest, or `aside` metres to one side of it. */
function fireAtBot(arena: ArenaSimulation, aside = 0) {
  const you = find(arena, 'you'), bot = find(arena, 'bot-1');
  const x = bot.x + aside - you.x, y = bot.y - .6 - you.y, z = bot.z - you.z, length = Math.hypot(x, y, z);
  const hit = shootAndLand(arena, 'you', you, { x: x / length, y: y / length, z: z / length }, you.weapon);
  arena.step(.13);
  return hit;
}

describe('bot tactics in the arena', () => {
  it('rounds passing close build pressure without a wound, and it drains', () => {
    const arena = createArena([], 1, 'assault', { ...environment({ x: 1000, z: 1030 }, { x: 1000, z: 1000 }), move: p => p });
    arena.addPlayer('you', 'You', 0, 0, undefined, undefined, true);
    arena.step(.1);
    for (let i = 0; i < 4; i++) expect(fireAtBot(arena, 1.5).hitId).toBeNull();
    expect(find(arena, 'bot-1').health).toBe(100);
    const pressed = tactic(arena).suppression;
    expect(pressed).toBeGreaterThan(BOT_TACTICS.suppression.round * 2);
    for (let t = 0; t < 4; t += .1) arena.step(.1);
    expect(tactic(arena).suppression).toBe(0);
    expect(tactic(arena).fear).toBe(0);
  });

  it('a bot with nothing to go on walks toward gunfire it can hear but not see', () => {
    // Nothing is in anyone's sight here; only the sound of the shots carries.
    const arena = createArena([], 1, 'assault', environment({ x: 1000, z: 1040 }, { x: 1000, z: 1000 }), undefined, undefined, (_p, _ray, range) => Math.min(.1, range));
    arena.addPlayer('you', 'You', 0, 0, undefined, undefined, true);
    for (let t = 0; t < 6; t += .1) arena.step(.1);
    const quiet = find(arena, 'bot-1');
    expect(Math.hypot(quiet.x - 1000, quiet.z - 1040)).toBeLessThan(3);
    expect(tactic(arena).tactic).toBe('patrol');
    // It sprints there in a few seconds and may already be looking round by the end, so note what it did on the way.
    const did = new Set<string>();
    for (let t = 0; t < 8; t += .1) {
      const you = find(arena, 'you');
      arena.shoot('you', you, { x: 0, y: 1, z: 0 }, you.weapon);
      arena.step(.1); did.add(tactic(arena).tactic);
    }
    const drawn = find(arena, 'bot-1');
    expect(did.has('hunt') || did.has('push')).toBe(true);
    expect(Math.hypot(drawn.x - 1000, drawn.z - 1000)).toBeLessThan(30);
    expect(drawn.health).toBe(100);
  });

  it('a wounded bot falls back behind a wall, patches up there and comes back out', () => {
    // A wall to one side of the lane between them: clear sight to start with, and somewhere to go.
    const wall = { minX: 1002, maxX: 1010, minZ: 1006, maxZ: 1007 };
    const arena = createArena([wall], 1, 'assault', environment({ x: 1000, z: 1012 }, { x: 1000, z: 1000 }));
    arena.addPlayer('you', 'You', 0, 0, [{ ...FPS_WEAPONS[0], damage: 24 }], undefined, true);
    arena.setPlayerHealthMultiplier('you', 10);
    arena.step(.1);
    for (let i = 0; i < 8 && find(arena, 'bot-1').health >= 50; i++) fireAtBot(arena);
    const wounded = find(arena, 'bot-1').health;
    expect(wounded).toBeLessThan(50);
    expect(tactic(arena).fear).toBeGreaterThan(0);
    // It need not reach the exact spot: once the wall hides it and the hits stop, it kneels where it is.
    let fellBack = false, nearest = Infinity, start = Infinity, patching = false, healed = false, cameOut = false;
    for (let t = 0; t < 25 && !cameOut; t += .05) {
      arena.step(.05);
      const bot = find(arena, 'bot-1'), state = tactic(arena);
      if (!bot.alive) break;
      if (state.tactic === 'fallback' && state.shelter) {
        const away = Math.hypot(state.shelter.x - bot.x, state.shelter.z - bot.z);
        if (!fellBack) start = away;
        fellBack = true; nearest = Math.min(nearest, away);
      }
      if (bot.healing !== undefined) patching = true;
      if (patching && bot.healing === undefined && bot.health > wounded) healed = true;
      if (healed && state.tactic !== 'fallback') cameOut = true;
    }
    // How it breaks the line is its business: its tactic's shelter, or the older dash from fresh fire.
    expect({ patching, healed, cameOut }).toEqual({ patching: true, healed: true, cameOut: true });
    if (fellBack) expect(nearest).toBeLessThanOrEqual(start);
  });

  it('a wounded bot gets down behind a low wall, and is up and firing again once it has patched up', () => {
    // A waist-high wall across the lane, two metres in front of the bot: both can see over it standing.
    const wall = { minX: 990, maxX: 1010, minZ: 1009.4, maxZ: 1010, maxY: 1.1 };
    const arena = createArena([wall], 1, 'assault', environment({ x: 1000, z: 1012 }, { x: 1000, z: 1000 }));
    arena.addPlayer('you', 'You', 0, 0, [{ ...FPS_WEAPONS[0], damage: 24 }], undefined, true);
    arena.setPlayerHealthMultiplier('you', 10);
    arena.step(.1);
    for (let i = 0; i < 8 && find(arena, 'bot-1').health >= 50; i++) fireAtBot(arena);
    expect(find(arena, 'bot-1').health).toBeLessThan(50);
    let low = false, down = false, shots = find(arena, 'bot-1').shots, firedAfter = false;
    for (let t = 0; t < 30 && !(down && firedAfter); t += .05) {
      arena.step(.05);
      const bot = find(arena, 'bot-1'), state = tactic(arena);
      if (!bot.alive) break;
      if (state.cover?.low) low = true;
      if (state.cover?.crouching) { down = true; expect(bot.y).toBeLessThan(1.3); expect(Math.abs(bot.z - 1010.6)).toBeLessThan(.9); shots = bot.shots; }
      if (down && bot.shots > shots) firedAfter = true;
    }
    expect({ low, down, firedAfter }).toEqual({ low: true, down: true, firedAfter: true });
  });

  it('goes to where it lost an enemy, looks round there, and then checks places near', () => {
    let hidden = false;
    const arena = createArena([], 1, 'assault', environment({ x: 1000, z: 1030 }, { x: 1000, z: 1000 }), undefined, undefined, (_p, _ray, range) => hidden ? Math.min(.1, range) : range);
    arena.addPlayer('you', 'You', 0, 0, undefined, undefined, true);
    arena.setPlayerHealthMultiplier('you', 10);
    // It has to look the player's way first; its look-about comes round within a few seconds.
    for (let t = 0; t < 20 && !['fight', 'push'].includes(arena.tacticStatus()[0]?.tactic ?? ''); t += .1) arena.step(.1);
    expect(['fight', 'push']).toContain(tactic(arena).tactic);
    // The player is gone from view and from where they stood.
    hidden = true;
    const you = find(arena, 'you');
    arena.setInput('you', { ...you, x: 960, z: 960, weapon: you.weapon, playing: true });
    let swept = false, walked = false, patrolled = false; const yaws: number[] = [];
    for (let t = 0; t < 40 && !patrolled; t += .05) {
      arena.step(.05);
      const state = tactic(arena);
      if (state.tactic === 'search' && state.sweeping) { swept = true; yaws.push(find(arena, 'bot-1').yaw); }
      if (state.tactic === 'search' && state.goal) walked = true;
      if (swept && state.tactic === 'patrol') patrolled = true;
    }
    expect({ swept, walked, patrolled }).toEqual({ swept: true, walked: true, patrolled: true });
    // The look round turns its head: more than a glance either way.
    expect(Math.max(...yaws) - Math.min(...yaws)).toBeGreaterThan(1);
    const bot = find(arena, 'bot-1');
    expect(Math.hypot(bot.x - 1000, bot.z - 1000)).toBeLessThan(15);
  });

  it('sprints toward a fight it hears, at a pace a player could keep, and does not fire on the run', () => {
    const arena = createArena([], 1, 'assault', environment({ x: 1000, z: 1040 }, { x: 1000, z: 1000 }), undefined, undefined, (_p, _ray, range) => Math.min(.1, range));
    arena.addPlayer('you', 'You', 0, 0, undefined, undefined, true);
    for (let t = 0; t < 2; t += .1) arena.step(.1);
    let fastest = 0, before = find(arena, 'bot-1');
    for (let t = 0; t < 4; t += .1) {
      const you = find(arena, 'you');
      arena.shoot('you', you, { x: 0, y: 1, z: 0 }, you.weapon);
      arena.step(.1);
      const now = find(arena, 'bot-1');
      fastest = Math.max(fastest, Math.hypot(now.x - before.x, now.z - before.z) / .1); before = now;
    }
    // An assault bot fights at 3.1 m/s; faster than a player's walk is a sprint, and no faster than a player's.
    expect(fastest).toBeGreaterThan(5.5);
    expect(fastest).toBeLessThanOrEqual(9.2);
    expect(find(arena, 'bot-1').shots).toBe(0);
  });

  it('does not see a still player standing behind it, and does see one in front', () => {
    const spot = { x: 1000, z: 1030 };
    const facing = find(createArena([], 1, 'assault', environment(spot, { x: 1000, z: 1000 })), 'bot-1').yaw;
    // Twenty metres along the way it faces, and twenty the other way.
    const along = (metres: number) => ({ x: spot.x - Math.sin(facing) * metres, z: spot.z - Math.cos(facing) * metres });
    const watch = (player: { x: number; z: number }) => {
      const arena = createArena([], 1, 'assault', environment(spot, player));
      arena.addPlayer('you', 'You', 0, 0, undefined, undefined, true);
      const seen = new Set<string>();
      for (let t = 0; t < 6; t += .1) { arena.step(.1); seen.add(tactic(arena).tactic); }
      return seen;
    };
    expect([...watch(along(-20))]).toEqual(['patrol']);
    const front = watch(along(20));
    expect(front.has('fight') || front.has('push') || front.has('fallback')).toBe(true);
  });

  it('builds up and sheds its speed as a player does, where it used to start and stop in a tick', () => {
    const arena = createArena([], 1, 'assault', environment({ x: 1000, z: 1040 }, { x: 1000, z: 1000 }), undefined, undefined, (_p, _ray, range) => Math.min(.1, range));
    arena.addPlayer('you', 'You', 0, 0, undefined, undefined, true);
    for (let t = 0; t < 2; t += .05) arena.step(.05);
    const speeds: number[] = []; let before = find(arena, 'bot-1');
    for (let t = 0; t < 3; t += .05) {
      const you = find(arena, 'you');
      arena.shoot('you', you, { x: 0, y: 1, z: 0 }, you.weapon);
      arena.step(.05);
      const now = find(arena, 'bot-1');
      speeds.push(Math.hypot(now.x - before.x, now.z - before.z) / .05); before = now;
    }
    const top = Math.max(...speeds), started = speeds.findIndex(v => v > .2);
    expect(top).toBeGreaterThan(5.5);
    // The first tick of the run is a fraction of the top speed, and no tick adds more than a player's legs could.
    expect(speeds[started]).toBeLessThan(top * .6);
    for (let i = 1; i < speeds.length; i++) expect(speeds[i] - speeds[i - 1]).toBeLessThan(top * .5);
  });

  it('a marksman lies down to shoot at long range, is a prone target while it does, and fires from down there', () => {
    const arena = createArena([], 1, 'sniper', { ...environment({ x: 1000, z: 1060 }, { x: 1000, z: 1000 }), move: p => p });
    arena.addPlayer('you', 'You', 0, 0, undefined, undefined, true);
    arena.setPlayerHealthMultiplier('you', 10);
    let lay = false, shotsDown = 0, last = 0;
    for (let t = 0; t < 40 && shotsDown < 2; t += .05) {
      const you = find(arena, 'you');
      if (t < 1) arena.shoot('you', you, { x: .03, y: 0, z: 1 }, you.weapon);
      arena.step(.05);
      const bot = find(arena, 'bot-1'), state = tactic(arena);
      if (state?.prone) { lay = true; expect(bot.prone).toBe(true); expect(bot.y).toBeLessThan(.7); if (bot.shots > last) shotsDown++; }
      last = bot.shots;
    }
    expect(lay).toBe(true);
    expect(shotsDown).toBeGreaterThan(0);
  });

  it('vaults a low wall to get to where it lost an enemy, where it used to have to walk round the end of it', () => {
    // Sixty metres of waist-high wall between them: both see over it standing, and its ends are thirty metres off.
    const wall = { minX: 1009.8, maxX: 1010.2, minZ: 970, maxZ: 1030, minY: 0, maxY: 1.1 };
    const bounds = { minX: 900, maxX: 1100, minZ: 900, maxZ: 1100 };
    let hidden = false;
    const arena = createArena([wall], 1, 'assault', { ...environment({ x: 1000, z: 1000 }, { x: 1020, z: 1000 }), navigationAnchors: [{ x: 1000, z: 1000 }, { x: 1020, z: 1000 }, { x: 1005, z: 1010 }, { x: 1015, z: 990 }] },
      undefined, { bounds, obstacles: [wall], surfaces: [], traversalObstacles: [] }, (_p, _ray, range) => hidden ? Math.min(.1, range) : range);
    arena.addPlayer('you', 'You', 0, 0, undefined, undefined, true);
    arena.setPlayerHealthMultiplier('you', 10);
    expect(arena.navigationGraphStatus()!.climbs).toBeGreaterThan(0);
    for (let t = 0; t < 25 && !['fight', 'push'].includes(arena.tacticStatus()[0]?.tactic ?? ''); t += .1) arena.step(.1);
    expect(['fight', 'push', 'fallback']).toContain(tactic(arena).tactic);
    // Out of sight: the bot goes to look where it last saw them, on the far side.
    hidden = true;
    let crossed = false, farthest = 0, lifted = 0;
    for (let t = 0; t < 30 && !crossed; t += .05) {
      arena.step(.05);
      const bot = find(arena, 'bot-1');
      farthest = Math.max(farthest, Math.abs(bot.z - 1000)); lifted = Math.max(lifted, bot.y - 1.75);
      if (bot.x > 1011) crossed = true;
    }
    expect(crossed).toBe(true);
    // Over it, not round it: it never went near an end, and its feet left the ground on the way.
    expect(farthest).toBeLessThan(15);
    expect(lifted).toBeGreaterThan(.5);
  });
  it('a match drawn with a star has one bot under a name of its own, a veteran all match; with no draw, nobody', () => {
    const spot = { x: 1000, z: 1040 }, named = BOT_TALENTS.flatMap(t => t.names);
    const title = (name: string) => name.split(' ').pop()!;
    const plain = createArena([], 4, 'assault', environment(spot, { x: 1000, z: 1000 }));
    expect(plain.snapshot().actors.filter(a => a.bot && (named.includes(title(a.name)) || a.talent !== undefined))).toEqual([]);
    // Any draw that gives a top star and no dud.
    const top = BOT_TALENTS[3], settings = { ...DEFAULT_BOT_LOBBY }, bots = { friendly: 0, enemy: 4 };
    const roll = Array.from({ length: 4000 }, (_, i) => (i + .5) / 4000).find(roll => { const cast = [...castBotLobby({ ...settings, roll }, bots).values()]; return cast.length === 1 && cast[0].talent === top; })!;
    const who = [...castBotLobby({ ...settings, roll }, bots)][0];
    const arena = createArena([], 4, 'assault', { ...environment(spot, { x: 1000, z: 1000 }), lobby: { ...settings, roll } });
    const odd = arena.snapshot().actors.filter(a => a.bot && named.includes(title(a.name)));
    expect(odd.map(a => [a.id, title(a.name), a.rank, a.talent])).toEqual([[`bot-${who[0] + 1}`, who[1].name, top.grade, 3]]);
    expect(botRating(odd[0].rank, odd[0].talent)).toBe(2000);
  });
  /** A still player `metres` from still bots, unseen until its spawn shield has gone; then how the next `seconds` go. */
  function ambush(metres: number, seconds: number, bots = 1, lobby?: ArenaEnvironment['lobby']) {
    let hidden = true;
    const arena = createArena([], bots, 'assault', { ...environment({ x: 1000, z: 1000 }, { x: 1000, z: 1000 - metres }), move: p => p, lobby }, undefined, undefined, (_p, _ray, range) => hidden ? Math.min(.1, range) : range);
    arena.addPlayer('you', 'You', 0, 0, undefined, undefined, true);
    for (let t = 0; t < 6; t += 1 / 60) arena.step(1 / 60);
    hidden = false;
    const all = () => arena.snapshot().actors.filter(a => a.bot), before = new Map(all().map(a => [a.id, a.shots])), died = find(arena, 'you').deaths, firsts = new Map<string, number>(), rounds: number[] = [];
    let killed = -1;
    for (let s = 0; s < seconds; s += 1 / 60) {
      arena.step(1 / 60);
      for (const a of all()) if (a.shots > before.get(a.id)!) { if (!firsts.has(a.id)) firsts.set(a.id, s); for (let n = before.get(a.id)!; n < a.shots; n++) rounds.push(s); before.set(a.id, a.shots); }
      if (killed < 0 && find(arena, 'you').deaths > died) killed = s;
    }
    return { arena, firsts, rounds, killed };
  }
  it('holds the trigger down across a room and taps at range', () => {
    const near = ambush(5, 3), far = ambush(25, 4);
    const opening = (run: ReturnType<typeof ambush>) => run.rounds.filter(at => at - run.rounds[0] < .75).length;
    // Up close, round after round at the carbine's own cycle; at range, a pair or so and a pause.
    expect(opening(near)).toBeGreaterThanOrEqual(6);
    expect(opening(far)).toBeLessThanOrEqual(4);
    expect(near.rounds[1] - near.rounds[0]).toBeLessThan(far.rounds[1] - far.rounds[0]);
  });
  it('a world champion among four shoots first and sooner than any ordinary bot, and the player is dead sooner for it', () => {
    const side = (star: number) => ({ star, dud: 0, stars: 1, duds: 0, from: 5, to: 5 });
    const lobby = (star: number) => ({ roll: .37, enemy: side(star), friendly: side(star) });
    const plain = ambush(25, 8, 4, lobby(0)), starred = ambush(25, 8, 4, lobby(1));
    const champion = starred.arena.snapshot().actors.find(a => a.talent === 5)!;
    expect(plain.arena.snapshot().actors.some(a => a.talent !== undefined)).toBe(false);
    expect(botRating(champion.rank, champion.talent)).toBe(3000);
    expect(starred.firsts.get(champion.id)).toBe(Math.min(...starred.firsts.values()));
    expect(starred.firsts.get(champion.id)!).toBeLessThan(Math.min(...plain.firsts.values()));
    expect(starred.killed).toBeGreaterThan(0); expect(plain.killed).toBeGreaterThan(0);
    expect(starred.killed).toBeLessThan(plain.killed);
  });
  it('a named bot types into the match chat: hello, and something to the player it kills; nobody else types', () => {
    const side = { star: 1, dud: 0, stars: 1, duds: 0, from: 4, to: 4 };
    const { arena } = ambush(25, 0, 4, { roll: .37, enemy: side, friendly: side });
    const named = arena.snapshot().actors.find(a => a.talent === 4)!, typed = new Map<string, { actor: string; text: string; kind: string }>();
    for (let s = 0; s < 90; s += 1 / 30) { arena.step(1 / 30); for (const said of arena.snapshot().barks ?? []) if (said.kind === 'chat' || said.kind === 'team-chat') typed.set(said.id, said); }
    const lines = [...typed.values()];
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) { expect(line.actor).toBe(named.id); expect(line.text).not.toMatch(/[{~]/); }
    expect(lines.some(line => line.text.includes('You'))).toBe(true);
    // No teams here, so nothing is typed to one.
    expect(lines.every(line => line.kind === 'chat')).toBe(true);
    // And a match with nobody named has an empty chat.
    const plain = createArena([], 4, 'assault', environment({ x: 1000, z: 1000 }, { x: 1000, z: 975 }));
    plain.addPlayer('you', 'You', 0, 0, undefined, undefined, true);
    for (let s = 0; s < 60; s += 1 / 30) { plain.step(1 / 30); expect((plain.snapshot().barks ?? []).some(b => b.kind === 'chat' || b.kind === 'team-chat')).toBe(false); }
  });
  it('in a team match the named flame a teammate who keeps dying, climb their ladders, and have a last word', () => {
    const bounds = { minX: -60, maxX: 60, minZ: -60, maxZ: 60 }, line = [-40, -20, 0, 20, 40];
    const area: TeamDeathmatchArea = { ...TDM_AREAS[0], bounds, spawns: { alpha: line.map(z => ({ x: -35, z })), bravo: line.map(z => ({ x: 35, z })) }, patrols: [{ x: 0, z: 0 }] };
    const side = { star: 1, dud: 1, stars: 2, duds: 1, from: 1, to: 5 };
    // One match in four has nobody bad enough, or nobody to say so: several matches, and most of them must.
    let flaming = 0; const matches = 8;
    for (let match = 0; match < matches; match++) {
    const world: ArenaEnvironment = { bounds, move: createRegionMovement(bounds).move, spawns: [...area.spawns.alpha, ...area.spawns.bravo], teamDeathmatch: area, lobby: { roll: (.13 + match * .618) % 1, enemy: side, friendly: side } };
    const arena = createArena([], 0, 'mixed', world); arena.addPlayer('you', 'Mei');
    const typed = new Map<string, { actor: string; text: string; kind: string; at: number }>();
    const read = (at: number) => { for (const said of arena.snapshot().barks ?? []) if ((said.kind === 'chat' || said.kind === 'team-chat') && !typed.has(said.id)) typed.set(said.id, { ...said, at }); };
    let seconds = 0;
    for (; seconds < 900 && !arena.snapshot().finished; seconds += 1 / 20) { arena.step(1 / 20); read(seconds); }
    read(Infinity);
    const end = arena.snapshot(), lines = [...typed.values()], named = new Map(end.actors.filter(a => a.talent !== undefined).map(a => [a.id, a]));
    expect(end.finished).toBe(true); expect(validArenaSnapshot(end, world)).toBe(true);
    // Only the named type, each under a name nobody else has, and never a raw marker.
    expect(new Set([...named.values()].map(a => a.name)).size).toBe(named.size);
    for (const said of lines) { expect(named.has(said.actor)).toBe(true); expect(said.text).not.toMatch(/[{~]/); }
    // Somebody called out a teammate by name, and it was one of their own side who had died a good deal.
    const flamed = end.actors.filter(a => a.deaths >= 4 && a.deaths > a.kills * 2);
    if (lines.some(said => said.kind === 'team-chat' && flamed.some(a => a.team === named.get(said.actor)!.team && said.text.includes(a.name.split(' ').pop()!)))) flaming++;
    // Last words come with the final whistle, from both sides, and no more than a few.
    const last = lines.filter(said => said.at === Infinity || said.at >= seconds - .1);
    expect(last.length).toBeGreaterThan(0); expect(last.length).toBeLessThanOrEqual(4);
    // The chat never runs away: a line every few seconds at the very most.
    expect(lines.length).toBeLessThan(seconds / 3 + 4);
    }
    expect(flaming).toBeGreaterThanOrEqual(matches / 2);
  });
  it('the named answer a player who talks back, and shut up when told to until asked to talk again', () => {
    const bounds = { minX: -60, maxX: 60, minZ: -60, maxZ: 60 }, line = [-40, -20, 0, 20, 40];
    const area: TeamDeathmatchArea = { ...TDM_AREAS[0], bounds, spawns: { alpha: line.map(z => ({ x: -35, z })), bravo: line.map(z => ({ x: 35, z })) }, patrols: [{ x: 0, z: 0 }] };
    const side = { star: 1, dud: 1, stars: 2, duds: 1, from: 1, to: 5 };
    const world: ArenaEnvironment = { bounds, move: createRegionMovement(bounds).move, spawns: [...area.spawns.alpha, ...area.spawns.bravo], teamDeathmatch: area, lobby: { roll: .13, enemy: side, friendly: side } };
    const arena = createArena([], 0, 'mixed', world); arena.addPlayer('you', 'Mei');
    const typed = new Map<string, { actor: string; text: string; kind: string; at: number }>(); let seconds = 0;
    const run = (until: number) => { for (; seconds < until && !arena.snapshot().finished; seconds += 1 / 20) { arena.step(1 / 20); for (const said of arena.snapshot().barks ?? []) if ((said.kind === 'chat' || said.kind === 'team-chat') && !typed.has(said.id)) typed.set(said.id, { ...said, at: seconds }); } };
    const between = (from: number, to: number) => [...typed.values()].filter(said => said.at >= from && said.at < to);
    const me = () => arena.snapshot().actors.find(a => a.id === 'you')!, team = (id: string) => arena.snapshot().actors.find(a => a.id === id)!.team;
    run(20); expect(between(0, 20).length).toBeGreaterThan(0);
    // An insult is taken up by one of the other side, by name.
    expect(arena.callout('you', 'your-mother')).not.toBeNull(); run(26);
    const comeback = between(20, 26).filter(said => said.text.includes('Mei'));
    expect(comeback.length).toBeGreaterThan(0); expect(comeback.some(said => team(said.actor) !== me().team)).toBe(true);
    // Told to shut up: a parting shot or two, then nothing, through kills and deaths that would have had them typing.
    expect(arena.callout('you', 'shut-up')).not.toBeNull(); run(34);
    const parting = between(26, 34); expect(parting.length).toBeGreaterThan(0); expect(parting.length).toBeLessThanOrEqual(2);
    for (const said of parting) expect(said.text).toContain('Mei');
    run(90); expect(between(34, 90)).toEqual([]);
    // Asked to talk again, they do.
    expect(arena.callout('you', 'talk-lah')).not.toBeNull(); run(150);
    expect(between(90, 150).length).toBeGreaterThan(1);
  });
});
