// Plans in the level review: the Marina Bay plan as a layer on the map and in the 3D layout, and its own sheets. Run against Vite and Chrome CDP;
// uses a fresh browser context. Chrome needs --enable-unsafe-swiftshader --use-angle=swiftshader for WebGL without a GPU.
// Screenshots land in .cache/level-plan/. LEVEL_PLAN_SIZE=390x844 checks a phone-sized page.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const origin = process.env.FPS_APP_ORIGIN || 'http://127.0.0.1:5175', chrome = process.env.FPS_CHROME_ORIGIN || 'http://127.0.0.1:9224';
const [width, height] = (process.env.LEVEL_PLAN_SIZE || '1500x950').split('x').map(Number);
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
const go = async query => { await cdp('Page.navigate', { url: `${origin}/debug?${query}` }); await wait(`!!document.querySelector('.lr-layout')`, 'the board'); };
const press = (scope, text) => evaluate(`(()=>{const b=[...document.querySelectorAll('${scope} button')].find(b=>b.textContent.trim().endsWith(${JSON.stringify(text)}));if(!b)throw Error('Missing button: '+${JSON.stringify(text)});b.click()})()`);
const count = selector => evaluate(`document.querySelectorAll(${JSON.stringify(selector)}).length`);
const param = async key => new URL(await evaluate('location.href')).searchParams.get(key);
const shoot = async name => {
  await new Promise(r => setTimeout(r, 600));
  const shot = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); await fs.writeFile(new URL(`${name}.jpg`, output), Buffer.from(shot.data, 'base64'));
};
/** How many distinct colours a canvas or image shows across a coarse grid: a blank or single-colour frame gives 1. */
const colours = selector => evaluate(`(() => { const source = document.querySelector(${JSON.stringify(selector)}); if (!source) return 0; const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d'); g.drawImage(source, 0, 0, 64, 36); const d = g.getImageData(0, 0, 64, 36).data, seen = new Set(); for (let i = 0; i < d.length; i += 4) seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); return seen.size; })()`);

// The plan is a layer on the flat map, with the bar of its five levels above it.
await go('review=marina-bay'); await wait(`document.querySelector('.lr-built-key')?.dataset.builtState==='ready'`, "today's map");
assert.equal(await count('[data-plan-layer]'), 0); assert.equal(await count('.lp-bar'), 0); assert.equal(await count('.lr-show-switch button'), 3);
await press('.lr-show-switch', 'Plan'); await wait(`!!document.querySelector('[data-plan-layer=basin]')`, 'the plan on the map');
assert.equal(await count('.lp-levels button'), 5); assert.equal(await evaluate(`document.querySelector('.lp-bar').dataset.level`), 'ground');
assert.ok(await count('.lr-plan-block:not(.kept)') >= 15, 'proposed blocks'); assert.ok(await count('.lr-plan-street') >= 12, 'streets'); assert.ok(await count('.lr-plan-names text') > 5, 'names');
// Kept landmarks come from the built level, not the plan's stand-in boxes: far more shapes than the plan has kept blocks.
assert.ok(await count('.lr-plan-block.kept') > 40, 'kept landmarks drawn from the real level'); assert.equal(await count('[data-built-map]'), 0);
assert.equal(await param('show'), 'plan'); assert.equal(await param('level'), 'ground'); await shoot('map-plan');
await press('.lr-show-switch', 'Both'); await wait(`Number(document.querySelector('[data-plan-today]')?.dataset.planToday) > 50`, "today's outlines over the plan"); await shoot('map-both');
// The map still zooms with a plan on it.
const centre = await evaluate(`(()=>{const r=document.querySelector('.lr-map-surface').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', ...centre, deltaX: 0, deltaY: -400 }); await wait(`Number(document.querySelector('.lr-map-surface').dataset.mapZoom) > 1.5`, 'wheel zoom on the plan');

// Massing is the 3D layout showing the plan: with today, then alone.
await press('.lp-levels', 'Massing'); await wait(`document.querySelector('.lr-model-canvas')?.dataset.plan === 'basin:both'`, 'the massing beside today in 3D');
assert.equal(await param('view'), '3d'); assert.equal(await evaluate(`document.querySelector('.lr-view-switch button[aria-pressed=true]').textContent`), '3D layout'); await new Promise(r => setTimeout(r, 1200)); await shoot('3d-both');
await press('.lr-show-switch', 'Plan'); await wait(`document.querySelector('.lr-model-canvas')?.dataset.plan === 'basin:plan'`, 'the massing alone in 3D'); await new Promise(r => setTimeout(r, 1200)); await shoot('3d-plan');

// Sketch, walk and corner are sheets of their own.
await press('.lp-levels', 'Walk'); await wait(`document.querySelectorAll('.lp-pair img').length === document.querySelectorAll('.lp-pair figure').length && document.querySelectorAll('.lp-pair img').length > 0 || !!document.querySelector('.lp-walk > .lp-stage-note')`, 'the walk stills');
assert.equal(await evaluate(`document.querySelector('.lp-walk > .lp-stage-note')?.textContent ?? ''`), '');
const stops = await count('.lp-walk li'); assert.ok(stops >= 4, 'walk stops'); assert.equal(await count('.lp-pair img'), stops * 2);
const proposed = await colours('.lp-pair figure:first-child img'), standing = await colours('.lp-pair figure:last-child img');
assert.ok(proposed > 2, `a proposed still shows a scene (${proposed} colours)`); assert.ok(standing > 4, `today's still shows a scene (${standing} colours)`); await shoot('walk');
await press('.lp-levels', 'Sketch'); await wait(`document.querySelector('.level-plan')?.dataset.level === 'sketch'`, 'the sketch');
assert.ok(await count('.lp-place') >= 8, 'sketch places'); assert.ok(await count('.lp-link') >= 8, 'sketch links'); assert.equal(await count('.lp-today polyline'), 0);
await evaluate(`document.querySelector('.lp-toggle input').click()`); await wait(`document.querySelectorAll('.lp-today polyline').length > 0`, "today's roads on the sketch"); await shoot('sketch');
await press('.lp-levels', 'Corner'); await wait(`/not drawn yet/.test(document.querySelector('.lp-empty strong')?.textContent ?? '')`, 'the empty corner');
// Back to today from a sheet lands on the map, and the address forgets the plan.
await press('.lr-show-switch', 'Today'); await wait(`!!document.querySelector('[data-built-map]')`, "today's map again"); assert.equal(await count('.lp-bar'), 0); assert.equal(await param('show'), null); assert.equal(await param('view'), null);

// Links from before the plan moved onto the map still open the right thing.
await go('review=marina-bay&view=plan&level=ground'); await wait(`!!document.querySelector('[data-plan-layer=basin]')`, 'an old ground-plan link');
await go('review=marina-bay&view=plan&level=walk'); await wait(`document.querySelector('.level-plan')?.dataset.level === 'walk'`, 'an old walk link');
// A district with no plan has nothing to switch. Every district has one now, so the list of plans is served empty for this page.
await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/src/plans/index.ts*' }] });
let emptied = 0;
ws.addEventListener('message', event => {
  const m = JSON.parse(event.data); if (m.method !== 'Fetch.requestPaused') return;
  emptied++; void cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }], body: Buffer.from('export const LEVEL_PLANS = []; export const plansFor = () => [];').toString('base64') });
});
await go('review=pulau-ubin'); await wait(`document.querySelector('.lr-built-key')?.dataset.builtState==='ready'`, "Pulau Ubin's map"); assert.equal(await count('.lr-show-switch'), 0); assert.ok(emptied > 0, 'the list of plans was served empty');
assert.deepEqual(errors, []);
await send('Target.closeTarget', { targetId }); ws.close();
console.log(`Level plan smoke passed at ${width}x${height}. Screenshots in .cache/level-plan/.`);
