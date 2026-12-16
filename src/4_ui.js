/* ---------- controls ---------- */
const K={};
const fW=W=>W<1?(W*1000).toPrecision(W<.1?2:3).replace(/\.0+$/,'')*1+' t':W<1000?+W.toPrecision(3)+' kt':W<1e6*.9995?+(W/1000).toPrecision(3)+' Mt':+(W/1e6).toPrecision(3)+' Gt';
const fD=m=>Math.abs(m)<1000?Math.round(m)+' m':(m/1000).toFixed(Math.abs(m)<1e4?1:0)+' km';
const h2s=h=>h<0?-Math.sqrt(-h/500):Math.cbrt(h/1e5),s2h=s=>s<0?-500*s*s:1e5*s**3;
const fH=h=>h<-.5?fD(-h)+(S.env===2?' under water':' buried'):h<5?'Surface':fD(h);
const fT=t=>{t=((t%24)+24)%24;const h=t|0,m=Math.round((t-h)*60)%60;return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')};
const fS=x=>x<.0095?'1/'+(+(1/x).toPrecision(2)).toLocaleString('en')+'×':(x<.1?x.toFixed(3).replace(/0$/,''):x<10?+x.toFixed(2):Math.round(x).toLocaleString('en'))+'×';
const COMP=['east','southeast','south','southwest','west','northwest','north','northeast'];
const SPD=[1e-6,1e-5,1e-4,.001,.01,.02,.05,.1,.25,.5,1,2,5,10,20,50,100,200,500,1000,2000,5000,20000,100000];
function stepSpeed(d){const c=S.speed==='auto'?Math.max(rate,.01):+S.speed;S.speed=d>0?SPD.find(x=>x>c*1.02)??100000:[...SPD].reverse().find(x=>x<c*.98)??1e-6;sync()}
const HELP={orbit:'Drag to turn, right-drag to pan, wheel to zoom, WASD and Q/E to move the pivot.',ground:'Drag to look, WASD to walk, wheel to zoom the lens, right-click to lock the mouse.',fly:'Drag to look, WASD and Q/E to fly, Shift faster, Ctrl slower, wheel sets speed, right-click to lock the mouse.'};
const fM=t=>t<1?+(t*1000).toPrecision(2)+' kg':(+t.toPrecision(3)).toLocaleString('en')+' t';
// a slider that runs in powers of ten, and keeps the view in step with the size of the bang
const lg=(k,f)=>({get:()=>Math.log10(S[k]),set:v=>refit(()=>S[k]=10**v),f:()=>f(S[k])});
const SL={W:{get:()=>Math.log10(S.W),set:v=>refit(()=>S.W=10**v),f:()=>fW(S.W)},h:{get:()=>h2s(S.h),set:v=>S.h=s2h(v),f:()=>fH(S.h)},num:{f:()=>S.num},spread:{get:()=>Math.log10(S.spread),set:v=>S.spread=10**v,f:()=>fD(S.spread)},
 anM:lg('anM',v=>v<1?+(v*1000).toPrecision(2)+' mg':v<1000?+v.toPrecision(3)+' g':+(v/1000).toPrecision(3)+' kg'),heW:lg('heW',fM),faW:lg('faW',fM),gaW:lg('gaW',fM),stW:lg('stW',fM),roW:lg('roW',fM),asD:lg('asD',v=>+v.toPrecision(v<10?2:3)+' m'),asV:{set:v=>refit(()=>S.asV=v),f:()=>S.asV+' km/s'},asA:{set:v=>refit(()=>S.asA=v),f:()=>S.asA+'°'},roV:{set:v=>refit(()=>S.roV=v),f:()=>S.roV+' km/s'},tod:{f:()=>fT(S.tod)},rh:{f:()=>Math.round(S.rh*100)+'%'},wind:{f:()=>Math.round(S.wind)+' m/s'},wdir:{f:()=>'to the '+COMP[Math.round(S.wdir/45)%8]},fu:{set:v=>{const b=S.W/(1+S.fu*JACKET[S.jk].u);S.fu=v;S.des='own';S.W=Math.min(b*(1+v*JACKET[S.jk].u),1e6)},f:()=>Math.round(S.fu*100)+'%'},dist:{get:()=>Math.log10(S.dist),set:v=>S.dist=10**v,f:()=>fD(S.dist*1000)},fov:{get:()=>FOV[S.cam],set:v=>FOV[S.cam]=v,f:()=>Math.round(FOV[S.cam])+'°'},spd:{get:()=>Math.log10(S.speed==='auto'?Math.max(rate,.01):+S.speed),set:v=>S.speed=+(10**v).toPrecision(2),f:()=>fS(S.speed==='auto'?Math.max(S.dets.length?rate:1,.01):+S.speed)},ev:{f:()=>(S.ev>0?'+':'')+S.ev.toFixed(1)+' EV'},rs:{f:()=>Math.round(S.rs*100)+'%'}};
// only the settings that belong to the chosen kind are on show
function showKind(){derive();document.querySelectorAll('[data-p]').forEach(e=>e.hidden=!e.dataset.p.split(' ').includes(S.kind));const k=KIND[S.kind],D=makeDet(S.W,0,0,S.h),t=(id,v)=>$(id).textContent=v,none='none';
  t('#k-n',k.s);t('#o-eq',fW(S.W));t('#o-eq2',S.kind==='gas'?'of TNT in heat. The blast is like '+fW(S.W*S.fx.blast/2):'of TNT');t('#see',S.kind==='ast'?'Look at the rock':S.kind==='gas'?'Look at the tank':S.kind==='sto'?'Look at the warehouse':S.kind==='rod'?'Look at the rod':'Look at the bomb');
  const g=p=>{const r=rangeFor(D.T,p/14.7);return r>Math.abs(S.h)*1.0005&&D.type!==2?fD(Math.sqrt(r*r-S.h*S.h)):none},q=2.78e6*S.W*D.thK/8,qr=Math.sqrt(Math.max(q-S.h*S.h,0));
  t('#r-f',fD(2*D.Rf)+' across');t('#r-5',D.type===2?none:g(5)===none?none:'out to '+g(5));t('#r-1',g(1)===none?none:'out to '+g(1));t('#r-b',D.type>1||qr<D.Rf?'inside the fireball':'out to '+fD(Math.min(qr,18000*Math.log1p(qr/18000))));t('#r-c',D.crater>.5?fD(2*D.crater)+' across':none);
  t('#des-n',DSAY[S.des]||'Your own mix.');t('#heT-n',HE[S.heT].s);t('#heC-n',CASE[S.heC][1]);t('#faS-n',SPREAD[S.faS].n);t('#gaT-n',GAS[S.gaT].s);t('#stT-n',STORE[S.stT].s);
  if(S.kind==='ast')t('#as-n',(S.en.h>0?`Too weak to hold together: it bursts ${fD(S.en.h)} up.`:'It reaches the ground.')+(S.en.E>1e6?' Anything past 1 Gt is shown as 1 Gt.':''))}
function sync(){showKind();for(const k in SL){const e=$('#'+k),s=SL[k];e.value=s.get?s.get():S[k];$('#o-'+k).textContent=s.f()}
  document.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',String(S[b.dataset.k])===b.dataset.v));
  $('#l-spread').hidden=S.num<2;{const m=makeup(),j=JACKET[S.jk];for(const k of['fi','fu','ja']){$('#b-'+k).style.flex=m[k]/S.W+' 0 0';$('#b-'+k).hidden=!m[k];$('#m-'+k).textContent=m[k]?fW(m[k]):'0'}$('#o-jk').textContent=j.n;$('#m-n').textContent=(S.fu||S.jk==='lead'?j.t:'Needs fusion to do much. '+j.t)+(S.h>0&&S.h>fireballR(S.W,S.h)*.9?' At this height little of it falls nearby.':'');$('#o-shel').textContent=S.shel==='out'?'No protection.':'Cuts the dose to 1/'+SHEL[S.shel][1]+'.';$('#hob-sub').textContent=S.env===2?'Under water':'Buried';
    document.querySelectorAll('[data-hob]').forEach(b=>b.setAttribute('aria-pressed',Math.abs(S.h-HOB[b.dataset.hob]())<.02*Math.max(Math.abs(S.h),1)));document.querySelectorAll('#pre button').forEach(b=>{const on=+b.dataset.i===curPre;b.setAttribute('aria-pressed',on);const n=b.nextElementSibling;if(n?.matches('.note'))n.hidden=!on});calc();for(const i of['#bomb','#bomb2'])$(i).setAttribute('aria-pressed',!!S.bomb);if(S.bomb)document.querySelectorAll('[data-k=cam]').forEach(b=>b.setAttribute('aria-pressed',false));}
  $('#lg').innerHTML=[['0.1',-1],['1',0],['10',1],['100',2],['1000',3]].map(([t,l])=>`<span style="--c:rgb(${foCol(l)})">${S.map==='rate'?t:['1','10','100','1000','10k'][l+1]}</span>`).join('')+`<small>${S.map==='rate'?'R per hour, and up':'R in total, and up'}</small>`;FO.dirty=true;foT1=0;$('#help').textContent=HELP[S.cam];$('#center').textContent=S.cam==='orbit'?'Follow':'Aim';$('#center').title=S.cam==='orbit'?'Keep the cloud in view':'Keep aiming at the cloud';$('#center').setAttribute('aria-pressed',S.cam==='orbit'?S.follow:cam.aim);last.sun=null;}
for(const k in SL)$('#'+k).addEventListener('input',e=>{const v=+e.target.value;SL[k].set?SL[k].set(v):S[k]=v;if(k==='h'||k==='W')S.m=null;if(k==='rs')save();sync()});
document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;let v=b.dataset.v;if(v==='true')v=!S[k];else if(k==='env')v=+v;
  if(k==='jk'){const b=S.W/(1+S.fu*JACKET[S.jk].u);S.jk=v;S.des='own';S.W=Math.min(b*(1+S.fu*JACKET[v].u),1e6);sync();return}
  if(k==='kind'){if(S.dets.length||S.queue.length)reset();setKind(v);curPre=-1;sync();return}
  if(k==='des'){refit(()=>setDesign(v));S.m=null;sync();return}
  if(/^(he|fa|ga|st|as)[TCSM]$/.test(k)){S.m=null;refit(()=>S[k]=v);sync();return}
  if(k==='cam'){setCam(v);sync();return}
  S[k]=v;if(k==='q'){save();reset();dyn=1}if(k==='env')reset();if(b.dataset.v==='true')b.setAttribute('aria-pressed',S[k]);sync()});
// burst heights as people think of them. Airburst is the height that spreads 5 psi furthest
const effW=()=>S.W*(S.fx?.blast??1);
const HOB={sub:()=>S.env===2?-10*Math.cbrt(S.W):-40*Math.cbrt(S.W),surf:()=>2,air:()=>bestHob(5).h*Math.cbrt(effW()),high:()=>6e4};
document.querySelectorAll('[data-hob]').forEach(b=>b.onclick=()=>{S.h=HOB[b.dataset.hob]();S.m=null;sync()});
S.psi=5;const PSI={1:'windows shatter',3:'houses are badly damaged',5:'most houses collapse',10:'most buildings collapse',20:'even concrete buildings fall'};
$('#hc-go').onclick=()=>{S.h=bestHob(S.psi).h*Math.cbrt(effW());S.m=null;sync()};
function calc(){const c=Math.cbrt(effW()),b=bestHob(+S.psi),h=b.h*c,q=fireballR(S.W,h)*.9;$('#hc-n').textContent=`At ${S.psi} psi ${PSI[S.psi]}. From ${fD(h)} up that reaches ${fD(b.x*c)}. From the surface, ${fD(b.s*c)}.`;$('#hc-go').textContent='Set height to '+fD(h);$('#hc-f').hidden=!isNuke();$('#hc-f').textContent=`Local fallout stays low above ${fD(q)}, where the fireball clears the ground.`}
let curPre=0;
$('#pre').innerHTML=[['Nuclear tests, in order',PRE.filter(p=>p.yr&&!p.kind)],['Other real explosions',PRE.filter(p=>p.yr&&p.kind).sort((a,b)=>a.yr-b.yr)],['Made up',PRE.filter(p=>!p.yr)]].map(([n,l])=>`<h3>${n}</h3>`+l.map(p=>`<button data-i="${PRE.indexOf(p)}">${p.n}<span>${p.when||(p.yr?p.yr+(p.W?', ':''):p.num?p.num+' × ':'')}${p.W?fW(p.W):p.yr?'':{gas:'gas tank',sto:'stockpile',fae:'fuel-air',rod:'kinetic',anti:'antimatter'}[p.kind]}</span></button>${p.s?`<p class="note" hidden>${p.s}</p>`:''}`).join('')).join('');
// the bomb view: stand next to it, let time run by powers of ten, then fall back to the wide shot
function seeBomb(on=!S.bomb){if(on){if(S.dets.length||S.queue.length)$('#rst').click();setCam('orbit');S.bomb=true;S.speed='auto';cam.bl=0;cam.bz=cam.gbz=1;const k=bombKind();cam.yaw=cam.gyaw=k===4||k===6?.45:k===5?.5:.75;cam.pitch=cam.gpitch=[.02,.05,.05,-.12,.10,.10,.10,.05,-.05,.10,.10,.14,-.08,.05,.10,.05,.22,.04,.10,.16,.10,.05,.12][k];show(null)}else setCam('orbit');sync()}
$('#bomb').onclick=$('#bomb2').onclick=()=>seeBomb();$('#see').onclick=()=>seeBomb(true);
const fClk=t=>!t?'0 s':t<1e-6?(t*1e9).toFixed(0)+' ns':t<1e-3?(t*1e6).toFixed(t<1e-4?1:0)+' µs':t<.1?(t*1e3).toFixed(1)+' ms':t<60?t.toFixed(t<10?2:1)+' s':fClock(t);
$('#pre').onclick=e=>{const b=e.target.closest('button');if(b)preset(+b.dataset.i)};
function preset(i){const p=PRE[i];Object.assign(S,{W:p.W??1,h:p.h??2,env:p.env,tod:p.tod,rh:p.rh,wind:p.wind,cam:p.cam,dist:p.d,num:p.num||1,spread:p.spread||3000,fu:p.fu||0,jk:p.jk||'lead',cloud:p.cloud||'thin',wdir:p.wdir??37,m:p.m??null,fleet:!!p.fleet,kind:p.kind||(p.fu?'hyd':'fis')},p.p);S.des=Object.keys(DESIGN).find(k=>isNuke()&&DESIGN[k].fu===S.fu&&DESIGN[k].jk===S.jk)||'own';derive();S.bomb=false;const pt=p.pt??(p.cam==='orbit'?.05:.07);Object.assign(cam,{yaw:.6,gyaw:.6,pitch:pt,gpitch:pt,zoom:1,gzoom:1,pan:[0,0,0],gpan:[0,0,0],aim:true,bl:0,fy:Math.PI,gfy:Math.PI,fp:.1,gfp:.1,vel:[0,0,0],gp:spot(0),scale:p.d*1000,ty:S.h>0?S.h*.6+p.d*35:p.d*60,tx:0,tz:0});S.follow=true;Object.assign(FOV,{orbit:46,ground:68,fly:60});curPre=i;reset();sync()}
// one drawer at a time, beside the rail. Setting up is over once it goes off, so those drawers get out of the way
let open=null;
function show(s){open=s;document.body.classList.toggle('open',!!s);$('#draw').hidden=!s;document.querySelectorAll('#draw section').forEach(e=>e.classList.toggle('show',e.id==='s-'+s));document.querySelectorAll('#rail button').forEach(b=>b.setAttribute('aria-expanded',b.dataset.s===s));if(s){$('#draw').scrollTop=0;foT1=0}}
document.querySelectorAll('#rail button').forEach(b=>b.onclick=()=>show(open===b.dataset.s?null:b.dataset.s));
const setPause=p=>{S.paused=p;$('#pp').setAttribute('d',p?'M4 3l13 7-13 7z':'M4 3h4v14H4zM12 3h4v14h-4z');$('#pause').setAttribute('aria-label',p?'Resume':'Pause')};
$('#go').onclick=()=>{if(S.dets.length||S.queue.length)reset();setPause(false);if(open!=='fo'&&open!=='view')show(null);detonate()};$('#rst').onclick=()=>{setPause(false);reset()};$('#pause').onclick=()=>setPause(!S.paused);
$('#slow').onclick=()=>stepSpeed(-1);$('#fast').onclick=()=>stepSpeed(1);
for(const k in SL)if(k==='dist')$('#dist').addEventListener('input',()=>{if(S.cam==='ground')cam.gp=spot(Math.atan2(cam.gp[0],cam.gp[1]))});
$('#center').onclick=()=>{if(S.cam==='orbit'&&S.follow&&cam.gzoom===1&&!V.len(cam.gpan))S.follow=false;else if(S.cam!=='orbit'&&cam.aim)cam.aim=false;else recenter();sync()};
$('#step').onclick=()=>{setPause(true);stepOnce=true};
addEventListener('keydown',e=>{if(e.target.tagName==='SELECT'||e.metaKey||(e.ctrlKey&&!K.ControlLeft))return;
  const range=e.target.type==='range';if(range&&e.code.startsWith('Arrow'))return;K[e.code]=1;
  if(e.ctrlKey||e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();if(e.code==='Period'&&!e.ctrlKey)$('#step').click();if(e.repeat||e.ctrlKey)return;
  const c={Space:()=>$('#go').click(),KeyR:()=>$('#rst').click(),Escape:()=>show(null),KeyP:()=>$('#pause').click(),KeyH:()=>document.body.classList.toggle('bare'),KeyF:()=>{if(!S.bomb){recenter();sync()}},KeyN:()=>{S.siren=!S.siren;sync()},KeyB:()=>dropAt(...(document.pointerLockElement?[cv.clientWidth/2,cv.clientHeight/2]:mouse)),BracketLeft:()=>stepSpeed(-1),BracketRight:()=>stepSpeed(1)}[e.code];
  if(c)c();else if(e.code==='Digit4')seeBomb();else if(/^Digit[123]$/.test(e.code)){setCam(['orbit','ground','fly'][e.code[5]-1]);sync()}});
addEventListener('keyup',e=>K[e.code]=0);addEventListener('blur',()=>{for(const k in K)K[k]=0});
const pts=new Map();let pinch=0,mouse=[0,0];
const zoom=f=>{if(S.bomb)cam.gbz=clamp(cam.gbz*f,.35,40);else if(S.cam==='orbit')cam.gzoom=clamp(cam.gzoom*f,.02,20);else if(S.cam==='ground'){FOV.ground=clamp(FOV.ground*f,4,100);sync()}else{S.fly=clamp(S.fly/f,.02,50)}};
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
function dropAt(sx,sy){const c=last.c;if(!c)return;const x=sx/cv.clientWidth*2-1,y=1-sy/cv.clientHeight*2,d=V.add(c.f,V.add(V.mul(c.r,x),V.mul(c.u,y)));if(d[1]>=-1e-4)return;const t=-c.p[1]/d[1],p=V.add(c.p,V.mul(d,t));if(Math.hypot(p[0],p[2])<2e5){audioInit();derive();launch(p[0],p[2]);pump()}}
cv.ondblclick=e=>{if(!document.pointerLockElement)dropAt(e.clientX,e.clientY)};
// what a pressure, in psi, does to a town
const wreck=p=>p<.15?'':p<1?'windows break':p<3?'houses damaged':p<5?'houses collapse':p<15?'most buildings fall':'nothing left standing';
const val=(id,v,why)=>{const e=$(id),k=v+'|'+(why||'');if(e.dataset.v===k)return;e.dataset.v=k;e.textContent=v;if(why){const s=document.createElement('small');s.textContent=why;e.append(s)}};
function hud(){const D=S.dets[0],t=S.t,has=!!D;$('#hud').hidden=!has||S.bomb;$('#h-f').textContent=Math.round(1000/ema)+' fps at '+R.w+' × '+R.h;
  $('#h-t').textContent=fClk(t);if(S.speed==='auto'){const v=has?Math.max(rate,S.bomb?1e-9:.01):1;$('#o-spd').textContent=fS(v);$('#spd').value=Math.log10(v)}else{const w=+S.speed;$('#o-spd').textContent=has&&rate<w*.8&&!S.paused?fS(Math.max(rate,.01))+' of '+fS(w):fS(w)}
  const s=has&&dirty()&&eT()>60&&FO.n>0||FO.ep.length>1;$('#f-d').hidden=!s;$('#rail [data-s=fo]').classList.toggle('on',s&&open!=='fo');$('#f-n').textContent=s?'Click the map to stand there.':has&&!dirty()||!has&&S.fx?.mk?.clean?'This kind leaves nothing radioactive.':has?'The first grains land about two minutes after the burst.':'Detonate something first. Bursts at the surface make the most fallout.';
  if(!has)return;
  const c=last.c?.p||[0,0,0];let dp=0,arr=1e9;for(const D of S.dets){const d=Math.hypot(c[0]-D.x,c[1]-D.h,c[2]-D.z);dp=Math.max(dp,tabAt(D.T,d,1));arr=Math.min(arr,tabAt(D.T,d,0)-D.t)}
  const q=OB.q,psi=dp*14.7,r=FO.rate,d=FO.prompt+FO.dose,w=Math.round(OB.wind*2.237),vis=(k,on)=>{$('#h-'+k).hidden=$('#h-'+k+'0').hidden=!on};
  val('#h-a',arr>0?'in '+arr.toFixed(arr<10?1:0)+' s':'has passed');val('#h-p',psi.toFixed(dp<.07?2:1)+' psi',wreck(psi));
  val('#h-q',(q<10?q.toFixed(1):Math.round(q))+' cal/cm²',q>=8?'3rd degree burns':q>=5?'2nd degree burns':q>=2?'1st degree burns':'');
  vis('w',w>0);val('#h-w',w+' mph');vis('n',FO.prompt>=1);val('#h-n',fR(FO.prompt)+' R');
  vis('g',s);val('#h-g',r<.001?'none':fR(r)+' R/h',FO.arr?'came at '+fClock(FO.arr):'');vis('d',s||d>1);val('#h-d',fR(d)+' R',d>=50?harm(d):'');
  {const m=Math.max(...S.dets.map(quake)),k=1-held(D.W,D.h);vis('m',m>=3.5);val('#h-m','magnitude '+m.toFixed(1),m>=7?'like a major earthquake':m>=6?'like a strong earthquake':'');vis('k',k>.04);val('#h-k',Math.round(k*100)+'% of blast','')}
  vis('v',S.cam==='fly');val('#h-v',fD(V.len(cam.vel))+'/s');
  val('#h-top',!late()?top?fD(top):'–':LT.age<24000?fD(top)+', drifting':'gone');val('#h-r',fD(frontR(D.T,D.t)));
  if(s&&FO.stat){const n=x=>x<10?x.toFixed(1):Math.round(x).toLocaleString('en');$('#f-a').textContent=n(FO.stat.a)+' km²';$('#f-r').textContent=FO.stat.far?fD(FO.stat.far):'none';let g=0;for(let i=0;i<FO.n;i++)g+=1-FO.on[i];$('#f-g').textContent=Math.round(g/FN*100)+'%'}}
$('#map').onclick=e=>{const r=e.target.getBoundingClientRect();if(!FO.mc)return;const x=FO.mc[0]+((e.clientX-r.left)/r.width-.5)*mapW,z=FO.mc[1]+((e.clientY-r.top)/r.height-.5)*mapW;S.dist=clamp(Math.hypot(x,z)/1000,.03,300);setCam('ground');cam.gp=[x,z];sync()};
function fail(m){$('#load').hidden=true;const f=$('#fail');f.hidden=false;f.textContent=m}
(async()=>{try{await initGPU();camera(0.01);preset(0);if(innerWidth>640)show('pre');$('#load').hidden=true;window.__ready=1;if(!window.__manual)requestAnimationFrame(loop)}catch(e){console.error(e);window.__fail=String(e);fail(String(e).includes('nogpu')?'This needs WebGPU. Open it in current Chrome or Edge on a PC with graphics acceleration turned on.':'Could not start the renderer: '+(e.message||e))}})();
