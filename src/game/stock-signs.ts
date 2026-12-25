import { TEAM_NAMES, type ArenaTeam } from './arena-match';
import { isHeavy, STOCK_ITEMS, type StockRooms, type StockKind, type StockSnapshot } from './stock-take';

/** What Stock take puts on the player's screen: where to go, and what has become of everything. */
export interface StockSign { id: string; name: string; note: string; tone: 'ours' | 'theirs' | 'lost'; x: number; y: number; z: number }
interface Self { id: string; team?: ArenaTeam }
const other = (team: ArenaTeam): ArenaTeam => team === 'alpha' ? 'bravo' : 'alpha';
const title = (text: string) => text[0].toUpperCase() + text.slice(1);

/** The signs standing in the world, each at its own place. */
export function stockSigns(state: StockSnapshot, rooms: StockRooms, self: Self, nameOf: (id: string) => string | undefined): StockSign[] {
  const { team } = self; if (!team) return [];
  const signs: StockSign[] = [], theirs = other(team), carrying = state.items.some(i => i.by === self.id);
  if (carrying) signs.push({ id: 'stock-home', name: 'Our stores', note: 'BRING IT HERE', tone: 'ours', ...rooms[team] });
  else {
    const left = state.items.filter(i => i.side === theirs && i.at === 'stores').length;
    if (left) signs.push({ id: 'stock-theirs', name: `${TEAM_NAMES[theirs]}'s stores`, note: left === 1 ? '1 ITEM' : `${left} ITEMS`, tone: 'theirs', ...rooms[theirs] });
  }
  for (const item of state.items) {
    const { id, x, y, z } = item, name = title(STOCK_ITEMS[item.kind].name);
    if (item.side === team && item.at === 'carried') signs.push({ id, name: `Our ${STOCK_ITEMS[item.kind].name}`, note: `${nameOf(item.by!) ?? TEAM_NAMES[theirs]} HAS IT`.toUpperCase(), tone: 'lost', x, y, z });
    else if (item.side === team && item.at === 'down') signs.push({ id, name: `Our ${STOCK_ITEMS[item.kind].name}`, note: 'TOUCH IT TO SEND IT BACK', tone: 'lost', x, y, z });
    else if (item.side === theirs && item.at === 'down' && !carrying) signs.push({ id, name, note: 'PICK IT UP', tone: 'theirs', x, y, z });
  }
  return signs;
}

/** The line at the top of the screen: what this player should be doing now. */
export function stockTask(state: StockSnapshot, self: Self): { title: string; detail: string } {
  const held = state.items.find(i => i.by === self.id);
  if (held) return isHeavy(held.kind) ? { title: `Carrying the ${STOCK_ITEMS[held.kind].name}`, detail: 'Walk it home. Firing puts it down.' } : { title: `The ${STOCK_ITEMS[held.kind].name} is on your back`, detail: 'Take it home. You can still run and shoot.' };
  const lost = state.items.filter(i => i.side === self.team && i.at !== 'stores');
  if (lost.length) return { title: lost.length === 1 ? `Our ${STOCK_ITEMS[lost[0].kind].name} is missing` : `${lost.length} of our items are missing`, detail: 'Stop whoever has it, then touch it to send it back.' };
  return { title: `Take what ${TEAM_NAMES[self.team ? other(self.team) : 'bravo']} signed for`, detail: 'Bring it home to your own stores.' };
}
export interface StockLine { id: string; name: string; state: 'in' | 'taken' | 'down'; points: number }
/** One side's list, as it stands. */
/** For the list, where there is little room. */
const shortName = (kind: StockKind) => kind === 'durians' ? 'durians' : STOCK_ITEMS[kind].name;
export const stockList = (state: StockSnapshot, side: ArenaTeam): StockLine[] => state.items.filter(i => i.side === side)
  .map(i => ({ id: i.id, name: title(shortName(i.kind)), state: i.at === 'stores' ? 'in' as const : i.at === 'carried' ? 'taken' as const : 'down' as const, points: STOCK_ITEMS[i.kind].points }));

/** Signs that would sit on one another, or on the panel at the top, moved down until each can be read. Those first in the list keep their place. In percent of the screen, as they come. */
/** How far over a thing its sign stands, in metres. */
export const STOCK_SIGN_ABOVE = 2.3;
export function spreadSigns<T extends { x: number; y: number }>(signs: readonly T[], width: number, height: number): T[] {
  const wide = 124, tall = 42, small = height <= 560, panel = small ? { half: 100, bottom: 104 } : { half: 135, bottom: 200 }, placed: { x: number; y: number }[] = [];
  return signs.map(sign => {
    const x = sign.x / 100 * width; let y = sign.y / 100 * height;
    if (Math.abs(x - width / 2) < panel.half + wide / 2) y = Math.max(y, panel.bottom + tall / 2);
    for (const other of [...placed].sort((a, b) => a.y - b.y)) if (Math.abs(other.x - x) < wide && Math.abs(other.y - y) < tall) y = other.y + tall;
    placed.push({ x, y }); return { ...sign, y: y / height * 100 };
  });
}
