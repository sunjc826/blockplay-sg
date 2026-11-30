// Controller play and menu navigation, driven through a stand-in pad.
// Run a local Vite server and an isolated Chrome with --remote-debugging-port=9224.
// A browser cannot be handed a real controller from a script, so the page's
// navigator.getGamepads is replaced before load with one the test moves; the
// polling, mapping, engine wiring and rumble calls under it are the real ones.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const origin = process.env.GAMEPAD_APP_ORIGIN || process.env.FPS_APP_ORIGIN || 'http://127.0.0.1:5175';
const chrome = process.env.GAMEPAD_CHROME_ORIGIN || process.env.FPS_CHROME_ORIGIN || 'http://127.0.0.1:9224';
// Software renderers draw a few frames a second; scale every hold to match.
const pace = Math.max(1, Number(process.env.GAMEPAD_SMOKE_PACE) || 1);
const output = new URL('../.cache/gamepad-smoke/', import.meta.url); await fs.mkdir(output, { recursive: true });
const tab = await (await fetch(`${chrome}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let id = 0; const pending = new Map(), errors = [];
ws.onmessage = event => {
  const m = JSON.parse(event.data);
  if (m.id) { const p = pending.get(m.id); if (p) { pending.delete(m.id); clearTimeout(p.timer); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); } }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
};
function send(method, params = {}) { return new Promise((resolve, reject) => { const n = ++id; const timer = setTimeout(() => { pending.delete(n); reject(new Error(`CDP timeout: ${method}`)); }, 30000); pending.set(n, { resolve, reject, timer }); ws.send(JSON.stringify({ id: n, method, params })); }); }
async function evaluate(expression) { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; }
const delay = ms => new Promise(resolve => setTimeout(resolve, ms * pace));
async function wait(expression, timeout = 25000 * pace) { const start = Date.now(); while (Date.now() - start < timeout) { if (await evaluate(expression)) return; await delay(150); } throw new Error(`Timed out waiting for ${expression}`); }
async function screenshot(name) { const shot = await send('Page.captureScreenshot', { format: 'png' }); await fs.writeFile(new URL(name + '.png', output), Buffer.from(shot.data, 'base64')); }

const PAD = { a: 0, b: 1, x: 2, y: 3, lb: 4, rb: 5, lt: 6, rt: 7, back: 8, start: 9, l3: 10, r3: 11, up: 12, down: 13, left: 14, right: 15 };
const standIn = `(() => {
  const pad = window.__pad = { axes: [0, 0, 0, 0], buttons: Array(17).fill(0), rumbles: [] };
  const vibrationActuator = { effects: ['dual-rumble', 'trigger-rumble'], playEffect(type, params) { pad.rumbles.push({ type, ...params }); return Promise.resolve('complete'); }, reset() { pad.resets = (pad.resets || 0) + 1; return Promise.resolve('complete'); } };
  navigator.getGamepads = () => [{ index: 0, id: 'Smoke pad (STANDARD GAMEPAD)', connected: true, mapping: 'standard', timestamp: performance.now(), axes: [...pad.axes], buttons: pad.buttons.map(value => ({ pressed: value > 0, touched: value > 0, value })), vibrationActuator }];
})()`;
const set = (button, value) => evaluate(`void(window.__pad.buttons[${PAD[button]}]=${value})`);
const axes = (...values) => evaluate(`void(window.__pad.axes=${JSON.stringify(values)})`);
// A press has to span a frame to be seen at all, and a software renderer can take seconds over one, so holds are counted in frames as well as time.
const frames = count => evaluate(`new Promise(done=>{let seen=0;const tick=()=>++seen>${count}?done(true):requestAnimationFrame(tick);requestAnimationFrame(tick)})`);
const hold = async (ms, count = 3) => { await Promise.all([delay(ms), frames(count)]); };
async function press(button, ms = 90) { await set(button, 1); await hold(ms, 2); await set(button, 0); await hold(120, 2); }
const phase = value => `document.querySelector('.fps-game')?.dataset.phase===${JSON.stringify(value)}`;
const where = `(()=>{const g=document.querySelector('.fps-game').dataset;return {x:Number(g.playerX),z:Number(g.playerZ),yaw:Number(g.playerYaw),pitch:Number(g.playerPitch)}})()`;
const travelled = (from, to) => Math.hypot(to.x - from.x, to.z - from.z);
const focused = `(()=>{const e=document.activeElement;return e&&e!==document.body?(e.getAttribute('aria-label')||e.textContent||e.tagName).trim().slice(0,60):''})()`;
try {
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: standIn });
  await send('Page.bringToFront');

  // Menus: the D-pad walks ordinary buttons, with a ring a keyboard would not have drawn.
  await send('Page.navigate', { url: `${origin}/` });
  await wait(`document.querySelectorAll('button, a[href]').length > 3`);
  await delay(400);
  assert.equal(await evaluate(`document.documentElement.dataset.input`), undefined, 'An untouched pad is not the active input');
  // The title card covers the menu: the D-pad must not wander behind it, and any face button dismisses it.
  await press('down');
  assert.match(await evaluate(focused), /start/i, 'Focus stays on the title card while it covers the menu');
  await press('start');
  await wait(`!document.querySelector('.game-title')`);
  const visited = new Set();
  for (const button of ['down', 'right', 'down', 'left', 'down']) { await press(button); const label = await evaluate(focused); if (label) visited.add(label); }
  assert.equal(await evaluate(`document.documentElement.dataset.input`), 'gamepad', 'Using the pad makes it the active input');
  assert.ok(visited.size >= 2, `The D-pad moves focus between controls (${[...visited].join(' | ')})`);
  const ring = await evaluate(`getComputedStyle(document.activeElement).outlineStyle`);
  assert.notEqual(ring, 'none', 'The focused control is outlined for the pad');
  await screenshot('menu-focus');

  // The range, entered and played without a mouse.
  await send('Page.navigate', { url: `${origin}/debug?tool=fps&district=marina-bay` });
  await wait(phase('ready'));
  await evaluate(`window.captureRequests=0;const original=HTMLCanvasElement.prototype.requestPointerLock;HTMLCanvasElement.prototype.requestPointerLock=function(...args){window.captureRequests++;return original.apply(this,args)}`);
  await press('start');
  await wait(phase('playing'));
  assert.equal(await evaluate(`document.querySelector('.fps-game').dataset.inputMode`), 'gamepad', 'A round started from the pad is a controller round');
  assert.equal(await evaluate('window.captureRequests'), 0, 'Controller play never requests pointer capture');
  assert.equal(await evaluate(`document.querySelectorAll('.touch-layer').length`), 0, 'No thumb layer over a controller round');

  // Left stick walks; a click of it runs. Distances are per frame, so a slow renderer measures the same thing.
  // The range has a wall a few metres ahead of the spawn: back away from it first, which is also the stick's other direction.
  let from = await evaluate(where);
  await axes(0, 1, 0, 0); await hold(1500, 10);
  let to = await evaluate(where);
  assert.ok(to.z - from.z > .6, `Pulling the left stick back walks backwards (${(to.z - from.z).toFixed(2)})`);
  // The longest single-frame step in a window: there are only a dozen metres before the wall, and a run reaches it within a few slow frames.
  const stride = (count, ms) => evaluate(`new Promise(done=>{const at=()=>{const g=document.querySelector('.fps-game').dataset;return [Number(g.playerX),Number(g.playerZ)]};let seen=0,last=at(),best=0;const began=performance.now();const tick=()=>{const now=at();best=Math.max(best,Math.hypot(now[0]-last[0],now[1]-last[1]));last=now;if(++seen>=${count}&&performance.now()-began>=${ms})done(best);else requestAnimationFrame(tick)};requestAnimationFrame(tick)})`);
  await axes(0, -1, 0, 0); await frames(1);
  const walked = await stride(2, 250);
  assert.ok(walked > .01, `The left stick walks (${walked.toFixed(3)} a frame)`);
  await set('l3', 1);
  const ran = await stride(3, 600);
  await set('l3', 0);
  assert.ok(ran > walked * 1.15, `A stick click runs (${ran.toFixed(3)} a frame against ${walked.toFixed(3)})`);
  await axes(0, 0, 0, 0); await hold(600, 6);
  from = await evaluate(where); await hold(300); to = await evaluate(where);
  assert.ok(travelled(from, to) < .3, 'Letting the stick go stops');

  // Right stick turns and pitches.
  from = await evaluate(where);
  await axes(0, 0, 1, -.6); await hold(500, 5); await axes(0, 0, 0, 0); await hold(150);
  to = await evaluate(where);
  assert.ok(Math.abs(to.yaw - from.yaw) > .15, `The right stick turns (${(to.yaw - from.yaw).toFixed(2)})`);
  assert.ok(to.pitch > from.pitch + .05, `Pushing it up looks up (${(to.pitch - from.pitch).toFixed(2)})`);

  // The right trigger fires and the weapon kicks in the hand, triggers included.
  const ammo = `Number(document.querySelector('.fps-ammo strong')?.firstChild?.textContent ?? NaN)`;
  const before = await evaluate(ammo);
  await evaluate('void(window.__pad.rumbles.length=0)');
  await set('rt', 1); await hold(500, 6); await set('rt', 0); await hold(200);
  const after = await evaluate(ammo), rumbles = await evaluate('window.__pad.rumbles');
  assert.ok(after < before, `The right trigger fires (${before} to ${after})`);
  assert.ok(rumbles.length >= 1, 'Each round is felt');
  assert.equal(rumbles[0].type, 'trigger-rumble', 'A pad with trigger motors gets the kick in the trigger');
  assert.ok(rumbles[0].rightTrigger > 0 && rumbles[0].weakMagnitude > 0 && rumbles[0].duration < 120, `A shot is a short kick (${JSON.stringify(rumbles[0])})`);

  // The left trigger raises the sights for as long as it is held.
  const aiming = `document.querySelector('.fps-crosshair')?.classList.contains('aiming') ?? null`;
  await set('lt', 1); await hold(600, 8);
  const sighted = await evaluate(aiming);
  await set('lt', 0); await hold(500, 8);
  if (sighted !== null) { assert.equal(sighted, true, 'The left trigger aims'); assert.equal(await evaluate(aiming), false, 'Letting it go lowers the sights'); }

  // X taps a reload; the magazine comes back.
  // One frame only: held longer, X is the interact key. A reload runs on game time, which a slow renderer stretches.
  await set('x', 1); await frames(1); await set('x', 0);
  await wait(`${ammo} >= ${before}`, 90000 * pace);

  // Menu pauses, the pad walks the pause card, and Menu resumes.
  await screenshot('playing');
  await press('start');
  await wait(phase('paused'));
  assert.ok(await evaluate('window.__pad.resets') >= 1, 'Pausing stops a rumble in progress');
  await press('down'); await press('down');
  assert.ok(await evaluate(focused), 'The D-pad reaches the pause card');
  await screenshot('paused');
  await press('start');
  await wait(phase('playing'));
  assert.equal(await evaluate('window.captureRequests'), 0, 'Resuming from the pad still asks for no capture');

  assert.deepEqual(errors, [], `No page errors (${errors.join('; ')})`);
  console.log(`Gamepad smoke passed: walked ${walked.toFixed(3)} and ran ${ran.toFixed(3)} a frame, ${rumbles.length} rumble(s), ammo ${before} to ${after}.`);
} finally {
  await send('Page.close').catch(() => {}); ws.close();
}
