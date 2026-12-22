/**
 * The tests for one map (or a few), plus every test that is not about a map at all:
 *
 *   pnpm test:maps sentosa
 *   pnpm test:maps sentosa harbourfront -- src/game/world-zones.test.ts
 *
 * The slow part of the suite plays bot matches on every arena in the game. A test that runs once per map or arena has
 * the map's or arena's id or name in its title, so this leaves out the tests whose titles name only other maps. A test
 * that loops over every map inside itself still covers them all. Name the maps a gateway leads to as well when the
 * gateway has changed. This is not the full suite: a change to shared code can break a map that was left out.
 * docs/CLOUDFLARE.md, "Skipping the tests", says when a push may rest on it.
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { REGION_IDS, REGION_NAMES } from '../src/game/region-ids.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const split = args.indexOf('--');
const maps = split < 0 ? args : args.slice(0, split);
const rest = split < 0 ? [] : args.slice(split + 1);
const unknown = maps.filter(id => !REGION_IDS.includes(id));
if (!maps.length || unknown.length) {
  console.error(unknown.length ? `Not a map: ${unknown.join(', ')}` : 'Name at least one map.');
  console.error(`Maps: ${REGION_IDS.join(' ')}`);
  process.exit(2);
}

const arenas = Object.entries(JSON.parse(readFileSync(`${root}src/game/arena-catalog.json`, 'utf8')));
const titles = ids => ids.flatMap(id => [id, REGION_NAMES[id],
  ...arenas.filter(([, arena]) => arena.region === id).flatMap(([arena, { name }]) => [arena, name])]);
const names = ids => `(?<!\\w)(?:${titles(ids).map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?!\\w)`;
const others = REGION_IDS.filter(id => !maps.includes(id));
const pattern = others.length ? `^(?!(?=.*${names(others)})(?!.*${names(maps)}))` : '';

console.log(`Tests for ${maps.map(id => REGION_NAMES[id]).join(', ')}, and those not about a map. Not the full suite.`);
spawn(process.execPath, [`${root}node_modules/vitest/vitest.mjs`, 'run', '--testTimeout=60000', '--exclude', '.claude/**',
  ...(pattern ? ['-t', pattern] : []), ...rest], { cwd: root, stdio: 'inherit' })
  .on('exit', (code, signal) => process.exit(signal ? 1 : code ?? 1));
