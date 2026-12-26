// What each festive gun skin adds to a shot. Lists the batch by default; --generate spends credits through cached once-only ElevenLabs
// receipts and never retries a paid attempt; --publish prepares the recordings offline.
// node --experimental-strip-types --env-file-if-exists=.env --env-file-if-exists=.env.local scripts/festive-shot-sfx.mjs --generate
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {once,usage} from './encik-batch.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),directory=path.join(root,'.cache/festive-shot-sfx');
const output=path.join(root,'public/audio/festive'),run=promisify(execFile),ffmpeg=process.env.FFMPEG??path.join(root,'promo/node_modules/ffmpeg-static/ffmpeg');
const RATE=44100,hash=b=>createHash('sha256').update(b).digest('hex'),writeJson=(p,v)=>fs.writeFile(p,JSON.stringify(v,null,2)+'\n');
const dry='Starts at once. Loud, close and clear. Dry, no music, no voice, no background.';
// `note` marks one struck or plucked note, which the game plays at different pitches, one for each shot; `max` is the longest kept.
const sounds=[
 {skin:'skin-jumper',seconds:.8,max:.55,text:'A strap of sleigh bells shaken once, hard: a bright quick jingle of many small bells.'},
 {skin:'skin-candy',seconds:.6,max:.4,text:'A hard candy cane snapped in two: one crisp brittle sugar crack with a few tiny bits falling.'},
 {skin:'skin-giftwrap',seconds:.7,max:.5,text:'Gift wrapping paper ripped open with one fast tear.'},
 {skin:'skin-lightup',seconds:1,max:.6,note:true,text:'One single note on a glockenspiel struck with a hard mallet: a clear glassy bell tone. One note only.'},
 {skin:'skin-mandarin',seconds:.6,max:.4,text:'A ripe orange squeezed hard in a fist: one short wet juicy squelch with a spurt.'},
 {skin:'skin-tart',seconds:.6,max:.4,text:'One bite through a buttery shortbread biscuit: a dry crumbly crunch with crumbs scattering.'},
 {skin:'skin-redpacket',seconds:.8,max:.55,text:'A small handful of heavy metal coins dropped onto a pile of coins: a bright quick clink and jingle.'},
 {skin:'skin-firecracker',seconds:.8,max:.55,text:'A short string of small Chinese firecrackers going off: five or six very fast sharp pops.'},
 {skin:'skin-ketupat',seconds:.8,max:.5,note:true,text:'One single note on an angklung, the Indonesian bamboo rattle, shaken once: a hollow tuned bamboo rattle. One note only.'},
 {skin:'skin-lapis',seconds:.6,max:.45,text:'A big block of jelly slapped once so that it wobbles: a soft wet slap and a quick rubbery wobble.'},
 {skin:'skin-songket',seconds:1,max:.6,note:true,text:'One single note on a gamelan bonang, a small bronze kettle gong hit with a padded stick: a warm shimmering bronze tone. One note only.'},
 {skin:'skin-pelita',seconds:.7,max:.5,text:'An oil lamp catching fire: one quick soft whoomph of flame.'},
 {skin:'skin-flats',seconds:1,max:.6,text:'An old apartment block lift arriving: one clear electronic bell ding. One ding only.'},
 {skin:'skin-playground',seconds:.6,max:.35,text:'Two small ceramic mosaic tiles knocked together: a quick bright clink.'},
 {skin:'skin-vanda',seconds:1,max:.6,note:true,text:'One single string plucked on a concert harp: a clear warm note. One note only.'},
 {skin:'skin-fireworks',seconds:.9,max:.6,text:'A tiny firework: a very short rising whistle and then one crackling pop.'},
 {skin:'skin-murukku',seconds:.6,max:.4,text:'One loud bite through a very crunchy deep-fried rice snack: a hard crisp crunch.'},
 {skin:'skin-marigold',seconds:.7,max:.5,note:true,text:'One single stroke on a tabla, the open ringing right-hand drum note. One stroke only.'},
 {skin:'skin-saree',seconds:.7,max:.5,text:'A stack of thin gold bangles on a wrist shaken once: a light bright metal jangle.'},
 {skin:'skin-peacock',seconds:1,max:.6,note:true,text:'One single string plucked hard on a sitar: a bright buzzing twang. One note only.'},
 {skin:'skin-lantern',seconds:.6,max:.4,text:'Knuckles knock twice, fast, on a big hollow pumpkin: two deep hollow thuds.'},
 {skin:'skin-bones',seconds:.6,max:.35,note:true,text:'One single wooden xylophone bar hit with a hard mallet: a dry hollow bony clack with a clear pitch. One note only.'},
 {skin:'skin-widow',seconds:.7,max:.45,note:true,text:'One single violin string plucked hard, pizzicato, in an eerie horror film: a short tense dark note. One note only.'},
 {skin:'skin-pontianak',seconds:1,max:.6,text:'A quick ghostly wail in a horror film: a high airy falling sigh of wind, gone in half a second.'},
];
const take=(s,n,text=s.text)=>({id:`${s.skin.replace('skin-','festive-')}-${n}`,sound:s,request:{model_id:'eleven_text_to_sound_v3',duration_seconds:s.seconds,prompt_influence:.65,text:`${text} ${dry}`}});
// Unusable takes go here with one reworded replacement each. Their receipts stay in the cache.
// Noise where the pops should be, silence, a whistle that fell instead of rising, and a tabla stroke with no attack.
const rejected=new Set(['festive-firecracker-1','festive-firecracker-2','festive-playground-1','festive-fireworks-1','festive-fireworks-2','festive-marigold-1']),named=skin=>sounds.find(s=>s.skin===skin);
const replacements=[
 take(named('skin-firecracker'),3,'Pop pop pop pop pop: five separate small firecrackers bang one after another in half a second, each a sharp dry snap like a cap gun.'),
 take(named('skin-firecracker'),4,'A cap gun fired five times very fast: five separate sharp dry snaps in a row, close to the microphone.'),
 take(named('skin-playground'),3,'Loud close: a small ceramic tile tapped hard twice against another: two quick bright clinks.'),
 take(named('skin-fireworks'),3,'A tiny whistling rocket: a quick whistle sliding UP from low to high in a third of a second, then one sharp crackling pop.'),
 take(named('skin-fireworks'),4,'A slide whistle blown quickly upwards, low to high, ending in one small firecracker pop.'),
 take(named('skin-marigold'),3,'Loud close: a tabla drum hit once with the fingers: a sharp slap and then a clear ringing drum note. One hit only.'),
];
// Bought but not played: noise, silence, or the weaker of two notes, since a tune needs every note from one instrument.
const unused=new Set(['festive-firecracker-3','festive-playground-3','festive-fireworks-4','festive-marigold-3','festive-lightup-1','festive-ketupat-1','festive-songket-1','festive-vanda-2','festive-peacock-1','festive-bones-1','festive-widow-1']);
// One clean recorded snap or clink, laid down several times: [seconds in, speed, loudness].
const strings={'festive-firecracker-4':[[0,1,1],[.07,1.12,.8],[.12,.93,.95],[.2,1.2,.7],[.25,1.04,.9],[.34,.9,.75]],'festive-playground-2':[[0,1,1],[.07,1.14,.75]]};
const requests=[...sounds.flatMap(s=>[1,2].map(n=>take(s,n))),...replacements].filter(r=>!rejected.has(r.id)),estimate=Math.ceil(requests.reduce((sum,r)=>sum+r.request.duration_seconds*10,0));
const tooLong=requests.find(r=>r.request.text.length>450);if(tooLong)throw Error('Sound prompt exceeds 450 characters: '+tooLong.id);
if(estimate>500)throw Error('Invalid bounded sound batch.');
console.log(JSON.stringify({requests:requests.length,estimatedCredits:estimate}));
if(process.argv.includes('--generate')){
 const key=process.env.ELEVENLABS_API_KEY;if(!key?.trim())throw Error('ELEVENLABS_API_KEY is not configured.');
 const before=await usage(key);if(before.limit-before.used<estimate*2)throw Error('Insufficient included credits for the bounded batch.');
 await fs.mkdir(directory,{recursive:true});console.log(JSON.stringify({used:before.used,limit:before.limit}));
 try{for(const item of requests){const receipt=await once({directory,id:item.id,request:item.request,endpoint:'https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128',key,binary:true});if(receipt.status!=='complete')console.log(JSON.stringify({id:item.id,status:receipt.status}));}}
 finally{const after=await usage(key).catch(()=>null);console.log(JSON.stringify({used:after?.used,observedCreditChange:after?after.used-before.used:null}));}
}
async function decode(file){const {stdout}=await run(ffmpeg,['-v','error','-i',file,'-ac','1','-ar',String(RATE),'-f','f32le','-'],{encoding:'buffer',maxBuffer:1<<26});return new Float32Array(stdout.buffer.slice(stdout.byteOffset,stdout.byteOffset+stdout.byteLength));}
if(process.argv.includes('--publish')){
 await fs.rm(output,{recursive:true,force:true});await fs.mkdir(output,{recursive:true});const skins={},receipts=[];
 for(const item of requests){
  if(unused.has(item.id))continue;
  const receipt=JSON.parse(await fs.readFile(path.join(directory,item.id+'.json'),'utf8'));if(receipt.status!=='complete')throw Error(item.id+': incomplete paid request; inspect before any retry');
  const source=path.join(directory,item.id+'.mp3');if(hash(await fs.readFile(source))!==receipt.sha256)throw Error('Source checksum mismatch');
  const pcm=await decode(source);let peak=0;for(const x of pcm)peak=Math.max(peak,Math.abs(x));
  // From 1 ms before the attack, to where it has died away or the most a shot has room for.
  const start=Math.max(0,pcm.findIndex(x=>Math.abs(x)>peak*.16)-44);let end=pcm.length-1;while(end>start&&Math.abs(pcm[end])<peak*.01)end--;
  let clip=pcm.slice(start,Math.min(end+1,start+Math.round(item.sound.max*RATE)));const string=strings[item.id];
  if(string){const one=clip;clip=new Float32Array(Math.round(item.sound.max*RATE));for(const [at,speed,level] of string){const from=Math.round(at*RATE);for(let i=0;i*speed<one.length-1&&from+i<clip.length;i++){const p=i*speed,k=Math.floor(p);clip[from+i]+=level*(one[k]+(one[k+1]-one[k])*(p-k));}}}
  let energy=0,rms=0,cp=0,at=0;
  for(let i=0;i<clip.length;i++){energy+=clip[i]**2-(i>=2205?clip[i-2205]**2:0);const now=Math.sqrt(Math.max(0,energy)/2205);if(now>rms){rms=now;at=i;}cp=Math.max(cp,Math.abs(clip[i]));}
  // As loud as the gun's own take (loudest 50 ms at -12 dBFS RMS), so the mix is set in one place, in the game.
  const gain=Math.min(.25/rms,.95/cp);for(let i=0;i<clip.length;i++)clip[i]*=gain*Math.min(1,i/22)*Math.min(1,(clip.length-1-i)/2205);
  const raw=path.join(directory,item.id+'.f32'),prepared=path.join(directory,item.id+'-prepared.mp3');await fs.writeFile(raw,Buffer.from(clip.buffer,clip.byteOffset,clip.byteLength));
  await run(ffmpeg,['-v','error','-y','-f','f32le','-ar',String(RATE),'-ac','1','-i',raw,'-c:a','libmp3lame','-b:a','96k',prepared]);
  const bytes=await fs.readFile(prepared),sha256=hash(bytes),file=`${item.id}-${sha256.slice(0,10)}.mp3`;await fs.writeFile(path.join(output,file),bytes);
  const seconds=Number((clip.length/RATE).toFixed(3));(skins[item.sound.skin]??=[]).push({file,seconds});receipts.push({id:item.id,file,sourceSha256:receipt.sha256,outputSha256:sha256,seconds,gain:Number(gain.toFixed(3)),sourcePeak:Number(peak.toFixed(3))});
  console.log(`${item.id.padEnd(24)} ${String(seconds).padEnd(6)} starts @${String(Math.round(start/44.1)).padEnd(4)} loudest @${String(Math.round(at/44.1)).padEnd(4)} gain ${gain.toFixed(2).padEnd(6)} srcPeak ${peak.toFixed(3)}`);
 }
 await fs.mkdir(path.join(root,'src/audio/festive'),{recursive:true});
 await writeJson(path.join(root,'src/audio/festive/manifest.json'),{version:1,provider:'ElevenLabs',model:'eleven_text_to_sound_v3',processing:'44100 Hz mono, trimmed to 1 ms before the attack, loudest 50 ms at -12 dBFS RMS, 96 kbps MP3',skins,sources:receipts});
}
