/* ---------- controls ---------- */
const K={};
// a finger: the stick moves you in ground, fly and room views; it is shown on touch screens only
const TOUCH=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1&&!matchMedia('(pointer:fine)').matches,STK={x:0,y:0,up:0};
const TOUCHH={orbit:'Drag to turn, pinch to zoom, two fingers to pan.',ground:'Drag to look, the stick to walk, pinch to zoom the lens.',fly:'Drag to look, the stick to fly, the arrows to climb and sink.',in:'Drag to look, the stick to walk about the room.',car:'Drag to look round. You stay in your seat.'};
function pad(){const p=$('#pad');if(!p)return;const on=TOUCH&&(S.cam==='ground'&&S.shel!=='car'||S.cam==='fly')&&!S.bomb;p.hidden=!on;$('#ud').hidden=S.cam!=='fly';if(!on){STK.x=STK.y=STK.up=0}}
const n3=(x,d=3)=>(+x.toPrecision(d)).toLocaleString('en',{maximumFractionDigits:6});
// big numbers in words, and past those as a power of ten
const WORD=[[1e24,'septillion'],[1e21,'sextillion'],[1e18,'quintillion'],[1e15,'quadrillion'],[1e12,'trillion'],[1e9,'billion'],[1e6,'million']];
const fN=(x,d=3)=>{if(x>=1e27){const e=Math.floor(Math.log10(x));return+(x/10**e).toPrecision(2)+' × 10^'+e}const w=WORD.find(w=>x>=w[0]*.9995);return w?n3(x/w[0],d)+' '+w[1]:n3(x,d)};
const fKg=(k,d=3)=>k<.9995e-3?n3(k*1e6,d)+' mg':k<.9995?n3(k*1e3,d)+' g':k<999.5?n3(k,d)+' kg':fN(k/1000,d)+' t';
const TON=[[1e18,'zettaton','Zt'],[1e15,'exaton','Et'],[1e12,'petaton','Pt'],[1e9,'teraton','Tt'],[1e6,'gigaton','Gt'],[1e3,'megaton','Mt'],[1,'kiloton','kt']];
const fW=(W,long)=>{if(W<.9995)return fKg(W*1e6,4);const t=W<1e21&&TON.find(t=>W>=t[0]*.9995);if(!t)return fN(W*1000)+(long?' tonnes':' t');const v=n3(W/t[0],4);return v+' '+(long?t[1]+(v==='1'?'':'s'):t[2])};
const fD=m=>Math.abs(m)<.05?'0 m':Math.abs(m)<1?m.toFixed(1)+' m':Math.abs(m)<10?+m.toPrecision(2)+' m':Math.abs(m)<1000?Math.round(m)+' m':Math.abs(m)<1e4?(m/1000).toFixed(1)+' km':fN(Math.round(m/1000))+' km';
const h2s=h=>h<0?-Math.sqrt(-h/500):Math.cbrt(h/1e5),s2h=s=>s<0?-500*s*s:1e5*s**3;
const fT=t=>{t=((t%24)+24)%24;const h=t|0,m=Math.round((t-h)*60)%60;return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')};
const fS=x=>x<.0095?'1/'+(+(1/x).toPrecision(2)).toLocaleString('en')+'×':(x<.1?x.toFixed(3).replace(/0$/,''):x<10?+x.toFixed(2):Math.round(x).toLocaleString('en'))+'×';
const SPD=[1e-6,1e-5,1e-4,.001,.01,.02,.05,.1,.25,.5,1,2,5,10,20,50,100,200,500,1000,2000,5000,20000,100000];
function stepSpeed(d){const c=S.speed==='auto'?Math.max(rate,.01):+S.speed;S.speed=d>0?SPD.find(x=>x>c*1.02)??100000:[...SPD].reverse().find(x=>x<c*.98)??1e-6;sync()}
const HELP={orbit:'Drag to turn, right-drag to pan, wheel to zoom, WASD and Q/E to move the pivot.',ground:'Drag to look, WASD to walk, wheel to zoom the lens, right-click to lock the mouse.',fly:'Drag to look, WASD and Q/E to fly, Shift faster, Ctrl slower, wheel sets speed, right-click to lock the mouse.',in:'Drag to look, WASD to walk about the room, wheel to zoom. Siren with N.',car:'Drag to look round, wheel to zoom. You stay in your seat.',iss:'The view from the space station, 420 km up, passing at its real speed. Drag to look, wheel to zoom the lens. Leave and come back to start the pass again.',planet:'Drag to turn the planet, wheel to come closer. Click a spot and that becomes ground zero.'};
/* ---------- controls that can be dragged, nudged and typed into ----------
   g, w: read and write the real value. m: how the slider is spread. s: one nudge, which is also what the slider snaps to. f: text to show.
   p: text to value. lo, hi: hard limits, which may lie outside the slider. Nothing the hand is holding is ever moved by the program */
const LOG={to:Math.log10,of:x=>10**x},LIN={to:x=>x,of:x=>x},two=v=>10**(Math.floor(Math.log10(Math.max(Math.abs(v),1e-12))+1e-9)-1);
const ex=(x,d=6)=>(+x.toPrecision(d)).toLocaleString('en',{maximumFractionDigits:8}),fL=m=>Math.abs(m)<1000?ex(m,5)+' m':ex(m/1000,5)+' km';
// the number at the front and whatever follows it. With no unit typed, the one on show counts
const split=t=>{const q=t.toLowerCase().replace(/[,\s×]/g,'').match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(.*)$/);return q?[+q[1],q[2]]:[NaN,'']};
const inUnits=(U,now)=>t=>{const[v,u]=split(t),k=Object.keys(U).find(k=>u.startsWith(k));return v*(k?U[k]:now())};
const LEN={km:1e3,kilo:1e3,cm:.01,mi:1609.344,m:1,ft:.3048,feet:.3048,foot:.3048},len=r=>inUnits(LEN,()=>Math.abs(r())<1000?1:1e3),num=t=>split(t)[0],pct=t=>split(t)[0]/100;
const fovK=()=>S.cam==='ground'&&S.shel!=='out'?'room':S.cam;
const WIND8=['E','SE','S','SW','W','NW','N','NE'];
const SL={
 kg:{g:()=>S.kg,w:v=>setKg(v),m:LOG,s:two,f:()=>{const v=S.kg/UNIT[kgU][1];return v<1e-3||v>=1e8?v.toExponential(4).replace(/\.?0+e/,'e'):ex(v,9)},p:t=>{const[v,u]=split(t);if(/^(lb|pound)/.test(u)){const k=v*.45359237;kgU=bestU(k);return k}const i=u?UNIT.findIndex(x=>x[2].test(u)):-1;if(i>=0)kgU=i;mine=true;return v*UNIT[kgU][1]},lo:1e-9,hi:1e60},
 h:{g:()=>S.h,w:v=>{S.h=v;S.hm=S.m=null},m:{to:h2s,of:s2h},s:v=>Math.abs(v)<20?1:two(v),f:()=>S.h<-.05?fL(-S.h)+(S.env===2?' deep':' down'):fL(S.h),p:t=>{const v=len(()=>S.h)(t);return/deep|down|under|buried|below/.test(t.toLowerCase())?-Math.abs(v):v},lo:-3000,hi:1e6},
 asV:{w:v=>refit(()=>{S.eff=0;S.asV=v}),s:1,f:()=>ex(S.asV)+' km/s',lo:.5,hi:1000},asA:{w:v=>refit(()=>S.asA=v),s:1,f:()=>ex(S.asA)+'°',lo:1,hi:90},roV:{w:v=>refit(()=>{S.eff=0;S.roV=v}),s:.1,f:()=>ex(S.roV)+' km/s',lo:.1,hi:1000},
 fu:{w:v=>refit(()=>{S.eff=0;S.des='own';S.fu=v}),s:.01,f:()=>ex(S.fu*100,4)+'%',p:pct,lo:0,hi:.99},num:{s:1,whole:1,f:()=>S.num+'',lo:1,hi:6},spread:{m:LOG,s:two,f:()=>fL(S.spread),p:len(()=>S.spread),lo:10,hi:1e6},
 tod:{s:1/12,fine:1/60,f:()=>fT(S.tod),p:t=>{const q=t.toLowerCase().match(/(\d+(?:\.\d+)?)(?:[:h.](\d\d))?\s*([ap])?/);if(!q)return NaN;let v=+q[1]+(q[2]?+q[2]/60:0);if(q[3])v=v%12+(q[3]==='p'?12:0);return v},lo:0,hi:24},
 rh:{s:.01,f:()=>ex(S.rh*100,4)+'%',p:pct,lo:0,hi:1},wind:{s:1,f:()=>ex(S.wind,4)+' m/s',p:inUnits({km:1/3.6,mph:.44704,mi:.44704,kn:.5144,m:1},()=>1),lo:0,hi:100},
 // shown as a compass does: 0 north, 90 east
 wdir:{s:5,f:()=>{const b=((S.wdir+90)%360+360)%360;return ex(b,4)+'° '+WIND8[Math.round(S.wdir/45)%8]},p:t=>{const v=num(t);if(!isNaN(v))return((v-90)%360+360)%360;const w=t.toUpperCase().replace(/NORTH/,'N').replace(/SOUTH/,'S').replace(/EAST/,'E').replace(/WEST/,'W').replace(/[^NESW]/g,''),i=WIND8.indexOf(w);return i<0?NaN:i*45},lo:0,hi:360,wrap:1},
 dist:{w:v=>{S.dist=v;if(S.cam==='ground')cam.gp=spot(Math.atan2(cam.gp[0],cam.gp[1]))},m:LOG,s:two,f:()=>fL(S.dist*1000),p:t=>len(()=>S.dist*1000)(t)/1000,lo:.01,hi:1e6},
 fov:{g:()=>FOV[fovK()],w:v=>FOV[fovK()]=v,s:1,f:()=>ex(FOV[fovK()],3)+'°',lo:2,hi:120},ev:{s:.1,f:()=>(S.ev>0?'+':'')+ex(S.ev,3)+' EV',lo:-8,hi:8},rs:{w:v=>{S.rs=v;save()},s:.05,f:()=>Math.round(S.rs*100)+'%',p:pct,lo:.3,hi:1},
 spd:{g:()=>S.speed==='auto'?Math.max(S.dets.length?rate:1,1e-9):+S.speed,w:v=>S.speed=v,m:LOG,snap:v=>SPD.reduce((a,b)=>Math.abs(Math.log(b/v))<Math.abs(Math.log(a/v))?b:a),f:()=>fS(Math.max(SL.spd.g(),1e-6)),p:t=>{const q=t.match(/^\s*(\d+)\s*\/\s*(\d+)/);return q?q[1]/q[2]:num(t)},lo:1e-6,hi:1e6}};
for(const k in SL){const s=SL[k];s.g??=()=>S[k];s.w??=v=>S[k]=v;s.m??=LIN;s.p??=num}
const tidy=v=>+v.toPrecision(12),stepOf=(s,v,fine)=>{const q=typeof s.s==='function'?s.s(v):s.s;return fine&&!s.whole?s.fine??q/10:q};
let grip=null; // the slider under the hand
function out(k,t){const e=$(k==='kg'?'#kg-v':'#o-'+k);if(e!==document.activeElement&&e.value!==t)e.value=t;if(k==='kg')e.style.fontSize=e.value.length>9?'14px':e.value.length>6?'16px':''}
function show1(k){const e=$('#'+k),s=SL[k];if(e!==grip){const x=s.m.to(s.g());
    if(k==='kg'){const r=KR[S.kind]??=[...KIND[S.kind].rng];if(x>=r[1]-.02)r[1]=Math.ceil(x+.02)+1;if(x<=r[0]+.02&&x>-8)r[0]=Math.floor(x-.02)-1;e.min=r[0];e.max=r[1]}
    if(k==='dist')e.max=x>2.98?Math.ceil(x+.02)+1:3;e.value=x}
  out(k,s.f())}
function put(k,v){const s=SL[k];if(v===null||isNaN(v))return sync();if(s.wrap&&(v<0||v>s.hi))v=(v%s.hi+s.hi)%s.hi;s.w(tidy(clamp(v,s.lo,s.hi)));sync()}
// to the next round number up or down
function nudge(k,d,fine){if(k==='spd')return stepSpeed(d);const s=SL[k],v=s.g();let q=stepOf(s,v,fine);if(d*v<0)q=Math.min(q,stepOf(s,v*.999,fine));put(k,(d>0?Math.floor(v/q+1e-6)+1:Math.ceil(v/q-1e-6)-1)*q);const e=$(k==='kg'?'#kg-v':'#o-'+k);if(e===document.activeElement){e.value=s.f();e.select()}}
for(const k in SL){const s=SL[k],e=$('#'+k),t=$(k==='kg'?'#kg-v':'#o-'+k);let due=0;
  const go=()=>{due=0;if(k==='kg')mine=false;const v=s.m.of(+e.value);if(s.snap)return put(k,s.snap(v));const q=stepOf(s,v);put(k,clamp(Math.round(v/q)*q,s.m.of(+e.min),s.m.of(+e.max)))};
  e.addEventListener('pointerdown',()=>grip=e);e.addEventListener('input',()=>{due||=requestAnimationFrame(go)});
  e.addEventListener('change',()=>{if(due){cancelAnimationFrame(due);go()}});
  e.addEventListener('keydown',x=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[x.key];if(d){x.preventDefault();nudge(k,d,x.shiftKey)}});
  typed(t,x=>put(k,s.p(x)),d=>nudge(k,d.d,d.fine))}
for(const n of['pointerup','pointercancel','blur'])addEventListener(n,()=>{if(grip){grip=null;requestAnimationFrame(sync)}});
// a box to type in: click and it is all selected, Enter takes it, Escape leaves things as they were, up and down nudge
function typed(t,take,step){let was='';t.addEventListener('focus',()=>{was=t.value;t.select()});
  t.addEventListener('mousedown',e=>{if(document.activeElement!==t){e.preventDefault();t.focus()}}); // the click that opens the box must not undo the selection
  t.addEventListener('keydown',e=>{if(e.key==='Enter')t.blur();else if(e.key==='Escape'){t.value=was;t.blur()}else if(step&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();step({d:e.key==='ArrowUp'?1:-1,fine:e.shiftKey});was=t.value}});
  t.addEventListener('blur',()=>{if(t.value!==was)take(t.value);else sync()})}
// minus and plus: hold to keep going, Shift for finer steps
document.querySelectorAll('[data-n]').forEach(b=>{let a=0;const stop=()=>{clearTimeout(a);a=0},f=x=>nudge(b.dataset.n,+b.dataset.d,x.shiftKey);b.title='Hold to keep going. Shift for finer steps.';
  b.addEventListener('pointerdown',x=>{if(x.button)return;f(x);const r=()=>{f(x);a=setTimeout(r,70)};a=setTimeout(r,420)});for(const n of['pointerup','pointerleave','pointercancel'])b.addEventListener(n,stop);b.addEventListener('click',x=>{if(!x.detail)f(x)})});

/* weight in, TNT out */
const UNIT=[['mg',1e-6,/^mg|^milli[^o]/],['g',1e-3,/^g/],['kg',1,/^k(?!t)/],['tonnes',1e3,/^t(?!r|h)/],['thousand t',1e6,/^th|^kt/],['million t',1e9,/^mil|^mt/],['billion t',1e12,/^b/],['trillion t',1e15,/^tr/],['× 10^18 t',1e21,/^\*?10\^18/],['× 10^24 t',1e27,/^\*?10\^24/]];
$('#kg-u').innerHTML=UNIT.map((u,i)=>`<option value="${i}">${u[0]}</option>`).join('');
const KR={}; // slider ends for each kind: they only ever stretch, and never while one is being dragged
let kgU=3;const bestU=k=>{let i=UNIT.length-1;while(i&&k<UNIT[i][1]*.9995)i--;return i};
function setKg(k,keep){if(!(k>0)||!isFinite(k))return;refit(()=>S.kg=clamp(k,1e-9,1e60));S.m=S.m===10||S.m===11?S.m:S.eff?S.m:null}
// a unit that was typed or picked stays for as long as the number is readable. One the slider chose moves on sooner
let mine=false;const unitOk=()=>{const v=S.kg/UNIT[kgU][1];if(mine?v<1e-3||v>=1e7:v<.0995||v>=1e4){kgU=bestU(S.kg);mine=false}};
$('#kg-d').onclick=()=>{mine=false;put('kg',S.kg/10)};$('#kg-x').onclick=()=>{mine=false;put('kg',S.kg*10)};
$('#kg-u').onchange=e=>{const v=S.kg/UNIT[kgU][1];kgU=+e.target.value;mine=true;put('kg',v*UNIT[kgU][1]);e.target.blur()};
// the other way round: the TNT that is wanted, and the weight that gives it
const pTnt=inUnits({kg:1e-6,kilog:1e-6,kt:1,kilot:1,mt:1e3,mega:1e3,gt:1e6,giga:1e6,tt:1e9,tera:1e9,pt:1e12,peta:1e12,t:1e-3},()=>{const u=fW(S.W).split(' ').pop();return{kg:1e-6,g:1e-9,mg:1e-12,t:1e-3,kt:1,Mt:1e3,Gt:1e6,Tt:1e9,Pt:1e12,Et:1e15,Zt:1e18}[u]??1});
typed($('#tnt'),t=>{const W=pTnt(t);if(W>0){const kg=W*1e6/rateNow();kgU=bestU(kg);put('kg',kg)}else sync()});
// things people can picture. [kg, one, many]
const HEFT=[[2.5e-5,'a grain of rice','grains of rice'],[.001,'a paper clip','paper clips'],[.15,'an apple','apples'],[7,'a bowling ball','bowling balls'],[70,'a person','people'],[1500,'a car','cars'],[4e4,'a loaded truck','loaded trucks'],[15e4,'a blue whale','blue whales'],[1e7,'the Eiffel Tower','Eiffel Towers'],[6e9,'the Great Pyramid','Great Pyramids'],[1e15,'Mount Everest','Mount Everests'],[7.3e22,'the Moon','Moons'],[6e24,'the Earth','Earths'],[2e30,'the Sun','Suns']];
const heft=k=>{const h=[...HEFT].reverse().find(h=>k>=h[0]*.7);if(!h)return'Lighter than a grain of rice.';const n=k/h[0];return n<1.5?`About as heavy as ${h[1]}.`:`About as heavy as ${fN(+n.toPrecision(n<10?1:2))} ${h[2]}.`};
// and bangs people have heard of, in kilotons
const BANG=[[2.4e-7,'a stick of dynamite','sticks of dynamite'],[.011,'the biggest American conventional bomb'],[.55,'the Beirut explosion of 2020'],[15,'the Hiroshima bomb'],[5e4,'the Tsar Bomba, the biggest bomb ever set off'],[1e11,'the asteroid that ended the dinosaurs'],[8.6e14,'boil'],[5.4e19,'earth'],[2.4e31,'star']];
function bang(W){const h=[...BANG].reverse().find(h=>W>=h[0]*.7)||BANG[0],n=W/h[0],x=n<10?+n.toPrecision(2):+n.toPrecision(2);
  if(h[1]==='boil')return'Enough to boil away every ocean on Earth.';if(h[1]==='earth')return'Enough to blow the whole Earth apart.';if(h[1]==='star')return'As much as an exploding star.';
  if(h[2])return n<1.4?'About the same as '+h[1]+'.':`About the same as ${fN(x)} ${h[2]}.`;return n>.7&&n<1.4?`About the same as ${h[1]}.`:`About ${fN(x)} times ${h[1]}.`}
// only the settings that belong to the chosen kind are on show
function showKind(){derive();document.querySelectorAll('[data-p]').forEach(e=>e.hidden=!e.dataset.p.split(' ').includes(S.kind));const k=KIND[S.kind],D=makeDet(S.W,0,0,S.h),t=(id,v)=>$(id).textContent=v,none='no';
  // the weight, in whichever unit reads best
  unitOk();$('#kg-u').value=kgU;if(document.activeElement!==$('#tnt'))$('#tnt').value=fW(S.W);
  t('#kg-n',heft(S.kg)+(S.kind==='ast'?` A ball of ${ROCK[S.asM].n.toLowerCase()} ${fD(rockD())} wide.`:S.kind==='fis'&&S.kg<22?' The lightest atomic warhead ever fielded weighed 23 kg.':''));
  t('#k-n',k.s);t('#q-a',fKg(S.kg,6));t('#q-a2',k.what);t('#q-b',fN(rateNow(),rateNow()<1e5&&rateNow()>=10?3:2));
  t('#o-eq','= '+fW(S.W,1)+' of TNT');t('#o-eq2',S.W>=.9995&&S.W<1e21?'That is '+fN(+(S.W*1000).toPrecision(3))+' tonnes of it.':'');
  t('#o-eq3',bang(S.W)+(S.kind==='gas'?' Nearly all of it is heat: the blast is only like '+fW(S.W*S.fx.blast/2)+'.':''));
  t('#see',{ast:'Look at the rock',gas:'Look at the tank',sto:'Look at the warehouse',rod:'Look at the rod',anti:'Look at the trap'}[S.kind]||'Look at the bomb');
  const g=p=>{const r=rangeFor(D.T,p/14.7);return D.T[1]<p/14.7||r<=Math.abs(S.h)*1.0005||D.type===2?none:'out to '+fD(Math.sqrt(r*r-S.h*S.h))},q=2.78e6*S.W*D.thK/8,qr=Math.sqrt(Math.max(q-S.h*S.h,0));
  t('#r-f',fD(2*D.Rf)+' wide');t('#r-5',g(5));t('#r-1',g(.4));t('#r-b',D.type>1||qr<D.Rf?'only inside the fire':'out to '+fD(Math.min(18000*(1+(D.h+D.Rf)/1500)*Math.log1p(qr/(18000*(1+(D.h+D.Rf)/1500))),Math.max(horizon(D.h+D.Rf),D.Rf))));t('#r-c',D.crater>.5?fD(2*D.crater)+' wide':none);
  const L=LEVEL[S.kind];if(L)t('#lvl-n',S.eff?`As the real one was: each kilo gave ${fN(+S.eff.toPrecision(2))} kg of TNT.`:S.des==='neutron'?'Made to be weak: all that matters is the radiation.':L[S.lvl][1]);document.querySelectorAll('[data-k=lvl]').forEach(b=>b.disabled=S.des==='neutron');
  for(const i of['#des-n','#des-n2'])t(i,DSAY[S.des]||'Your own mix.');t('#heT-n',HE[S.heT].s);t('#heC-n',CASE[S.heC][1]);t('#faS-n',SPREAD[S.faS].n);t('#gaT-n',GAS[S.gaT].s);t('#stT-n',STORE[S.stT].s);t('#voS-n',VOLC[S.voS].s);$('#see').hidden=S.kind==='vol';
  if(S.kind==='ast')t('#as-n',S.en.h>0?`Too weak to hold together: it bursts ${fD(S.en.h)} up.`:'It reaches the ground.')}
function sync(){showKind();for(const k in SL)show1(k);
  document.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',String(S[b.dataset.k])===b.dataset.v&&!(b.dataset.k==='lvl'&&S.eff)));
  $('#l-spread').hidden=S.num<2;{const m=makeup(),j=JACKET[S.jk];for(const k of['fi','fu','ja']){$('#b-'+k).style.flex=m[k]/S.W+' 0 0';$('#b-'+k).hidden=!m[k];$('#m-'+k).textContent=m[k]?fW(m[k]):'0'}$('#o-jk').textContent=j.n;$('#m-n').textContent=(S.fu||S.jk==='lead'?j.t:'Needs fusion to do much. '+j.t)+(S.h>0&&S.h>fireballR(S.W,S.h)*.9?' At this height little of it falls nearby.':'');$('#o-shel').textContent=(S.shel==='out'?'Outside, with no protection.':({car:'In a car',house:'In a house',office:'In an office',base:'In a basement',bunk:'In a bunker'})[S.shel]+': the dose is cut to 1/'+SHEL[S.shel][1]+'.')+(S.cam==='ground'?' The bar at the top changes it.':' Choose Ground at the top to change it.');$('#hob-sub').textContent=S.env===2?'Under water':'Buried';
    document.querySelectorAll('[data-hob]').forEach(b=>b.setAttribute('aria-pressed',S.hm?S.hm===b.dataset.hob:Math.abs(S.h-HOB[b.dataset.hob]())<.02*Math.max(Math.abs(S.h),1)));document.querySelectorAll('#pre button').forEach(b=>{const on=+b.dataset.i===curPre;b.setAttribute('aria-pressed',on);const n=b.nextElementSibling;if(n?.matches('.note'))n.hidden=!on});calc();$('#bomb').setAttribute('aria-pressed',!!S.bomb);if(S.bomb)document.querySelectorAll('[data-k=cam]').forEach(b=>b.setAttribute('aria-pressed',false));}
  $('#lg').innerHTML=[['0.1',-1],['1',0],['10',1],['100',2],['1000',3]].map(([t,l])=>`<span style="--c:rgb(${foCol(l)})">${S.map==='rate'?t:['1','10','100','1000','10k'][l+1]}</span>`).join('')+`<small>${S.map==='rate'?'R per hour, and up':'R in total, and up'}</small>`;FO.dirty=true;foT1=0;hint();$('#now b').textContent=curPre>=0?PRE[curPre].n:KIND[S.kind].n;$('#now span').textContent=(S.num>1?S.num+' × ':'')+fW(S.W)+(nearCity(S.lat,S.lon)[1]<9e4?' at '+placeName():', '+placeName().toLowerCase());$('#wh-n').textContent=/^(fis|hyd|anti|he|fae)$/.test(S.kind)?'':S.kind==='ast'?'How high a rock bursts follows from its size, speed and angle.':S.kind==='rod'?'It goes off where it hits the ground.':'This one sits on the ground.';document.body.classList.toggle('globe',S.cam==='planet');{const t=placeName();$('#w-n').textContent=t;$('#w-l').textContent=fLL(S.lat,S.lon);$('#pin b').textContent=t}$('#center').textContent=S.cam==='planet'?'Center':S.cam==='orbit'?'Follow':'Aim';$('#center').title=S.cam==='planet'?'Turn back to ground zero':S.cam==='orbit'?'Keep the cloud in view':'Keep aiming at the cloud';$('#center').setAttribute('aria-pressed',S.cam==='planet'?false:S.cam==='orbit'?S.follow:cam.aim);last.sun=null;}
document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=b.dataset.k;let v=b.dataset.v;if(v==='true')v=!S[k];else if(k==='env')v=+v;
  if(k==='jk'){refit(()=>{S.eff=0;S.jk=v;S.des='own'});sync();return}
  if(k==='lvl'){refit(()=>{S.eff=0;S.lvl=v});S.m=null;sync();return}
  if(k==='kind'){if(S.dets.length||S.queue.length)reset();setKind(v);curPre=-1;sync();return}
  if(k==='des'){refit(()=>setDesign(v));S.m=null;sync();return}
  if(/^(he|fa|ga|st|as|vo)[TCSM]$/.test(k)){S.m=null;refit(()=>{S.eff=0;S[k]=v});sync();return}
  if(k==='cam'){setCam(v);sync();return}
  if(k==='shel'){S.shel=v;RM.want=null;if(S.cam!=='ground'&&b.closest('#rooms'))setCam('ground');if(S.cam==='ground'&&v!=='out'&&S.dist>80){S.dist=5;cam.gp=spot(Math.atan2(cam.gp[0],cam.gp[1]))}cam.aim=true;sync();return}
  S[k]=v;if(k==='q'){save();reset();dyn=dynV=1}if(k==='env'){if(!S.placed)[S.lat,S.lon]=HOME[v];S.placed=S.placed&&true;reset();last.sun=null}if(b.dataset.v==='true')b.setAttribute('aria-pressed',S[k]);sync()});
// burst heights as people think of them. Airburst is the height that spreads 5 psi furthest
const effW=()=>S.W*(S.fx?.blast??1);
const n2=x=>+x.toPrecision(2),HOB={sub:()=>clamp(n2((S.env===2?-10:-40)*Math.cbrt(S.W)),S.env===2?-5e3:-2e4,-1),surf:()=>2,air:()=>Math.min(n2(bestHob(5).h*Math.cbrt(effW())),4e4),psi:()=>Math.min(n2(bestHob(+S.psi).h*Math.cbrt(effW())),4e4),high:()=>6e4};
document.querySelectorAll('[data-hob]').forEach(b=>b.onclick=()=>{S.hm=b.dataset.hob;S.m=null;sync()});
S.psi=5;const PSI={1:'windows shatter',3:'houses are badly damaged',5:'most houses collapse',10:'most buildings collapse',20:'even concrete buildings fall'};
$('#hc-go').onclick=()=>{S.hm='psi';S.m=null;sync()};
function calc(){const c=Math.cbrt(effW()),b=bestHob(+S.psi),h=Math.min(b.h*c,4e4),q=fireballR(S.W,h)*.9;$('#hc-n').textContent=`At ${S.psi} psi ${PSI[S.psi]}. From ${fD(h)} up that reaches ${fD(b.x*c)}. From the surface, ${fD(b.s*c)}.`;$('#hc-go').textContent='Set height to '+fD(h);$('#hc-f').hidden=!isNuke();$('#hc-f').textContent=`Local fallout stays low above ${fD(q)}, where the fireball clears the ground.`}
let curPre=0;
// scenes in five groups, one on show at a time
const GRP=[['Nuclear',p=>p.yr&&!p.p?.shel&&(!p.kind||p.W&&/^(fis|hyd)$/.test(p.kind))],['Up close',p=>p.p?.shel||!p.kind&&p.cam==='ground'],['Blasts',p=>/^(gas|sto|he|fae)$/.test(p.kind)],['Nature',p=>p.kind==='vol'||p.yr&&p.kind==='ast'],['What if',()=>true]];
const grpOf=p=>GRP.findIndex(g=>g[1](p));let open=null;
$('#pre').innerHTML=GRP.map((g,i)=>`<div data-g="${i}">`+PRE.filter(p=>grpOf(p)===i).sort((a,b)=>(a.yr??1e9)-(b.yr??1e9)).map(p=>`<button data-i="${PRE.indexOf(p)}">${p.n}<span>${p.when||(p.yr?p.yr+(p.W?', ':''):p.num?p.num+' × ':'')}${p.W?fW(p.W):p.yr?'':{gas:'gas tank',sto:'warehouse',fae:'fuel-air',rod:'space rod',anti:'antimatter'}[p.kind]||''}</span></button>${p.s?`<p class="note" hidden>${p.s}</p>`:''}`).join('')+'</div>').join('');
$('#pre-t').innerHTML=GRP.map((g,i)=>`<button role="tab" data-g="${i}">${g[0]}</button>`).join('');
const showGrp=i=>{document.querySelectorAll('#pre [data-g]').forEach(e=>e.hidden=+e.dataset.g!==i);document.querySelectorAll('#pre-t button').forEach(b=>b.setAttribute('aria-selected',+b.dataset.g===i));$('#draw').scrollTop=0};
$('#pre-t').onclick=e=>{const b=e.target.closest('button');if(b)showGrp(+b.dataset.g)};showGrp(0);
// building goes in three steps: what it is, how big, and where it goes off
const showTab=t=>{document.querySelectorAll('[data-tab]').forEach(e=>e.hidden=e.dataset.tab!==t);document.querySelectorAll('#wep-t button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));$('#draw').scrollTop=0};
$('#wep-t').onclick=e=>{const b=e.target.closest('button');if(b)showTab(b.dataset.t)};showTab('what');
const showSet=t=>{document.querySelectorAll('[data-set]').forEach(e=>e.hidden=e.dataset.set!==t);document.querySelectorAll('#set-t button').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));$('#draw').scrollTop=0;if(t==='about')newest()};
$('#set-t').onclick=e=>{const b=e.target.closest('button');if(b)showSet(b.dataset.t)};
/* Is this the newest version? The website says so in version.json. Browsers keep old copies of pages, and people keep downloaded files, so the page has to ask */
const VER='__VERSION__',SITE='https://a-axel.github.io/burst/',vnum=v=>v.split('.').reduce((a,x)=>a*1000+(+x||0),0);let asked=0;
async function newest(){if(performance.now()-asked<6e4&&asked)return;asked=performance.now();const n=$('#v-n'),b=$('#v-go');n.textContent='Checking for a newer version…';
  try{const r=await(await fetch(SITE+'version.json?t='+Date.now(),{cache:'no-store'})).json();if(vnum(r.version)>vnum(VER)){n.textContent='Version '+r.version+' is out.';b.hidden=false;b.textContent='Get '+r.version;b.onclick=()=>{if(location.href.startsWith(SITE)&&!location.href.includes('/versions/'))location.replace(SITE+'?v='+r.version);else open_(SITE)};$('#rail [data-s=view]').classList.add('on')}else{n.textContent='This is the newest version.';b.hidden=true}}
  catch{n.textContent='Could not check for a newer version.'}}
const open_=u=>window.open(u,'_blank','noopener');
{const e=$('#v-d'),d=new Date(e.textContent+'T12:00');if(!isNaN(d))e.textContent=d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}
showSet('pic');setTimeout(newest,4000);
$('#x').onclick=()=>show(null);$('#now').onclick=()=>show(open?null:curPre>=0?'pre':'wep');
let camWas='',hintT=0;const hint=()=>{const k=S.cam==='ground'&&S.shel!=='out'?S.shel:S.cam;$('#rooms').hidden=S.cam!=='ground'||!!S.bomb;if(camWas===k)return;camWas=k;$('#help').textContent=(TOUCH&&TOUCHH[k])||HELP[k]||HELP.in;pad();$('#help').classList.add('on');clearTimeout(hintT);hintT=setTimeout(()=>$('#help').classList.remove('on'),7000)};
// the bomb view: stand next to it, let time run by powers of ten, then fall back to the wide shot
function seeBomb(on=!S.bomb){if(on&&S.kind==='vol')return;if(on){if(S.dets.length||S.queue.length)$('#rst').click();setCam('orbit');S.bomb=true;S.speed='auto';cam.bl=0;cam.bz=cam.gbz=1;const k=bombKind();cam.yaw=cam.gyaw=k===4||k===6?.45:k===5?.5:.75;cam.pitch=cam.gpitch=[.02,.05,.05,-.12,.10,.10,.10,.05,-.05,.10,.10,.14,-.08,.05,.10,.05,.22,.04,.10,.16,.10,.05,.12][k];show(null)}else setCam('orbit');sync()}
$('#bomb').onclick=()=>seeBomb();$('#see').onclick=()=>seeBomb(true);
const fClk=t=>!t?'0 s':t<1e-6?(t*1e9).toFixed(0)+' ns':t<1e-3?(t*1e6).toFixed(t<1e-4?1:0)+' µs':t<.1?(t*1e3).toFixed(1)+' ms':t<60?t.toFixed(t<10?2:1)+' s':fClock(t);
$('#pre').onclick=e=>{const b=e.target.closest('button');if(b)preset(+b.dataset.i)};
function preset(i){const p=PRE[i];{const q=SPOT[p.n]||HOME[p.env];S.lat=q[0];S.lon=q[1];S.placed=!!SPOT[p.n];EARTH.hand=false}Object.assign(S,{W:p.W??1,h:p.h??2,env:p.env,tod:p.tod,rh:p.rh,wind:p.wind,cam:p.cam,dist:p.d,num:p.num||1,spread:p.spread||3000,fu:p.fu||0,jk:p.jk||'lead',cloud:p.cloud||'thin',wdir:p.wdir??37,m:p.m??null,fleet:!!p.fleet,hm:null,line:0,pair:0,shel:'out',h2:0,hv:'',film:0,kind:p.kind||(p.fu?'hyd':'fis'),eff:p.W&&p.kg?p.W*1e6/p.kg:0,lvl:'fifties'},p.p);S.des=Object.keys(DESIGN).find(k=>isNuke()&&DESIGN[k].fu===S.fu&&DESIGN[k].jk===S.jk)||'own';S.kg=p.kg??p.W*1e6/KIND[S.kind].rate();kgU=bestU(S.kg);derive();S.bomb=false;const pt=p.pt??(p.cam==='orbit'?.05:.07);Object.assign(cam,{yaw:.6,gyaw:.6,pitch:pt,gpitch:pt,zoom:1,gzoom:1,pan:[0,0,0],gpan:[0,0,0],aim:true,bl:0,fy:Math.PI,gfy:Math.PI,fp:.1,gfp:.1,vel:[0,0,0],gp:spot(0),scale:p.d*1000,ty:S.h>0?S.h*.6+p.d*35:p.d*60,tx:0,tz:0});S.follow=true;RM.on=false;Object.assign(FOV,{orbit:46,ground:68,room:76,fly:60});curPre=i;reset();cam.iss=0;if(p.cam==='iss'){cam.aim=true;FOV.iss=issLens()}sync();
  // keep the light falling on each scene from the side it was composed for
  if(p.cam==='orbit'){const a=(p.tod-12)/12*Math.PI*.9+.9,s=sunState(),n=Math.atan2(s.d[0],s.d[2]),o=s.night?2.2:a;cam.yaw=cam.gyaw=p.yaw??.6+n-o}}
// one drawer at a time, beside the rail. Setting up is over once it goes off, so those drawers get out of the way
function show(s){open=s;document.body.classList.toggle('open',!!s);$('#draw').hidden=!s;document.querySelectorAll('#draw section').forEach(e=>e.classList.toggle('show',e.id==='s-'+s));document.querySelectorAll('#rail button').forEach(b=>b.setAttribute('aria-expanded',b.dataset.s===s));if(s==='pre'&&curPre>=0)showGrp(grpOf(PRE[curPre]));if(s){$('#draw').scrollTop=0;foT1=0}window.fitBars?.()}
document.querySelectorAll('#rail button').forEach(b=>b.onclick=()=>show(open===b.dataset.s?null:b.dataset.s));
const setPause=p=>{S.paused=p;$('#pp').setAttribute('d',p?'M4 3l13 7-13 7z':'M4 3h4v14H4zM12 3h4v14h-4z');$('#pause').setAttribute('aria-label',p?'Resume':'Pause')};
$('#go').onclick=()=>{if(S.dets.length||S.queue.length)reset();setPause(false);if(open!=='fo'&&open!=='view')show(null);detonate();prep()};
// set off before the shaders for the cloud are ready: say so, and go as soon as they are
function prep(){if(G.simOK())return;const l=$('#load');l.firstChild.textContent='Getting the explosion ready';$('#load i').style.width='100%';l.hidden=false;const t=setInterval(()=>{if(G.simOK()||!S.dets.length&&!S.queue.length){clearInterval(t);l.hidden=true}},100)}$('#rst').onclick=()=>{setPause(false);reset()};$('#pause').onclick=()=>setPause(!S.paused);
$('#slow').onclick=()=>stepSpeed(-1);$('#fast').onclick=()=>stepSpeed(1);
$('#center').onclick=()=>{if(S.cam==='planet'){Object.assign(cam.pl,{gla:S.lat,glo:S.lon});return}if(S.cam==='orbit'&&S.follow&&cam.gzoom===1&&!V.len(cam.gpan))S.follow=false;else if(S.cam!=='orbit'&&cam.aim)cam.aim=false;else recenter();sync()};
$('#step').onclick=()=>{setPause(true);stepOnce=true};
addEventListener('keydown',e=>{if(e.target.tagName==='SELECT'||e.target.type==='text'||e.metaKey||(e.ctrlKey&&!K.ControlLeft))return;
  const range=e.target.type==='range';if(range&&e.code.startsWith('Arrow'))return;K[e.code]=1;
  if(e.ctrlKey||e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();if(e.code==='Period'&&!e.ctrlKey)$('#step').click();if(e.repeat||e.ctrlKey)return;
  const c={Space:()=>$('#go').click(),KeyR:()=>$('#rst').click(),Escape:()=>show(null),KeyP:()=>$('#pause').click(),KeyH:()=>document.body.classList.toggle('bare'),KeyF:()=>{if(!S.bomb){recenter();sync()}},KeyN:()=>{S.siren=!S.siren;sync()},KeyB:()=>dropAt(...(document.pointerLockElement?[cv.clientWidth/2,cv.clientHeight/2]:mouse)),BracketLeft:()=>stepSpeed(-1),BracketRight:()=>stepSpeed(1)}[e.code];
  if(c)c();else if(e.code==='Digit4')seeBomb();else if(/^Digit[12356]$/.test(e.code)){setCam(['orbit','ground','fly','','planet','iss'][e.code[5]-1]);sync()}});
addEventListener('keyup',e=>K[e.code]=0);addEventListener('blur',()=>{for(const k in K)K[k]=0});
const pts=new Map();let pinch=0,mouse=[0,0];
const zoom=f=>{if(S.bomb)cam.gbz=clamp(cam.gbz*f,.35,40);else if(S.cam==='planet'){const P=cam.pl;P.galt*=f;if(P.galt<2.5e5&&f<1){const b=arc(P.gla,P.glo,S.lat,S.lon);if(b<4e5){setCam('orbit');sync();return}}P.galt=clamp(P.galt,1.5e5,9e7)}
  // wheel far enough out of the close view and the whole planet comes into sight
  else if(S.cam==='orbit'){const far=Math.max(1.2e6,cam.scale*2.5);cam.gzoom=clamp(cam.gzoom*f,.02,far/cam.scale*1.01);if(f>1&&cam.scale*cam.gzoom>far){cam.gzoom=Math.max(1,far/cam.scale/f);setCam('planet');sync()}}else if(S.cam==='ground'||S.cam==='iss'){const k=fovK();FOV[k]=clamp(FOV[k]*f,4,100);sync()}else{S.fly=clamp(S.fly/f,.02,50)}};
const look=(dx,dy)=>{const k=.0032*cam.fov/60;if(cam.aim){cam.aim=false;cam.gfy=cam.fy;cam.gfp=cam.fp;sync()}cam.gfy-=dx*k;cam.gfp=clamp(cam.gfp-dy*k,-1.54,1.54)};
const pan=(dx,dy)=>{const q=cam.scale*cam.gzoom*2*Math.tan(cam.fov*Math.PI/360)/cv.clientHeight;cam.gpan=V.add(cam.gpan,[-dx*q*Math.cos(cam.yaw),dy*q,dx*q*Math.sin(cam.yaw)])};
let press=null;cv.onpointerdown=e=>{if(document.pointerLockElement)return;if(e.button===2&&(!away()||S.cam==='iss'))return;press=pts.size?null:[e.clientX,e.clientY,e.button];cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY,b:e.button});document.activeElement?.blur?.()};
cv.onpointerup=e=>{pts.delete(e.pointerId);pinch=0;if(press&&!press[2]&&S.cam==='planet'&&Math.hypot(e.clientX-press[0],e.clientY-press[1])<6)pickAt(e.clientX,e.clientY);press=null};cv.onpointercancel=e=>{pts.delete(e.pointerId);pinch=0;press=null};
cv.onpointermove=e=>{mouse=[e.clientX,e.clientY];if(document.pointerLockElement){look(e.movementX,e.movementY);return}
  const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(pts.size===2){const[a,b]=[...pts.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinch)zoom(pinch/d);pinch=d;if(S.cam==='orbit')pan(dx/2,dy/2);return}
  if(S.cam==='planet'){const P=cam.pl,q=Math.min(P.galt*2*Math.tan(cam.fov*Math.PI/360)/cv.clientHeight/RE/RAD,.35);P.gla=clamp(P.gla+dy*q,-86,86);P.glo-=dx*q/Math.max(Math.cos(P.gla*RAD),.2);return}
  if(S.cam!=='orbit')look(dx,dy);else if(p.b||e.shiftKey)pan(dx,dy);else{cam.gyaw-=dx*.005;cam.gpitch=clamp(cam.gpitch+dy*.005,-.02,1.54)}};
cv.oncontextmenu=e=>{e.preventDefault();if(away())return;if(document.pointerLockElement)document.exitPointerLock();else try{cv.requestPointerLock()?.catch?.(()=>{})}catch{}};
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-240,240)*.0012))},{passive:false});
function dropAt(sx,sy){if(!last.c)return;if(S.cam==='planet'){if(pickAt(sx,sy))$('#go').click();return}const p=rayAt(sx,sy);if(p&&Math.hypot(p[0],p[2])<2e5){audioInit();derive();launch(p[0],p[2]);pump()}}
cv.ondblclick=e=>{if(!document.pointerLockElement&&S.cam!=='planet')dropAt(e.clientX,e.clientY)};
// what a pressure, in psi, does to a town
const wreck=p=>p<.15?'':p<1?'windows break':p<3?'houses damaged':p<5?'houses collapse':p<15?'most buildings fall':'nothing left standing';
// choosing a place by name
$('#w-c').innerHTML=CITY.map(c=>`<option value="${c.n}">`).join('');
const goTo=t=>{const q=t.trim().toLowerCase();if(!q)return sync();const m=q.match(/^(-?\d+(?:\.\d+)?)\s*°?\s*([ns])?[,\s]+(-?\d+(?:\.\d+)?)\s*°?\s*([ew])?$/),c=CITY.find(c=>c.n.toLowerCase()===q)||CITY.find(c=>c.n.toLowerCase().startsWith(q));
  if(m)setPlace(m[1]*(m[2]==='s'?-1:1),m[3]*(m[4]==='w'?-1:1),{keepTime:true});else if(c)setPlace(c.la,c.lo,{keepTime:true});else $('#w-l').textContent='No city of that name on the list. Try another, or type latitude and longitude.'};
$('#w-q').addEventListener('change',e=>{goTo(e.target.value);e.target.value='';e.target.blur()});
$('#w-g').onclick=()=>{setCam('planet');show(null);sync()};
function pin(){const e=$('#pin'),on=last.c&&!S.bomb&&last.c.p[1]>4e5&&!S.dets.length,q=on&&pinAt();e.hidden=!q;if(q)e.style.transform=`translate(${q[0].toFixed(1)}px,${q[1].toFixed(1)}px)`}
const val=(id,v,why)=>{const e=$(id),k=v+'|'+(why||'');if(e.dataset.v===k)return;e.dataset.v=k;e.textContent=v;if(why){const s=document.createElement('small');s.textContent=why;e.append(s)}};
function hud(){const D=S.dets[0],t=S.t,has=!!D;$('#rs-n').textContent='Drawing '+R.w+' × '+R.h+(dyn<1?', made smaller to keep up.':dynV<1?'. Clouds are drawn softer to keep up.':'.');$('#hud').hidden=!has||S.bomb;$('#h-f').textContent=Math.round(1000/ema)+' fps at '+R.w+' × '+R.h;
  $('#h-t').textContent=fClk(t);if(S.speed==='auto'){const v=has?Math.max(rate,S.bomb?1e-9:.01):1;out('spd',fS(v));if(grip!==$('#spd'))$('#spd').value=Math.log10(v)}else{const w=+S.speed;out('spd',has&&rate<w*.8&&!S.paused?fS(Math.max(rate,.01))+' of '+fS(w):fS(w))}
  const s=has&&dirty()&&eT()>60&&FO.n>0||FO.ep.length>1;$('#f-d').hidden=!s;$('#rail [data-s=fo]').classList.toggle('on',s&&open!=='fo');$('#f-n').textContent=s?'Click the map to stand there.':has&&!dirty()||!has&&S.fx?.mk?.clean?'This kind leaves nothing radioactive.':has?'The first grains land about two minutes after the burst.':'Detonate something first. Bursts at the surface make the most fallout.';
  if(!has)return;
  const c=last.c?.p||[0,0,0];let dp=0,arr=1e9;for(const D of S.dets){const d=Math.hypot(c[0]-D.x,c[1]-D.h,c[2]-D.z);dp=Math.max(dp,tabAt(D.T,d,1));arr=Math.min(arr,tabAt(D.T,d,0)-D.t)}
  const q=OB.q,psi=dp*14.7,r=FO.rate,d=FO.prompt+FO.dose,w=Math.round(OB.wind*2.237),vis=(k,on)=>{$('#h-'+k).hidden=$('#h-'+k+'0').hidden=!on};
  val('#h-a',inSpace()?'none, no air':arr>0?'in '+arr.toFixed(arr<10?1:0)+' s':'has passed');val('#h-p',psi.toFixed(dp<.07?2:1)+' psi',wreck(psi));
  val('#h-q',(q<10?q.toFixed(1):Math.round(q))+' cal/cm²',q>=8?'3rd degree burns':q>=5?'2nd degree burns':q>=2?'1st degree burns':'');
  vis('w',w>0);val('#h-w',w+' mph');vis('n',FO.prompt>=1);val('#h-n',fR(FO.prompt)+' R');
  vis('g',s);val('#h-g',r<.001?'none':fR(r)+' R/h',FO.arr?'came at '+fClock(FO.arr):'');vis('d',s||d>1);val('#h-d',fR(d)+' R',d>=50?harm(d):'');
  {const m=Math.max(...S.dets.map(quake)),k=1-held(D.W,D.h);vis('m',m>=3.5);val('#h-m','magnitude '+m.toFixed(1),m>=7?'like a major earthquake':m>=6?'like a strong earthquake':'');vis('k',k>.04&&!D.X.vol);val('#h-k',Math.round(k*100)+'% of blast','')}
  vis('v',S.cam==='fly');val('#h-v',fD(V.len(cam.vel))+'/s');
  val('#h-top',inSpace()?'none, no air':!late()?top?fD(top):'–':LT.gone?'gone':top>50?fD(top)+', thinning':'a last haze');val('#h-r',inSpace()?'–':fD(frontR(D.T,D.t)));
  if(s&&FO.stat){const n=x=>x<10?x.toFixed(1):Math.round(x).toLocaleString('en');$('#f-a').textContent=n(FO.stat.a)+' km²';$('#f-r').textContent=FO.stat.far?fD(FO.stat.far):'none';let g=0;for(let i=0;i<FO.n;i++)g+=1-FO.on[i];$('#f-g').textContent=Math.round(g/FN*100)+'%'}}
$('#map').onclick=e=>{const r=e.target.getBoundingClientRect();if(!FO.mc)return;const x=FO.mc[0]+((e.clientX-r.left)/r.width-.5)*mapW,z=FO.mc[1]+((e.clientY-r.top)/r.height-.5)*mapW;S.dist=clamp(Math.hypot(x,z)/1000,.01,1e6);setCam('ground');cam.gp=[x,z];sync()};
// m: one line, or a headline and the lines under it. act: a button, [what it says, what it does]
function fail(m,act){$('#load').hidden=true;const f=$('#fail');f.hidden=false;f.textContent='';[].concat(m).filter(Boolean).forEach((x,i)=>{const e=document.createElement(i?'p':'b');e.textContent=x;f.append(e)});if(act){const b=document.createElement('button');b.textContent=act[0];b.onclick=act[1];f.append(b)}}
const UA=navigator.userAgent,BR=/Firefox/.test(UA)?'Firefox':/Edg\//.test(UA)?'Edge':/OPR\//.test(UA)?'Opera':/Chrome\//.test(UA)?'Chrome':/Safari/.test(UA)?'Safari':'This browser',again=()=>location.reload();
// what the browser itself draws with: the name of the card, or '' when it has none and does everything on the processor
const glCard=()=>{try{const g=document.createElement('canvas').getContext('webgl'),x=g.getExtension('WEBGL_debug_renderer_info'),n=String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER));g.getExtension('WEBGL_lose_context')?.loseContext();return/SwiftShader|Basic Render|llvmpipe|Software/i.test(n)?'':(n.match(/^ANGLE \([^,]*, (.*?)(?: \(0x| Direct3D|, | OpenGL|\)$)/)||[0,n])[1]}catch{return''}};
let sees=null;
// no graphics card, and why not. s: seconds spent asking so far, 0: got it
function waiting(s,why){if(!s){$('#fail').hidden=true;if(!window.__ready)$('#load').hidden=false;return}
  sees??=glCard();
  if(/Adreno/i.test(sees)&&/Windows/.test(UA)&&BR!=='Firefox'){const pre=BR==='Edge'?'edge':BR==='Opera'?'opera':'chrome';fail(['This PC has a Snapdragon chip, and '+BR+' does not let web pages use WebGPU on those yet.','Nothing is wrong with the PC or its settings. Burst needs WebGPU to draw.','Burst runs on most Windows PCs with an Intel, AMD or NVIDIA card, and on recent Android phones.',`To try it here anyway, at your own risk: type ${pre}://flags/#enable-unsafe-webgpu in the address bar, choose Enabled and restart ${BR}. The switch is experimental and counts for every website, so turn it off again afterwards.`],['Try again',again]);return}
  fail(sees===''?[BR+' is running without the graphics card right now.','Browsers switch acceleration off by themselves after the graphics driver has crashed, even while the setting still says on.',`Close every ${BR} window, also its icon next to the clock, and open it again. If that does not help, turn graphics acceleration off and on again in the settings of ${BR}, then restart the PC.`]
   :[BR+' has not handed over the graphics card yet. Still trying.',`It does see your card (${sees}), so acceleration is on. Burst also needs WebGPU, and ${BR} only allows that on fairly recent cards with an up-to-date driver.`,
     s>6&&'Update the graphics driver from the maker of the card (AMD, NVIDIA or Intel) and restart the PC.',s>6&&/Intel|UHD|Iris|Radeon\(TM\)/i.test(sees)&&`Laptops often have a second, faster card: Windows Settings, System, Display, Graphics, add ${BR} and choose High performance.`,
     'Straight after a driver crash the card is held back for about two minutes. Burst starts by itself as soon as it gets it.',why&&BR+' says: '+why],['Try again now',again])}
const NOGPU=()=>!isSecureContext?['This page needs a safe address.','Put https:// in front of the address and open it again.']
  :BR==='Firefox'?['This Firefox has no WebGPU, which Burst draws with.','Update Firefox to the newest version, or open this page in Chrome or Edge. The long-term support version of Firefox does not have it.']
  :BR==='Safari'?['This Safari has no WebGPU, which Burst draws with.','It comes with Safari 26. Update the system, or use Chrome on a computer.']
  :['This browser window has no WebGPU, which Burst draws with.','Update '+(BR==='This browser'?'it':BR)+', or open the page in current Chrome or Edge. Windows inside other apps often lack it.'];
// the driver took the card away in the middle of things: start again, the second time a little lighter. After that leave it to the viewer
function lost(){let a=null;try{a=JSON.parse(sessionStorage.getItem('burst-lost')||'[]').filter(t=>Date.now()-t<3e5);a.push(Date.now());sessionStorage.setItem('burst-lost',JSON.stringify(a))}catch{a=null}
  const Q=['Low','Medium','High','Ultra'],i=Q.indexOf(S.q),low=()=>{S.q=Q[Math.max(0,i-1)];save();again()};
  if(a&&a.length<3){fail(['The graphics driver restarted.','Burst starts again by itself in a moment.']);setTimeout(a.length===2?low:again,1500)}
  else fail(['The graphics driver restarted.',i>0?`This picture quality may be too much for it.`:'Another program may be using the card heavily.'],i>0?['Start again on '+Q[i-1],low]:['Start again',again])}
// a plain http address gets no graphics card
if(location.protocol==='http:'&&!isSecureContext)location.replace('https:'+location.href.slice(5));
(async()=>{try{await initGPU();camera(0.01);preset(0);if(innerWidth>640)show('pre');$('#load').hidden=true;window.__ready=1;if(G.died)toast(`The browser closed while Burst was running last time, so it now starts on ${S.q}. You can change that under Settings.`,12e3);if(!window.__manual){requestAnimationFrame(loop);setTimeout(G.later,60)}}catch(e){console.error(e);window.__fail=String(e);fail(e.message==='nogpu'?NOGPU():['Burst could not start.',e.message||String(e)],['Try again',again])}})();
// the stick: how far the knob is pushed sets the speed; let go and it springs back
{const st=$('#stick'),kn=st.querySelector('i');let id=null,c=[0,0];const R=46;
 const mv=e=>{let dx=e.clientX-c[0],dy=e.clientY-c[1];const l=Math.hypot(dx,dy);if(l>R){dx*=R/l;dy*=R/l}kn.style.transform=`translate(${dx}px,${dy}px)`;const m=Math.min(l/R,1),a=m<.15?0:(m-.15)/.85;STK.x=dx/R*a/Math.max(m,1e-3);STK.y=-dy/R*a/Math.max(m,1e-3)};
 st.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();id=e.pointerId;st.setPointerCapture(id);const r=st.getBoundingClientRect();c=[r.left+r.width/2,r.top+r.height/2];mv(e)});
 st.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e)});
 const up=e=>{if(e.pointerId!==id)return;id=null;STK.x=STK.y=0;kn.style.transform=''};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
 for(const[b,v]of[['#up',1],['#dn',-1]]){const el=$(b);el.addEventListener('pointerdown',e=>{e.preventDefault();STK.up=v;el.setPointerCapture(e.pointerId)});for(const t of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,()=>{if(STK.up===v)STK.up=0})}}
// keep the readings clear of the bars, whatever they wrap to
{const fit=()=>{const r=document.documentElement.style;r.setProperty('--camh',$('#cams').offsetHeight+'px');r.setProperty('--acth',$('#act').offsetHeight+'px');const rl=$('#rail'),wide=getComputedStyle(rl).gridAutoFlow==='column';r.setProperty('--railh',wide?rl.offsetHeight+8+'px':'0px');
  // a drawer ends above whichever bar lies under it
  let low=0;for(const id of['#act','#cams']){const q=$(id).getBoundingClientRect();if(q.height&&q.top>innerHeight/2&&q.left<402)low=Math.max(low,innerHeight-q.top)}r.setProperty('--low',low+'px')};window.fitBars=fit;
 const ro=new ResizeObserver(fit);for(const e of['#cams','#act','#rail'])ro.observe($(e));addEventListener('resize',fit);fit()}
if(TOUCH)document.body.classList.add('touch');
$('#gr-run').onclick=async()=>{const g=$('#gr');g.hidden=false;g.textContent='Checking…';g.textContent=await gfxReport()};
// the first time the graphics system complains, say where to look
function toast(m,ms=6000){$('#gw')?.remove();const d=document.createElement('div');d.id='gw';d.textContent=m;document.body.append(d);setTimeout(()=>d.remove(),ms)}
window.gfxWarn=()=>{if(window.__gw)return;window.__gw=1;toast('The graphics chip reported an error. Settings, About, Graphics report shows it.')};
// said once: this is more than the card can do
function heavy(){if(heavy.n)return;heavy.n=1;toast(S.q==='Low'?'This is a lot for your graphics card, so Burst draws a smaller picture.':'This is a lot for your graphics card, so Burst draws a smaller picture. A lower quality under Settings runs better.',9000)}

