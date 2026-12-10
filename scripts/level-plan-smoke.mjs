// The plan view of the level review: every level of the Marina Bay plan draws. Run against Vite and Chrome CDP;
// uses a fresh browser context. Chrome needs --enable-unsafe-swiftshader --use-angle=swiftshader for WebGL without a GPU.
// Screenshots land in .cache/level-plan/. LEVEL_PLAN_SIZE=390x844 checks a phone-sized page.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const origin = process.env.FPS_APP_ORIGIN || 'http://127.0.0.1:5175', chrome = process.env.FPS_CHROME_ORIGIN || 'http://127.0.0.1:9224';
const [width, height] = (process.env.LEVEL_PLAN_SIZE || '1500x2600').split('x').map(Number);
const output = new URL('../.cache/level-plan/', import.meta.url); await fs.mkdir(output, { recursive: true });
const browser = await (await fetch(`${chrome}/json/version`)).json();
const ws = new WebSocket(browser.webSocketDebuggerUrl); await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let id = 0; const pending = new Map(), errors = [];
ws.onmessage = event => {
  const m = JSON.parse(event.data), p = pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });
const { browserContextId } = await send('Target.createBrowserContext');
const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const cdp = (method, params) => send(method, params, sessionId);
const evaluate = async expression => { const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const wait = async (expression, what, ms = 240000) => { const start = Date.now(); for (;;) { if (await evaluate(expression).catch(() => false)) return; if (Date.now() - start > ms) throw new Error(`Timed out waiting for ${what}`); await new Promise(r => setTimeout(r, 500)); } };
await cdp('Page.enable'); await cdp('Runtime.enable');
// A tab in the background gets no animation frames, and the 3D views draw on one.
await cdp('Page.bringToFront'); await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
// Another session's edit must not reload the page mid-check.
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const N = window.WebSocket; window.WebSocket = class extends N { constructor(u, p) { super(p === 'vite-hmr' ? 'ws://127.0.0.1:1/x' : u, p); } }; })();` });
await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });
const open = async (level, district = 'marina-bay') => { await cdp('Page.navigate', { url: `${origin}/debug?review=${district}&view=plan&level=${level}` }); await wait(`!!document.querySelector('.level-plan[data-level="${level}"], .lp-empty')`, `the ${level} level`); };
const shoot = async name => {
  await evaluate(`document.querySelector('.level-plan').scrollIntoView()`); await new Promise(r => setTimeout(r, 600));
  const box = await evaluate(`(() => { const r = document.querySelector('.level-plan').getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, width: r.width, height: Math.min(r.height, 2600) }; })()`);
  const shot = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80, clip: { ...box, scale: 1 } }); await fs.writeFile(new URL(`${name}.jpg`, output), Buffer.from(shot.data, 'base64'));
};
/** How many distinct colours a canvas or image shows across a coarse grid: a blank or single-colour frame gives 1. */
const colours = selector => evaluate(`(() => { const source = document.querySelector(${JSON.stringify(selector)}); if (!source) return 0; const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d'); g.drawImage(source, 0, 0, 64, 36); const d = g.getImageData(0, 0, 64, 36).data, seen = new Set(); for (let i = 0; i < d.length; i += 4) seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return seen.size; })()`);

await open('sketch');
assert.equal(await evaluate(`document.querySelector('.lr-view-switch button[aria-pressed=true]').textContent`), 'Plan');
assert.equal(await evaluate(`document.querySelectorAll('.lp-levels button').length`), 5);
assert.ok(await evaluate(`document.querySelectorAll('.lp-place').length`) >= 8, 'sketch places'); assert.ok(await evaluate(`document.querySelectorAll('.lp-link').length`) >= 8, 'sketch links');
assert.equal(await evaluate(`document.querySelectorAll('.lp-today polyline').length`), 0);
await evaluate(`document.querySelector('.lp-toggle input').click()`); await wait(`document.querySelectorAll('.lp-today polyline').length > 0`, "today's roads on the sketch");
await shoot('sketch');

await evaluate(`[...document.querySelectorAll('.lp-levels button')][1].click()`); await wait(`!!document.querySelector('.level-plan[data-level=ground]')`, 'the ground plan tab');
assert.ok(new URL(await evaluate('location.href')).searchParams.get('level') === 'ground', 'the level is kept in the address');
assert.ok(await evaluate(`document.querySelectorAll('.lp-block').length`) >= 20, 'ground plan blocks'); assert.ok(await evaluate(`document.querySelectorAll('.lp-street').length`) >= 12, 'ground plan streets');
assert.ok(await evaluate(`document.querySelectorAll('.lp-names text').length`) > 5); await evaluate(`document.querySelector('.lp-legend .lp-toggle input').click()`);
await wait(`document.querySelectorAll('.lp-names text').length === 0`, 'names switched off'); await evaluate(`document.querySelector('.lp-legend .lp-toggle input').click()`);
await shoot('ground');

await open('massing'); await wait(`!document.querySelector('.lp-stage-note')`, 'the massing');
let seen = 0; for (let i = 0; i < 40 && seen <= 4; i++) { await new Promise(r => setTimeout(r, 500)); seen = await colours('.lp-stage canvas'); }
assert.ok(seen > 4, `the massing canvas shows a scene (${seen} colours)`);
const before = await evaluate(`document.querySelector('.lp-stage canvas').toDataURL().length`);
await evaluate(`[...document.querySelectorAll('.lp-legend button')].find(b => b.textContent === 'Top').click()`); await new Promise(r => setTimeout(r, 800));
assert.notEqual(await evaluate(`document.querySelector('.lp-stage canvas').toDataURL().length`), before, 'Top changes the view');
await evaluate(`[...document.querySelectorAll('.lp-legend button')].find(b => b.textContent === 'Overview').click()`); await new Promise(r => setTimeout(r, 500)); await shoot('massing');
await evaluate(`document.querySelector('.lp-toggle input').click()`); await wait(`[...document.querySelectorAll('.lp-legend span')].some(s => s.textContent.includes('Today'))`, "today's level ghosted in"); await new Promise(r => setTimeout(r, 800)); await shoot('massing-ghost');

await open('walk'); await wait(`document.querySelectorAll('.lp-pair img').length === document.querySelectorAll('.lp-pair figure').length || !!document.querySelector('.lp-walk > .lp-stage-note')`, 'the walk stills');
assert.equal(await evaluate(`document.querySelector('.lp-walk > .lp-stage-note')?.textContent ?? ''`), '');
const stops = await evaluate(`document.querySelectorAll('.lp-walk li').length`); assert.ok(stops >= 4, 'walk stops'); assert.equal(await evaluate(`document.querySelectorAll('.lp-pair img').length`), stops * 2);
const proposed = await colours('.lp-pair figure:first-child img'), standing = await colours('.lp-pair figure:last-child img');
assert.ok(proposed > 2, `a proposed still shows a scene (${proposed} colours)`); assert.ok(standing > 4, `today's still shows a scene (${standing} colours)`);
await shoot('walk');

await open('corner'); assert.match(await evaluate(`document.querySelector('.lp-empty strong').textContent`), /not drawn yet/); await shoot('corner');
await open('sketch', 'tuas'); assert.match(await evaluate(`document.querySelector('.lp-empty strong').textContent`), /No plan drawn/);
assert.deepEqual(errors, []);
await send('Target.closeTarget', { targetId }); ws.close();
console.log(`Level plan smoke passed at ${width}x${height}. Screenshots in .cache/level-plan/.`);
