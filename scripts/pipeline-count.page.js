// Runs in the game page (PIPELINES=1 on profile-training-draws.mjs): estimates how many distinct Metal render
// pipelines one frame needs. A pipeline is a shader program on one kind of target with one vertex layout and one
// blend state; Chrome's Metal layer keeps at most 96 and rebuilds the rest every frame (docs/PIPELINE-BUDGET.md).
// The estimate reads a few short of the real count: frames start to stall at about 90 here.
// `__pipes()` gives the last frame's totals, `__pipeTargets()` the split by kind of target.
(()=>{const P=WebGL2RenderingContext.prototype;let n=0;const id=o=>o?(o.__id??=++n):0;
let prog=null,vao=null,fb=null,blend=false,bf='1,0,1,0',be='a,a',mask='1111',a2c=false,busy=false;
const C=window.__pl={now:new Map,last:null,fbSig:new Map,vaoSig:new Map};
const wrap=(name,f)=>{const o=P[name];P[name]=function(...a){if(!busy)f.call(this,a);return o.apply(this,a)}};
wrap('useProgram',a=>prog=a[0]);wrap('bindVertexArray',a=>vao=a[0]);wrap('bindFramebuffer',a=>{if(a[0]!==0x8CA8)fb=a[1]});
wrap('enable',a=>{if(a[0]===0x0BE2)blend=true;if(a[0]===0x809E)a2c=true});wrap('disable',a=>{if(a[0]===0x0BE2)blend=false;if(a[0]===0x809E)a2c=false});
wrap('blendFunc',a=>bf=[a[0],a[1],a[0],a[1]].join());wrap('blendFuncSeparate',a=>bf=a.join());wrap('blendEquation',a=>be=a[0]+','+a[0]);wrap('blendEquationSeparate',a=>be=a.join());
wrap('colorMask',a=>mask=a.map(Number).join(''));
const fbSig=gl=>{const k=id(fb);if(!fb)return 'canvas';let s=C.fbSig.get(k);if(s)return s;busy=true;const F=gl.DRAW_FRAMEBUFFER,q=(att,p)=>{try{return gl.getFramebufferAttachmentParameter(F,att,p)}catch{return '?'}};
const part=att=>q(att,gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE)===gl.NONE?'-':[q(att,gl.FRAMEBUFFER_ATTACHMENT_RED_SIZE),q(att,gl.FRAMEBUFFER_ATTACHMENT_ALPHA_SIZE),q(att,gl.FRAMEBUFFER_ATTACHMENT_DEPTH_SIZE),q(att,gl.FRAMEBUFFER_ATTACHMENT_STENCIL_SIZE),q(att,gl.FRAMEBUFFER_ATTACHMENT_COMPONENT_TYPE)].join('/');
s=[part(gl.COLOR_ATTACHMENT0),part(gl.DEPTH_ATTACHMENT),part(gl.STENCIL_ATTACHMENT),'s'+gl.getParameter(gl.SAMPLES)].join(' ');busy=false;C.fbSig.set(k,s);return s};
const vaoSig=gl=>{const k=id(prog)+':'+id(vao);let s=C.vaoSig.get(k);if(s)return s;busy=true;const out=[],count=gl.getProgramParameter(prog,gl.ACTIVE_ATTRIBUTES);
for(let i=0;i<count;i++){const a=gl.getActiveAttrib(prog,i),loc=gl.getAttribLocation(prog,a.name);if(loc<0)continue;const span=a.type===gl.FLOAT_MAT4?4:a.type===gl.FLOAT_MAT3?3:1;
for(let j=0;j<span;j++){const l=loc+j,g=p=>gl.getVertexAttrib(l,p);out.push(l+':'+(g(gl.VERTEX_ATTRIB_ARRAY_ENABLED)?[g(gl.VERTEX_ATTRIB_ARRAY_SIZE),g(gl.VERTEX_ATTRIB_ARRAY_TYPE),+g(gl.VERTEX_ATTRIB_ARRAY_NORMALIZED),g(gl.VERTEX_ATTRIB_ARRAY_STRIDE),gl.getVertexAttribOffset(l,gl.VERTEX_ATTRIB_ARRAY_POINTER),g(gl.VERTEX_ATTRIB_ARRAY_DIVISOR)].join('.'):'const'))}}
s=out.sort().join(' ');busy=false;C.vaoSig.set(k,s);return s};
for(const d of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])wrap(d,function(a){if(!prog)return;const top=a[0]===0?'p':a[0]<4?'l':'t';
const key=[id(prog),fbSig(this),vaoSig(this),blend?bf+'|'+be:'off',mask,a2c?'a2c':'',top].join(' # ');C.now.set(key,(C.now.get(key)||0)+1)});
const tick=()=>{if(C.now.size>20)C.last=C.now;C.now=new Map;requestAnimationFrame(tick)};requestAnimationFrame(tick);
window.__pipes=()=>{const keys=[...C.last.keys()].map(k=>k.split(' # '));const u=i=>new Set(keys.map(k=>k[i])).size;
return JSON.stringify({pipelines:keys.length,programs:u(0),programTarget:new Set(keys.map(k=>k[0]+k[1])).size,targets:u(1),layouts:u(2),blends:u(3)})};
window.__pipeTargets=()=>{const by=new Map;for(const [k,d] of C.last){const t=k.split(" # ")[1],e=by.get(t)||[0,0];e[0]++;e[1]+=d;by.set(t,e)}return [...by].map(([t,e])=>e[0]+" pipelines, "+e[1]+" draws on "+t).join(" | ")};
return 'ok'})()
