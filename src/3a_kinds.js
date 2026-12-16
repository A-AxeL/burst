/* ---------- the kinds of explosion ----------
   What each one does, not how any of it is made: energy, size and heat of the fireball, smoke, blast. From public figures:
   Glasstone and Dolan 1977 (nuclear), published TNT equivalences and fireball fits (chemical), Collins, Melosh and Marcus 2005 (impacts).
   W is always the energy in kilotons of TNT. blast: yield of the nuclear burst with the same air blast, per W. th: share given off as heat.
   Rf: fireball radius in metres. glow: seconds it stays hot. smoke: colour, and how much of it. lift: burns above the ground and digs no hole */
const CLEAN={fi:0,fu:0,ja:0,fk:0,sk:0,k:0,hl:1,n:0,flash:0,clean:1};
Object.assign(S,{kind:'fis',heW:10,heT:'tnt',heC:'bare',faW:10,faS:'norm',gaW:50,gaT:'propane',stW:500,stT:'nitrate',anM:1,asD:20,asM:'stone',asV:19,asA:45,roW:9,roV:9,des:'plain'});
// e: energy against TNT by weight
const HE={tnt:{n:'TNT',e:1,smoke:[.055,.050,.046,.85],soot:.95,s:'The yardstick. Short of air as it burns, so it leaves black smoke.'},
 high:{n:'High power',e:1.5,smoke:[.21,.20,.19,.75],soot:.7,s:'Half as strong again as TNT, with thinner, greyer smoke.'},
 blast:{n:'Blasting agent',e:.9,smoke:[.40,.30,.21,.65],soot:.7,s:'What quarries and mines use. Slower and cheaper, with tan smoke.'},
 black:{n:'Black powder',e:.5,smoke:[.80,.80,.78,.95],soot:1.25,T0:2.4,s:'Burns more than it detonates. A slow push, and dense white smoke.'},
 alu:{n:'With aluminium',e:1.25,smoke:[.62,.62,.62,.85],soot:.8,T0:3.7,th:.17,s:'Burning metal makes the flash whiter, hotter and longer.'}};
const CASE={bare:[.10,'Nothing round it. Blast only.'],steel:[.75,'Breaks into glowing fragments that fly several times further than the fireball.']};
const SPREAD={tight:{k:.72,b:2.1,n:'Less time to spread: a harder blast from a smaller ball of fire.'},norm:{k:1,b:1.7,n:'The fuel hangs as a low, wide mist and then all of it goes at once.'},wide:{k:1.45,b:1.1,n:'Spread thin: a vast sheet of flame and a softer push.'}};
// e: heat of burning against TNT
const GAS={propane:{n:'Propane',e:11,soot:.34,smoke:[.045,.042,.040,.9],T0:2.35,s:'The tank bursts, the liquid flashes to gas and a ball of flame rolls up into the sky.'},
 lng:{n:'Natural gas',e:12,soot:.16,smoke:[.24,.23,.22,.8],T0:2.5,s:'Burns brighter and cleaner than propane.'},
 petrol:{n:'Petrol',e:10.5,soot:.85,smoke:[.028,.026,.025,.95],T0:2.2,s:'Deep orange, and rolling black smoke.'},
 hydrogen:{n:'Hydrogen',e:28.7,soot:.05,smoke:[.90,.90,.92,.95],T0:1.95,th:.10,s:'A pale flame with no soot. What is left is steam.'}};
const STORE={nitrate:{n:'Ammonium nitrate',e:.2,smoke:[.46,.20,.115,.80],soot:.85,sp:.15,s:'Fertiliser in bulk. Red-brown smoke over a white dome of mist when the air is damp.'},
 ammo:{n:'Munitions',e:.45,smoke:[.15,.135,.12,.8],soot:.8,sp:.9,cook:1,s:'One big blast and then the rest, stack after stack, for ten seconds.'},
 works:{n:'Fireworks',e:.12,smoke:[.62,.61,.63,.85],soot:.7,sp:1,kind:1,s:'Not much of a blast. Everything else is stars.'},
 dust:{n:'Grain silo',e:.06,smoke:[.52,.42,.28,.8],soot:.6,sp:.25,T0:2.1,s:'Dust in the air burns all at once. Weak, but it fills the sky with yellow smoke.'}};
const ROCK={ice:{n:'Ice',r:1000,c:[.78,.80,.83,.45]},stone:{n:'Stone',r:3300,c:[.36,.32,.28,.5]},iron:{n:'Iron',r:7800,c:[.22,.17,.14,.5]}};
const T2KT=1e-3,sph=x=>Math.PI/6*x**3;
// a body D metres wide, r kg/m3, v m/s, at an angle a to the ground. Where it breaks up, or that it reaches the ground (Collins and others 2005)
function entry(D,r,v,a){const s=Math.sin(a),H=8000,r0=1.22,Cd=2,Y=10**(2.107+.0624*Math.sqrt(r)),E=.5*r*sph(D)*v*v/KT;let z=0;
  const I=4.07*Cd*H*Y/(r*D*v*v*s);
  if(I<1){const zs=-H*(Math.log(Y/(r0*v*v))+1.308-.314*I-1.303*Math.sqrt(1-I));
    if(zs>0){const l=D*s*Math.sqrt(r/(Cd*r0*Math.exp(-zs/H))),fp=7;z=Math.max(zs-2*H*Math.log(1+l/(2*H)*Math.sqrt(fp*fp-1)),0)}}
  const vg=v*Math.exp(-3*r0*Cd*H/(4*r*D*s)); // speed left at the ground, if it gets there whole
  return{E,h:z,vg,hole:1.25*1.161*Math.cbrt(r/2500)*D**.78*vg**.44*9.8**-.22*Math.cbrt(s)/2}}
const fall=(v,a,size,lum,smoke)=>({v,a,size,lum,smoke,t:3.4});
const KIND={
 fis:{n:'Fission',nuke:1,s:'Splitting heavy atoms. The first bombs, and the trigger of every bigger one.',fx:()=>({})},
 hyd:{n:'Hydrogen',nuke:1,s:'A small fission bomb sets light to fusion fuel. No upper limit anyone has found.',fx:()=>({})},
 anti:{n:'Antimatter',s:'Matter and antimatter turn wholly into energy. Less than a millionth of a gram has ever been made.',
  W:()=>S.anM*2e-3*8.98755e16/KT,fx:()=>({T0:6.4,mk:{...CLEAN,flash:5}})},
 he:{n:'Conventional',s:'Chemical explosives: far less energy, a much bigger share of it in the blast, and no radiation.',
  W:()=>S.heW*T2KT*HE[S.heT].e,fx:()=>{const h=HE[S.heT];return{chem:1,blast:2,th:h.th??.06,Rf:W=>1.93*(W*1e6)**.32,T0:h.T0??2.8,soot:h.soot,smoke:h.smoke,grow:W=>.004*(W*1e6)**(1/3)*(S.heT==='black'?3:1),pulse:W=>.006*(W*1e6)**(1/3),glow:W=>.5*(W*1e6)**.25*(S.heT==='alu'?1.7:1),dig:1.65,sparks:CASE[S.heC][0],mk:CLEAN}}},
 fae:{n:'Fuel-air',s:'Fuel thrown out as a mist and then lit. It takes its oxygen from the air, so each tonne does the work of several.',
  W:()=>S.faW*T2KT*4,fx:()=>{const k=SPREAD[S.faS];return{chem:1,blast:k.b,th:.22,Rf:W=>2.9*(W*1e6)**.32*k.k,T0:2.75,soot:.26,smoke:[.17,.15,.135,.8],grow:W=>.010*(W*1e6)**(1/3)*k.k,pulse:W=>.02*(W*1e6)**(1/3),glow:W=>.8*(W*1e6)**.25,dig:.2,flat:1.5+.35*k.k,sparks:.04,mk:CLEAN}}},
 gas:{n:'Gas tank',ground:1,s:'A pressure tank in a fire. Almost all of its energy goes into heat and light, hardly any into blast.',
  W:()=>S.gaW*T2KT*GAS[S.gaT].e,fx:()=>{const g=GAS[S.gaT],m=S.gaW*1000;return{chem:1,slow:1,lift:1,blast:.07,th:g.th??.28,Rf:()=>2.9*Math.cbrt(m),T0:g.T0,soot:g.soot,smoke:g.smoke,grow:()=>.10*Math.cbrt(m),pulse:()=>.11*Math.cbrt(m),glow:()=>.40*Math.cbrt(m),sparks:.05,mk:CLEAN}}},
 sto:{n:'Stockpile',ground:1,s:'A whole warehouse at once. The worst accidents have been these.',
  W:()=>S.stW*T2KT*STORE[S.stT].e,fx:()=>{const g=STORE[S.stT];return{chem:1,blast:2,th:.07,Rf:W=>1.93*(W*1e6)**.32*(S.stT==='works'||S.stT==='dust'?1.5:1),T0:g.T0??2.7,soot:g.soot,smoke:g.smoke,grow:W=>.005*(W*1e6)**(1/3)*(S.stT==='dust'?5:1),pulse:W=>.008*(W*1e6)**(1/3),glow:W=>.6*(W*1e6)**.25,dig:S.stT==='dust'?.2:1.6,sparks:g.sp,sparkKind:g.kind||0,cook:g.cook,mk:CLEAN}}},
 ast:{n:'Asteroid',auto:1,s:'No bomb at all. A rock at cosmic speed carries as much energy as fifty times its weight in TNT.',
  fx:()=>{const r=ROCK[S.asM],a=S.asA*Math.PI/180,e=S.en=entry(S.asD,r.r,S.asV*1000,a),air=e.h>0;S.W=Math.min(Math.max(e.E,1e-5),1e6);S.h=air?e.h:2;return{...(air?{chem:1,slow:1,Rf:(W,h)=>.5*fireballR(W,h),grow:W=>1.4*(W/1000)**.4,pulse:W=>.0417*W**.44,glow:W=>9*W**.22}:{}),blast:1,th:air?.14:.05,T0:air?4.3:5.0,smoke:r.c,soot:air?.30:.7,hole:()=>e.hole,sparks:air?.35:.8,mk:CLEAN,fall:fall(S.asV*1000,a,S.asD,80,1)}}},
 rod:{n:'Orbital rod',auto:1,s:'A metal rod dropped from orbit. No explosive in it: the speed does everything.',
  fx:()=>{S.W=.5*S.roW*1000*(S.roV*1000)**2/KT;S.h=-.8;return{chem:1,blast:1.3,th:.03,T0:3,smoke:[.40,.33,.25,.4],soot:.6,sparks:.8,mk:CLEAN,fall:fall(S.roV*1000,1.45,Math.cbrt(S.roW)*.55,30,.35)}}}};
// settings to energy, height and behaviour. Nuclear kinds own S.W themselves
function derive(){const k=KIND[S.kind];if(k.W)S.W=Math.max(k.W(),1e-5);if(k.ground)S.h=2;S.fx=k.fx()}
const isNuke=()=>!!KIND[S.kind].nuke;
// the size of the thing, for framing the view
const ballNow=()=>{derive();return S.fx.Rf?S.fx.Rf(S.W,S.h):fireballR(S.W,S.h)};
// orbit distances scale with the fireball, so a bomb a thousand times bigger still fits the screen
function refit(f){const a=ballNow();f();const b=ballNow();if(S.cam==='orbit'&&!S.dets.length)S.dist=clamp(S.dist*b/a,.03,400)}
const DESIGN={plain:{fu:0,jk:'lead'},boost:{fu:.12,jk:'lead'},full:{fu:.5,jk:'uranium'},clean:{fu:.97,jk:'lead'},neutron:{fu:.6,jk:'open'},salted:{fu:.6,jk:'cobalt'}};
const DSAY={plain:'Fission and nothing else. Half a megaton is about as far as it goes.',boost:'A pinch of fusion fuel helps more of the core split before it flies apart.',full:'Three steps: fission, fusion, then the jacket splits too. Most of the fallout comes from that last step.',clean:'Nearly all fusion, with a jacket that adds nothing. The Tsar Bomba was built this way.',neutron:'Small, and it lets its neutrons out. Less blast, a much deadlier flash.',salted:'A jacket chosen to become radioactive. Nobody is known to have built one.'};
function setKind(v){refit(()=>{S.kind=v;S.m=null;S.fleet=false;if(v==='fis'){S.W=20;S.h=HOB.air()}if(v==='hyd'){S.W=1000;S.h=HOB.air()}
    if(isNuke())setDesign(v==='fis'?'plain':'full');else{S.fu=0;S.jk='lead'}
    if(v==='anti'||v==='he'||v==='fae'){derive();S.h=v==='he'?2:HOB.air()}});
  if(S.cam==='orbit'){S.dist=clamp(ballNow()*13/1000+(S.h>0?S.h*.0012:0),.03,400)}}
function setDesign(d){const w=S.W;if(S.des==='neutron'&&S.W<20)S.W=S.kind==='hyd'?1000:20;S.des=d;Object.assign(S,DESIGN[d]);if(d==='neutron')S.W=1;if(S.W!==w&&S.h>0)S.h=HOB.air()}
/* ---------- things falling from space ---------- */
const incDir=q=>{const c=Math.cos(q.a);return[-c*.8,-Math.sin(q.a),-c*.6]};
function incHead(q){const d=incDir(q),s=Math.max(q.t-S.t,0)*q.v,p=[q.x-d[0]*s,q.h-d[1]*s,q.z-d[2]*s];return{p,I:p[1]>1e5?0:6e6*q.size*q.size*(q.v/19000)**3*(q.lum/80)*sstep(1e5,q.h+4000,p[1])}}
/* ---------- which model stands there ---------- */
const kindModel=()=>({fis:undefined,hyd:undefined,anti:22,he:S.h<-.5?undefined:S.h>12?15:S.heW>=20?14:16,fae:15,gas:S.gaW>=200?17:18,sto:19,ast:20,rod:21})[S.kind];
const modelS=k=>({14:Math.cbrt(S.heW*.36),15:Math.cbrt(clamp((S.kind==='fae'?S.faW:S.heW)/10,.01,30)),16:Math.cbrt(clamp(S.heW,.02,30)),17:Math.cbrt(S.gaW/2.1),18:Math.cbrt(S.gaW/50),19:clamp(Math.cbrt(S.stW/600),.45,2.6),20:S.asD/2,21:Math.cbrt(S.roW/9)})[k]??1;
PRE.push(
 {n:'Halifax',yr:1917,kind:'he',W:2.9,h:2,env:1,tod:9.1,rh:.75,wind:4,cam:'orbit',d:2.2,cloud:'heaps',p:{heT:'tnt',heW:2900,heC:'steel'},s:'Nova Scotia, 6 December. A French ship full of explosives burned in the harbour and went up with the force of 2.9 kt, the largest explosion people had made until then. The city here is a generic one.'},
 {n:'Sailor Hat',yr:1965,kind:'he',W:.45,h:2,env:2,tod:10,rh:.75,wind:6,cam:'orbit',d:1.5,cloud:'heaps',p:{heT:'tnt',heW:454,heC:'bare'},s:'Kahoolawe, Hawaii. 500 short tons of TNT blocks stacked in a dome beside the sea, to try out warships without an atomic bomb. It went off on the shore. Here it stands at sea.'},
 {n:'Minor Scale',yr:1985,kind:'he',W:4,h:2,env:0,tod:12.3,rh:.2,wind:4,cam:'orbit',d:2.8,p:{heT:'blast',heW:4304,heC:'bare'},s:'New Mexico, 27 June. 4,744 short tons of blasting agent, equal to about 4 kt of TNT: the largest planned conventional explosion. It stood in for an 8 kt nuclear blast.'},
 {n:'Beirut',yr:2020,kind:'sto',W:.55,h:2,env:1,tod:18.1,rh:.75,wind:3,cam:'orbit',d:1.5,p:{stT:'nitrate',stW:2750},s:'4 August. 2,750 tonnes of ammonium nitrate, kept in a port warehouse for six years. Studies put it at 0.5 to 1.1 kt. More than 200 people died. The city here is a generic one.'},
 {n:'Meteor Crater',yr:-50000,when:'50,000 years ago',kind:'ast',env:0,tod:15.5,rh:.35,wind:5,cam:'orbit',d:15,cloud:'heaps',p:{asM:'iron',asD:50,asV:13,asA:60},s:'Arizona. A lump of iron about 50 m across, at 12 to 20 km/s. It left a hole 1.2 km wide that is still there.'},
 {n:'Tunguska',yr:1908,kind:'ast',env:4,tod:7.25,rh:.6,wind:4,cam:'orbit',d:22,p:{asM:'stone',asD:55,asV:15,asA:40},s:'Siberia, 30 June. Something 50 to 60 m wide burst in the air and flattened the forest below. There is no crater.'},
 {n:'Chelyabinsk',yr:2013,kind:'ast',env:3,tod:8.6,rh:.45,wind:6,cam:'ground',d:40,p:{asM:'stone',asD:19,asV:19.2,asA:18},s:'Russia, 15 February. A rock 19 m wide came in at 19 km/s and burst about 30 km up. The shock took over a minute to reach the ground, and broken windows hurt about 1,500 people.'},
 {n:'Gas tanker on fire',kind:'gas',env:1,tod:19.2,rh:.45,wind:3,cam:'ground',d:.45,p:{gaT:'propane',gaW:50}},
 {n:'Fireworks factory',kind:'sto',env:4,tod:20.2,rh:.45,wind:3,cam:'orbit',d:.6,p:{stT:'works',stW:200}},
 {n:'Fuel-air bomb',kind:'fae',h:25,env:4,tod:17.6,rh:.5,wind:3,cam:'orbit',d:.8,p:{faW:11,faS:'norm'}},
 {n:'Rod from orbit',kind:'rod',env:0,tod:17.1,rh:.3,wind:4,cam:'orbit',d:.35,p:{roW:9,roV:9}},
 {n:'One gram of antimatter',kind:'anti',h:600,env:0,tod:6.4,rh:.35,wind:4,cam:'orbit',d:4,p:{anM:1}});
