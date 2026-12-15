// Frame rate, draw calls and triangles in real training mode at Marina Bay, turning through four headings.
// Needs Vite (ORIGIN, default 127.0.0.1:5241) and a headless Chrome on the real GPU (CHROME, default 127.0.0.1:9251):
//   --use-angle=metal --enable-gpu --ignore-gpu-blocklist --disable-gpu-shader-disk-cache, fresh --user-data-dir.
// PROBE=1 lists what is drawn and what casts shadows by group; PROBE=groups and PROBE=sizes break that down.
// SKIP=small|plain-small|inst-small|tiny|large drops a class of draw at the GL level, to see what the frame is spent on.
// SHOTS=1 saves a screenshot at each heading.
// PIPELINES=1 estimates the Metal pipelines each frame needs (PIPELINES=targets splits them by kind of target); the
// counting slows the frame, so read frame times from a run without it.
// Frame times only mean something with Chrome's frame-rate limit off: add --disable-frame-rate-limit --disable-gpu-vsync.
// ENVX='{"shadows":false}' overrides environment settings. Results land beside this script's label in .cache/profile-draws/.
import fs from 'node:fs/promises';
// GFX=ultra|high|balanced|low picks a graphics preset (default: the game's own default, High); DPR=2 sets the device pixel ratio.
const ULTRA = { scale: 1, pixelDensity: 2, smaa: true, frameCap: 0, shadowDetail: 'ultra', rainDetail: 'ultra', grassDetail: 'ultra', waterDetail: 'ultra', rainReflections: true, waterReflections: true, lensEffects: true, bloom: true, depthOfField: true, godRays: 'high', sightReflections: true, antialias: true };
const PRESETS = { ultra: ULTRA, high: { ...ULTRA, pixelDensity: 1.5, smaa: false, shadowDetail: 'high', rainDetail: 'high', grassDetail: 'high', waterDetail: 'high', rainReflections: false, waterReflections: false, godRays: 'low', sightReflections: false },
  balanced: { scale: .85, pixelDensity: 1.35, smaa: false, frameCap: 60, shadowDetail: 'low', rainDetail: 'low', grassDetail: 'low', waterDetail: 'low', rainReflections: false, waterReflections: false, lensEffects: true, bloom: false, depthOfField: false, godRays: 'off', sightReflections: false, antialias: true } };
const GFX = PRESETS[process.env.GFX] ? { ...PRESETS[process.env.GFX], ...JSON.parse(process.env.GFXX || '{}') } : null, DPR = Number(process.env.DPR) || 1;
const [label = 'run', ...points] = process.argv.slice(2); if (!points.length) points.push('spawn:0,0');
await fs.mkdir(new URL('../.cache/profile-draws/', import.meta.url), { recursive: true });
const origin = process.env.ORIGIN || 'http://127.0.0.1:5241', chrome = process.env.CHROME || 'http://127.0.0.1:9251';
const tab = await (await fetch(`${chrome}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let serial = 0; const pending = new Map(), errors = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const p = pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result); } } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); };
const send = (method, params = {}) => new Promise((resolve, reject) => { const id = ++serial; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async x => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const delay = ms => new Promise(r => setTimeout(r, ms));
const wait = async (x, timeout = 240000) => { const at = Date.now(); while (Date.now() - at < timeout) { if (await evaluate(x)) return; await delay(200); } throw Error('Timeout: ' + x); };
const game = `document.querySelector('.fps-game')`, canvas = `document.querySelector('.fps-viewport canvas')`;
const touch = async sel => { const p = await evaluate(`(()=>{const b=${sel};if(!b)throw Error('Missing control');const r=b.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`); await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...p, id: 1 }] }); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
const button = t => `[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(t)})`;
try {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setFocusEmulationEnabled', { enabled: true }); await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: DPR, mobile: false });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    localStorage.setItem('blockplay-sg-environment-v1',JSON.stringify({weather:'sunny',celebration:'none',timeOfDay:'afternoon',...JSON.parse(${JSON.stringify(process.env.ENVX||'{}')})}));
    { const g = JSON.parse(${JSON.stringify(JSON.stringify(GFX))}); if (g) localStorage.setItem('blockplay-sg-graphics-v1', JSON.stringify({ ...g, revision: 2 })); }
    { const N = window.WebSocket; window.WebSocket = class extends N { constructor(u, p) { super(p === 'vite-hmr' ? 'ws://127.0.0.1:1/x' : u, p); } }; }
    window.audit={frames:[],calls:0,tris:0,links:[],seg:[[0,0]],fbs:0,last:''};const SKIP=${JSON.stringify(process.env.SKIP||'')};
    const raf=requestAnimationFrame;
    window.requestAnimationFrame=cb=>raf(t=>{const at=performance.now();audit.calls=0;audit.tris=0;audit.seg=[[0,0]];try{cb(t)}finally{if(audit.calls)audit.last=audit.seg.filter(x=>x[1]).map(x=>'fb'+x[0]+':'+x[1]).join(' ');if(audit.frames.length<60000)audit.frames.push({at,ms:performance.now()-at,calls:audit.calls,tris:audit.tris})}});
    const P=WebGL2RenderingContext.prototype;
    for(const [n,ci,ii] of [['drawElements',1,-1],['drawArrays',2,-1],['drawElementsInstanced',1,4],['drawArraysInstanced',2,3]]){const o=P[n];P[n]=function(...a){const t=a[ci]/3*(ii<0?1:a[ii]);if(SKIP==='small'&&t<400)return;if(SKIP==='plain-small'&&ii<0&&t<400)return;if(SKIP==='inst-small'&&ii>=0&&t<400)return;if(SKIP==='tiny'&&t<=12)return;if(SKIP==='large'&&t>20000)return;audit.calls++;audit.tris+=t;audit.seg[audit.seg.length-1][1]++;return o.apply(this,a)}}
    {const o=P.bindFramebuffer;P.bindFramebuffer=function(t,f){if(f&&!f.__n)f.__n=++audit.fbs;const n=f?f.__n:0,l=audit.seg[audit.seg.length-1];if(t!==0x8CA8&&l[0]!==n){if(l[1]===0)l[0]=n;else audit.seg.push([n,0])}return o.call(this,t,f)}}
    if(${JSON.stringify(process.env.UNIFORMS||'')}){window.um={};for(const n of ['uniformMatrix4fv','uniform4fv','uniform3fv','uniformMatrix3fv','uniform1fv']){const o=P[n];P[n]=function(l,x,y){const v=n.startsWith('uniformM')?y:x;const k=n+'/'+(v?v.length:0);um[k]=(um[k]||0)+1;return o.apply(this,arguments)}}}
    {const o=P.linkProgram;P.linkProgram=function(...a){audit.links.push(performance.now());return o.apply(this,a)}}
  ` });
  await send('Page.navigate', { url: origin + '/training' }); await send('Page.bringToFront');
  await wait(`!!${button('Continue to training')}`);
  await touch(button('List'));
  await touch(`[...document.querySelectorAll('.starting-list-items button')].find(b=>b.querySelector('span')?.textContent.startsWith('Marina Bay'))`);
  await touch(button('Continue to training'));
  await wait(`${game}?.dataset.phase==='ready'`);
  await touch(button('Enter range')); await wait(`${game}.dataset.phase==='playing'`); await delay(4000);
  const info = await evaluate(`(()=>{const c=${canvas},gl=c.getContext('webgl2'),e=gl&&gl.getExtension('WEBGL_debug_renderer_info');return {size:[c.width,c.height],gpu:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'?'}})()`);
  console.log(label, JSON.stringify(info));
  const con = `(await import('/src/lib/game-console.ts'))`;
  const run = line => evaluate(`(async()=>{const c=${con};await c.executeConsole(${JSON.stringify(line)});return c.getConsoleState().lines.slice(-2).map(l=>l.tone+':'+l.text).join(' | ')})()`);
  console.log(await run('cheats 1'));
  if (process.env.PROBE) {
    const source = await (await fetch(origin + '/src/game/scene-ray-index.ts')).text();
    const threeUrl = /from "([^"]*\/three\.js[^"]*)"/.exec(source)?.[1];
    const res = await evaluate(`(async()=>{const T=await import(${JSON.stringify(threeUrl)});const P=T.Object3D.prototype,orig=P.onBeforeRender;let scene=null,camera=null;
      P.onBeforeRender=function(r,s,c){if(this.isScene&&this.children.length>50){scene=this;camera=c}};
      for(let i=0;i<60&&!scene;i++)await new Promise(r=>requestAnimationFrame(r));P.onBeforeRender=orig;if(!scene)return 'no scene';
      const fr=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      const eye=new T.Vector3().setFromMatrixPosition(camera.matrixWorld),s=new T.Sphere();
      const main=new Map(),shadow=new Map();let nm=0,ns=0;
      scene.traverse(o=>{if(!o.isMesh&&!o.isLine&&!o.isPoints)return;let v=true;for(let p=o;p;p=p.parent)if(!p.visible)v=false;if(!v)return;
        const mats=Array.isArray(o.material)?o.material:[o.material];if(!mats.some(m=>m.visible))return;
        if(o.isInstancedMesh){if(!o.boundingSphere)o.computeBoundingSphere();s.copy(o.boundingSphere)}else{if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();s.copy(o.geometry.boundingSphere)}
        s.applyMatrix4(o.matrixWorld);let top=o;while(top.parent&&top.parent!==scene)top=top.parent;
        const k=(o.isInstancedMesh?'inst ':'mesh ')+(top===o?(o.name||mats[0].name||'(scene)'):(top.name||'(group)'));
        if(!o.frustumCulled||fr.intersectsSphere(s)){nm+=mats.length;main.set(k,(main.get(k)||0)+mats.length)}
        if(o.castShadow&&Math.hypot(s.center.x-eye.x,s.center.z-eye.z)-s.radius<64*1.6){ns+=mats.length;shadow.set(k,(shadow.get(k)||0)+mats.length)}});
      if(${JSON.stringify(process.env.PROBE)}==='casters'){const rows=new Map();let n=0,inst=0,verts=0;const def=T.Material.prototype.onBeforeCompile;
        scene.traverse(o=>{if(!o.isInstancedMesh||!o.castShadow)return;let v=true;for(let p=o;p;p=p.parent)if(!p.visible)v=false;if(!v)return;n++;inst+=o.count;verts+=o.count*o.geometry.attributes.position.count;
          let top=o;while(top.parent&&top.parent!==scene)top=top.parent;const m=Array.isArray(o.material)?o.material[0]:o.material;
          const k=(top===o?'(scene)':top.name||'(group)')+' | depth:'+(o.customDepthMaterial?(o.customDepthMaterial.type+(o.customDepthMaterial.onBeforeCompile!==def?'+obc':'')):'none')+' obc:'+(m.onBeforeCompile!==def)+' usage:'+o.instanceMatrix.usage+' alphaTest:'+(m.alphaTest>0)+' side:'+m.side+' tree:'+!!o.userData.treeBatch+' ud:'+Object.keys(o.userData).join(',');
          const r=rows.get(k)||[0,0,0];r[0]++;r[1]+=o.count;r[2]+=o.count*o.geometry.attributes.position.count;rows.set(k,r)});
        return 'instanced casters '+n+' instances '+inst+' verts '+verts+'\\n'+[...rows].sort((a,b)=>b[1][0]-a[1][0]).map(([k,r])=>r.join('/')+' '+k).join('\\n')}
      if(${JSON.stringify(process.env.PROBE)}==='groups'){const rows=[];for(const g of scene.children){if(g.name||g.isMesh||!g.visible)continue;let n=0,cast=0,names=new Set();g.traverse(o=>{if(o.isMesh){n++;if(o.castShadow)cast++;if(o.name)names.add(o.name)}});if(n<3)continue;const b=new T.Box3().setFromObject(g),c=b.getCenter(new T.Vector3()),z=b.getSize(new T.Vector3());rows.push([n,n+' meshes cast '+cast+' @'+c.x.toFixed(0)+','+c.y.toFixed(0)+','+c.z.toFixed(0)+' size '+z.x.toFixed(1)+'x'+z.y.toFixed(1)+'x'+z.z.toFixed(1)+' ud:'+Object.keys(g.userData).join(',')+' kids:'+g.children.slice(0,4).map(k=>k.name||k.type).join(',')+' names:'+[...names].slice(0,5).join(',')])}
        return rows.sort((a,b)=>b[0]-a[0]).slice(0,25).map(r=>r[1]).join('\\n')}
      if(${JSON.stringify(process.env.PROBE)}==='sizes'){const h=new Map(),hm=new Map();scene.traverse(o=>{if(!o.isMesh)return;let v=true;for(let p=o;p;p=p.parent)if(!p.visible)v=false;if(!v)return;
          if(o.isInstancedMesh){if(!o.boundingSphere)o.computeBoundingSphere();s.copy(o.boundingSphere)}else{if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();s.copy(o.geometry.boundingSphere)}
          s.applyMatrix4(o.matrixWorld);const c=(o.isInstancedMesh?'inst':'mesh')+' r<'+[.1,.2,.35,.6,1,2,5,1e9].find(x=>s.radius<x);
          if(o.castShadow&&Math.hypot(s.center.x-eye.x,s.center.z-eye.z)-s.radius<64*1.6)h.set(c,(h.get(c)||0)+1);
          if(fr.intersectsSphere(s)){const d=s.center.distanceTo(eye),px=s.radius/Math.max(d,.1)*900,k=(o.isInstancedMesh?'inst':'mesh')+' px<'+[1,2,4,8,16,1e9].find(x=>px<x);hm.set(k,(hm.get(k)||0)+1)}});
        return 'SHADOW by radius\\n'+[...h].sort().map(([k,v])=>v+' '+k).join('\\n')+'\\nMAIN by on-screen radius px\\n'+[...hm].sort().map(([k,v])=>v+' '+k).join('\\n')}
      if(${JSON.stringify(process.env.PROBE)}==='detail'){const vis=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};const out=[];
        const describe=(g,label)=>{let n=0,cast=0;const names=new Map();g.traverse(o=>{if(!o.isMesh||!vis(o))return;n++;if(o.castShadow)cast++;const k=(o.name||'-')+(o.castShadow?'*':'');names.set(k,(names.get(k)||0)+1)});
          out.push(label+': '+n+' drawn, '+cast+' cast | '+[...names].sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>v+' '+k).join(', '))};
        for(const g of scene.children){if(g.userData.coverApart&&!g.name&&g.children.length>3){out.push('FLEET children '+g.children.length);for(const c of g.children)describe(c,'  '+(c.name||c.type)+' @'+c.position.x.toFixed(0)+','+c.position.z.toFixed(0))}}
        scene.traverse(o=>{if(o.name==='fps-body'||o.name==='range-motor-pools'||o.name==='range-resupply'||o.name==='range-armory')describe(o,o.name)});
        let d=0,first=null;scene.traverse(o=>{if(o.name==='dummy-base'){d++;first=first||o.parent}});out.push('dummies '+d);if(first){let top=first;while(top.parent&&top.parent!==scene)top=top.parent;describe(top,'one dummy')}
        return out.join('\\n')}
      const top=m=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,22).map(([k,v])=>v+' '+k).join('\\n');
      return 'MAIN '+nm+'\\n'+top(main)+'\\nSHADOW '+ns+'\\n'+top(shadow)})()`);
    console.log(res);
  }
  const out = [];
  if (process.env.PROFILE) {
    await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 200 }); await send('Profiler.start'); await delay(4000);
    const { profile } = await send('Profiler.stop'), self = new Map(), total = profile.endTime - profile.startTime, dt = total / profile.samples.length, byId = new Map(profile.nodes.map(n => [n.id, n]));
    for (const id of profile.samples) { const f = byId.get(id).callFrame, k = (f.functionName || '(anon)') + ' ' + f.url.split('/').pop().split('?')[0] + ':' + f.lineNumber; self.set(k, (self.get(k) || 0) + dt); }
    const frames = await evaluate('audit.frames.length');
    console.log('PROFILE self ms per second of wall time'); for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 28)) console.log((v / total * 1000).toFixed(1).padStart(7), k);
  }
  if (process.env.EVAL) console.log('eval', await evaluate(process.env.EVAL)); // EVAL='js' runs in the page once the range is up; AFTER='js' at each heading.
  if (process.env.PIPELINES) await evaluate(await fs.readFile(new URL('./pipeline-count.page.js', import.meta.url), 'utf8'));
  for (const point of points) {
    const [name, xz] = point.split(':'), [x, z] = xz.split(',').map(Number);
    const said = await run(`echo ${x} ${z} > /player/position`);
    for (let turn = 0; turn < 4; turn++) {
      await delay(1500); await evaluate('audit.frames=[];audit.links=[];window.um={};true'); await delay(4000);
      const r = await evaluate(`(()=>{const f=audit.frames,gaps=f.slice(1).map((v,i)=>v.at-f[i].at).sort((a,b)=>a-b),ms=f.map(v=>v.ms).sort((a,b)=>a-b),q=(a,p)=>a[Math.min(a.length-1,Math.floor(a.length*p))]||0;const c=JSON.parse(${canvas}.dataset.deploymentCamera||'{}');return{fps:+(1000/(gaps.reduce((s,v)=>s+v,0)/gaps.length)).toFixed(1),gap50:+q(gaps,.5).toFixed(1),gap99:+q(gaps,.99).toFixed(1),gapMax:+(gaps[gaps.length-1]||0).toFixed(0),cb50:+q(ms,.5).toFixed(1),calls:f[f.length-1].calls,ktris:Math.round(f[f.length-1].tris/1000),links:audit.links.length,x:+(c.x||0).toFixed(0),z:+(c.z||0).toFixed(0),yaw:+((c.yaw||0)*180/Math.PI).toFixed(0)}})()`);
      if (process.env.SHOTS) { const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80 }); await fs.writeFile(new URL(`../.cache/profile-draws/${label}-${name}-${turn}.jpg`, import.meta.url), Buffer.from(shot.data, 'base64')); }
      if (process.env.PASSES) console.log('  passes', await evaluate('audit.last'));
      if (process.env.UNIFORMS) console.log('  uniforms/frame', await evaluate(`(()=>{const f=audit.frames.length;const r=Object.entries(um).map(([k,v])=>k+':'+Math.round(v/f)).join(' ');window.um={};return r})()`));
      if (process.env.AFTER) console.log('  after', await evaluate(process.env.AFTER));
      if (process.env.PIPELINES) console.log('  pipelines', await evaluate('__pipes()'), process.env.PIPELINES === 'targets' ? await evaluate('__pipeTargets()') : '');
      out.push({ name, turn, ...r }); console.log(name, turn, JSON.stringify(r), turn ? '' : said);
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 1100, y: 300, id: 1 }] });
      for (let s = 1; s <= 8; s++) { await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 1100 + s * 40, y: 300, id: 1 }] }); await delay(30); }
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
  }
  await fs.writeFile(new URL(`../.cache/profile-draws/${label}.json`, import.meta.url), JSON.stringify(out, null, 1));
  const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 70 }); await fs.writeFile(new URL(`../.cache/profile-draws/${label}.jpg`, import.meta.url), Buffer.from(shot.data, 'base64'));
  if (errors.length) console.log('errors', errors.slice(0, 3));
} finally { ws.close(); await fetch(`${chrome}/json/close/${tab.id}`).catch(() => {}); }
