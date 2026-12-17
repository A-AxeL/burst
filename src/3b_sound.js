/* ---------- sound ----------
   The blast itself (boom, wind, rumble, tremor, heat) is simulated here. Everything it acts on (glass, timber, metal,
   cars, animals, fire, sea, footsteps) is a real recording: see sounds/README.md */
let ac=null,A=null;
const CL={}; // decoded recordings
const LOOPS=__LOOPS__;
function loadClips(){for(const k in SND){const s=atob(SND[k]),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);
  ac.decodeAudioData(u.buffer).then(b=>{CL[k]=b},e=>console.warn('sound',k,e))}}
const pick=a=>a[Math.random()*a.length|0],GLASS=[1,2,3,4,5,6,7,8,9,10].map(i=>'glass'+i),SNAP=[1,2,3,4,5,6,7,8].map(i=>'snap'+i);
// one recording, placed in the world: r pitch, at delay, pan -1..1, d metres away (quieter, duller, later), hp low cut
function clip(k,v,o={}){window.__clip?.(k);const b=CL[k];if(!b||!ac)return null;const t=ac.currentTime+.01+(o.at||0)+(o.late===0?0:(o.d||0)/340),s=ac.createBufferSource(),g=A.g(0),p=ac.createStereoPanner(),d=o.d||0,r=o.r||1;
  s.buffer=b;s.playbackRate.value=r;p.pan.value=clamp(o.pan??Math.random()*1.6-.8,-1,1);const n=[s,A.bq('lowpass',clamp((o.lp||20000)/(1+d/160),180,20000),.4)];if(o.hp)n.push(A.bq('highpass',o.hp,.4));
  const off=(o.off||0)*b.duration,len=Math.min((b.duration-off)/r,o.len||99),q=v/(1+d/45);A.chain(...n,g,p,A.loc);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(q,t+(o.in||.004));g.gain.setValueAtTime(q,t+Math.max(len*.7,o.in||.004));g.gain.linearRampToValueAtTime(0,t+len);s.start(t,off);s.stop(t+len+.02);return keep(s,g)}
// sounds already under way or still to come. A reset silences them all, and the echo of them
function keep(s,g){const e=[s,g];A.live.add(e);s.onended=()=>A?.live.delete(e);return s}
function hush(){if(!ac||!A)return;const t=ac.currentTime;for(const[s,g]of A.live){g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.03);s.stop(t+.2)}A.live.clear();
  const[c,o]=A.wet;A.verb.disconnect(c);o.gain.setTargetAtTime(0,t,.04);setTimeout(()=>o.disconnect(),400);A.wet=A.room();A.next=A.song=t+2}
// a recording that keeps running: A.lp.name.set(level, pitch). Two copies drift against each other so the loop never shows
const SOLO={siren:1,siren2:1,stepRoad:1,stepDirt:1,stepWood:1,stepSnow:1};
function runs(k,to){const g=A.g(0),o={g,s:null};g.connect(to||A.bus);
  o.set=(v,r=1,k2=.15)=>{const t=ac.currentTime;if(!o.s){const b=CL[k];if(!b||v<.0005)return;o.s=(SOLO[k]?[[1,0]]:[[1,-.5],[.871,.5]]).map(([m,pan])=>{const s=ac.createBufferSource(),p=ac.createStereoPanner(),q=A.g(pan?.75:1);p.pan.value=pan;s.buffer=b;s.loop=true;s.loopStart=.1;s.loopEnd=.1+LOOPS[k];s.playbackRate.value=r*m;A.chain(s,q,p,g);s.start(0,.1+Math.random()*LOOPS[k]*.9);return[s,m]})}
    g.gain.setTargetAtTime(v,t,k2);for(const[s,m]of o.s)s.playbackRate.setTargetAtTime(r*m,t,k2)};return o}
function audioInit(){
  if(!S.sound)return;if(ac){if(!A?.still)ac.resume();return}
  try{ac=new(window.AudioContext||webkitAudioContext)()}catch{ac=null;return}
  const sr=ac.sampleRate,buf=(sec,fn,ch=2)=>{const n=sr*sec|0,b=ac.createBuffer(ch,n,sr);for(let c=0;c<ch;c++)fn(b.getChannelData(c),n,c);return b};
  const white=buf(4,(d,n)=>{for(let i=0;i<n;i++)d[i]=Math.random()*2-1});
  const brown=buf(9,(d,n)=>{let b=0,m=0;for(let i=0;i<n;i++){b=(b+.02*(Math.random()*2-1))/1.02;d[i]=b*3.5;m+=d[i]}for(let i=0;i<n;i++)d[i]-=m/n;for(let i=0;i<4000;i++){const t=i/4000;d[i]=d[i]*t+d[n-4000+i]*(1-t)}});
  const ir=buf(6,(d,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/n;l+=(Math.random()*2-1-l)*mix(.5,.025,t**.45);d[i]=l*Math.exp(-t*5.2)*(1+.8*Math.exp(-(((t-.10)/.02)**2))+.6*Math.exp(-(((t-.22)/.03)**2)))}});
  const g=v=>{const x=ac.createGain();x.gain.value=v;return x},bq=(type,f,q=.7)=>{const x=ac.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;return x};
  const chain=(...n)=>{for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n[0]};
  const lim=ac.createDynamicsCompressor();lim.threshold.value=-9;lim.knee.value=6;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.25;
  const vol=g(.95),muffle=bq('lowpass',20000,.3),bus=g(1);chain(bus,muffle,lim,vol,ac.destination);
  const vs=g(.34),room=()=>{const c=ac.createConvolver(),o=g(1);c.buffer=ir;chain(vs,c,o,bus);return[c,o]};
  const sh=ac.createWaveShaper(),cv2=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;cv2[i]=Math.tanh(x*2.4)}sh.curve=cv2;sh.oversample='2x';const drive=g(1);chain(drive,sh,bus);sh.connect(vs);
  const loop=(b,...n)=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.1;s.start(0,Math.random()*3);const o=n[n.length-1];chain(s,...n,bus);return o};
  // everything that happens down on the ground goes through here. Its level follows how high up the viewer is, also for what is already playing
  const loc=g(1);loc.connect(bus);loc.connect(vs);
  A={loc,live:new Set(),room,wet:room(),bus,verb:vs,drive,muffle,vol,white,brown,g,bq,chain,next:0,late:0,step:0};
  A.windF=bq('lowpass',400,.4);A.wind=loop(brown,A.windF,g(0));A.howlF=bq('bandpass',420,3.2);A.howl=loop(white,A.howlF,g(0));A.hissF=bq('highpass',1800,.4);A.hiss=loop(white,A.hissF,g(0));
  A.sizz=loop(white,bq('highpass',4200,.5),g(0));A.fire=loop(brown,bq('bandpass',190,.5),g(0));
  A.seis=loop(brown,bq('lowpass',48,.9),g(0));A.leaf=loop(white,bq('bandpass',3400,.5),g(0));
  const r1=ac.createOscillator(),r2=ac.createOscillator();r1.frequency.value=5200;r2.frequency.value=5233;A.ring=g(0);r1.connect(A.ring);r2.connect(A.ring);A.ring.connect(vol);r1.start();r2.start();
  const far=bq('lowpass',1300,.4);far.connect(bus);far.connect(vs);const far2=bq('lowpass',700,.4),dl=ac.createDelay(2);dl.delayTime.value=.9;chain(far2,dl,bus);dl.connect(vs);A.lp={};for(const k in LOOPS)A.lp[k]=runs(k,k==='siren'?far:bus);A.lp.siren2=runs('siren',far2);
  loadClips();
}
// continuous layers follow what the viewer is feeling
function soundFrame(dt){
  if(!ac||!A)return;const t=ac.currentTime,on=S.sound&&!S.paused?1:0,set=(p,v,k=.12)=>p.setTargetAtTime(v,t,k);
  set(A.vol.gain,on*.95,.05);
  // a pause stops the clock of everything that is queued up, so it carries on from the same place
  if(!on){if(!A.still){A.still=1;setTimeout(()=>{if(A.still)ac.suspend()},250)}return}if(A.still){A.still=0;ac.resume()}
  const gr=S.cam!=='orbit',hi=last.c?clamp(1-(last.c.p[1]-60)/1500,.06,1):1,lv=!S.dets.length,w=OB.wind,H=last.c?Math.max(last.c.p[1]-groundY(last.c.p[0],last.c.p[2])-12,0):0,lo=Math.exp(-H/130),gust=.6+.4*Math.sin(t*.43)*Math.sin(t*.19+1);
  A.lo=lo;set(A.loc.gain,lo<.004?0:lo,.2);
  const a=clamp(w/75,0,1.6);
  set(A.wind.gain,(.02+S.wind*.006*gust)*hi+a**1.15*1.9,.06);set(A.windF.frequency,180+S.wind*14+w*26,.08);
  set(A.howl.gain,a**1.6*.42,.07);set(A.howlF.frequency,260+w*7+60*Math.sin(t*3.1),.1);set(A.hiss.gain,a**1.5*.36+Math.min(OB.dust*2,.05),.07);
  set(A.sizz.gain,clamp(OB.qr*.011,0,.16)*lo,.05);const burn=sstep(7,14,OB.q)*(S.env===1||S.env===4?1:0)*Math.exp(-Math.max(S.t-200,0)/400);
  set(A.fire.gain,burn*.16*lo*(.8+.2*gust),.5);
  set(A.seis.gain,Math.min(OB.seis*1.9,.5)*(S.cam==='fly'?.3:1),.1);
  const L=A.lp,city=S.env===1,wood=S.env===4,sea=S.env===2,hr=todNow()%24,night=hr<5.6||hr>19.6,nearG=gr?lo:lo*.25,sp=.75+.25*Math.sin(t*.23)*Math.sin(t*.071+1);
  // things catching and burning, where there is something to burn
  const fuel=city||wood?1:0;
  L.crackle.set((clamp(OB.qr*.045,0,.8)*fuel+burn*.55)*nearG,1,.1);L.fire.set(burn*.40*nearG*(.8+.2*gust),.8,.5);L.embers.set((burn*.5+clamp(OB.qr*.02,0,.3)*fuel)*nearG,1.1,.2);
  // life, until the flash
  const alive=lv?1:0,cut=lv?.5:.06;
  L.street.set(city?alive*(night?.55:1.15)*Math.exp(-H/450):0,1,cut); // the hum of a city carries further up than any one sound in it
  L.birds1.set((wood&&!night?1.0*sp:0)*alive*nearG,1,cut);L.birds3.set((city&&!night?.28*sp:wood&&!night?.2:0)*alive*nearG,1,cut);
  L.crickets.set((night?(city?.25:wood?.8:0):0)*alive*nearG,1,cut);
  L.sea1.set(sea?(.5+.35*Math.sin(t*.55)*Math.sin(t*.21)+a)*Math.exp(-H/300):0,.9,.4);L.sea2.set(sea?(.55+a*1.5)*Math.exp(-H/300):0,.8,.4);
  set(A.leaf.gain,wood?((.012+.004*S.wind*gust)*(1-burn*.7)+a*.12)*lo:0,.2);
  // two motor sirens across town: each spins up, wails by easing off and on, and coasts down when the power dies or the shock takes it
  const hitNow=OB.t>0&&OB.dp>.05,pw=S.siren&&(lv||S.t<.3);
  [['siren',1,0,.75],['siren2',.955,2.1,.45]].forEach(([k,m,ph,v],i)=>{const q=(A.mot??=[0,0]),tg=pw?.86+.14*Math.sin(t*.62-ph):0;q[i]+=(tg-q[i])*(1-Math.exp(-dt/(tg>q[i]?2.4:hitNow?.25:3.6)));
    L[k].set(q[i]<.06?0:v*q[i]**2*Math.exp(-H/900),Math.max(q[i]*m,.06),.08)});
  // the viewer: footsteps at walking pace
  const v=S.cam==='ground'&&cam.vel?Math.hypot(cam.vel[0],cam.vel[2]):0,w1=v>.6&&OB.kd<=0?clamp(v/5,.3,1.2):0,st=['stepDirt','stepRoad','','stepSnow','stepWood'][S.env];
  for(const k of ['stepDirt','stepRoad','stepSnow','stepWood'])L[k].set(k===st?w1*.6:0,clamp(.75+v*.05,.8,1.5),.06);
  if(gr&&lo>.05&&lv&&!night&&wood&&t>(A.song||0)){A.song=t+.6+Math.random()**2*4;clip(pick(['birds1','birds2','birds2']),.5+Math.random()*.6,{d:15+Math.random()*120,r:.82+Math.random()*.45,off:Math.random()*.75,len:.5+Math.random()*1.3,in:.06})}
  if(gr&&lo>.05&&t>A.next){A.next=t+3+Math.random()*7;const q=Math.random();
    if(lv){if(city){if(q<.45)clip('truck',.5,{d:60+Math.random()*160,r:.85+Math.random()*.3,in:.6});else if(q<.75)clip(pick(['horn1','horn2','horn3']),.4,{d:150+Math.random()*350,r:.9+Math.random()*.25});else if(night)clip(pick(['dogs1','dogs2']),.5,{d:220})}
      else if(wood){if(q<.3&&!night)clip('crows',.5,{d:180+Math.random()*250});else if(q<.5)clip(pick(SNAP),.35,{d:25+Math.random()*50,r:.4+Math.random()*.3})}}
    // long after: weakened things keep coming down
    else if(OB.t>6&&OB.dp>.08&&OB.t<600){A.next=t+(1.5+Math.random()*6)*Math.exp(OB.t/150); // often at first, then ever more rarely
      const d=25+Math.random()*220;
      if(city)q<.4?clip(pick(GLASS),.9,{d,r:.8+Math.random()*.3}):q<.75?crumble(.9,d):clip(pick(['creak1','metal2']),.7,{d,r:.4+Math.random()*.2});
      else if(wood)q<.6?fell(.9,d):crackle_(.8,d,0,3)}}
  // Geiger counter: separate clicks at low rates, a roar at high ones. Real counters saturate too
  if(S.geiger&&gr&&FO.rate>.0005){const cps=Math.min(3+60*Math.sqrt(FO.rate),260);if(!A.click){const n=sr_()*.004|0;A.click=ac.createBuffer(1,n,sr_());const d=A.click.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.sin(i*.9)*Math.exp(-i/(n*.12))}
    A.gt=Math.max(A.gt||0,t);while(A.gt<t+.12){A.gt-=Math.log(1-Math.random())/cps;const s=ac.createBufferSource(),q=A.g(.10+.10*Math.random());s.buffer=A.click;s.connect(q);q.connect(A.vol);s.start(A.gt)}}
  // rain, made from the same noise as the wind
  if(!A.rain){A.rainF=A.bq('bandpass',2600,.35);A.rain=A.g(0);const s=ac.createBufferSource();s.buffer=A.white;s.loop=true;A.chain(s,A.rainF,A.rain,A.bus);s.start()}set(A.rain.gain,FO.rain*.13*(gr?hi:hi*.2)*(S.shel==='out'?1:.4),.6);
  set(A.muffle.frequency,20000*Math.pow(.022,clamp(OB.conc*1.15,0,1)),.12);set(A.ring.gain,OB.conc>.05?.022*clamp(OB.conc*1.6,0,1):0,.2);
}
const sr_=()=>ac.sampleRate;
// masonry giving way: real impacts slowed down until they weigh tons, then grit raining after
function crumble(v,d,at=0){clip('tree1',v*1.2,{d,at,r:.34+Math.random()*.12,lp:5000});clip('metal1',v*.8,{d,at:at+.15+Math.random()*.3,r:.38+Math.random()*.2,lp:4500});clip('metal1',v*.45,{d,at:at+.6+Math.random()*.6,r:.7+Math.random()*.3});
  clip('stepDirt',v*1.6,{d,at:at+.4,r:.55,in:.5,len:4.5,off:Math.random()*.3,hp:120});clip('stepRoad',v*.9,{d,at:at+1,r:.7,in:.8,len:4,off:Math.random()*.3})}
// green wood failing: a run of real cracks, slowed until they sound as thick as a trunk
function crackle_(v,d,at,n,p=Math.random()*1.6-.8){let x=at;for(let i=0;i<n;i++){const r=.24+Math.random()*.3;clip(pick(SNAP),v*(.5+.5*Math.random()),{d,at:x,r,pan:p+Math.random()*.2-.1,late:at?0:1,lp:9000});x+=.04+Math.random()**2*.45}return x}
// a tree: the trunk cracks, the crown tears down through its neighbours, it lands
function fell(v,d,at=0){const p=Math.random()*1.6-.8,x=crackle_(v*1.1,d,at+.01,5,p);clip('leaves',v*1.5,{d,at:at+.35,r:.8+Math.random()*.25,in:.5,len:2.4,off:Math.random()*.4,pan:p,late:0});clip('tree1',v*1.2,{d,at:Math.max(x,at+1.5)+Math.random()*.5,r:.42+Math.random()*.18,pan:p,lp:7000,late:0});crackle_(v*.7,d,at+2.1,3,p)}
// the shock reaching the viewer
function hit(dp,d,W){
  if(!ac||!A||!S.sound)return;ac.resume();const t=ac.currentTime+.015,a=clamp(.10+Math.sqrt(dp)*1.5,0,1.7),len=clamp(4+W**.22*2.6,4,14),gr=S.cam!=='orbit';
  const play=(b,v,f0,f1,fall,o={})=>{const s=ac.createBufferSource();s.buffer=b;s.playbackRate.value=o.r||1;const f=A.bq(o.type||'lowpass',f0,o.q||.5);f.frequency.setValueAtTime(Math.max(f0,30),t+(o.at||0));f.frequency.exponentialRampToValueAtTime(Math.max(f1,30),t+(o.at||0)+fall);const g=A.g(0),q=t+(o.at||0);g.gain.setValueAtTime(0,q);(o.env||[[.002,1],[fall,0]]).forEach(([x,y])=>g.gain.linearRampToValueAtTime(y*v,q+x));A.chain(s,f,g,o.to||A.drive);if(o.wet)g.connect(A.verb);s.start(q,o.off??Math.random()*.6);s.stop(q+fall+.1);keep(s,g)};
  const near_=1/(1+d/1500),rise=clamp(d/5e5,.0015,.06);
  // leading edge, body, and the long roll
  play(A.white,a*2.2,clamp(15000*near_,300,15000),220,.55,{env:[[rise,1],[rise+.03,.35],[.2,.12],[.55,0]],wet:1});
  play(A.brown,a*4.6,clamp(3000*near_+160,160,3000),60,len*.5,{env:[[rise,1],[.30,.75],[.95,.42],[2.2,.10],[len*.5,0]]});
  play(A.brown,a*2.6,150,38,len,{r:.5,env:[[rise,1],[.7,.8],[1.8,.20],[3.4,.055],[len*.7,.022],[len,0]]});
  [.42,.9,1.7,2.9,4.6].forEach((x,i)=>play(A.brown,a*.34/(i+1.6),700/(i+1)+90,70,1.6+i*.5,{at:x*(.8+Math.random()*.5),env:[[.03+i*.04,1],[1.6+i*.5,0]]}));
  const o=ac.createOscillator(),g=A.g(0);o.type='sine';o.frequency.setValueAtTime(74,t);o.frequency.exponentialRampToValueAtTime(15,t+2.4);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a*1.5,t+rise+.008);g.gain.exponentialRampToValueAtTime(.001,t+3.4);A.chain(o,g,A.drive);o.start(t);o.stop(t+3.5);keep(o,g);
  if(!gr||A.lo<.02)return; // too high up to hear glass or timber
  const R=Math.random,many=(n,f)=>{for(let i=0;i<n;i++)f(i,i/n)};
  if(S.env===1&&dp>.008){const v=clamp(dp*6,.16,1.15);
    many(clamp(5+dp*40,5,15)|0,i=>clip(pick(GLASS),v*(i<2?1:.75),{at:.02+R()**1.7*2.6,d:i<3?8*R():R()*120,late:0,r:.78+R()*.4,hp:250}));
    many(clamp(dp*22,1,5)|0,()=>clip('metal2',v*.6,{at:.3+R()*2.5,d:20+R()*60,late:0,r:.45+R()*.4,off:R()*.5,len:2.4}));
    // car alarms where the cars survived: real horns, over and over
    if(dp<.2)many(3,k=>{const h=pick(['horn1','horn2','horn3']),q=.85+R()*.4,g=.42+R()*.3,p=R()*1.8-.9,d=50+k*70;many(26,i=>clip(h,.5*(i>21?(26-i)/5:1),{at:1.1+k*.7+i*g*1.5,len:g,r:q,pan:p,d,late:0}))})}
  if(S.env===1&&dp>.07)many(clamp(2+dp*12,2,6)|0,i=>crumble(clamp(dp*4,.35,1.2),i*45*R()+10,.35+i*.8+R()*.5));
  if(S.env===4&&dp>.02){const v=clamp(dp*7,.25,1.2);many(5,i=>crackle_(v,i*10,.04+i*.3*R(),4));many(2,i=>clip('leaves',v*1.8,{at:.02+i*.7,d:5,late:0,r:.9+R()*.3,in:.08,len:3.2,off:R()*.2}));
    if(dp>.05)many(clamp(3+dp*18,3,8)|0,i=>fell(v,i*14*R()+6,.3+i*.55+R()*.5))}
  if(dp>.04&&S.env!==2)many(3,i=>clip(S.env===3?'stepSnow':'stepDirt',clamp(dp*9,.3,1.4),{at:.1+i*.5,r:1.2+R()*.5,in:.1,len:3.5,off:R()*.3,hp:500,d:4,late:0}));
}
for(const k of ['pointerdown','keydown'])addEventListener(k,audioInit); // browsers only allow sound after a click or key
