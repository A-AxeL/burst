// listens in on every place, day and night, quiet, burning, hit and afterwards, and fails if a sound plays that does not belong there
const {chromium}=require(process.env.PW||'playwright');const path=require('path');
const any=['siren','siren2'],OK={0:['stepDirt'],1:['glass*','fire','crackle','embers','street','birds3','crickets','dogs*','truck','horn*','metal*','creak*','tree1','stepDirt','stepRoad'],2:['sea1','sea2'],3:['stepSnow'],4:['fire','crackle','embers','birds*','crickets','crows','snap*','leaves','tree1','stepWood','stepDirt']};
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=swiftshader','--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const p=await b.newPage({viewport:{width:160,height:120}});let bad=0;p.on('pageerror',e=>{bad++;console.log('PE',e.message)});p.on('console',m=>{if(/error|warn/.test(m.type())){bad++;console.log(m.text().slice(0,300))}});
await p.addInitScript(()=>{window.__manual=1});await p.goto('file://'+path.resolve(__dirname,'../dist/test.html'));await p.waitForFunction(()=>window.__ready,null,{timeout:100000});
const r=await p.evaluate(async()=>{await __T.init(48,15,'1');await __T.r(.1);return __T.ev(`(async()=>{audioInit();for(let i=0;i<80&&Object.keys(CL).length<Object.keys(SND).length;i++)await new Promise(r=>setTimeout(r,100));
 const out={clips:Object.keys(CL).length,of:Object.keys(SND).length};const heard={};let e=0;window.__clip=k=>heard[e].add(k);const real=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'currentTime');let off=0;Object.defineProperty(ac,'currentTime',{get:()=>real.get.call(ac)+off});
 for(const k in A.lp){const s=A.lp[k].set;A.lp[k].set=(v,...a)=>{if(v>.004)heard[e].add(k);s(v,...a)}}
 S.cam='ground';S.paused=false;S.siren=true;for(e=0;e<5;e++){heard[e]=new Set();S.env=e;for(const tod of[2,12]){S.tod=tod;S.dets=[];S.t=0;Object.assign(OB,{qr:0,q:0,dp:0,t:-1,wind:0,dust:0,conc:0,br:0});cam.vel=[3,0,0];A.next=A.song=0;
  const run=n=>{for(let i=0;i<n;i++){off+=.5;soundFrame(.1)}};run(300);S.dets=[{x:0,z:0,h:0,t:1,type:0}];S.t=1;OB.qr=25;OB.q=20;run(20);OB.qr=0;OB.dust=.03;for(const dp of[.03,.12,.4]){OB.dp=dp;OB.t=1;hit(dp,3000,100)}OB.t=20;S.t=30;run(400)}}
 // a mile up nothing from the ground may be heard, neither new nor still playing
 out.high={};for(const env of[1,4]){e='h'+env;heard[e]=new Set();S.env=env;S.siren=true;S.cam='fly';const y0=last.c.p[1];last.c.p[1]=groundY(last.c.p[0],last.c.p[2])+1600;S.dets=[{x:0,z:0,h:0,t:1,type:0}];S.t=30;OB.qr=0;OB.q=20;OB.wind=0;OB.dp=.3;OB.t=20;A.next=0;for(let i=0;i<40;i++){off+=.5;soundFrame(.1)}heard[e].clear();hit(.3,3000,100);for(let i=0;i<300;i++){off+=.5;soundFrame(.1)}out.high[env]=[...heard[e]];delete heard[e];last.c.p[1]=y0}OB.q=0;OB.dp=0;OB.t=-1
 // a reset silences what is still to come
 off+=60;await new Promise(r=>setTimeout(r,300));e=1;S.env=1;S.cam='ground';hit(.3,3000,100);out.live=A.live.size;reset();out.after=A.live.size;
 S.dets=[];out.heard=Object.fromEntries(Object.entries(heard).map(([k,v])=>[k,[...v].sort()]));return out})()`)});
const m=(l,k)=>l.some(x=>x.endsWith('*')?k.startsWith(x.slice(0,-1)):x===k);
for(const e in r.heard){const wrong=r.heard[e].filter(k=>!m([...any,...OK[e]],k));if(wrong.length)bad++;console.log(['desert','city','ocean','snow','forest'][e],r.heard[e].join(' '),wrong.length?'WRONG: '+wrong:'')}
for(const k in r.high)if(r.high[k].length){bad++;console.log('a mile up',k,r.high[k].join(' '),'WRONG')}
if(!(r.live>10)||r.after){bad++;console.log('after reset',r.live,r.after,'WRONG')}else console.log('reset silenced',r.live);
console.log('loaded',r.clips,'of',r.of,bad||r.clips!==r.of?'FAIL':'ok');await b.close();process.exit(bad?1:0)})().catch(e=>{console.log(String(e).slice(0,900));process.exit(1)})
