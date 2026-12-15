/* ---------- sound ---------- */
let ac,nb,ir;
function audioInit(){if(ac||!S.sound)return;try{ac=new(window.AudioContext||webkitAudioContext)();const n=ac.sampleRate*10|0;nb=ac.createBuffer(2,n,ac.sampleRate);
  for(let c=0;c<2;c++){const d=nb.getChannelData(c);let b=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;b=(b+.02*w)/1.02;d[i]=b*3.5+w*.06}}
  const m=ac.sampleRate*5|0,ib=ac.createBuffer(2,m,ac.sampleRate);for(let c=0;c<2;c++){const d=ib.getChannelData(c);let l=0;for(let i=0;i<m;i++){const t=i/m;l+=(Math.random()*2-1-l)*mix(.4,.03,Math.sqrt(t));d[i]=l*Math.exp(-t*5)}}
  ir=ac.createConvolver();ir.buffer=ib;const lim=ac.createDynamicsCompressor();lim.threshold.value=-10;lim.ratio.value=12;ac.out=ac.createGain();ac.out.gain.value=.9;ac.out.connect(lim);lim.connect(ac.destination);const wet=ac.createGain();wet.gain.value=1.2;ir.connect(wet);wet.connect(ac.out)}catch{ac=null}}
function boom(dp,d,W){if(!ac||!S.sound)return;ac.resume();const t=ac.currentTime+.02,a=clamp(.12+Math.sqrt(dp)*1.1,0,1.4),len=clamp(3+W**.22*2.2,3,9.5),cut=clamp(16000/(1+d/700),130,14000);
  const src=(g0,f,pts,rate=1)=>{const s=ac.createBufferSource();s.buffer=nb;s.playbackRate.value=rate;const l=ac.createBiquadFilter();l.type='lowpass';l.frequency.setValueAtTime(f,t);l.frequency.exponentialRampToValueAtTime(Math.max(45,f*.12),t+len*.6);const g=ac.createGain();g.gain.setValueAtTime(0,t);pts.forEach(([x,y])=>g.gain.linearRampToValueAtTime(y*g0,t+x));s.connect(l);l.connect(g);g.connect(ac.out);g.connect(ir);s.start(t,Math.random()*.4,len+.1)};
  const rise=clamp(d/4e5,.002,.08);src(a*2.4,cut,[[rise,1],[rise+.05,.45],[.5,.28],[1.2,.34],[len*.6,.12],[len,0]]);src(a*3,Math.min(cut,420),[[rise,1],[.9,.6],[2,.7],[len*.7,.25],[len,0]],.55);
  const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(58,t);o.frequency.exponentialRampToValueAtTime(19,t+1.6);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a*1.1,t+rise+.01);g.gain.exponentialRampToValueAtTime(.001,t+2.6);o.connect(g);g.connect(ac.out);o.start(t);o.stop(t+2.7);}

/* ---------- controls ---------- */
const K={};
const fW=W=>W<1?(W*1000).toPrecision(W<.1?2:3).replace(/\.0+$/,'')*1+' t':W<1000?+W.toPrecision(3)+' kt':+(W/1000).toPrecision(3)+' Mt';
const fD=m=>Math.abs(m)<1000?Math.round(m)+' m':(m/1000).toFixed(Math.abs(m)<1e4?1:0)+' km';
const h2s=h=>h<0?-Math.sqrt(-h/500):Math.cbrt(h/1e5),s2h=s=>s<0?-500*s*s:1e5*s**3;
const fH=h=>h<-.5?fD(-h)+(S.env===2?' under water':' buried'):h<5?'Surface':fD(h);
const fT=t=>{t=((t%24)+24)%24;const h=t|0,m=Math.round((t-h)*60)%60;return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')};
const SL={W:{get:()=>Math.log10(S.W),set:v=>S.W=10**v,f:()=>fW(S.W)},h:{get:()=>h2s(S.h),set:v=>S.h=s2h(v),f:()=>fH(S.h)},num:{f:()=>S.num},spread:{f:()=>fD(S.spread)},tod:{f:()=>fT(S.tod)},rh:{f:()=>Math.round(S.rh*100)+'%'},wind:{f:()=>Math.round(S.wind)+' m/s'},dist:{get:()=>Math.log10(S.dist),set:v=>S.dist=10**v,f:()=>fD(S.dist*1000)},ev:{f:()=>(S.ev>0?'+':'')+S.ev.toFixed(1)+' EV'},rs:{f:()=>Math.round(S.rs*100)+'%'}};
function sync(){for(const k in SL){const e=$('#'+k),s=SL[k];e.value=s.get?s.get():S[k];$('#o-'+k).textContent=s.f()}
  document.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',String(S[b.dataset.k])===b.dataset.v));
  $('#l-spread').hidden=S.num<2;last.sun=null;}
for(const k in SL)$('#'+k).addEventListener('input',e=>{const v=+e.target.value;SL[k].set?SL[k].set(v):S[k]=v;if(k==='rs')save();sync()});
document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;let v=b.dataset.v;if(v==='true')v=!S[k];else if(k==='env')v=+v;
  if(k==='cam'&&v==='fly'&&S.cam!=='fly'&&last.c){cam.fy=Math.atan2(last.c.f[0],last.c.f[2]);cam.fp=Math.asin(last.c.f[1])}
  S[k]=v;if(k==='q'){save();reset();dyn=1}if(k==='env'){reset();if(v===1||v===4){}}if(k==='cam'){cam.ox=cam.oy=0;cam.zoom=1}if(b.dataset.v==='true')b.setAttribute('aria-pressed',S[k]);sync()});
const ps=$('#pre');PRE.forEach((p,i)=>ps.add(new Option(p.n,i)));
function preset(i){const p=PRE[i];Object.assign(S,{W:p.W,h:p.h,env:p.env,tod:p.tod,rh:p.rh,wind:p.wind,cam:p.cam,dist:p.d,num:p.num||1,spread:p.spread||3000});Object.assign(cam,{yaw:.6,pitch:p.cam==='orbit'?.05:.07,zoom:1,ox:0,oy:0,scale:p.d*1000,ty:p.h>0?p.h*.6+p.d*35:p.d*60,tx:0,tz:0});ps.value=i;reset();sync()}
ps.onchange=()=>preset(+ps.value);
$('#go').onclick=()=>{if(S.dets.length)reset();detonate()};$('#rst').onclick=reset;$('#pause').onclick=()=>{S.paused=!S.paused;$('#pause').textContent=S.paused?'Resume':'Pause'};
$('#fold').onclick=()=>{const p=document.body.classList.toggle('min');$('#fold').setAttribute('aria-expanded',!p)};
addEventListener('keydown',e=>{if(e.target.tagName==='SELECT')return;K[e.code]=1;if(e.repeat)return;
  if(e.code==='Space'){e.preventDefault();$('#go').click()}else if(e.code==='KeyR')reset();else if(e.code==='KeyP')$('#pause').click();else if(e.code==='KeyH')document.body.classList.toggle('bare')});
addEventListener('keyup',e=>K[e.code]=0);addEventListener('blur',()=>{for(const k in K)K[k]=0});
const pts=new Map();let pinch=0;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);document.activeElement?.blur?.()};
cv.onpointerup=cv.onpointercancel=e=>{pts.delete(e.pointerId);pinch=0};
cv.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d;return}
  const k=.0035;if(S.cam==='orbit'){cam.yaw-=dx*k;cam.pitch=clamp(cam.pitch+dy*k,-.02,1.5)}else if(S.cam==='ground'){cam.ox+=dx*k*.7;cam.oy+=dy*k*.7}else{cam.fy+=dx*k*.7;cam.fp=clamp(cam.fp+dy*k*.7,-1.5,1.5)}};
const zoom=f=>{if(S.cam==='orbit')cam.zoom=clamp(cam.zoom*f,.04,12);else if(S.cam==='ground'){S.dist=clamp(S.dist*f,.1,300);sync()}};
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0012))},{passive:false});
cv.ondblclick=e=>{const c=last.c,x=e.clientX/cv.clientWidth*2-1,y=1-e.clientY/cv.clientHeight*2,d=V.add(c.f,V.add(V.mul(c.r,x),V.mul(c.u,y)));if(d[1]>=-1e-4)return;const t=-c.p[1]/d[1],p=V.add(c.p,V.mul(d,t));if(Math.hypot(p[0],p[2])<2e5){audioInit();drop(p[0],p[2])}};
function hud(){const D=S.dets[0];document.body.classList.toggle('live',!!D);if(!D){$('#hud').hidden=true;return}$('#hud').hidden=false;
  const t=S.t,c=last.c?.p||[0,0,0];let dp=0,arr=1e9;for(const D of S.dets){const d=Math.hypot(c[0]-D.x,c[1]-D.h,c[2]-D.z);dp=Math.max(dp,tabAt(D.T,d,1));arr=Math.min(arr,tabAt(D.T,d,0)-D.t)}
  $('#h-t').textContent=t<60?t.toFixed(t<10?2:1)+' s':(t/60|0)+':'+String(Math.floor(t%60)).padStart(2,'0');
  $('#h-top').textContent=top?fD(top):'–';$('#h-r').textContent=fD(frontR(D.T,D.t));$('#h-p').textContent=(dp*14.7).toFixed(dp<.07?2:1)+' psi';$('#h-a').textContent=arr>0?'in '+arr.toFixed(arr<10?1:0)+' s':'passed';
  $('#h-s').textContent=(S.paused?0:speedNow()).toFixed(1)+'×';$('#h-f').textContent=Math.round(1000/ema)+' fps';}
function fail(m){$('#load').hidden=true;const f=$('#fail');f.hidden=false;f.textContent=m}
(async()=>{try{await initGPU();camera(0.01);preset(0);$('#load').hidden=true;window.__ready=1;if(!window.__manual)requestAnimationFrame(loop)}catch(e){console.error(e);window.__fail=String(e);fail(String(e).includes('nogpu')?'This needs WebGPU. Open it in current Chrome or Edge on a PC with graphics acceleration turned on.':'Could not start the renderer: '+(e.message||e))}})();
