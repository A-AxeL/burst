/* ---------- sound: everything is synthesised ---------- */
let ac=null,A=null;
function audioInit(){
  if(!S.sound)return;if(ac){ac.resume();return}
  try{ac=new(window.AudioContext||webkitAudioContext)()}catch{ac=null;return}
  const sr=ac.sampleRate,buf=(sec,fn,ch=2)=>{const n=sr*sec|0,b=ac.createBuffer(ch,n,sr);for(let c=0;c<ch;c++)fn(b.getChannelData(c),n,c);return b};
  const white=buf(4,(d,n)=>{for(let i=0;i<n;i++)d[i]=Math.random()*2-1});
  const brown=buf(9,(d,n)=>{let b=0,m=0;for(let i=0;i<n;i++){b=(b+.02*(Math.random()*2-1))/1.02;d[i]=b*3.5;m+=d[i]}for(let i=0;i<n;i++)d[i]-=m/n;for(let i=0;i<4000;i++){const t=i/4000;d[i]=d[i]*t+d[n-4000+i]*(1-t)}});
  // sparse pops of random size: embers, hot bark, sparks
  const crackle=buf(7,(d,n)=>{for(let k=0;k<460;k++){const p=Math.random()*(n-2500)|0,a=Math.random()**3.2,l=40+Math.random()*700|0,f=.05+Math.random()*.5;for(let i=0;i<l;i++)d[p+i]+=a*(Math.random()*2-1)*Math.exp(-i/l*6)*(.6+.4*Math.sin(i*f))}});
  // clatter: thousands of small hits thinning out
  const shower=(sec,cnt,fn)=>buf(sec,(d,n)=>{for(let k=0;k<cnt;k++){const u=Math.random()**2.1,p=u*(n-sr*.35)|0;fn(d,p,(1-u)**1.3)}});
  const glass=shower(5,900,(d,p,a)=>{const f=2200+Math.random()**1.5*9000,f2=f*(1.3+Math.random()),l=sr*(.02+Math.random()**2*.16)|0,g=a*(.05+Math.random()**3*.5);for(let i=0;i<l;i++){const e=Math.exp(-i/l*5.5);d[p+i]+=g*e*(Math.sin(i*f*6.283/sr)+.6*Math.sin(i*f2*6.283/sr)+.25*(Math.random()*2-1)*Math.exp(-i/60))}});
  const timber=shower(6,170,(d,p,a)=>{const f=160+Math.random()*900,l=sr*(.01+Math.random()**2*.16)|0,g=a*(.15+Math.random()**2*.9);let v=0;for(let i=0;i<l;i++){v+=((Math.random()*2-1)-v)*.45;const e=Math.exp(-i/l*5);d[p+i]+=g*e*(v*1.3+.4*Math.sin(i*f*6.283/sr)*Math.exp(-i/l*3))}});
  const rubble=shower(8,1300,(d,p,a)=>{const f=70+Math.random()*700,l=sr*(.01+Math.random()**2*.09)|0,g=a*(.05+Math.random()**3*.8);let v=0;for(let i=0;i<l;i++){v+=((Math.random()*2-1)-v)*.22;d[p+i]+=g*Math.exp(-i/l*5)*(v*2+.3*Math.sin(i*f*6.283/sr))}});
  const ir=buf(6,(d,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/n;l+=(Math.random()*2-1-l)*mix(.5,.025,t**.45);d[i]=l*Math.exp(-t*5.2)*(1+.8*Math.exp(-(((t-.10)/.02)**2))+.6*Math.exp(-(((t-.22)/.03)**2)))}});
  const g=v=>{const x=ac.createGain();x.gain.value=v;return x},bq=(type,f,q=.7)=>{const x=ac.createBiquadFilter();x.type=type;x.frequency.value=f;x.Q.value=q;return x};
  const chain=(...n)=>{for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n[0]};
  const lim=ac.createDynamicsCompressor();lim.threshold.value=-9;lim.knee.value=6;lim.ratio.value=14;lim.attack.value=.002;lim.release.value=.25;
  const vol=g(.95),muffle=bq('lowpass',20000,.3),bus=g(1);chain(bus,muffle,lim,vol,ac.destination);
  const verb=ac.createConvolver();verb.buffer=ir;const vs=g(.34);chain(vs,verb,bus);
  const sh=ac.createWaveShaper(),cv2=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;cv2[i]=Math.tanh(x*2.4)}sh.curve=cv2;sh.oversample='2x';const drive=g(1);chain(drive,sh,bus);sh.connect(vs);
  const loop=(b,...n)=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.1;s.start(0,Math.random()*3);const o=n[n.length-1];chain(s,...n,bus);return o};
  A={bus,verb:vs,drive,muffle,vol,white,brown,glass,timber,rubble,g,bq,chain,bird:0,dead:false};
  A.windF=bq('lowpass',400,.4);A.wind=loop(brown,A.windF,g(0));A.howlF=bq('bandpass',420,3.2);A.howl=loop(white,A.howlF,g(0));A.hissF=bq('highpass',1800,.4);A.hiss=loop(white,A.hissF,g(0));
  A.sizz=loop(white,bq('highpass',4200,.5),g(0));A.crk=loop(crackle,bq('highpass',700,.4),g(0));A.fire=loop(brown,bq('bandpass',190,.5),g(0));
  A.seis=loop(brown,bq('lowpass',48,.9),g(0));A.hum=loop(brown,bq('lowpass',210,.5),g(0));A.leaf=loop(white,bq('bandpass',3400,.5),g(0));A.sea=loop(white,bq('lowpass',900,.3),g(0));
  const o=ac.createOscillator();o.frequency.value=60;const o2=ac.createOscillator();o2.frequency.value=120;A.main=g(0);o.connect(A.main);o2.connect(A.main);A.main.connect(bus);o.start();o2.start();
  const r1=ac.createOscillator(),r2=ac.createOscillator();r1.frequency.value=5200;r2.frequency.value=5233;A.ring=g(0);r1.connect(A.ring);r2.connect(A.ring);A.ring.connect(vol);r1.start();r2.start();
}
// continuous layers follow what the viewer is feeling
function soundFrame(dt){
  if(!ac||!A)return;const t=ac.currentTime,on=S.sound&&!S.paused?1:0,set=(p,v,k=.12)=>p.setTargetAtTime(v,t,k);
  set(A.vol.gain,on*.95,.05);if(!on)return;
  const gr=S.cam!=='orbit',hi=last.c?clamp(1-(last.c.p[1]-60)/1500,.06,1):1,lv=!S.dets.length,w=OB.wind,gust=.6+.4*Math.sin(t*.43)*Math.sin(t*.19+1);
  const a=clamp(w/75,0,1.6);
  set(A.wind.gain,(.02+S.wind*.006*gust)*hi+a**1.15*1.9,.06);set(A.windF.frequency,180+S.wind*14+w*26,.08);
  set(A.howl.gain,a**1.6*.42,.07);set(A.howlF.frequency,260+w*7+60*Math.sin(t*3.1),.1);set(A.hiss.gain,a**1.5*.36+Math.min(OB.dust*2,.05),.07);
  set(A.sizz.gain,clamp(OB.qr*.011,0,.16)*hi,.05);const burn=sstep(7,14,OB.q)*(S.env===1||S.env===4?1:.12)*Math.exp(-Math.max(S.t-200,0)/400);
  set(A.crk.gain,(clamp(OB.qr*.05,0,.55)+burn*.38)*hi,.1);set(A.fire.gain,burn*.22*hi*(.8+.2*gust),.5);
  set(A.seis.gain,Math.min(OB.seis*1.9,.5)*(S.cam==='fly'?.3:1),.1);
  // power and birds go at the flash
  const cityOn=S.env===1&&lv;set(A.hum.gain,cityOn?.16*hi:.0,lv?.4:.15);set(A.main.gain,cityOn&&gr?.006:0,.02);
  set(A.leaf.gain,S.env===4?(.012+.004*S.wind*gust)*hi*(1-burn*.7)+a*.12:0,.2);set(A.sea.gain,S.env===2?(.05+.045*Math.sin(t*.55)*Math.sin(t*.21))*hi:0,.4);
  if(S.env===4&&lv&&gr&&S.tod>5&&S.tod<20&&t>A.bird){A.bird=t+.35+Math.random()**2*3.2;bird(t)}
  if(S.env===1&&lv&&gr&&t>A.bird){A.bird=t+4+Math.random()*9;car(t)}
  set(A.muffle.frequency,20000*Math.pow(.022,clamp(OB.conc*1.15,0,1)),.12);set(A.ring.gain,OB.conc>.05?.022*clamp(OB.conc*1.6,0,1):0,.2);
}
function bird(t){const p=ac.createStereoPanner(),g=A.g(0),o=ac.createOscillator(),f=2200+Math.random()*3200,n=1+Math.random()*5|0,v=.012+Math.random()*.03;p.pan.value=Math.random()*1.8-.9;o.connect(g);g.connect(p);p.connect(A.bus);p.connect(A.verb);o.start(t);let x=t;
  for(let i=0;i<n;i++){const l=.05+Math.random()*.12;o.frequency.setValueAtTime(f*(.9+Math.random()*.25),x);o.frequency.exponentialRampToValueAtTime(f*(.75+Math.random()*.7),x+l);g.gain.setValueAtTime(0,x);g.gain.linearRampToValueAtTime(v,x+l*.25);g.gain.linearRampToValueAtTime(0,x+l);x+=l+.03+Math.random()*.09}o.stop(x+.1)}
function car(t){const s=ac.createBufferSource(),f=A.bq('bandpass',240,.6),g=A.g(0),p=ac.createStereoPanner(),l=5+Math.random()*4,d=Math.random()<.5?-1:1;s.buffer=A.brown;s.loop=true;A.chain(s,f,g,p,A.bus);p.pan.setValueAtTime(-.9*d,t);p.pan.linearRampToValueAtTime(.9*d,t+l);f.frequency.setValueAtTime(330,t);f.frequency.linearRampToValueAtTime(210,t+l);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.10,t+l*.5);g.gain.linearRampToValueAtTime(0,t+l);s.start(t,Math.random()*3);s.stop(t+l)}
// the shock reaching the viewer
function hit(dp,d,W){
  if(!ac||!A||!S.sound)return;ac.resume();const t=ac.currentTime+.015,a=clamp(.10+Math.sqrt(dp)*1.5,0,1.7),len=clamp(4+W**.22*2.6,4,14),gr=S.cam!=='orbit';
  const play=(b,v,f0,f1,fall,o={})=>{const s=ac.createBufferSource();s.buffer=b;s.playbackRate.value=o.r||1;const f=A.bq(o.type||'lowpass',f0,o.q||.5);f.frequency.setValueAtTime(Math.max(f0,30),t+(o.at||0));f.frequency.exponentialRampToValueAtTime(Math.max(f1,30),t+(o.at||0)+fall);const g=A.g(0),q=t+(o.at||0);g.gain.setValueAtTime(0,q);(o.env||[[.002,1],[fall,0]]).forEach(([x,y])=>g.gain.linearRampToValueAtTime(y*v,q+x));A.chain(s,f,g,o.to||A.drive);if(o.wet)g.connect(A.verb);s.start(q,o.off??Math.random()*.6);s.stop(q+fall+.1)};
  const near_=1/(1+d/1500),rise=clamp(d/5e5,.0015,.06);
  // leading edge, body, and the long roll
  play(A.white,a*2.2,clamp(15000*near_,300,15000),220,.55,{env:[[rise,1],[rise+.03,.35],[.2,.12],[.55,0]],wet:1});
  play(A.brown,a*4.6,clamp(3000*near_+160,160,3000),60,len*.5,{env:[[rise,1],[.30,.75],[.95,.42],[2.2,.10],[len*.5,0]]});
  play(A.brown,a*2.6,150,38,len,{r:.5,env:[[rise,1],[.7,.8],[1.8,.20],[3.4,.055],[len*.7,.022],[len,0]]});
  [.42,.9,1.7,2.9,4.6].forEach((x,i)=>play(A.brown,a*.34/(i+1.6),700/(i+1)+90,70,1.6+i*.5,{at:x*(.8+Math.random()*.5),env:[[.03+i*.04,1],[1.6+i*.5,0]]}));
  const o=ac.createOscillator(),g=A.g(0);o.type='sine';o.frequency.setValueAtTime(74,t);o.frequency.exponentialRampToValueAtTime(15,t+2.4);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a*1.5,t+rise+.008);g.gain.exponentialRampToValueAtTime(.001,t+3.4);A.chain(o,g,A.drive);o.start(t);o.stop(t+3.5);
  if(!gr)return;
  if(S.env===1&&dp>.012){const v=clamp(dp*6,.12,1.3);play(A.glass,v*.9,900,900,4.9,{type:'highpass',off:0,at:.04,to:A.bus,wet:1,env:[[.01,1],[4.9,.9]]});play(A.glass,v*.45,1500,1500,4.9,{type:'highpass',off:0,at:.5,r:.8,to:A.bus,env:[[.01,1],[4.9,.9]]})}
  if(S.env===1&&dp>.10){play(A.rubble,clamp(dp*5,.3,1.6)*.75,5000,1200,7.5,{off:0,at:.35,to:A.bus,wet:1,env:[[.05,1],[1.8,.7],[7.5,.35]]});play(A.rubble,clamp(dp*3,.2,1.2)*.40,2200,500,7.5,{off:0,at:1.6,r:.6,to:A.bus,wet:1,env:[[.3,1],[7.5,.4]]})}
  if(S.env===4&&dp>.04){const v=clamp(dp*7,.2,1.7);play(A.timber,v*1.0,9000,3500,5.8,{off:0,at:.03,to:A.bus,wet:1,env:[[.01,1],[2,.7],[5.8,.5]]});play(A.timber,v*.55,2600,800,5.8,{off:0,at:.7,r:.55,to:A.bus,wet:1,env:[[.05,1],[5.8,.5]]})}
  if(S.env!==1&&S.env!==2&&dp>.06)play(A.rubble,clamp(dp*4,.2,1),3200,900,7.5,{off:0,at:.2,to:A.bus,env:[[.05,1],[7.5,.7]]});
  // car alarms where it was survivable
  if(S.env===1&&dp>.012&&dp<.16)for(let k=0;k<3;k++){const q=t+1.2+k*.5+Math.random(),o=ac.createOscillator(),g=A.g(0),p=ac.createStereoPanner(),f=A.bq('lowpass',1500+k*500),b=560+k*170,m=k%2;o.type='square';p.pan.value=[-.7,.6,.1][k];for(let i=0;i<44;i++){const x=q+i*.42;o.frequency.setValueAtTime(b,x);if(m)o.frequency.linearRampToValueAtTime(b*1.6,x+.2);else o.frequency.setValueAtTime(b*1.28,x+.21)}g.gain.setValueAtTime(0,q);g.gain.linearRampToValueAtTime(.020/(k+1),q+.1);g.gain.setValueAtTime(.020/(k+1),q+15);g.gain.linearRampToValueAtTime(0,q+18);A.chain(o,f,g,p,A.bus);g.connect(A.verb);o.start(q);o.stop(q+18.2)}
}
for(const k of ['pointerdown','keydown'])addEventListener(k,audioInit); // browsers only allow sound after a click or key
