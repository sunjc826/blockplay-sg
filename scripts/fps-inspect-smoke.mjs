// Weapon inspection through the real engine and shared HUD. Requires Vite
// and isolated Chrome with remote debugging, matching the other FPS smokes.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const origin = process.env.FPS_APP_ORIGIN || 'http://127.0.0.1:5175';
const chrome = process.env.FPS_CHROME_ORIGIN || 'http://127.0.0.1:9228';
const output = new URL('../.cache/fps-inspect/', import.meta.url);
// A rifle that can be looked at closely, for example FPS_INSPECT_RIFLE=ff-scar-l. Without one only the pistol is.
const rifle = process.env.FPS_INSPECT_RIFLE || '';
await fs.mkdir(output, { recursive: true });
const fixture = new URL('fixture.html', output);
await fs.writeFile(fixture, `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#17231e;color:white;font:16px sans-serif}.fps-game{position:relative;margin:0;padding:0;max-width:none;width:100vw;height:calc(100dvh - 45px)}#world{height:100%;width:100%}button{padding:12px}</style>
<button id="enter">Enter range</button><div class="fps-game"><div id="world"></div><div id="hud"></div></div><script type="module">
import React from '/@id/react';
import ReactDOM from '/@id/react-dom/client';
const {createRoot}=ReactDOM;
import RefreshRuntime from '/@react-refresh';
RefreshRuntime.injectIntoGlobalHook(window);window.$RefreshReg$=()=>{};window.$RefreshSig$=()=>type=>type;window.__vite_plugin_react_preamble_installed__=true;
const {default:FpsWeaponHud}=await import('/src/components/FpsWeaponHud.tsx');
import '/src/styles.css';
import {createFpsEngine} from '/src/game/fps-engine.ts';
import {createProfile,equip,resolveLoadout,selectCarryWeapon} from '/src/game/armory-state.ts';
import {EXTRA_SLOT_ID} from '/src/game/armory-slots.ts';
const base=createProfile();base.owned.push(EXTRA_SLOT_ID);base.consumables={'kit-ammo':1};
import {itemById} from '/src/game/armory-catalog.ts';const rifle='${rifle}';if(rifle){base.xp=1e7;base.owned.push(rifle);}
const carried=selectCarryWeapon(base,'extra',1),profile=rifle?selectCarryWeapon(equip(carried,rifle,itemById(rifle).family),'main',itemById(rifle).family):carried,equipment=resolveLoadout(profile),root=createRoot(document.querySelector('#hud'));
// In daylight, so that the pictures show the gun.
import {setEnvironmentSettings} from '/src/game/environment-settings.ts';setEnvironmentSettings({timeOfDay:'afternoon',weather:'sunny',celebration:'none'});
window.consumed=[];
window.engine=createFpsEngine(document.querySelector('#world'),hud=>{window.hud=hud;root.render(React.createElement(FpsWeaponHud,{hud,weapon:equipment.weapons[hud.weapon],canFight:hud.phase==='playing',onInspect:look=>engine.inspectWeapon(look),touch:window.touchMode}));},{loadout:equipment,onConsume:id=>window.consumed.push(id)});
window.engine.configureDebug({regeneration:false,combatEvents:false});
document.querySelector('#enter').onclick=()=>engine.start();
</script>`);
const tab = await (await fetch(`${chrome}/json/new?${encodeURIComponent(origin + '/@fs' + decodeURIComponent(fixture.pathname))}`, { method: 'PUT' })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let serial = 0;
const pending = new Map(), errors = [];
ws.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id) {
    const request = pending.get(message.id); if (!request) return;
    pending.delete(message.id); clearTimeout(request.timer);
    message.error ? request.reject(new Error(message.error.message)) : request.resolve(message.result);
  }
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
};
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++serial, timer = setTimeout(() => { pending.delete(id); reject(new Error('CDP timeout: ' + method)); }, 30000);
    pending.set(id, { resolve, reject, timer }); ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function wait(expression, timeout = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeout) { if (await evaluate(expression)) return; await delay(100); }
  throw new Error('Timed out waiting for ' + expression);
}
const progress = `Number(document.querySelector('canvas').dataset.inspectProgress)`;
async function screenshot(name) {
  const shot = await send('Page.captureScreenshot', {format:'png'});
  await fs.writeFile(new URL(name+'.png', output), Buffer.from(shot.data,'base64'));
}
// A gun still being brought up cannot be looked at yet, so it is asked for until it is.
async function inspect() { await wait('(engine.inspectWeapon(),hud.inspecting)'); }
async function stopped() { await wait(`!hud.inspecting && document.querySelector('canvas').dataset.inspectProgress===''`); }
try {
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setFocusEmulationEnabled', {enabled:true});
  await send('Emulation.setDeviceMetricsOverride', {width:1200,height:800,deviceScaleFactor:1,mobile:false});
  await wait(`window.hud?.phase==='ready'`,60000);
  // Touch entry avoids relying on headless pointer-lock support.
  await evaluate(`document.querySelector('canvas').dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true})); document.querySelector('#enter').click()`);
  await wait(`hud.phase==='playing'`);
  const initial=await evaluate('({magazine:hud.magazine,reserve:hud.reserve,shots:hud.shots})');
  // Keyboard control, including repeat suppression.
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'k',code:'KeyK'});
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'k',code:'KeyK'});
  await wait('hud.inspecting'); await wait(`${progress}>.23 && ${progress}<.43`);
  await screenshot('rifle-first-side');
  await evaluate(`document.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown',{key:'k',repeat:true,bubbles:true}))`);
  assert.equal(await evaluate('hud.inspecting'),true);
  await wait(`${progress}>.65 && ${progress}<.78`); await screenshot('rifle-second-side');
  await stopped();
  assert.deepEqual(await evaluate('({magazine:hud.magazine,reserve:hud.reserve,shots:hud.shots})'),initial);
  // Desktop uses the keyboard hint, without a HUD button taking space.
  assert.equal(await evaluate(`document.querySelector('.fps-inspect-button') === null`),true);
  assert.match(await evaluate(`document.querySelector('.fps-ammo-detail').textContent`),/K INSPECT/);
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'k',code:'KeyK'});
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'k',code:'KeyK'}); await wait('hud.inspecting');
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'k',code:'KeyK'});
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'k',code:'KeyK'}); await stopped();
  await inspect(); await evaluate(`engine.setInput('fire',true)`); await stopped();
  await wait('hud.shots>0'); await evaluate(`engine.setInput('fire',false)`);
  await inspect(); await evaluate('engine.toggleAim()'); await stopped(); await wait('hud.aiming');
  await evaluate('engine.inspectWeapon()'); assert.equal(await evaluate('hud.inspecting'),false);
  await evaluate('engine.toggleAim()'); await wait('!hud.aiming');
  await inspect(); await evaluate('engine.reload()'); await stopped(); await wait('hud.reloading>0');
  await evaluate('engine.inspectWeapon()'); assert.equal(await evaluate('hud.inspecting'),false);
  await wait('hud.reloading===0');
  await inspect(); await evaluate(`engine.setInput('w',true);engine.setInput('shift',true)`); await stopped();
  await evaluate(`engine.setInput('w',false);engine.setInput('shift',false)`); await delay(400);
  await inspect(); await evaluate('engine.switchWeapon(1)'); await stopped();
  await inspect(); await wait(`${progress}>.25 && ${progress}<.42`); await screenshot('support-inspect');
  await evaluate('engine.switchWeapon(2)'); await stopped();
  await inspect(); await wait(`${progress}>.25 && ${progress}<.42`); await screenshot('pistol-inspect');
  await evaluate('engine.inspectWeapon()'); await stopped();
  // Shift and K take the magazine out, Alt and K look in the chamber. Neither touches a round.
  const look = `document.querySelector('canvas').dataset.inspectLook`, rounds = '({magazine:hud.magazine,reserve:hud.reserve,chambered:hud.chambered,out:hud.magazineOut})', loaded = await evaluate(rounds);
  const K = async modifiers => { for (const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{type,key:modifiers===8?'K':'k',code:'KeyK',modifiers}); };
  const shift = type => send('Input.dispatchKeyEvent',{type,key:'Shift',code:'ShiftLeft',modifiers:type==='keyDown'?8:0});
  const closer = async name => {
    await shift('keyDown'); await K(8); await shift('keyUp'); await wait(`${look}==='magazine'`); await wait(`${progress}>.38 && ${progress}<.60`); await screenshot(name+'-magazine');
    await K(1); await wait(`${look}==='chamber'`); await wait(`${progress}>.36 && ${progress}<.60`); await screenshot(name+'-chamber'); await stopped();
  };
  await closer('pistol'); assert.deepEqual(await evaluate(rounds),loaded);
  await evaluate('engine.switchWeapon(hud.carriedWeapons[0])'); await delay(1200);
  if (rifle) await closer('rifle');
  // Asked for on the run, it slows to a walk; a shot puts the magazine back at once.
  if (rifle) { await evaluate(`engine.setInput('w',true)`); await shift('keyDown'); await delay(500); await K(8); await wait(`${look}==='magazine' && ${progress}>.3`); await shift('keyUp'); await evaluate(`engine.setInput('w',false);engine.setInput('fire',true)`); await stopped(); await evaluate(`engine.setInput('fire',false)`); await delay(40); await screenshot('rifle-cut-short'); }
  await evaluate('engine.pause()'); await stopped();
  await evaluate('engine.inspectWeapon()'); assert.equal(await evaluate('hud.inspecting'),false);
  await evaluate('engine.start()'); await wait(`hud.phase==='playing'`);
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await inspect(); await stopped();
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await evaluate(`window.touchMode=true;document.querySelector('.fps-game').dataset.touch='on'`); await delay(300);
  // A thumb has a button for each look, big enough and on the screen, upright and on its side.
  for (const [width,height] of [[390,844],[844,390]]) {
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true}); await delay(400);
    const bounds=await evaluate(`[...document.querySelectorAll('.fps-inspect-button')].map(e=>{const r=e.getBoundingClientRect();return {look:e.dataset.inspectLook,x:r.x,y:r.y,w:r.width,h:r.height}})`);
    assert.deepEqual(bounds.map(b=>b.look),['over','magazine','chamber']);
    for (const b of bounds) assert(b.x>=0 && b.x+b.w<=width && b.y>=0 && b.y+b.h<=height && b.w>=36 && b.h>=36,JSON.stringify(bounds));
  }
  const thumb = name => `document.querySelector('.fps-inspect-button[data-inspect-look=${name}]')`, press = name => evaluate(`${thumb(name)}.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true}))`), before = await evaluate(rounds);
  await press('over'); await wait('hud.inspecting'); await screenshot('touch-inspect');
  await evaluate(`${thumb('over')}.click()`); assert.equal(await evaluate('hud.inspecting'),true,'Synthetic touch click is deduplicated');
  for (const name of ['magazine','chamber']) {
    await press(name); await wait(`hud.inspecting && ${look}==='${name}' && ${progress}>.38`); await screenshot('touch-'+name);
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('.fps-inspect-button[aria-pressed=true]')].map(e=>e.dataset.inspectLook)`),[name]);
  }
  await press('chamber'); await stopped(); assert.deepEqual(await evaluate(rounds),before);
  await evaluate('engine.reset()'); await stopped();
  assert.deepEqual(errors,[]);
  console.log('PASS: K, Shift+K and Alt+K, repeat suppression, desktop hint and a touch button for each look, both sides and automatic return, ammo unchanged, fire/aim/reload/sprint/switch/pause/reset interruptions, reduced motion, touch button bounds upright and sideways.');
} catch(error) {
  console.log(errors); await screenshot('failure').catch(()=>{}); throw error;
} finally {
  await evaluate('window.engine?.dispose()').catch(()=>{});ws.close();
  await fetch(`${chrome}/json/close/${tab.id}`);await fs.rm(fixture,{force:true});
}
