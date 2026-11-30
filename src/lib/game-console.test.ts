import { beforeEach, describe, expect, it, vi } from 'vitest';
import { completeConsole, executeConsole, getCheats, getConsoleHistory, getConsoleState, onConsoleToggle, parseConsoleLine, registerCommand, resetConsole, setCheats, setConsoleOpen, toggleConsole } from './game-console';

const store = () => { const data = new Map<string, string>(); return { getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } }; };
const output = () => getConsoleState().lines.map(line => line.text);

beforeEach(() => {
  vi.stubGlobal('localStorage', store()); vi.stubGlobal('sessionStorage', store());
  resetConsole();
});

describe('parseConsoleLine', () => {
  it('splits commands on semicolons and arguments on spaces', () => {
    expect(parseConsoleLine('  weather squall ;time night;; ')).toEqual([['weather', 'squall'], ['time', 'night']]);
  });
  it('keeps quoted spaces and semicolons, and empty quoted arguments', () => {
    expect(parseConsoleLine('echo "a; b"  "" c')).toEqual([['echo', 'a; b', '', 'c']]);
    expect(parseConsoleLine('echo "unclosed tail')).toEqual([['echo', 'unclosed tail']]);
  });
});

describe('executeConsole', () => {
  it('echoes the line, runs each command and reports unknown ones', async () => {
    const run = vi.fn();
    registerCommand({ name: 'ping', summary: '', group: 'Test', run });
    await executeConsole('PING a b; nope');
    expect(run).toHaveBeenCalledWith(['a', 'b'], expect.anything());
    expect(output()).toEqual(['] PING a b; nope', 'Unknown command "nope". Type help for the list.']);
  });
  it('refuses a cheat until cheats are on', async () => {
    const run = vi.fn();
    registerCommand({ name: 'god', summary: '', group: 'Test', cheat: true, run });
    await executeConsole('god');
    expect(run).not.toHaveBeenCalled();
    expect(output()[1]).toMatch(/cheats 1/);
    setCheats(true); expect(getCheats()).toBe(true);
    await executeConsole('god');
    expect(run).toHaveBeenCalledOnce();
  });
  it('reports a command that throws and carries on', async () => {
    const after = vi.fn();
    registerCommand({ name: 'boom', summary: '', group: 'Test', run: () => { throw new Error('no'); } });
    registerCommand({ name: 'after', summary: '', group: 'Test', run: after });
    await executeConsole('boom; after');
    expect(output()[1]).toBe('boom failed: no');
    expect(after).toHaveBeenCalled();
  });
  it('remembers lines without repeating one, newest last', async () => {
    await executeConsole('one'); await executeConsole('two'); await executeConsole('one'); await executeConsole('   ');
    expect(getConsoleHistory()).toEqual(['two', 'one']);
  });
  it('lets a command close the console', async () => {
    const toggled = vi.fn(); onConsoleToggle(toggled);
    registerCommand({ name: 'bye', summary: '', group: 'Test', run: (_, context) => context.close() });
    toggleConsole(); expect(getConsoleState().open).toBe(true);
    await executeConsole('bye');
    expect(getConsoleState().open).toBe(false);
    expect(toggled.mock.calls).toEqual([[true], [false]]);
    setConsoleOpen(false); expect(toggled).toHaveBeenCalledTimes(2);
  });
});

describe('completeConsole', () => {
  beforeEach(() => {
    registerCommand({ name: 'weather', summary: '', group: 'Test', run() {}, complete: index => index === 0 ? ['sunny', 'showers', 'squall', 'haze'] : [] });
    registerCommand({ name: 'weapons', summary: '', group: 'Test', run() {} });
    registerCommand({ name: 'time', summary: '', group: 'Test', run() {}, complete: () => ['night', 'noon'] });
    registerCommand({ name: 'secret', summary: '', group: 'Test', hidden: true, run() {} });
  });
  it('fills in a single match with a trailing space', () => {
    expect(completeConsole('ti')).toEqual({ value: 'time ', options: [] });
    expect(completeConsole('weather ha')).toEqual({ value: 'weather haze ', options: [] });
  });
  it('extends to the shared prefix and lists several matches', () => {
    expect(completeConsole('w')).toEqual({ value: 'wea', options: ['weapons', 'weather'] });
    expect(completeConsole('weather s')).toEqual({ value: 'weather s', options: ['sunny', 'showers', 'squall'] });
  });
  it('lists every candidate after a space and none for an unknown command', () => {
    expect(completeConsole('time ').options).toEqual(['night', 'noon']);
    expect(completeConsole('nope x')).toEqual({ value: 'nope x', options: [] });
    expect(completeConsole('weather sunny x')).toEqual({ value: 'weather sunny x', options: [] });
  });
  it('completes only the last command of a chain and hides hidden commands', () => {
    expect(completeConsole('time night; weather sq')).toEqual({ value: 'time night; weather squall ', options: [] });
    expect(completeConsole('sec').options).toEqual([]);
    expect(completeConsole('sec').value).toBe('sec');
  });
});
