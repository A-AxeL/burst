/* ---------- controls ---------- */
const K={};
const fW=W=>W<1?(W*1000).toPrecision(W<.1?2:3).replace(/\.0+$/,'')*1+' t':W<1000?+W.toPrecision(3)+' kt':+(W/1000).toPrecision(3)+' Mt';
const fD=m=>Math.abs(m)<1000?Math.round(m)+' m':(m/1000).toFixed(Math.abs(m)<1e4?1:0)+' km';
const h2s=h=>h<0?-Math.sqrt(-h/500):Math.cbrt(h/1e5),s2h=s=>s<0?-500*s*s:1e5*s**3;
const fH=h=>h<-.5?fD(-h)+(S.env===2?' under water':' buried'):h<5?'Surface':fD(h);
const fT=t=>{t=((t%24)+24)%24;const h=t|0,m=Math.round((t-h)*60)%60;return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')};
const fS=x=>(x<.1?x.toFixed(3).replace(/0$/,''):x<10?+x.toFixed(2):Math.round(x).toLocaleString('en'))+'×';
const COMP=['east','southeast','south','southwest','west','northwest','north','northeast'];
const SPD=[.01,.02,.05,.1,.25,.5,1,2,5,10,20,50,100,200,500,1000,2000,5000,20000,100000];
function stepSpeed(d){const c=S.speed==='auto'?Math.max(rate,.01):+S.speed;S.speed=d>0?SPD.find(x=>x>c*1.02)??100000:[...SPD].reverse().find(x=>x<c*.98)??.01;sync()}
const HELP={orbit:'Drag to turn, right-drag to pan, wheel to zoom, WASD and Q/E to move the pivot.',ground:'Drag to look, WASD to walk, wheel to zoom the lens, right-click to lock the mouse.',fly:'Drag to look, WASD and Q/E to fly, Shift faster, Ctrl slower, wheel sets speed, right-click to lock the mouse.'};
const SL={W:{get:()=>Math.log10(S.W),set:v=>S.W=10**v,f:()=>fW(S.W)},h:{get:()=>h2s(S.h),set:v=>S.h=s2h(v),f:()=>fH(S.h)},num:{f:()=>S.num},spread:{f:()=>fD(S.spread)},tod:{f:()=>fT(S.tod)},rh:{f:()=>Math.round(S.rh*100)+'%'},wind:{f:()=>Math.round(S.wind)+' m/s'},wdir:{f:()=>'to the '+COMP[Math.round(S.wdir/45)%8]},fu:{set:v=>{const b=S.W/(1+S.fu*JACKET[S.jk].u);S.fu=v;S.W=Math.min(b*(1+v*JACKET[S.jk].u),1e5)},f:()=>Math.round(S.fu*100)+'%'},dist:{get:()=>Math.log10(S.dist),set:v=>S.dist=10**v,f:()=>fD(S.dist*1000)},fov:{get:()=>FOV[S.cam],set:v=>FOV[S.cam]=v,f:()=>Math.round(FOV[S.cam])+'°'},spd:{get:()=>Math.log10(S.speed==='auto'?Math.max(rate,.01):+S.speed),set:v=>S.speed=+(10**v).toPrecision(2),f:()=>S.speed==='auto'?'Auto':fS(+S.speed)},ev:{f:()=>(S.ev>0?'+':'')+S.ev.toFixed(1)+' EV'},rs:{f:()=>Math.round(S.rs*100)+'%'}};
function sync(){for(const k in SL){const e=$('#'+k),s=SL[k];e.value=s.get?s.get():S[k];$('#o-'+k).textContent=s.f()}
  document.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',String(S[b.dataset.k])===b.dataset.v));
  $('#l-spread').hidden=S.num<2;{const m=makeup(),j=JACKET[S.jk];for(const k of['fi','fu','ja']){$('#b-'+k).style.flex=m[k]/S.W+' 0 0';$('#b-'+k).hidden=!m[k];$('#m-'+k).textContent=m[k]?fW(m[k]):'0'}$('#o-jk').textContent=j.n;$('#m-n').textContent=(S.fu||S.jk==='lead'?j.t:'Needs fusion to do much. '+j.t)+(S.h>0&&S.h>fireballR(S.W,S.h)*.9?' At this height little of it falls nearby.':'');$('#o-shel').textContent=S.shel==='out'?'':'cuts dose '+SHEL[S.shel][1]+'×';$('#f-r0').textContent='Reach of 1 R/h';}
  $('#lg').innerHTML=[['0.1',-1],['1',0],['10',1],['100',2],['1000',3]].map(([t,l])=>`<span style="--c:rgb(${foCol(l)})">${S.map==='rate'?t:['1','10','100','1000','10k'][l+1]}</span>`).join('')+`<small style="grid-column:1/-1;color:var(--dim)">${S.map==='rate'?'R per hour, and up':'R in total, and up'}</small>`;FO.dirty=true;foT1=0;$('#help').textContent=HELP[S.cam];$('#center').textContent=S.cam==='orbit'?'Follow cloud':'Aim at cloud';$('#center').setAttribute('aria-pressed',S.cam==='orbit'?S.follow:cam.aim);last.sun=null;}
for(const k in SL)$('#'+k).addEventListener('input',e=>{const v=+e.target.value;SL[k].set?SL[k].set(v):S[k]=v;if(k==='rs')save();sync()});
document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;let v=b.dataset.v;if(v==='true')v=!S[k];else if(k==='env')v=+v;
  if(k==='jk'){const b=S.W/(1+S.fu*JACKET[S.jk].u);S.jk=v;S.W=Math.min(b*(1+S.fu*JACKET[v].u),1e5);sync();return}
  if(k==='cam'){setCam(v);sync();return}
  S[k]=v;if(k==='q'){save();reset();dyn=1}if(k==='env')reset();if(b.dataset.v==='true')b.setAttribute('aria-pressed',S[k]);sync()});
const ps=$('#pre');PRE.forEach((p,i)=>ps.add(new Option(p.n,i)));
function preset(i){const p=PRE[i];Object.assign(S,{W:p.W,h:p.h,env:p.env,tod:p.tod,rh:p.rh,wind:p.wind,cam:p.cam,dist:p.d,num:p.num||1,spread:p.spread||3000,fu:p.fu||0,jk:p.jk||'lead',cloud:p.cloud||'thin'});const pt=p.pt??(p.cam==='orbit'?.05:.07);Object.assign(cam,{yaw:.6,gyaw:.6,pitch:pt,gpitch:pt,zoom:1,gzoom:1,pan:[0,0,0],gpan:[0,0,0],aim:true,bl:0,fy:Math.PI,gfy:Math.PI,fp:.1,gfp:.1,vel:[0,0,0],gp:spot(0),scale:p.d*1000,ty:p.h>0?p.h*.6+p.d*35:p.d*60,tx:0,tz:0});S.follow=true;Object.assign(FOV,{orbit:46,ground:68,fly:60});ps.value=i;reset();sync()}
ps.onchange=()=>preset(+ps.value);
$('#go').onclick=()=>{if(S.dets.length)reset();detonate()};$('#rst').onclick=reset;$('#pause').onclick=()=>{S.paused=!S.paused;$('#pause').textContent=S.paused?'Resume':'Pause'};
$('#fold').onclick=()=>{const p=document.body.classList.toggle('min');$('#fold').setAttribute('aria-expanded',!p)};
for(const k in SL)if(k==='dist')$('#dist').addEventListener('input',()=>{if(S.cam==='ground')cam.gp=spot(Math.atan2(cam.gp[0],cam.gp[1]))});
$('#center').onclick=()=>{if(S.cam==='orbit'&&S.follow&&cam.gzoom===1&&!V.len(cam.gpan))S.follow=false;else if(S.cam!=='orbit'&&cam.aim)cam.aim=false;else recenter();sync()};
$('#step').onclick=()=>{S.paused=true;$('#pause').textContent='Resume';stepOnce=true};
addEventListener('keydown',e=>{if(e.target.tagName==='SELECT'||e.metaKey||(e.ctrlKey&&!K.ControlLeft))return;
  const range=e.target.type==='range';if(range&&e.code.startsWith('Arrow'))return;K[e.code]=1;
  if(e.ctrlKey||e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();if(e.code==='Period'&&!e.ctrlKey)$('#step').click();if(e.repeat||e.ctrlKey)return;
  const c={Space:()=>$('#go').click(),KeyR:reset,KeyP:()=>$('#pause').click(),KeyH:()=>document.body.classList.toggle('bare'),KeyF:()=>{recenter();sync()},KeyN:()=>{S.siren=!S.siren;sync()},KeyB:()=>dropAt(...(document.pointerLockElement?[cv.clientWidth/2,cv.clientHeight/2]:mouse)),BracketLeft:()=>stepSpeed(-1),BracketRight:()=>stepSpeed(1)}[e.code];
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
  $('#h-t').textContent=t<60?t.toFixed(t<10?2:1)+' s':fClock(t);{const r=FO.rate,d=FO.prompt+FO.dose,s=t>60&&FO.n;$('#h-n').textContent=fR(FO.prompt)+' R';for(const k of['g','g0','d','d0'])$('#h-'+k).hidden=!s&&!(k[0]==='d'&&d>1);$('#h-g').textContent=(r<.001?'none':fR(r)+' R/h')+(FO.arr?', arrived at '+fClock(FO.arr):'');$('#h-d').textContent=fR(d)+' R, '+harm(d);
    const f=$('#fo');f.hidden=!s;if(s&&FO.stat){const q=x=>x<10?x.toFixed(1):Math.round(x).toLocaleString('en');$('#f-a').textContent=q(FO.stat.a)+' km²';$('#f-r').textContent=FO.stat.far?fD(FO.stat.far):'none';let g=0;for(let i=0;i<FO.n;i++)g+=1-FO.on[i];$('#f-g').textContent=Math.round(g/FN*100)+'%'}}
  $('#h-top').textContent=top&&eT()<LATE+900?fD(top):'–';$('#h-r').textContent=fD(frontR(D.T,D.t));$('#h-p').textContent=(dp*14.7).toFixed(dp<.07?2:1)+' psi';$('#h-a').textContent=arr>0?'in '+arr.toFixed(arr<10?1:0)+' s':'passed';
  const want=speedNow();const q=OB.q;$('#h-q').textContent=(q<10?q.toFixed(1):Math.round(q))+' cal/cm²'+(q>=8?', 3rd degree burns':q>=5?', 2nd degree burns':q>=2?', 1st degree burns':'');$('#h-w').textContent=Math.round(OB.wind*2.237)+' mph';$('#h-s').textContent=S.paused?'Paused':fS(Math.max(rate,.001))+(rate<want*.8?' of '+fS(want):'');$('#h-v').hidden=$('#h-v0').hidden=S.cam!=='fly';$('#h-v').textContent=fD(V.len(cam.vel))+'/s, '+fS(S.fly);$('#h-f').textContent=Math.round(1000/ema)+' fps';}
$('#map').onclick=e=>{const r=e.target.getBoundingClientRect();if(!FO.mc)return;const x=FO.mc[0]+((e.clientX-r.left)/r.width-.5)*mapW,z=FO.mc[1]+((e.clientY-r.top)/r.height-.5)*mapW;S.dist=clamp(Math.hypot(x,z)/1000,.1,300);setCam('ground');cam.gp=[x,z];sync()};
function fail(m){$('#load').hidden=true;const f=$('#fail');f.hidden=false;f.textContent=m}
(async()=>{try{await initGPU();camera(0.01);preset(0);$('#load').hidden=true;window.__ready=1;if(!window.__manual)requestAnimationFrame(loop)}catch(e){console.error(e);window.__fail=String(e);fail(String(e).includes('nogpu')?'This needs WebGPU. Open it in current Chrome or Edge on a PC with graphics acceleration turned on.':'Could not start the renderer: '+(e.message||e))}})();
