import { ARENA_TEAMS, type ArenaTeam } from './arena-match';
import { STOCK_ROOMS } from './stock-rooms';

/**
 * Stock take: the audit is tomorrow, both sides' stores are short, and Encik signed for everything. So each side
 * carries off the other's stores and brings them to its own (docs/TROPES.md, "Two kinds of match").
 *
 * One match without rounds. Each side has a few items out at a time, and one that is brought home is made up a little
 * later by another sort, so what there is to steal keeps changing. A light item goes on the back: its carrier runs
 * and shoots as ever. A heavy one takes both hands: its carrier walks, and firing puts it down.
 */
export const STOCK_ITEMS = {
  'signal-set': { name: 'signal set', load: 'light', points: 1 },
  'rice-cooker': { name: 'rice cooker', load: 'light', points: 1 },
  generator: { name: 'generator', load: 'heavy', points: 2 },
  durians: { name: 'crate of durians', load: 'heavy', points: 2 },
} as const;
export type StockKind = keyof typeof STOCK_ITEMS;
export const STOCK_KINDS = Object.keys(STOCK_ITEMS) as StockKind[];
export const isStockKind = (value: unknown): value is StockKind => typeof value === 'string' && Object.hasOwn(STOCK_ITEMS, value);
export const isHeavy = (kind?: StockKind) => !!kind && STOCK_ITEMS[kind].load === 'heavy';

export const STOCK_RULES = {
  /** Items each side has out at once; a large arena has more. */
  slots: 2, largeSlots: 3,
  scoreLimit: 10, largeScoreLimit: 16, duration: 480,
  /** Seconds before a side's stores make up for an item that was brought home. */
  restock: 8,
  /** An item left lying goes back by itself after this long. Its own side need only touch it. */
  lies: 30,
  /** How near is near enough to pick one up, and to hand one in. */
  reach: 1.5, home: 3,
  /** After putting an item down, before a hand is free for another; and after firing, before both are free for a heavy one. */
  busy: 2,
  /** Seconds before coming back to life: longer than in the other modes, so that getting past somebody is worth something. */
  respawn: 5,
  /** A heavy load's pace beside the usual walk. */
  heavyPace: .85,
} as const;
export const stockRules = (area?: { size?: 'large' } | null) => ({ slots: area?.size === 'large' ? STOCK_RULES.largeSlots : STOCK_RULES.slots, scoreLimit: area?.size === 'large' ? STOCK_RULES.largeScoreLimit : STOCK_RULES.scoreLimit, duration: STOCK_RULES.duration });

export interface StockPoint { x: number; y: number; z: number }
export type StockRooms = Record<ArenaTeam, StockPoint>;
export const stockRooms = (area: string): StockRooms | undefined => {
  const at = (STOCK_ROOMS as Record<string, readonly number[]>)[area];
  return at && { alpha: { x: at[0], y: at[1], z: at[2] }, bravo: { x: at[3], y: at[4], z: at[5] } };
};
const other = (team: ArenaTeam): ArenaTeam => team === 'alpha' ? 'bravo' : 'alpha';
/** Where in a side's stores each of its items stands: in a row, out of one another's reach. */
export const stockShelf = (rooms: StockRooms, side: ArenaTeam, slot: number, slots: number): StockPoint => {
  const room = rooms[side], far = rooms[other(side)], d = Math.hypot(far.x - room.x, far.z - room.z) || 1, along = (slot - (slots - 1) / 2) * 1.2;
  return { x: room.x - (far.z - room.z) / d * along, y: room.y, z: room.z + (far.x - room.x) / d * along };
};

/** `side` signed for it. Someone of the other side carries it off; it lies where it was put down. */
export interface StockItem extends StockPoint { id: string; kind: StockKind; side: ArenaTeam; at: 'stores' | 'carried' | 'down'; by?: string }
export interface StockSnapshot { area: string; scores: Record<ArenaTeam, number>; items: StockItem[] }
export interface StockActor extends StockPoint { id: string; alive: boolean; team?: ArenaTeam; vehicle?: unknown; transport?: unknown }
/** What just happened: `by` did it, to an item of `side`'s. */
export interface StockEvent { type: 'taken' | 'down' | 'back' | 'home'; kind: StockKind; side: ArenaTeam; by?: string }

const FEET = 1.75;
const near = (actor: StockActor, at: StockPoint, reach: number) => Math.hypot(actor.x - at.x, actor.z - at.z) <= reach && actor.y > at.y - .5 && actor.y < at.y + 2.6;
const onFoot = (actor: StockActor) => actor.alive && !actor.vehicle && !actor.transport;

/** The host's own record. Positions are feet positions; an actor's `y` is its eye. */
export function createStockTake(area: string, rooms: StockRooms, rules: ReturnType<typeof stockRules>, random: () => number) {
  interface Slot { side: ArenaTeam; index: number; item?: StockItem; since: number; restockAt: number }
  const scores = { alpha: 0, bravo: 0 }, busy = new Map<string, number>(), firing = new Map<string, number>();
  let serial = 0, slots: Slot[] = [];
  /** A sort this side has none of out, and not the one just carried off when there is a choice. */
  function draw(slot: Slot, was?: StockKind): StockItem {
    const out = slots.filter(s => s.side === slot.side && s !== slot && s.item).map(s => s.item!.kind);
    const fresh = STOCK_KINDS.filter(kind => !out.includes(kind)), choice = fresh.filter(kind => kind !== was), from = choice.length ? choice : fresh;
    return { id: `stock-${++serial}`, kind: from[Math.floor(random() * from.length) % from.length], side: slot.side, at: 'stores', ...stockShelf(rooms, slot.side, slot.index, rules.slots) };
  }
  const gone = new Map<Slot, StockKind>();
  function stock() {
    slots = ARENA_TEAMS.flatMap(side => Array.from({ length: rules.slots }, (_, index): Slot => ({ side, index, since: 0, restockAt: 0 })));
    // Both sides begin with the same list, so neither has the easier errand.
    for (let index = 0; index < rules.slots; index++) {
      const [a, b] = ARENA_TEAMS.map(side => slots.find(s => s.side === side && s.index === index)!);
      a.item = draw(a); b.item = { ...draw(b), kind: a.item.kind };
    }
  }
  stock();
  const held = (id: string) => slots.find(s => s.item?.at === 'carried' && s.item.by === id);
  function shelve(slot: Slot) { const { by: _by, ...item } = slot.item!; slot.item = { ...item, at: 'stores', ...stockShelf(rooms, slot.side, slot.index, rules.slots) }; }
  function putDown(slot: Slot, at: StockPoint, now: number): StockEvent {
    const { by, ...item } = slot.item!;
    slot.item = { ...item, at: 'down', x: at.x, y: at.y, z: at.z }; slot.since = now;
    if (by) busy.set(by, now + STOCK_RULES.busy);
    return { type: 'down', kind: item.kind, side: slot.side, by };
  }
  return {
    scores: () => ({ ...scores }),
    carrying: (id: string) => held(id)?.item?.kind,
    items: () => slots.flatMap(s => s.item ? [s.item] : []),
    /** Both hands on a gun: nothing heavy is picked up for a moment. */
    fired(id: string, now: number) { firing.set(id, now + STOCK_RULES.busy); },
    /** Puts down whatever they hold, on the ground they stand on. */
    drop(id: string, at: StockPoint, now: number): StockEvent | undefined { const slot = held(id); return slot && putDown(slot, at, now); },
    step(now: number, actors: readonly StockActor[], ground: (actor: StockActor) => number): StockEvent[] {
      const events: StockEvent[] = [];
      for (const slot of slots) {
        const { item } = slot;
        if (!item) { if (now >= slot.restockAt) slot.item = draw(slot, gone.get(slot)); continue; }
        if (item.at === 'carried') {
          const carrier = actors.find(a => a.id === item.by);
          if (!carrier || !onFoot(carrier) || carrier.team === slot.side) { events.push(putDown(slot, carrier ? { x: carrier.x, y: ground(carrier), z: carrier.z } : item, now)); continue; }
          Object.assign(item, { x: carrier.x, y: carrier.y - FEET, z: carrier.z });
          if (near(carrier, rooms[carrier.team!], STOCK_RULES.home)) {
            scores[carrier.team!] = Math.min(rules.scoreLimit, scores[carrier.team!] + STOCK_ITEMS[item.kind].points);
            events.push({ type: 'home', kind: item.kind, side: slot.side, by: carrier.id });
            gone.set(slot, item.kind); slot.item = undefined; slot.restockAt = now + STOCK_RULES.restock;
          }
          continue;
        }
        const reach = actors.filter(a => a.team && onFoot(a) && near(a, item, STOCK_RULES.reach)).sort((a, b) => Math.hypot(a.x - item.x, a.z - item.z) - Math.hypot(b.x - item.x, b.z - item.z) || a.id.localeCompare(b.id));
        if (item.at === 'down') {
          const owner = reach.find(a => a.team === slot.side);
          if (owner || now - slot.since >= STOCK_RULES.lies) { shelve(slot); events.push({ type: 'back', kind: item.kind, side: slot.side, by: owner?.id }); continue; }
        }
        const thief = reach.find(a => a.team !== slot.side && !held(a.id) && now >= (busy.get(a.id) ?? -Infinity) && (!isHeavy(item.kind) || now >= (firing.get(a.id) ?? -Infinity)));
        if (thief) { slot.item = { ...item, at: 'carried', by: thief.id }; events.push({ type: 'taken', kind: item.kind, side: slot.side, by: thief.id }); }
      }
      return events;
    },
    snapshot: (): StockSnapshot => ({ area, scores: { ...scores }, items: slots.flatMap(s => s.item ? [{ ...s.item }] : []) }),
    reset() { scores.alpha = scores.bravo = 0; busy.clear(); firing.clear(); gone.clear(); stock(); },
  };
}
export type StockTake = ReturnType<typeof createStockTake>;

export function validStockSnapshot(value: unknown, actors: readonly StockActor[], rules: { area: string; slots: number; scoreLimit: number }): value is StockSnapshot {
  if (!value || typeof value !== 'object') return false;
  const s = value as StockSnapshot;
  if (s.area !== rules.area || !s.scores || !ARENA_TEAMS.every(team => Number.isInteger(s.scores[team]) && s.scores[team] >= 0 && s.scores[team] <= rules.scoreLimit)) return false;
  if (!Array.isArray(s.items) || new Set(s.items.map(i => i?.id)).size !== s.items.length) return false;
  if (!s.items.every(i => i && typeof i.id === 'string' && i.id.length <= 24 && isStockKind(i.kind) && ARENA_TEAMS.includes(i.side) && [i.x, i.y, i.z].every(Number.isFinite) && ['stores', 'carried', 'down'].includes(i.at)
    && (i.at === 'carried' ? actors.some(a => a.id === i.by && a.team === other(i.side)) : i.by === undefined))) return false;
  const carriers = s.items.flatMap(i => i.by ? [i.by] : []);
  return new Set(carriers).size === carriers.length && ARENA_TEAMS.every(team => s.items.filter(i => i.side === team).length <= rules.slots);
}

/** The bots' own habits in it. */
export const BOT_STOCK = {
  /** Seconds between looks at who should be doing what. */
  think: .4,
  /** Metres from the stores that whoever stays by them stands, and seconds before moving to another corner. */
  post: 5, stands: 14,
  /** On the last stretch to an item it runs for it, whoever is shooting, unless there is somebody right on top of it. */
  dash: 40, tooNear: 7,
  /** An enemy this near is worth putting a heavy load down for, and so is having been hit this lately. */
  putsDown: 16, stung: 1.5,
} as const;
/** Who a side sends where. Heavier work first: bring home what is carried, get back what is being carried off, then go for more. */
export type StockDuty = 'carry' | 'escort' | 'chase' | 'recover' | 'fetch' | 'guard';
export interface StockErrand { duty: StockDuty; to: StockPoint; item?: string }
/** Of a side's bots, how many stay by the stores: one of four, two of eight. */
export const stockGuards = (bots: number) => Math.max(bots >= 3 ? 1 : 0, Math.floor(bots / 4));
/**
 * Each bot's errand, for one side, the same whoever asks. `was` is what each was about, so that nobody turns round for
 * a gain of a few paces.
 */
export function stockErrands(side: ArenaTeam, bots: readonly StockActor[], items: readonly StockItem[], rooms: StockRooms, actors: readonly StockActor[], was: ReadonlyMap<string, StockErrand> = new Map()): Map<string, StockErrand> {
  const errands = new Map<string, StockErrand>(), free = new Set(bots.filter(b => b.alive).map(b => b.id)), byId = new Map(bots.map(b => [b.id, b]));
  const home = rooms[side], theirs = rooms[other(side)];
  const give = (id: string, errand: StockErrand) => { errands.set(id, errand); free.delete(id); };
  const closest = (to: StockPoint, duty: StockDuty, item: string | undefined, count: number) => [...free].map(id => { const b = byId.get(id)!, w = was.get(id); return { id, d: Math.hypot(b.x - to.x, b.z - to.z) - (w?.duty === duty && w.item === item ? 8 : 0) }; })
    .sort((a, b) => a.d - b.d || a.id.localeCompare(b.id)).slice(0, count);
  const spare = () => Math.max(0, free.size);
  for (const item of items) if (item.at === 'carried' && free.has(item.by!)) give(item.by!, { duty: 'carry', to: home, item: item.id });
  // Ours, on its way out: head it off on the way to their stores if we are nearer those, or else go after it.
  for (const item of items) if (item.side === side && item.at === 'carried') {
    const chasers = Math.min(2, Math.ceil(spare() / 2)), left = Math.hypot(theirs.x - item.x, theirs.z - item.z) || 1, ahead = Math.min(.5, 12 / left);
    const to = { x: item.x + (theirs.x - item.x) * ahead, y: item.y, z: item.z + (theirs.z - item.z) * ahead };
    for (const { id } of closest(item, 'chase', item.id, chasers)) { const b = byId.get(id)!; give(id, { duty: 'chase', to: Math.hypot(b.x - item.x, b.z - item.z) < 14 ? { x: item.x, y: item.y, z: item.z } : to, item: item.id }); }
  }
  for (const item of items) if (item.side === side && item.at === 'down') for (const { id } of closest(item, 'recover', item.id, 1)) give(id, { duty: 'recover', to: { x: item.x, y: item.y, z: item.z }, item: item.id });
  const guards = Math.min(spare(), Math.max(0, stockGuards(bots.length) - [...errands.values()].filter(e => e.duty === 'chase' || e.duty === 'recover').length));
  for (const { id } of closest(home, 'guard', undefined, guards)) give(id, { duty: 'guard', to: home });
  // Theirs, for the taking: the nearest one lying about first, then those still in their stores, one of us to each.
  const prizes = items.filter(i => i.side !== side && i.at !== 'carried').sort((a, b) => (a.at === 'down' ? 0 : 1) - (b.at === 'down' ? 0 : 1) || a.id.localeCompare(b.id));
  for (const item of prizes) for (const { id } of closest(item, 'fetch', item.id, 1)) give(id, { duty: 'fetch', to: { x: item.x, y: item.y, z: item.z }, item: item.id });
  // Whoever is left goes along with somebody carrying, or with somebody fetching.
  const loads = items.filter(i => i.side !== side && i.at === 'carried');
  for (const id of [...free].sort()) {
    const b = byId.get(id)!, load = [...loads].sort((x, y) => Math.hypot(b.x - x.x, b.z - x.z) - Math.hypot(b.x - y.x, b.z - y.z))[0];
    const with_ = load && actors.find(a => a.id === load.by);
    give(id, with_ ? { duty: 'escort', to: { x: with_.x, y: with_.y - FEET, z: with_.z }, item: load.id } : { duty: 'fetch', to: prizes[0] ? { x: prizes[0].x, y: prizes[0].y, z: prizes[0].z } : theirs, item: prizes[0]?.id });
  }
  return errands;
}
