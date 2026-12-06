// Real WebGL pixel checks for the three NVG and two thermal circular lenses. Same Vite/Chrome
// prerequisites as fps-lens-vision-smoke.mjs; no remote reference requests.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const origin = process.env.FPS_APP_ORIGIN || 'http://127.0.0.1:5175';
const chrome = process.env.FPS_CHROME_ORIGIN || 'http://127.0.0.1:9228';
const output = new URL('../.cache/fps-night-vision/', import.meta.url);
await fs.mkdir(output, { recursive:true });
const tab = await (await fetch(`${chrome}/json/new?about:blank`, { method:'PUT' })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let id = 0;
const pending = new Map(), errors = [];
ws.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id) {
    const p = pending.get(message.id);
    if (p) { pending.delete(message.id); clearTimeout(p.timer); message.error ? p.reject(new Error(message.error.message)) : p.resolve(message.result); }
  }
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text);
  if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') errors.push(message.params.entry.text);
};
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const n = ++id, timer = setTimeout(() => { pending.delete(n); reject(new Error(`CDP timeout: ${method}`)); }, 30000);
    pending.set(n, { resolve, reject, timer }); ws.send(JSON.stringify({ id:n, method, params }));
  });
}
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue:true, awaitPromise:true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function load(width, height, chart) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor:1, mobile:false });
  await send('Page.navigate', { url:`${origin}/scripts/fixtures/vision-render.html${chart ? '?chart' : ''}` });
  const start = Date.now();
  while (!await evaluate('!!window.visionReview?.ready')) {
    if (Date.now() - start > 60000) throw new Error('Fixture did not load');
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}
async function screenshot(name) {
  const shot = await send('Page.captureScreenshot', { format:'png' });
  await fs.writeFile(new URL(name + '.png', output), Buffer.from(shot.data, 'base64'));
}
try {
  await send('Runtime.enable'); await send('Page.enable'); await send('Log.enable');
  // The chart is neutral grey before intensification. Check the image, the
  // unlit rubber lip and the unaided scenery against independent pixel samples.
  for (const [width, height] of [[1280, 760], [390, 844], [844, 390], [1920, 800], [800, 800]]) {
    await load(width, height, true);
    for (const [device, aperture] of [['nvg-gen1', .62], ['nvg-gen2', .72], ['nvg-gen3', .89], ['nvg-iff', .89], ['thermal-t1', .76], ['thermal-t2', .98]]) {
      const result = await evaluate(`(() => {
        const v=window.visionReview;
        v.draw('none'); const base=v.pixels();
        const device='${device}', thermal=device.startsWith('thermal'), dual=device==='nvg-gen3'||device==='nvg-iff';
        v.world.scene.children[0].userData.heat='body'; v.draw(device,{noise:0});
        if(thermal){
          const u=v.world.scene.children[0].material.uniforms;u.uBase.value=2;u.uHeat.value=0;
          v.draw(device,{noise:0});
        }
        const {data,width:w,height:h}=v.pixels();
        const radius=${aperture}*(thermal?Math.max(w,h):Math.min(w,h))/2;
        const centre=w/2+(thermal || dual ? 0 : .23*radius);
        let missing=0,leaks=0,brightWall=0,interior=0,exterior=0,drift=0;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const i=(y*w+x)*4, peak=Math.max(data[i],data[i+1],data[i+2]);
          const r=Math.hypot(Math.abs(x+.5-centre)-(dual ? .12*radius : 0),y+.5-h/2)/radius;
          if(r<.92){
            interior++;
            if(thermal ? peak<3 : Math.max(data[i+1],data[i+2])-data[i]<5)missing++;
          }
          if(!thermal && r>1.002 && r<1.012 && peak>27)brightWall++;
          if(thermal ? r>1.005 : r>1.40 && y>h/2){
            exterior++;
            const expected=thermal?0:base.data[i]*(dual ? .30 : 1);
            if(Math.abs(peak-expected)>2)leaks++;
            drift+=peak-expected;
          }
        }
        // Change the scenery behind the mount. An attached arm occludes it all
        // the way to the brow, even where the upper edge runs off-screen.
        let armLeak=0,armSamples=0;
        if(!thermal) {
          const level=v.world.scene.children[0].material.uniforms.chartLevel;
          level.value=.1; v.draw(device,{noise:0}); const dark=v.pixels().data;
          level.value=.85; v.draw(device,{noise:0}); const light=v.pixels().data;
          for(let y=0;y<h/2-radius;y++) {
            const rise=(h/2-y-.5)/radius-.85;
            const x=Math.floor(centre+radius*((dual ? 0 : .36)+.26*Math.min(rise,.72)));
            const i=4*(y*w+x);
            if(Math.abs(light[i+1]-dark[i+1])>2)armLeak++;
            armSamples++;
          }
          level.value=-1; v.draw(device,{noise:0});
        }
        return {missing,leaks,brightWall,interior,exterior,armLeak,armSamples,drift:drift/Math.max(1,exterior)};
      })()`);
      assert(result.interior > 1000, 'chart includes the tube interior');
      assert.equal(result.missing, 0, `${device}: continuous phosphor across the interior including binocular overlap`);
      assert(result.exterior > 0, 'chart includes scenery beyond the housing');
      // A lit tube draws the world brighter and takes the uncovered eye back down through the tone curve.
      // Antialiased edges blend in display space, so the odd edge pixel cannot round-trip exactly; the field must.
      assert(result.leaks <= Math.max(2, result.exterior * .001), `${device}: peripheral brightness at ${width}x${height} (${result.leaks} pixels off)`);
      // Within one 8-bit level: the round trip may move a grey level by a step, never the field.
      assert(Math.abs(result.drift) < 1, `${device}: mean peripheral brightness unchanged at ${width}x${height} (${result.drift.toFixed(2)})`);
      if (!device.startsWith('thermal')) {
        assert(result.armSamples > 4, 'mount reaches above the lens');
        assert.equal(result.armLeak, 0, 'no gap between the upper housing and the brow');
      }
      assert.equal(result.brightWall, 0, `${device}: dark eyecup immediately outside glass`);
      await screenshot(`${width}x${height}-${device}-chart`);
    }
    console.log(`PASS ${width}x${height}: eyepiece shape, centre, rim and peripheral exposure.`);
  }
  // Palette inversion/colour mapping must stay inside the same mask too.
  await load(1280, 760, true);
  const palettes = await evaluate(`(() => {
    const v=window.visionReview,results=[];
    for(let palette=0;palette<3;palette++){
      v.draw('none');
      v.world.scene.children[0].userData.heat=palette===1?'none':'body';
      v.draw('thermal-t2',{noise:0},{on:true,palette,warm:1,mount:1,fading:0,untilCalibration:0,calibrating:0});
      const {data,width:w,height:h}=v.pixels(),radius=.98*Math.max(w,h)/2;
      let leaks=0,inside=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*4,lit=Math.max(data[i],data[i+1],data[i+2])>2;
        if(lit){if(Math.hypot(x+.5-w/2,y+.5-h/2)>radius+1)leaks++;else inside++;}
      }
      results.push({palette,leaks,inside});
    }return results;
  })()`);
  for(const result of palettes){assert.equal(result.leaks,0,'thermal palette stays inside the lens');assert(result.inside>1000,'thermal palette shows a picture');}
  console.log('PASS all three thermal palettes: picture visible, black outside the circular aperture.');
  await load(1280, 760, true);
  const refraction = await evaluate(`(() => {
    const v=window.visionReview, results=[];
    for(const id of ['nvg-gen1','nvg-gen2','nvg-gen3']){
      v.draw(id,{noise:0,distortion:0}); const a=v.pixels();
      v.draw(id,{noise:0}); const b=v.pixels();
      let centre=0,edge=0,nc=0,ne=0;
      const dual=id==='nvg-gen3', radius=({ 'nvg-gen1':.62,'nvg-gen2':.72,'nvg-gen3':.89 })[id]*Math.min(a.width,a.height)/2;
      for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){
        const r=Math.hypot(Math.abs(x+.5-a.width/2-(dual ? 0 : .23*radius))-(dual ? .12*radius : 0),y+.5-a.height/2)/radius,i=(y*a.width+x)*4;
        const d=Math.abs(a.data[i+1]-b.data[i+1]);
        if(r<.3){centre+=d;nc++;}if(r>.75&&r<.95){edge+=d;ne++;}
      }
      results.push({id,centre:centre/nc,edge:edge/ne});
    }
    return results;
  })()`);
  for (const result of refraction) {
    assert(result.edge > 1, `${result.id}: refraction changes actual edge pixels`);
    assert(result.edge > result.centre * 4, `${result.id}: refraction stays peripheral`);
  }
  console.log('PASS peripheral refraction:', refraction);
  // Keep the world chart still while injecting a look turn. Any movement of the
  // chart, seam through the overlap, or drift of the helmet bracket is visible.
  for (const device of ['nvg-gen2', 'nvg-gen3']) {
    const turns = await evaluate(`(() => {
      const v=window.visionReview, device='${device}', dual=device==='nvg-gen3';
      const w=innerWidth, h=innerHeight, radius=(dual ? .89 : .72)*Math.min(w,h)/2;
      const centre=w/2+(dual ? 0 : .23*radius), extent=radius*(dual ? 1.12 : 1);
      const level=v.world.scene.children[0].material.uniforms.chartLevel;
      level.value=.32;
      let yaw=0, pitch=0;
      const draw=()=>v.draw(device,{noise:0},undefined,null,{yaw,pitch});
      function measure() {
        const {data}=v.pixels();
        const green=(x,y)=>data[(Math.floor(y)*w+Math.floor(x))*4+1];
        const edges=[];
        for(let x=Math.floor(centre-extent*1.09);x<centre+extent*1.09;x++){
          const i=4*(Math.floor(h/2)*w+x);
          if(data[i+1]>45 && data[i+1]>data[i]+3) edges.push(x);
        }
        return {left:edges[0],right:edges.at(-1),centre:green(centre,h/2),
          leftLight:green(centre-.84*extent,h/2),rightLight:green(centre+.84*extent,h/2),
          topLight:green(centre,h/2-.85*radius),bottomLight:green(centre,h/2+.85*radius)};
      }
      v.draw(device,{noise:0});draw();const rest=measure();
      for(let i=0;i<6;i++){yaw-=.12;draw();}const right=measure();
      for(let i=0;i<8;i++){yaw+=.12;draw();}const left=measure();
      for(let i=0;i<8;i++){pitch+=.12;draw();}const up=measure();
      for(let i=0;i<18;i++)draw();
      const settled=measure();
      level.value=-1;v.draw(device,{noise:0});
      const before=v.pixels().data;
      draw();yaw+=.18;draw();
      const after=v.pixels().data;
      let drift=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const r=Math.hypot(Math.abs(x-centre)-(dual ? .12*radius : 0),y-h/2)/radius;
        if(r<.55 || r>1.4) drift+=Math.abs(after[(y*w+x)*4+1]-before[(y*w+x)*4+1]);
      }
      return {radius,rest,right,left,up,settled,drift};
    })()`);
    const {radius,rest,right,left,up,settled,drift}=turns;
    for (const edge of ['left','right']) {
      assert(right[edge]<rest[edge] && left[edge]>rest[edge],device+' aperture trails and reverses on both sides '+JSON.stringify(turns));
      assert(Math.abs(left[edge]-rest[edge])<radius*.03 && Math.abs(right[edge]-rest[edge])<radius*.03,device+' bounded movement');
    }
    assert(right.leftLight<rest.leftLight-3 && left.rightLight<rest.rightLight-3,device+' trailing crescent reverses');
    assert(up.bottomLight<rest.bottomLight-3 && up.topLight>=rest.topLight-1,device+' upward turn shades lower rim');
    assert.deepEqual(settled,rest,device+' settles back to neutral');
    assert.equal(drift,0,device+' stable scenery at centre and beyond the rim');
    console.log('PASS turn, reversal and recovery',device,right.left-rest.left,left.left-rest.left);
  }
  const response = await evaluate(`(() => {
    const v=window.visionReview, level=v.world.scene.children[0].material.uniforms.chartLevel;
    function sample(state) {
      v.draw('nvg-gen2',{noise:0},state);
      const {data,width,height}=v.pixels(), i=4*(width*(height/2)+width/2);
      return {green:data[i+1],red:data[i],outside:data[4*(width*(height/2)+3)+1]};
    }
    const levels=[0,.06,.24,.95].map(value=>{level.value=value;return sample();});
    const off={on:false,mount:1,tube:1,warm:1,fading:.8,palette:0,calibrating:0};
    level.value=.1;const dark=sample(off);
    level.value=.8;const light=sample(off);
    level.value=-1;
    return {levels,dark,light};
  })()`);
  const [black,shade,ground,light]=response.levels;
  assert(black.green<3 && shade.green>black.green+20 && ground.green>shade.green+30, 'shadow and ground remain distinct');
  assert(light.green>ground.green+20 && light.red/light.green>ground.red/ground.green+.2, 'highlights wash toward pale phosphor');
  assert.equal(response.dark.green,response.light.green,'afterglow holds the last tube image');
  assert(response.light.outside>response.dark.outside+50,'the uncovered eye stays live during afterglow');
  const focus = await evaluate(`(() => {
    const v=window.visionReview, values=[];
    for(const placement of ['far','near']){
      v.draw('nvg-gen3',{noise:0},undefined,placement);
      const {data,width:w,height:h}=v.pixels();
      let contrast=0,background=0;
      for(let x=w/2-60;x<w/2+60;x++){
        const i=((h/2)*w+x)*4;
        contrast+=Math.abs(data[i+1]-data[i+9]);
        background+=data[i+1+w*4*100];
      }
      values.push({contrast,background});
    }
    return values;
  })()`);
  assert(focus[0].contrast>1000 && focus[1].contrast<focus[0].contrast*.55,'close equipment loses fine contrast');
  assert.equal(focus[0].background,focus[1].background,'landscape keeps its focus');
  console.log('PASS foreground focus:',focus);
  await load(1280, 760, false);
  for (const device of ['nvg-gen1', 'nvg-gen2', 'nvg-gen3']) {
    await evaluate(`window.visionReview.draw('${device}')`); await screenshot(device);
  }
  // Review both thermal tiers in the real city after measuring their masks.
  for (const device of ['thermal-t1', 'thermal-t2']) {
    await evaluate(`window.visionReview.draw('${device}')`); await screenshot(device);
  }
  assert.deepEqual(errors, [], 'no page or shader errors');
  await fs.writeFile(new URL('validation.json', output), JSON.stringify({ refraction, palettes, errors }, null, 2));
  console.log(`PASS city views and thermal regressions. Screenshots in ${output.pathname}`);
} finally {
  ws.close(); await fetch(`${chrome}/json/close/${tab.id}`).catch(() => {});
}
