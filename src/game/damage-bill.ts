/**
 * What a match broke, priced like a contractor's invoice, for the end screen. Each screen adds up what it saw: the
 * furniture that falls over and the marks rounds leave are drawn locally, so two players' totals can differ by a hole or two.
 * The live props and the map's own events come from the host. Only for show: nobody pays it.
 */
import type { StreetPropKind } from './street-props';
import type { LivePropKind } from './live-props';
import type { SurfaceKind } from './fps-surfaces';

/** One thing, several of it, and what each costs to put right, in dollars. */
type Price = readonly [one: string, many: string, each: number];

/** Things that fall over or break. The rest of the catalogue is bolted down and only gets scratched. */
const KNOCKED: Partial<Record<StreetPropKind, Price>> = {
  stool: ['stool', 'stools', 12], crate: ['crate of vegetables', 'crates of vegetables', 45], cone: ['traffic cone', 'traffic cones', 18],
  trolley: ['trolley', 'trolleys', 95], drum: ['workshop drum', 'workshop drums', 60], 'wheelie-bin': ['wheelie bin', 'wheelie bins', 110],
  'flower-pot': ['flower pot', 'flower pots', 25], 'snake-pot': ['snake plant', 'snake plants', 35], 'money-pot': ['money plant', 'money plants', 28],
  'money-pole': ['money plant', 'money plants', 28], 'bird-nest-pot': ['bird’s-nest fern', 'bird’s-nest ferns', 40],
};
/** Bolted down: billed once each, however many rounds it took. */
const SHOT_UP: Partial<Record<StreetPropKind, Price>> = {
  'cafe-table': ['kopitiam table, shot up', 'kopitiam tables, shot up', 160], 'hawker-table': ['hawker table, shot up', 'hawker tables, shot up', 480],
  'chess-table': ['chess table, shot up', 'chess tables, shot up', 650], 'picnic-table': ['picnic table, shot up', 'picnic tables, shot up', 390],
  bench: ['bench, shot up', 'benches, shot up', 320], parasol: ['parasol, holed', 'parasols, holed', 140], vending: ['drinks machine, shot up', 'drinks machines, shot up', 4200],
  letterboxes: ['bank of letterboxes, holed', 'banks of letterboxes, holed', 780], 'notice-board': ['noticeboard, holed', 'noticeboards, holed', 260],
  'tray-return': ['tray-return rack, dented', 'tray-return racks, dented', 540], 'recycling-station': ['recycling bin, holed', 'recycling bins, holed', 210],
  'bike-rack': ['bicycle rack, dented', 'bicycle racks, dented', 180], 'park-bin': ['park bin, holed', 'park bins, holed', 190], cabinet: ['utility cabinet, holed', 'utility cabinets, holed', 1900],
  planter: ['planter, chipped', 'planters, chipped', 230], 'snake-trough': ['planter, chipped', 'planters, chipped', 230], bollard: ['bollard, dented', 'bollards, dented', 85],
  'pallet-stack': ['stack of pallets', 'stacks of pallets', 75], 'sack-stack': ['stack of sacks', 'stacks of sacks', 120],
};
const LIVE: Record<LivePropKind, Price> = {
  gas: ['gas cylinder', 'gas cylinders', 90], drum: ['water drum', 'water drums', 55], extinguisher: ['fire extinguisher', 'fire extinguishers', 65],
  rice: ['stack of rice sacks', 'stacks of rice sacks', 140], flour: ['stack of flour sacks', 'stacks of flour sacks', 48], cement: ['stack of cement bags', 'stacks of cement bags', 36],
  turmeric: ['sack of turmeric', 'sacks of turmeric', 210], chilli: ['sack of chilli powder', 'sacks of chilli powder', 190],
  hydrant: ['fire hydrant', 'fire hydrants', 3600], car: ['car window', 'car windows', 420], vending: ['drinks machine', 'drinks machines', 4200],
  durian: ['stall of durians', 'stalls of durians', 1450],
  shutter: ['roller shutter', 'roller shutters', 1900],
};
const MARKS: Partial<Record<SurfaceKind, Price>> = {
  concrete: ['hole in a wall', 'holes in walls', 4], metal: ['dent in metalwork', 'dents in metalwork', 9], wood: ['hole in woodwork', 'holes in woodwork', 6],
  glass: ['pane of glass', 'panes of glass', 180],
};
/** By archetype (levolution.ts). Shutters only close, so a lockdown costs nothing. */
const EVENTS: Readonly<Record<string, number>> = { 'gantry-collapse': 640_000, 'stack-topple': 88_000, substation: 85_000, 'flash-flood': 38_000, cannonball: 1_400_000, 'give-way': 3_800 };

/** Rounds landing this close together went through one pane. */
export const PANE = 1.5;
/** Panes remembered as places; past this only the count grows. */
const MAX_PANES = 400;
/** Lines on the bill; whatever is cheaper than these is added up in one. */
export const BILL_LINES = 6;

export interface DamageItem { id: string; count: number }
export interface BillLine { id: string; count: number; name: string; cost: number }
export interface DamageBill { lines: BillLine[]; total: number }
type Point = { x: number; y: number; z: number };

export function createDamageCount() {
  const counts = new Map<string, number>(), once = new Set<string>(); let panes: Point[] = [];
  const add = (id: string) => { counts.set(id, (counts.get(id) ?? 0) + 1); };
  return {
    /** A loose prop went over or broke. */
    knocked(kind: StreetPropKind) { if (KNOCKED[kind]) add(`knocked:${kind}`); },
    /** A round met a bolted-down one, `which` of them. */
    fixture(kind: StreetPropKind, which: number) { if (!SHOT_UP[kind] || once.has(`f${which}`)) return; once.add(`f${which}`); add(`shot:${kind}`); },
    /** One of the host's props was spent at this moment; it may come back and be spent again. */
    live(kind: LivePropKind, which: number, at: number) { const key = `l${which}/${at}`; if (once.has(key)) return; once.add(key); add(`live:${kind}`); },
    mark(surface: SurfaceKind, at: Point) {
      if (!MARKS[surface]) return;
      if (surface === 'glass') {
        if (panes.some(p => Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) < PANE)) return;
        if (panes.length < MAX_PANES) panes.push({ x: at.x, y: at.y, z: at.z });
      }
      add(`mark:${surface}`);
    },
    /** One of the map's own events has happened. */
    event(id: string, archetype: string, name: string) { if (!EVENTS[archetype] || once.has(`e${id}`)) return; once.add(`e${id}`); add(`event:${archetype}:${name}`); },
    items: (): DamageItem[] => [...counts].map(([id, count]) => ({ id, count })),
    reset() { counts.clear(); once.clear(); panes = []; },
  };
}

function priced({ id, count }: DamageItem): BillLine | undefined {
  const [group, kind, name] = id.split(':');
  if (group === 'event') return EVENTS[kind] ? { id, count, name: name.toLowerCase().replace('skypark', 'SkyPark'), cost: EVENTS[kind] * count } : undefined;
  const price = (group === 'knocked' ? KNOCKED : group === 'shot' ? SHOT_UP : group === 'live' ? LIVE : MARKS)[kind as never] as Price | undefined;
  return price && { id, count, name: price[count === 1 ? 0 : 1], cost: price[2] * count };
}
/** Dearest first, with the small stuff in one line at the end. Undefined when nothing was broken. */
export function damageBill(items: readonly DamageItem[]): DamageBill | undefined {
  const named = new Map<string, BillLine>();
  // Two kinds can share a name: both ways of growing a money plant are one line.
  for (const item of items) { const line = priced(item); if (!line) continue; const same = [...named.values()].find(l => l.name === line.name); if (same) { same.count += line.count; same.cost += line.cost; } else named.set(line.id, line); }
  const all = [...named.values()].sort((a, b) => b.cost - a.cost || a.name.localeCompare(b.name)); if (!all.length) return undefined;
  const lines = all.length > BILL_LINES ? all.slice(0, BILL_LINES - 1) : all, rest = all.slice(lines.length);
  if (rest.length) lines.push({ id: 'rest', count: 0, name: 'everything else', cost: rest.reduce((sum, l) => sum + l.cost, 0) });
  return { lines, total: all.reduce((sum, l) => sum + l.cost, 0) };
}
export const dollars = (n: number) => `$${Math.round(n).toLocaleString('en-SG')}`;
