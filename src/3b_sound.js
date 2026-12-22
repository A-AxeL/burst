/* ---------- sound ----------
   The blast itself (boom, wind, rumble, tremor, heat) is simulated here. Everything it acts on (glass, timber, metal,
   cars, animals, fire, sea, footsteps) is a real recording: see sounds/README.md */
let ac=null,A=null;
const CL={}; // decoded recordings
const LOOPS=__LOOPS__;
function loadClips(){for(const k in SND)Promise.resolve().then(()=>ac.decodeAudioData(b64bytes(SND[k]).buffer)).then(b=>{CL[k]=b},e=>console.warn('sound',k,e))}
const pick=a=>a[Math.random()*a.length|0],GLASS=[1,2,3,4,5,6,7,8,9,10].map(i=>'glass'+i),SNAP=[1,2,3,4,5,6,7,8].map(i=>'snap'+i);
// one recording, placed in the world: r pitch, at delay, pan -1..1, d metres away (quieter, duller, later), hp low cut
function clip(k,v,o={}){window.__clip?.(k);const b=CL[k];if(!b||!ac)return null;const t=ac.currentTime+.01+(o.at||0)+(o.late===0?0:(o.d||0)/340),s=ac.createBufferSource(),g=A.g(0),p=ac.createStereoPanner(),d=o.d||0,r=o.r||1;
  s.buffer=b;s.playbackRate.value=r;p.pan.value=clamp(o.pan??Math.random()*1.6-.8,-1,1);const n=[s,A.bq('lowpass',clamp((o.lp||20000)/(1+d/160),180,20000),.4)];if(o.hp)n.push(A.bq('highpass',o.hp,.4));
  const off=(o.off||0)*b.duration,len=Math.min((b.duration-off)/r,o.len||99),q=v/(1+d/45);A.chain(...n,g,p,o.ins?A.ins:A.loc);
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
  const XF=4000; // the first stretch of a looping noise is blended with its last, so a loop has to end where that last stretch begins. Anything else is a jump, and a jump is a click
  const white=buf(4,(d,n)=>{for(let i=0;i<n;i++)d[i]=Math.random()*2-1});
  // pink noise: as much in each octave as the next, the colour of real wind and surf; white noise is a hiss nothing in nature makes
  const pink=buf(5,(d,n)=>{let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852;b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898;d[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.11;b6=w*.115926}for(let i=0;i<XF;i++){const t=i/XF;d[i]=d[i]*t+d[n-XF+i]*(1-t)}});
  // a fire's crackle: sap and gas bursting, a few loud pops among many small ticks, in clumps
  const crack=buf(7,(d,n)=>{let r=0;for(let i=0;i<n;i++){if(i%800===0)r=1.5+11*Math.random()**2;if(Math.random()<r/sr){const a=.15+.85*Math.random()**4,L=40+Math.random()*260|0,f=.25+.6*Math.random();let y=0;for(let j=0;j<L&&i+j<n;j++){y+=((Math.random()*2-1)-y)*f;d[i+j]+=y*a*Math.min(j/12,1)*Math.exp(-j/(L*.25))}}}});
  const brown=buf(9,(d,n)=>{let b=0,m=0;for(let i=0;i<n;i++){b=(b+.02*(Math.random()*2-1))/1.02;d[i]=b*3.5;m+=d[i]}for(let i=0;i<n;i++)d[i]-=m/n;for(let i=0;i<XF;i++){const t=i/XF;d[i]=d[i]*t+d[n-XF+i]*(1-t)}});
  const ir=buf(6,(d,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/n;l+=(Math.random()*2-1-l)*mix(.5,.025,t**.45);d[i]=l*Math.exp(-t*5.2)*(1+.8*Math.exp(-(((t-.10)/.02)**2))+.6*Math.exp(-(((t-.22)/.03)**2)))}});
  const g=v=>{const x=ac.createGain();x.gain.value=v;return x},bq=(type,f,q=.7)=>{const x=ac.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;return x};
  const chain=(...n)=>{for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n[0]};
  const lim=ac.createDynamicsCompressor();lim.threshold.value=-9;lim.knee.value=6;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.25;
  const vol=g(.95),muffle=bq('lowpass',20000,.3),bus=g(1),wall=bq('lowpass',20000,.5),res=bq('peaking',60,1.1),wallG=g(1),ins=g(1);res.gain.value=0;chain(bus,wall,res,wallG,muffle,lim,vol,ac.destination);ins.connect(muffle);
  const vs=g(.34),room=()=>{const c=ac.createConvolver(),o=g(1);c.buffer=ir;chain(vs,c,o,bus);return[c,o]};
  const sh=ac.createWaveShaper(),cv2=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;cv2[i]=Math.tanh(x*2.4)}sh.curve=cv2;sh.oversample='2x';const drive=g(1);chain(drive,sh,bus);sh.connect(vs);
  const loop=(b,...n)=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=0;s.loopEnd=(b.length-XF)/sr;s.start(0,Math.random()*3);const o=n[n.length-1];chain(s,...n,bus);return o};
  // everything that happens down on the ground goes through here. Its level follows how high up the viewer is, also for what is already playing
  const loc=g(1);loc.connect(bus);loc.connect(vs);
  // a small hard room, and a dead one full of cloth
  const rir=(sec,k)=>buf(sec,(d,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/n;l+=(Math.random()*2-1-l)*k;d[i]=l*Math.exp(-t*6)*(i<90?i/90:1)}});const rv=ac.createConvolver(),rvg=g(0);chain(ins,rv,rvg,muffle);
  A={wall,res,wallG,ins,rv,rvg,rirs:{bunk:rir(1.5,.5),base:rir(.8,.4),house:rir(.4,.28),office:rir(.6,.35),car:rir(.12,.25)},loc,live:new Set(),room,wet:room(),bus,verb:vs,drive,muffle,vol,white,brown,g,bq,chain,next:0,late:0,step:0};
  A.windF=bq('lowpass',400,.4);A.wind=loop(brown,A.windF,g(0));A.howlF=bq('bandpass',420,3.2);A.howl=loop(pink,A.howlF,g(0));A.hissF=bq('highpass',1800,.4);A.hiss=loop(white,A.hissF,g(0));
  A.sizz=loop(white,bq('highpass',4200,.5),g(0));{const fg=g(0);fg.connect(bus);const s1=ac.createBufferSource(),s2=ac.createBufferSource();s1.buffer=brown;s2.buffer=crack;s1.loop=s2.loop=true;s1.loopEnd=(brown.length-XF)/sr;s1.start(0,Math.random()*3);s2.start(0,Math.random()*3);chain(s1,bq('bandpass',190,.5),fg);chain(s2,bq('bandpass',1600,.5),g(.45),fg);A.fire=fg} // the roar of the flames under the crackle
  A.seis=loop(brown,bq('lowpass',48,.9),g(0));A.leaf=loop(pink,bq('bandpass',3400,.5),g(0));
  const r1=ac.createOscillator(),r2=ac.createOscillator();r1.frequency.value=5200;r2.frequency.value=5233;A.ring=g(0);r1.connect(A.ring);r2.connect(A.ring);A.ring.connect(vol);r1.start();r2.start();
  const far=bq('lowpass',1300,.4);far.connect(bus);far.connect(vs);const far2=bq('lowpass',700,.4),dl=ac.createDelay(2);dl.delayTime.value=.9;chain(far2,dl,bus);dl.connect(vs);A.lp={};for(const k in LOOPS)A.lp[k]=runs(k,k==='siren'?far:/^step/.test(k)?A.feet=A.feet||g(1):bus);A.lp.siren2=runs('siren',far2);
  A.feet.connect(bus);A.feetIn=g(0);A.feet.connect(A.feetIn);A.feetIn.connect(ins);
  // made, not recorded: the hum of mains and lamps, a fan, an engine ticking over, and things rattling on a shelf
  {const m=g(0);for(const[f,v]of[[100,.5],[200,.22],[300,.09],[50,.4]]){const o=ac.createOscillator(),q=g(v);o.frequency.value=f;chain(o,q,m);o.start()}m.connect(ins);A.hum=m;
   const lp2=(b,...n)=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;if(b===brown)s.loopEnd=(b.length-XF)/sr;const o=n[n.length-1];chain(s,...n,ins);s.start(0,Math.random());return o};A.fan=lp2(brown,bq('bandpass',210,.7),g(0));A.air=lp2(white,bq('lowpass',900,.4),g(0));
   A.eng=lp2(buf(1.5,(d,n)=>{const z=n/40;let l=0;for(let k=0;k<40;k++){const a=.8+.25*((k*7)%4)/4;for(let i=0;i<z*1.6;i++){const j=(k*z+i|0)%n;d[j]+=a*Math.exp(-i/(z*.22))*Math.sin(i/n*1.5*6.283*(62+(k%4)*5))}}for(let i=0;i<n;i++){l+=(d[i]+(Math.random()-.5)*.10-l)*.10;d[i]=l}},1),bq('lowpass',420,.6),g(0));
   // a shaking building: panes knocking in their frames in clusters, in step with the ground going back and forth, each knock ringing the pane's own low notes;
   // and, for wood, the frame grinding at its joints (stick and slip, a run of little catches that speeds up and slows)
   const pk=b=>{let m=1e-9;for(let c=0;c<b.numberOfChannels;c++)for(const v of b.getChannelData(c))m=Math.max(m,Math.abs(v));for(let c=0;c<b.numberOfChannels;c++){const x=b.getChannelData(c);for(let i=0;i<x.length;i++)x[i]*=.8/m}return b};
   const res=(d,i0,len,modes,a)=>{for(const[f,dec,w]of modes){const r=Math.exp(-1/(dec*sr)),c=2*r*Math.cos(6.283*f/sr);let y1=0,y2=0;for(let k=0;k<len&&i0+k<d.length;k++){const x=k<sr*.0025?(Math.random()*2-1)*a*w:0,y=x+c*y1-r*r*y2;y2=y1;y1=y;d[i0+k]+=y*.06}}};
   A.rat=lp2(pk(buf(4,(d,n)=>{let i=sr*.05|0;while(i<n-sr*.12){const panes=1+(Math.random()*3|0);for(let j=0;j<panes;j++){const at=i+(Math.random()*sr*.03|0),f0=170+Math.random()*120;res(d,at,sr*.09|0,[[f0,.045,1],[f0*2.31,.03,.55],[f0*4.1,.018,.3],[2400+Math.random()*900,.006,.25]],.35+Math.random()*.65)}i+=sr*(.19+.12*Math.random())|0}})),bq('highpass',120,.6),g(0));
   A.creak=lp2(pk(buf(6,(d,n)=>{let i=sr*.2|0;while(i<n-sr){const dur=sr*(.25+.6*Math.random())|0,f0=25+40*Math.random(),f1=f0*(1.5+1.5*Math.random()),fm=260+260*Math.random();let ph=0;for(let k=0;k<dur;k++){const u=k/dur,f=f0+(f1-f0)*Math.sin(u*3.1416);ph+=f/sr;if(ph>=1){ph-=1;res(d,i+k,sr*.02|0,[[fm,.006,1],[fm*1.9,.004,.5]],.5*Math.sin(u*3.1416))}}i+=dur+(sr*(.3+1.2*Math.random())|0)}})),bq('lowpass',1400,.5),g(0))}
  loadClips();
}
// cutoff and loudness of what comes through the closed walls, and the note the room itself booms at
const WALLS={car:[950,.50,92,.9],house:[620,.46,62,.5],office:[820,.48,48,.7],base:[260,.50,44,1],bunk:[130,.58,36,1.2]};
function roomTone(t,set,dt){const on=inRoom()&&RM.b&&RM.in,k=RM.k,w=on&&WALLS[k],o=on?RM.open*(k==='base'?.35:k==='bunk'?.12:1):1,H=RM.hitT>=0;
  if(on){if(A.rvK!==k){A.rvK=k;A.rv.buffer=A.rirs[k]}set(A.wall.frequency,w[0]*Math.pow(14000/w[0],o),.04);set(A.wallG.gain,mix(w[1],.95,o),.04);A.res.frequency.value=w[2];set(A.res.gain,9*(1-o*.7),.05)}else{set(A.wall.frequency,20000,.1);set(A.wallG.gain,1,.1);set(A.res.gain,0,.1)}
  set(A.rvg.gain,on?w[3]:0,.1);set(A.ins.gain,on?1:0,.1);set(A.feet.gain,1);set(A.feetIn.gain,on?.9:0,.1);
  const pw=on?RM.pw:0,v={car:[0,0,.004,.34],house:[.004,.006,.002,0],office:[.010,.05,.020,0],base:[.010,.05,.003,0],bunk:[.022,.16,.012,0]}[on?k:'']||[0,0,0,0];
  set(A.hum.gain,v[0]*pw,.1);set(A.fan.gain,v[1]*pw,.35);set(A.air.gain,v[2]*pw+(on?RM.fires.length*.02:0),.3);set(A.eng.gain,v[3]*(H&&RM.dp>.3?0:1),.1);
  {const sh=on&&!RM.down?Math.min(OB.seis*1.3+RM.jolt*.3,1):0,gl=RM.b?.panes?.filter(q=>!q.st).length||0;set(A.rat.gain,sh*.22*Math.min(gl/3,1)*(k==='bunk'?.3:1),.06);set(A.creak.gain,sh*(k==='house'||k==='base'?.35:k==='office'?.12:0),.1)}
  // a clock ticks on while nobody has knocked it off the wall
  if(on&&RM.b.clock&&RM.b.dyn.some(d=>d.clock&&!d.on)&&t>(A.tick||0)){A.tick=Math.max(t,A.tick||0)+1;const s=ac.createBufferSource(),g=A.g(.10);s.buffer=A.white;A.chain(s,A.bq('bandpass',(A.tk=!A.tk)?2600:2100,9),g,A.ins);g.gain.setValueAtTime(.16,t+.02);g.gain.exponentialRampToValueAtTime(.0005,t+.045);s.start(t+.02,Math.random()*2,.04)}
  // the television says it over and over
  if(on&&k==='house'&&!S.dets.length&&pw>.5&&t>(A.beep||0)){A.beep=t+5;for(let i=0;i<3;i++){const o=ac.createOscillator(),g=A.g(0),q=t+.05+i*.42;o.frequency.value=i%2?740:622;g.gain.setValueAtTime(0,q);g.gain.linearRampToValueAtTime(.018,q+.02);g.gain.setValueAtTime(.018,q+.26);g.gain.linearRampToValueAtTime(0,q+.32);A.chain(o,g,A.ins);o.start(q);o.stop(q+.35)}}}
// something in the room hits something. p: where in the room
const RSND={cup:[GLASS,1.5,.35],pot:[GLASS,.62,.6],glass:[GLASS,1.25,.5],frame:[GLASS,1.0,.6],lamp:[GLASS,.85,.6],screen:[GLASS,.7,.7],book:[['tree1'],1.5,.35],tile:[['tree1'],1.15,.45],chair:[['metal1'],.8,.5],can:[['metal1'],1.9,.28],metal:[['metal1','metal2'],.9,.5],drum:[['metal1'],.42,.9],door:[['tree1','metal1'],.6,1],thud:[['tree1'],.75,.7],crash:[['tree2','tree1'],.35,1.6]};
function roomSound(k,v,p){if(!ac||!A||!S.sound||!inRoom())return;const t=ac.currentTime;A.rq=(A.rq||[]).filter(x=>x>t-.12);if(A.rq.length>6)return;A.rq.push(t);const[c,r,g]=RSND[k]||RSND.thud,e=RM.eyeR||[0,0,0],d=Math.hypot(p[0]-e[0],p[1]-e[1],p[2]-e[2]),q=last.c?V.dot(toWd(V.sub(p,e)),V.norm(last.c.r))/Math.max(d,.5):0;
  // outside the house the sound comes through the open air, later and duller the further away it happens
  const I=RM.in?1:0;clip(pick(c),g*v*1.5/(1+d*.22),{ins:I,r:r*(.85+Math.random()*.3),pan:clamp(q*.8,-.8,.8),d:I?0:d,late:I?0:1,lp:I?9000:Math.max(9000/(1+d*.05),1800),len:1.6});if(g>.5&&v>.4)clip('tree1',g*v*.5,{ins:I,r:.55,pan:q*.5,d:I?0:d,late:0,lp:1200})}
// the moment the shock takes the room
function roomShock(dp,br,n){if(!ac||!A||!S.sound)return;const R=Math.random,b=RM.b,k=RM.k,I=(c,v,o)=>clip(c,v,{ins:1,d:0,late:0,...o}),v=clamp(.35+dp*4,.4,1.5);
  if(n)for(let i=0;i<clamp(6+br*5,6,18);i++)I(pick(GLASS),v*(i<4?1.1:.6),{at:i<4?.005+i*.02:.05+R()**1.6*1.8,r:(k==='car'?1.35:.8)+R()*.4,pan:R()*1.6-.8,hp:200});
  else if(dp>.02)I(pick(GLASS),.25*v,{r:1.4,len:.5});
  if(!b.hard)for(let i=0;i<clamp(dp*24,1,7);i++)I(pick(['creak1','tree1',...SNAP]),v*.7,{at:.05+i*.14*R()+.02,r:.45+R()*.35,lp:5000});else for(let i=0;i<3;i++)I('metal2',.5*v,{at:.04+i*.3*R(),r:.4+R()*.2,lp:2500,len:2});
  if(!b.car){I('stepDirt',clamp(dp*6,.15,.9),{at:.12,r:1.35,in:.2,len:4.2,off:R()*.3,hp:700});if(RM.down)for(let i=0;i<5;i++)I(pick(['tree1','tree2','metal1']),1.3,{at:.15+i*.28+R()*.2,r:.32+R()*.2,lp:3500})}
  else{I('metal1',v,{r:.5,lp:4000});I('metal2',v*.7,{at:.1,r:.6,len:1.5})}}

// continuous layers follow what the viewer is feeling
function soundFrame(dt){
  if(!ac||!A)return;const t=ac.currentTime,on=S.sound&&!S.paused?1:0,set=(p,v,k=.12)=>p.setTargetAtTime(v,t,k);
  set(A.vol.gain,on*.95,.05);
  // a pause stops the clock of everything that is queued up, so it carries on from the same place
  if(!on){if(!A.still){A.still=1;setTimeout(()=>{if(A.still)ac.suspend()},250)}return}if(A.still){A.still=0;ac.resume()}
  const gr=S.cam!=='orbit',hi=last.c?clamp(1-(last.c.p[1]-60)/1500,.06,1):1,lv=!S.dets.length,w=OB.wind,H=last.c?Math.max(last.c.p[1]-groundY(last.c.p[0],last.c.p[2])-12,0):0,lo=Math.exp(-H/130),gust=.6+.4*Math.sin(t*.43)*Math.sin(t*.19+1);
  roomTone(t,set,dt);blastReady();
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
  const v=S.cam==='ground'&&cam.vel?Math.hypot(cam.vel[0],cam.vel[2])*(inRoom()&&RM.in?2.4:1):0,w1=v>.6&&OB.kd<=0?clamp(v/5,.3,1.2):0,st=inRoom()&&RM.in?{house:'stepWood',office:'stepDirt',base:'stepRoad',bunk:'stepRoad'}[RM.k]||'':['stepDirt','stepRoad','','stepSnow','stepWood'][S.env];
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
/* the sound of a blast wave passing over, as a pressure over time. The front: a jump, sharp from close by and worn round by kilometres of air. Behind it the wind,
   which roars the higher and louder the faster it blows, and tears: short spikes, as from a rocket. Then the suck back. Last the echoes, from the buildings that stand
   round the viewer, each as late as its detour is long, or from the trunks of a wood. Runs in small portions so that no frame has to wait for it */
function echoes(p,D){const l=[];if(!p||!D)return l;const q=[D.x,Math.max(D.h,1),D.z],d0=V.len(V.sub(q,p)),g=groundY(p[0],p[2]);
  const up=V.len([q[0]-p[0],q[1]+p[1]-2*g,q[2]-p[2]])-d0;if(D.type<2&&up/340>.008)l.push([up/340,.75,0,6000]); // up in the air the bounce off the ground comes as a second bang
  const c=last.c?.r?V.norm(last.c.r):[1,0,0];
  if(S.env===1){const L=[];for(let i=-3;i<=3;i++)for(let k=-3;k<=3;k++)for(const b of foot.get(Math.floor(p[0]/110)+i+','+(Math.floor(p[2]/110)+k))||[]){const v=[b[0]-p[0],0,b[1]-p[2]],r=Math.hypot(v[0],v[2]);if(r<9||r>330)continue;const e=(Math.hypot(q[0]-b[0],q[1]-b[4]*.5,q[2]-b[1])+r-d0)/340;if(e<.02||e>2.4)continue;L.push([e,Math.min(Math.sqrt(b[4]*(b[2]+b[3]))/(r+14)*.42,.42),V.dot(v,c)/r,900+5200*Math.exp(-r/120)])}L.sort((a,b)=>b[1]-a[1]);l.push(...L.slice(0,18))}
  else if(S.env===4)for(let i=0;i<26;i++){const e=.02+.9*Math.random()**1.6;l.push([e,.20*Math.exp(-e*2.6),Math.random()*2-1,700+900*Math.random()])}
  else if(S.env!==2)for(const[e,v]of[[2.1,.10],[3.4,.08],[5.2,.06]])l.push([e*(.8+.4*Math.random()),v,Math.random()*2-1,220]);
  return l}
function blastWave(dp,d,W,D){const gen=(function*(){
  // what reaches the ear: the pressure wave itself, the boom it rings out of the ground and the air, the rumble of the sky rolling on in bursts,
  // the roar of the wind behind the shock, the crack of its front, and the tearing of everything in the way. Each is made from noise or from the wave, then filtered as the distance filters it
  const sr=32000,len=clamp(5+W**.22*2.6,5,15),n=sr*len|0,td=.45*Math.cbrt(Math.max(W,1e-6))*(dp+.01)**-.2,rise=clamp(d/5e5,.0004,.06),U=243*dp/Math.sqrt(1+.857*dp),wn=clamp((U/55)**.75,.06,1.5),fa=clamp(2.2e7/Math.max(d,1),120,14000);
  const ch=[new Float32Array(n),new Float32Array(n)],K=f=>1-Math.exp(-2*Math.PI*f/sr),es=echoes(last.c?.p,D),R=Math.random,near=clamp(Math.log10(dp*200+1)/2.4,0,1);
  // the rolling: bursts of rumble, close together at first and further apart as it dies away; both ears hear the same bursts so the sound stays in one place
  const NB=n>>6,roll=new Float32Array(NB+2);{let t=.04;while(t<len){const w=.10+.45*R(),a=(.35+.65*R())*Math.exp(-t/(len*.28)),c0=t;for(let k=Math.max(0,(c0-2*w)*sr>>6);k<Math.min(NB,(c0+3*w)*sr>>6);k++){const x=(k*64/sr-c0)/w;roll[k]+=a*(x<0?Math.exp(-x*x*4):Math.exp(-x*1.3))}t+=-Math.log(R()+1e-9)/(5*Math.exp(-t/(len*.35))+.5)}}
  // the boom: two notes the ground and air ring at, struck by the wave; a small loudspeaker plays the upper one even when it cannot play the push itself
  const res=(f,tau)=>{const r=Math.exp(-1/(tau*sr)),w=2*Math.PI*f/sr;return[2*r*Math.cos(w),-r*r,Math.sin(w)]},[ra1,ra2,ga]=res(48,.35),[rb1,rb2,gb]=res(96+20*R(),.18);
  let k=0;
  for(let c=0;c<2;c++){const o=ch[c];let p0=0,p1=0,p2=0,p3=0,p4=0,p5=0,p6=0,ya1=0,ya2=0,yb1=0,yb2=0,l1=0,l2=0,m1=0,m2=0,w1=0,w2=0,fl=0,ft=0,t1=0,t2=0,h1=0,h2=0,f1=0,f2=0,gu=1,gt=1,prv=0;
    const kl=K(150),kh=K(32),kt=K(1800),kt2=K(600);
    for(let i=0;i<n;i++){const t=i/sr,x=t/td,pr=t<rise?t/rise:x<1?(1-x)*Math.exp(-.8*x):x<4.5?-.24*Math.sin(Math.PI*(x-1)/3.5):0,q=Math.max(pr,0),wv=R()*2-1;
      // pink noise (Kellet): equal energy in every octave, as wind and rumble have, not the hiss of white noise
      p0=.99886*p0+wv*.0555179;p1=.99332*p1+wv*.0750759;p2=.969*p2+wv*.153852;p3=.8665*p3+wv*.3104856;p4=.55*p4+wv*.5329522;p5=-.7616*p5-wv*.016898;const pink=(p0+p1+p2+p3+p4+p5+p6+wv*.5362)*.11;p6=wv*.115926;
      if((i&1023)===0)gt=.55+.9*R();gu+=(gt-gu)*.0012; // gusts
      const dpr=pr-prv;prv=pr;
      {const y=ra1*ya1+ra2*ya2+dpr*ga;ya2=ya1;ya1=y}{const y=rb1*yb1+rb2*yb2+dpr*gb*.6;yb2=yb1;yb1=y}
      l1+=(pink-l1)*kl;l2+=(l1-l2)*kl;m1+=(l2-m1)*kh;m2+=(m1-m2)*kh;const rum=l2-m2; // 32 to 150 Hz
      const kw=Math.min(.9,K(60+U*q*14+140*q));w1+=(pink-w1)*kw;w2+=(w1-w2)*kw; // the roar opens up as the wind gets faster
      // things tearing in the wind: noise from 600 to 1800 Hz that flutters some fifteen times a second. (Single clicks, as it was made at first, only sound like a scratched record)
      if((i&511)===0)ft=R()**2;fl+=(ft-fl)*.0022;t1+=(pink-t1)*kt;t2+=(t1-t2)*kt2;
      const rl=roll[i>>6]*(1-Math.exp(-t*8));
      let v=pr*(.9+.9*near)                                  // the push
        +(ya1*.9+yb1*.55)*(.6+near)                          // the boom
        +rum*rl*(3.2-1.2*near)*(.6+.4*gu)                    // the rolling
        +w2*gu*wn*Math.pow(q,.7)*3.4                        // the wind
        +(t1-t2)*fl*7*wn*near*Math.min(1,q*3+.10*Math.exp(-t/1.2)) // tearing
        +pink*Math.exp(-t/.004)*(1.4*near+.15);             // the crack of the front
      h1+=(v-h1)*K(22);v-=h1;h2+=(v-h2)*K(22);v-=h2;        // nothing below 22 Hz: it would only use up the loudspeaker
      f1+=(v-f1)*K(fa);f2+=(f1-f2)*K(fa);o[i]=f2*(i>n-sr?(n-i)/sr:1);if((++k&8191)===0)yield}}
  const m=Math.min(n,sr*2.4|0);for(const[e,v,pan,f]of es){const D0=e*sr|0,kf=K(Math.min(f,fa));for(let c=0;c<2;c++){const o=ch[c],g=v*(1+(c?pan:-pan)*.6);let l=0;const src=o.slice(0,m);for(let i=0;i<m&&i+D0<n;i++){l+=(src[i]-l)*kf;o[i+D0]+=l*g}}yield}
  let mx=0;for(const o of ch)for(let i=0;i<n;i+=3)mx=Math.max(mx,Math.abs(o[i]));const b=ac.createBuffer(2,n,sr);for(let c=0;c<2;c++){const o=ch[c],q=1/Math.max(mx,.2);for(let i=0;i<n;i++)o[i]*=q;b.copyToChannel(o,c)}gen.out=gen.buf=b})();return gen}
// get the wave of the next shock ready while it is on its way
function blastReady(){if(!(OB.eta>0)||OB.eta>40||!S.dets.length)return;const p=last.c.p,sp=Math.max(speedNow(),1e-3);let N_=null,m=1e9;for(const D of S.dets){if(D.felt||!D.T||D.bw?.buf)continue;const d=Math.hypot(p[0]-D.x,p[1]-D.h,p[2]-D.z),e=tabAt(D.T,d,0)-D.t;if(e>0&&e<m){m=e;N_=[D,d]}}if(!N_||m/sp>7)return;const[D,d]=N_;D.bw??=blastWave(tabAt(D.T,d,1),d,D.W,D);const t=performance.now(),q=m/sp<1.2?9:3;while(performance.now()-t<q)if(D.bw.next().done)break}
// the shock reaching the viewer
function hit(dp,d,W,D){
  if(!ac||!A||!S.sound)return;ac.resume();const t=ac.currentTime+.015,a=clamp(.10+Math.sqrt(dp)*1.5,0,1.7),gr=S.cam!=='orbit';
  // the wave itself, worked out beforehand if there was time (see blastWave)
  const rise=clamp(d/5e5,.0015,.06);let w=D?.bw;if(!w?.buf){w=D?.bw||blastWave(dp,d,W,D);while(!w.next().done);w=w.out}else w=w.buf;
  {const s=ac.createBufferSource(),g=A.g(Math.min(.35+a*.6,1));s.buffer=w;A.chain(s,g,A.bus);g.connect(A.verb);s.start(t);keep(s,g)}
  const o=ac.createOscillator(),g=A.g(0);o.type='sine';o.frequency.setValueAtTime(74,t);o.frequency.exponentialRampToValueAtTime(15,t+2.4);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(Math.min(a*.5,.5),t+rise+.008);g.gain.exponentialRampToValueAtTime(.001,t+3.4);A.chain(o,g,A.drive);o.start(t);o.stop(t+3.5);keep(o,g);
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

