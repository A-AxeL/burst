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
const fS=x=>(x<.1?x.toFixed(3).replace(/0$/,''):x<10?+x.toFixed(2):Math.round(x))+'×';
const SPD=[.01,.02,.05,.1,.25,.5,1,2,5,10,20,50,100];
function stepSpeed(d){const c=S.speed==='auto'?Math.max(rate,.01):+S.speed;S.speed=d>0?SPD.find(x=>x>c*1.02)??100:[...SPD].reverse().find(x=>x<c*.98)??.01;sync()}
const HELP={orbit:'Drag to turn, right-drag to pan, wheel to zoom, WASD and Q/E to move the pivot.',ground:'Drag to look, WASD to walk, wheel to zoom the lens, right-click to lock the mouse.',fly:'Drag to look, WASD and Q/E to fly, Shift faster, Ctrl slower, wheel sets speed, right-click to lock the mouse.'};
const SL={W:{get:()=>Math.log10(S.W),set:v=>S.W=10**v,f:()=>fW(S.W)},h:{get:()=>h2s(S.h),set:v=>S.h=s2h(v),f:()=>fH(S.h)},num:{f:()=>S.num},spread:{f:()=>fD(S.spread)},tod:{f:()=>fT(S.tod)},rh:{f:()=>Math.round(S.rh*100)+'%'},wind:{f:()=>Math.round(S.wind)+' m/s'},dist:{get:()=>Math.log10(S.dist),set:v=>S.dist=10**v,f:()=>fD(S.dist*1000)},fov:{get:()=>FOV[S.cam],set:v=>FOV[S.cam]=v,f:()=>Math.round(FOV[S.cam])+'°'},spd:{get:()=>Math.log10(S.speed==='auto'?Math.max(rate,.01):+S.speed),set:v=>S.speed=+(10**v).toPrecision(2),f:()=>S.speed==='auto'?'Auto':fS(+S.speed)},ev:{f:()=>(S.ev>0?'+':'')+S.ev.toFixed(1)+' EV'},rs:{f:()=>Math.round(S.rs*100)+'%'}};
function sync(){for(const k in SL){const e=$('#'+k),s=SL[k];e.value=s.get?s.get():S[k];$('#o-'+k).textContent=s.f()}
  document.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',String(S[b.dataset.k])===b.dataset.v));
  $('#l-spread').hidden=S.num<2;$('#help').textContent=HELP[S.cam];$('#center').textContent=S.cam==='orbit'?'Follow cloud':'Aim at cloud';$('#center').setAttribute('aria-pressed',S.cam==='orbit'?S.follow:cam.aim);last.sun=null;}
for(const k in SL)$('#'+k).addEventListener('input',e=>{const v=+e.target.value;SL[k].set?SL[k].set(v):S[k]=v;if(k==='rs')save();sync()});
document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;let v=b.dataset.v;if(v==='true')v=!S[k];else if(k==='env')v=+v;
  if(k==='cam'){setCam(v);sync();return}
  S[k]=v;if(k==='q'){save();reset();dyn=1}if(k==='env')reset();if(b.dataset.v==='true')b.setAttribute('aria-pressed',S[k]);sync()});
const ps=$('#pre');PRE.forEach((p,i)=>ps.add(new Option(p.n,i)));
function preset(i){const p=PRE[i];Object.assign(S,{W:p.W,h:p.h,env:p.env,tod:p.tod,rh:p.rh,wind:p.wind,cam:p.cam,dist:p.d,num:p.num||1,spread:p.spread||3000});const pt=p.cam==='orbit'?.05:.07;Object.assign(cam,{yaw:.6,gyaw:.6,pitch:pt,gpitch:pt,zoom:1,gzoom:1,pan:[0,0,0],gpan:[0,0,0],aim:true,bl:0,vel:[0,0,0],gp:[Math.sin(.6)*p.d*1000,Math.cos(.6)*p.d*1000],scale:p.d*1000,ty:p.h>0?p.h*.6+p.d*35:p.d*60,tx:0,tz:0});S.follow=true;Object.assign(FOV,{orbit:46,ground:68,fly:60});ps.value=i;reset();sync()}
ps.onchange=()=>preset(+ps.value);
$('#go').onclick=()=>{if(S.dets.length)reset();detonate()};$('#rst').onclick=reset;$('#pause').onclick=()=>{S.paused=!S.paused;$('#pause').textContent=S.paused?'Resume':'Pause'};
$('#fold').onclick=()=>{const p=document.body.classList.toggle('min');$('#fold').setAttribute('aria-expanded',!p)};
for(const k in SL)if(k==='dist')$('#dist').addEventListener('input',()=>{if(S.cam==='ground'){const a=Math.atan2(cam.gp[0],cam.gp[1]);cam.gp=[Math.sin(a)*S.dist*1000,Math.cos(a)*S.dist*1000]}});
$('#center').onclick=()=>{if(S.cam==='orbit'&&S.follow&&cam.gzoom===1&&!V.len(cam.gpan))S.follow=false;else if(S.cam!=='orbit'&&cam.aim)cam.aim=false;else recenter();sync()};
$('#step').onclick=()=>{S.paused=true;$('#pause').textContent='Resume';stepOnce=true};
addEventListener('keydown',e=>{if(e.target.tagName==='SELECT'||e.metaKey||(e.ctrlKey&&!K.ControlLeft))return;
  const range=e.target.type==='range';if(range&&e.code.startsWith('Arrow'))return;K[e.code]=1;
  if(e.ctrlKey||e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();if(e.code==='Period'&&!e.ctrlKey)$('#step').click();if(e.repeat||e.ctrlKey)return;
  const c={Space:()=>$('#go').click(),KeyR:reset,KeyP:()=>$('#pause').click(),KeyH:()=>document.body.classList.toggle('bare'),KeyF:()=>{recenter();sync()},KeyB:()=>dropAt(...(document.pointerLockElement?[cv.clientWidth/2,cv.clientHeight/2]:mouse)),BracketLeft:()=>stepSpeed(-1),BracketRight:()=>stepSpeed(1)}[e.code];
  if(c)c();else if(/^Digit[123]$/.test(e.code)){setCam(['orbit','ground','fly'][e.code[5]-1]);sync()}});
addEventListener('keyup',e=>K[e.code]=0);addEventListener('blur',()=>{for(const k in K)K[k]=0});
const pts=new Map();let pinch=0,mouse=[0,0];
const zoom=f=>{if(S.cam==='orbit')cam.gzoom=clamp(cam.gzoom*f,.02,20);else if(S.cam==='ground'){FOV.ground=clamp(FOV.ground*f,4,100);sync()}else{S.fly=clamp(S.fly/f,.02,50)}};
const look=(dx,dy)=>{const k=.0032*cam.fov/60;if(cam.aim){cam.aim=false;cam.gfy=cam.fy;cam.gfp=cam.fp;sync()}cam.gfy-=dx*k;cam.gfp=clamp(cam.gfp-dy*k,-1.54,1.54)};
const pan=(dx,dy)=>{const q=cam.scale*cam.gzoom*2*Math.tan(cam.fov*Math.PI/360)/cv.clientHeight;cam.gpan=V.add(cam.gpan,[-dx*q*Math.cos(cam.yaw),dy*q,dx*q*Math.sin(cam.yaw)])};
cv.onpointerdown=e=>{if(document.pointerLockElement)return;if(e.button===2&&S.cam!=='orbit')return;cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button});document.activeElement?.blur?.()};
cv.onpointerup=cv.onpointercancel=e=>{pts.delete(e.pointerId);pinch=0};
cv.onpointermove=e=>{mouse=[e.clientX,e.clientY];if(document.pointerLockElement){look(e.movementX,e.movementY);return}
  const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)zoom(pinch/d);pinch=d;if(S.cam==='orbit')pan(dx/2,dy/2);return}
  if(S.cam!=='orbit')look(dx,dy);else if(p.b||e.shiftKey)pan(dx,dy);else{cam.gyaw-=dx*.005;cam.gpitch=clamp(cam.gpitch+dy*.005,-.02,1.54)}};
cv.oncontextmenu=e=>{e.preventDefault();if(S.cam==='orbit')return;if(document.pointerLockElement)document.exitPointerLock();else try{cv.requestPointerLock()?.catch?.(()=>{})}catch{}};
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-240,240)*.0012))},{passive:false});
function dropAt(sx,sy){const c=last.c;if(!c)return;const x=sx/cv.clientWidth*2-1,y=1-sy/cv.clientHeight*2,d=V.add(c.f,V.add(V.mul(c.r,x),V.mul(c.u,y)));if(d[1]>=-1e-4)return;const t=-c.p[1]/d[1],p=V.add(c.p,V.mul(d,t));if(Math.hypot(p[0],p[2])<2e5){audioInit();drop(p[0],p[2])}}
cv.ondblclick=e=>{if(!document.pointerLockElement)dropAt(e.clientX,e.clientY)};
function hud(){const D=S.dets[0];document.body.classList.toggle('live',!!D);if(!D){$('#hud').hidden=true;return}$('#hud').hidden=false;
  const t=S.t,c=last.c?.p||[0,0,0];let dp=0,arr=1e9;for(const D of S.dets){const d=Math.hypot(c[0]-D.x,c[1]-D.h,c[2]-D.z);dp=Math.max(dp,tabAt(D.T,d,1));arr=Math.min(arr,tabAt(D.T,d,0)-D.t)}
  $('#h-t').textContent=t<60?t.toFixed(t<10?2:1)+' s':(t/60|0)+':'+String(Math.floor(t%60)).padStart(2,'0');
  $('#h-top').textContent=top?fD(top):'–';$('#h-r').textContent=fD(frontR(D.T,D.t));$('#h-p').textContent=(dp*14.7).toFixed(dp<.07?2:1)+' psi';$('#h-a').textContent=arr>0?'in '+arr.toFixed(arr<10?1:0)+' s':'passed';
  const want=speedNow();$('#h-s').textContent=S.paused?'Paused':fS(Math.max(rate,.001))+(rate<want*.8?' of '+fS(want):'');$('#h-v').hidden=$('#h-v0').hidden=S.cam!=='fly';$('#h-v').textContent=fD(V.len(cam.vel))+'/s, '+fS(S.fly);$('#h-f').textContent=Math.round(1000/ema)+' fps';}
function fail(m){$('#load').hidden=true;const f=$('#fail');f.hidden=false;f.textContent=m}
(async()=>{try{await initGPU();camera(0.01);preset(0);$('#load').hidden=true;window.__ready=1;if(!window.__manual)requestAnimationFrame(loop)}catch(e){console.error(e);window.__fail=String(e);fail(String(e).includes('nogpu')?'This needs WebGPU. Open it in current Chrome or Edge on a PC with graphics acceleration turned on.':'Could not start the renderer: '+(e.message||e))}})();
