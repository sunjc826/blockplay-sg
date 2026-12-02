// The drop-down console over a live range round: ` opens it without pausing, typing
// stays out of the game, cheats sit behind `cheats 1`, and closing takes the mouse back.
// Run a local Vite server and an isolated Chrome with --remote-debugging-port=9224.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const origin = process.env.CONSOLE_APP_ORIGIN || process.env.FPS_APP_ORIGIN || 'http://127.0.0.1:5175';
const chrome = process.env.CONSOLE_CHROME_ORIGIN || process.env.FPS_CHROME_ORIGIN || 'http://127.0.0.1:9224';
const output = new URL('../.cache/console-smoke/', import.meta.url); await fs.mkdir(output, { recursive: true });
const tab = await (await fetch(`${chrome}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let id = 0; const pending = new Map(), errors = [];
// Software renderers draw a few frames a second, and block for longer than that while a district builds.
const pace = Math.max(1, Number(process.env.CONSOLE_SMOKE_PACE) || 1);
ws.onmessage = event => {
  const m = JSON.parse(event.data);
  if (m.id) { const p = pending.get(m.id); if (p) { pending.delete(m.id); clearTimeout(p.timer); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
};
function send(method, params = {}) { return new Promise((resolve, reject) => { const n = ++id; const timer = setTimeout(() => { pending.delete(n); reject(new Error(`CDP timeout: ${method}`)); }, 30000 * pace); pending.set(n, { resolve, reject, timer }); ws.send(JSON.stringify({ id: n, method, params })); }); }
async function evaluate(expression) { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; }
let step = 'start';
const delay = ms => new Promise(resolve => setTimeout(resolve, ms * pace));
async function wait(expression, timeout = 25000 * pace) { const start = Date.now(); while (Date.now() - start < timeout) { if (await evaluate(expression)) return; await delay(150); } throw new Error(`Timed out waiting for ${expression}`); }
async function screenshot(name) { const shot = await send('Page.captureScreenshot', { format: 'png' }); await fs.writeFile(new URL(name + '.png', output), Buffer.from(shot.data, 'base64')); }
async function click(expression) {
  const p = await evaluate(`(()=>{const r=(${expression}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...p, button: 'left', clickCount: 1 }); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...p, button: 'left', clickCount: 1 });
}
const VK = { Backquote: 192, Enter: 13, Escape: 27, Tab: 9, ArrowUp: 38, KeyW: 87 };
async function key(key, code, held = 0) {
  const event = { key, code, windowsVirtualKeyCode: VK[code], ...(key === 'Enter' ? { text: '\r' } : key.length === 1 ? { text: key } : {}) };
  await send('Input.dispatchKeyEvent', { type: 'keyDown', ...event }); if (held) await delay(held); await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event });
}
const phase = value => `document.querySelector('.fps-game')?.dataset.phase===${JSON.stringify(value)}`;
const where = `(()=>{const g=document.querySelector('.fps-game').dataset;return {x:Number(g.playerX),z:Number(g.playerZ)}})()`;
const isOpen = `!!document.querySelector('.game-console-layer')`;
const log = `document.querySelector('.game-console-log')?.innerText ?? ''`;
const entry = `document.querySelector('.game-console input')?.value`;
/** Types a line into the open console and runs it; returns what it printed. */
async function run(line) {
  const before = (await evaluate(log)).length;
  await send('Input.insertText', { text: line }); await key('Enter', 'Enter');
  // More than the echoed line (the prompt, a space, the line) means the command has answered.
  const prompt = await evaluate(`document.querySelector('.game-console-entry span').textContent.length`);
  await wait(`(${log}).length > ${before + line.length + prompt + 2} && document.querySelector('.game-console-log').getAttribute('aria-busy') !== 'true'`);
  return (await evaluate(log)).slice(before);
}
try {
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send('Page.bringToFront');
  await send('Page.navigate', { url: `${origin}/debug?tool=fps&district=marina-bay` });
  await wait(phase('ready'), 240000 * pace);

  step = 'ready card';
  // Before a round: the console opens over the start card and leaves the phase alone.
  await key('`', 'Backquote');
  await wait(isOpen);
  assert.equal(await evaluate(`document.activeElement === document.querySelector('.game-console input')`), true, 'The console input takes the keyboard');
  assert.match(await run('status'), /training · ready/, 'status reports the range before a round');
  await key('Escape', 'Escape');
  await wait(`!${isOpen}`);
  assert.equal(await evaluate(phase('ready')), true, 'Closing the console does not start a round by itself');

  step = 'start round';
  await click(`document.querySelector('.fps-start-card .primary-button')`);
  await wait(phase('playing'));
  await delay(600);
  const start = await evaluate(where);

  step = 'open in play';
  // In a round: ` releases the mouse with no pause menu, and nothing typed reaches the game.
  await key('`', 'Backquote');
  await wait(isOpen); await delay(400);
  assert.equal(await evaluate(phase('playing')), true, 'The round carries on under the console');
  assert.equal(await evaluate(`document.pointerLockElement`), null, 'The console releases the mouse');
  assert.equal(await evaluate(entry), '', 'The backtick that opened the console is not typed into it');
  await key('w', 'KeyW', 500);
  assert.equal(await evaluate(entry), 'w', 'Letters go to the console');
  await send('Input.insertText', { text: 'ea' });
  await key('Tab', 'Tab');
  assert.equal(await evaluate(entry), 'weather ', 'Tab completes a command');
  const weather = await run('haze; weather auto');
  assert.match(weather, /weather set to "haze"/); assert.match(weather, /weather set to "auto"/);
  assert.match(await run('pos'), /x -?\d+\.\d\d  z -?\d+\.\d\d .* bearing \d+°/, 'pos prints the position');

  step = 'cheats';
  // Cheats: refused until switched on, then applied to the running game.
  assert.match(await run('god'), /god is a cheat/, 'god is refused while cheats are off');
  assert.equal(await evaluate(`document.querySelector('.fps-game').dataset.health`), '100.0');
  assert.match(await run('cheats 1; god'), /God mode on/);
  assert.match(await run('status'), /health 1000\/1000[\s\S]*pays no credits or XP/, 'god raises health and the game stops paying');
  await screenshot('console');
  assert.match(await run('showfps fps'), /showfps set to "fps"/);

  step = 'close and resume';
  // ` again puts it away and play carries on where it stopped.
  await key('`', 'Backquote');
  await wait(`!${isOpen}`); await wait(phase('playing'));
  await wait(`document.pointerLockElement === document.querySelector('.fps-game canvas')`);
  await wait(`!!document.querySelector('.perf-overlay')`);
  assert.equal(await evaluate(`document.querySelector('.fps-game').dataset.health`), '1000.0', 'God mode holds in play');
  const after = await evaluate(where);
  assert.ok(Math.hypot(after.x - start.x, after.z - start.z) < .05, 'Typing w in the console did not walk the player');
  await screenshot('resumed');

  step = 'escape';
  // Esc closes too; ↑ recalls; cheats 0 puts health back.
  await key('`', 'Backquote');
  await wait(isOpen); await delay(400);
  assert.equal(await evaluate(phase('playing')), true, 'The round carries on under the console again');
  await key('ArrowUp', 'ArrowUp');
  assert.equal(await evaluate(entry), 'showfps fps', '↑ recalls the last line');
  await key('Enter', 'Enter');

  step = 'files';
  // The game as files: read state, write health, and move the player by writing a position.
  assert.match(await run('ls /'), /bin\/\s+cfg\/\s+dev\/\s+game\/\s+home\/\s+maps\/\s+modes\/\s+proc\/\s+var\//, 'ls lists the root');
  assert.match(await run('cat /game/player/health /game/mode'), /1000\ntraining/, 'cat reads the running game');
  assert.match(await run('echo 250 > /game/player/health; cat /game/player/health'), /\n250\s*$/, 'Writing health sets it');
  assert.match(await run('echo 1000 > /game/player/health; cat /game/player/health'), /\n1000\s*$/);
  let moved = null;
  for (const [dx, dz] of [[3, 0], [0, 3], [-3, 0], [0, -3]]) {
    const to = { x: after.x + dx, z: after.z + dz };
    const said = await run(`echo ${to.x.toFixed(2)} ${to.z.toFixed(2)} > /game/player/position; cat /game/player/position`);
    if (!/Invalid argument/.test(said)) { assert.match(said, new RegExp(`\\n${to.x.toFixed(2)} ${to.z.toFixed(2)}\\s*$`), 'The position file reads back what was written'); moved = to; break; }
  }
  assert.ok(moved, 'Somewhere within 3 m of the firing point can be stood on');
  assert.match(await run('cd /game/player; pwd'), /\/game\/player\s*$/);
  assert.equal(await evaluate(`document.querySelector('.game-console-entry span').textContent`), '/game/player ]', 'The prompt shows the directory');
  await screenshot('files');
  // Pipes and patterns, then a watch that has to outlive the console.
  assert.match(await run('ls / | wc -l'), /\n9\s*$/, 'A pipe counts the root');
  assert.match(await run('echo /game/player/he* | cat'), /\n\/game\/player\/health\s*$/, 'A pattern is filled in');
  assert.match(await run('watch cat /game/player/position'), /Watching "cat \/game\/player\/position"/);
  await wait(`/\\d/.test(document.querySelector('.game-console-watch')?.textContent ?? '')`);
  assert.match(await run('showfps off; cheats 0'), /health back to normal\. This game still pays nothing/);
  await key('Escape', 'Escape');
  await wait(`!${isOpen}`);
  await wait(`document.querySelector('.fps-game').dataset.health === '100.0'`);
  await delay(800);
  const resumed = await evaluate(phase('playing'));
  const pinned = await evaluate(`document.querySelector('.game-console-watch')?.textContent ?? ''`);
  const at = /position(-?\d+\.\d\d) (-?\d+\.\d\d)$/.exec(pinned);
  assert.ok(at, `The watch panel stays up with the console away (${pinned})`);
  assert.ok(Math.hypot(Number(at[1]) - moved.x, Number(at[2]) - moved.z) < .5, 'The watch panel shows where the player is');
  await screenshot('watch');
  if (resumed) { const landed = await evaluate(where); assert.ok(Math.hypot(landed.x - moved.x, landed.z - moved.z) < .5, `The player stays where the position file put them (${JSON.stringify(landed)} vs ${JSON.stringify(moved)})`); }

  assert.deepEqual(errors, [], `No page errors (${errors.join('; ')})`);
  console.log(`Console smoke passed. After Esc the round ${resumed ? 'resumed' : 'stayed paused (the browser kept the mouse)'}.`);
} catch (error) {
  await screenshot('failure').catch(() => {});
  error.message = `[${step}] ${error.message}`; throw error;
} finally {
  await send('Page.close').catch(() => {}); ws.close();
}
