/* ---------- the kinds of explosion ----------
   What each one does, not how any of it is made: energy, size and heat of the fireball, smoke, blast. From public figures:
   Glasstone and Dolan 1977 (nuclear), published TNT equivalences and fireball fits (chemical), Collins, Melosh and Marcus 2005 (impacts).
   Every one starts from a weight: S.kg. Weight times rate (TNT-kilos per kilo) is the energy, and W is that energy in kilotons of TNT. blast: yield of the nuclear burst with the same air blast, per W. th: share given off as heat.
   Rf: fireball radius in metres. glow: seconds it stays hot. smoke: colour, and how much of it. lift: burns above the ground and digs no hole */
const CLEAN={fi:0,fu:0,ja:0,fk:0,sk:0,k:0,hl:1,n:0,flash:0,clean:1};
Object.assign(S,{kind:'fis',kg:4400,eff:0,lvl:'first',heT:'tnt',heC:'bare',faS:'norm',gaT:'propane',stT:'nitrate',asM:'stone',voS:'col',line:0,pair:0,asV:19,asA:45,roV:9,des:'plain'});
// how many times its own weight in TNT a whole bomb is worth, case and all. From bombs that were really built:
// Little Boy (15 kt, 4.4 t), Mark 5 class of the 1950s, Ivy King (500 kt, 3.9 t); Ivy Mike (10.4 Mt, 74 t), Castle Bravo (15 Mt, 10.7 t), B41 (25 Mt, 4.8 t)
const LEVEL={fis:{first:[3400,'Like the first bombs of 1945: huge, heavy and wasteful.'],fifties:[3e4,'Like the bombs of the 1950s.'],best:[128e3,'Like Ivy King, the strongest bomb ever to run on fission alone.']},
 hyd:{first:[14e4,'Like Ivy Mike in 1952, the size of a building.'],fifties:[14e5,'Like Castle Bravo in 1954.'],best:[52e5,'Like the American B41, the most power for its weight of any bomb built. The limit is thought to be about 6 million.']}};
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
 rocket:{n:'Rocket fuel',e:2.4,soot:.30,smoke:[.16,.14,.125,.8],T0:3.5,th:.22,b:.12,s:'Kerosene with its own liquid oxygen. Far hotter and whiter than a fuel fire, with a real blast.'},
 hydrogen:{n:'Hydrogen',e:28.7,soot:.05,smoke:[.90,.90,.92,.95],T0:1.95,th:.10,s:'A pale flame with no soot. What is left is steam.'}};
const STORE={nitrate:{n:'Ammonium nitrate',e:.2,smoke:[.46,.20,.115,.80],soot:.85,sp:.15,s:'Fertiliser in bulk. Red-brown smoke over a white dome of mist when the air is damp.'},
 ammo:{n:'Munitions',e:.45,smoke:[.15,.135,.12,.8],soot:.8,sp:.9,cook:1,s:'One big blast and then the rest, stack after stack, for ten seconds.'},
 works:{n:'Fireworks',e:.12,smoke:[.62,.61,.63,.85],soot:.7,sp:1,kind:1,s:'Not much of a blast. Everything else is stars.'},
 dust:{n:'Grain silo',e:.06,smoke:[.52,.42,.28,.8],soot:.6,sp:.25,T0:2.1,s:'Dust in the air burns all at once. Weak, but it fills the sky with yellow smoke.'}};
const ROCK={ice:{n:'Ice',r:1000,c:[.78,.80,.83,.45]},stone:{n:'Stone',r:3300,c:[.36,.32,.28,.5]},iron:{n:'Iron',r:7800,c:[.22,.17,.14,.5]}};
// li: how much lightning. s: what is known
const VOLC={col:{n:'Ash column',st:1,li:.8,b:.02,smoke:[.24,.225,.21,.88],s:'Straight up. Hot ash drags in air, the air warms and lifts it, and a column climbs for kilometres until it spreads out like an umbrella.'},
 side:{n:'Side blast',st:2,li:.5,b:.28,smoke:[.33,.31,.29,.88],s:'A flank gives way. For a minute ash and gas too heavy to rise race down one side of the mountain. Then the column goes up.'},
 sea:{n:'Under the sea',st:3,li:1.6,b:.05,smoke:[.40,.40,.41,.7],s:'Magma meets the sea and the water flashes to steam. Far more violent than on land, whiter, and full of lightning.'}};
// kg thrown out, how long it lasts, how fast it comes and how wide the opening has to be for that much heat
function vent(){const M=S.kg,T=Math.max(clamp(240*(M/1e9)**.15,60,1200),M/3e10),m=M/T,v=Math.min(60*m**.06,320),up=Math.min(1,(2e9/m)**.75),Q=(S.voS==='sea'?.08:.11)*4.184e6*m*up;return{T,v,r0:Math.sqrt(Q/(3.5e5*.9)/(Math.PI*v)),st:VOLC[S.voS].st+(S.voS==='col'?clamp(1-up,0,1)*.4:0),li:VOLC[S.voS].li}}
const sph=x=>Math.PI/6*x**3;
// a body D metres wide, r kg/m3, v m/s, at an angle a to the ground. Where it breaks up, or that it reaches the ground (Collins and others 2005)
function entry(D,r,v,a){const s=Math.sin(a),H=8000,r0=1.22,Cd=2,Y=10**(2.107+.0624*Math.sqrt(r)),E=.5*r*sph(D)*v*v/KT;let z=0;
  const I=4.07*Cd*H*Y/(r*D*v*v*s);
  if(I<1){const zs=-H*(Math.log(Y/(r0*v*v))+1.308-.314*I-1.303*Math.sqrt(1-I));
    if(zs>0){const l=D*s*Math.sqrt(r/(Cd*r0*Math.exp(-zs/H))),fp=7;z=Math.max(zs-2*H*Math.log(1+l/(2*H)*Math.sqrt(fp*fp-1)),0)}}
  const vg=v*Math.exp(-3*r0*Cd*H/(4*r*D*s)); // speed left at the ground, if it gets there whole
  return{E,h:z,vg,hole:1.25*1.161*Math.cbrt(r/2500)*D**.78*vg**.44*9.8**-.22*Math.cbrt(s)/2}}
const fall=(v,a,size,lum,smoke)=>({v,a,size,lum,smoke,t:Math.max(3.4,20*size/v)});
const ballKg=W=>1.93*(W*1e6)**.32,third=W=>Math.cbrt(W*1e6); // fireball and cube root of a chemical charge of W kilotons
const V2T=v=>.5*v*v/4.184e6; // a kilo at v m/s, in kilos of TNT
const lvl=k=>{const L=LEVEL[k][S.lvl]||LEVEL[k].fifties;return L[0]};
// rate: TNT-kilos per kilo. kg: weight to start with. rng: where the weight slider starts and ends, as powers of ten. It stretches when pushed past its end
const KIND={
 fis:{n:'Fission',nuke:1,kg:4400,rng:[1,6],what:'whole bomb',s:'An atomic bomb. It splits heavy atoms, like the bombs of 1945.',rate:()=>lvl('fis')*(S.fu?1.3:1),fx:()=>({})},
 hyd:{n:'Hydrogen',nuke:1,kg:1000,rng:[1.5,7],what:'whole bomb',s:'An atomic bomb sets off fusion fuel. Far stronger for the same weight.',rate:()=>S.des==='neutron'?5000:lvl('hyd')*(1+S.fu*JACKET[S.jk].u)/1.5,fx:()=>({})},
 anti:{n:'Antimatter',kg:.001,rng:[-6,3],what:'antimatter',s:'Touches normal matter and both turn wholly into energy. Nothing packs more. Only billionths of a gram have ever been made.',rate:()=>2*8.98755e16/4.184e6,fx:()=>({T0:6.4,mk:{...CLEAN,flash:5}})},
 he:{n:'Conventional',kg:10000,rng:[0,8],what:'explosive',s:'Ordinary chemical explosives. No radiation.',rate:()=>HE[S.heT].e,
  fx:()=>{const h=HE[S.heT];return{chem:1,blast:2,th:h.th??.06,Rf:ballKg,T0:h.T0??2.8,soot:h.soot,smoke:h.smoke,grow:W=>.004*third(W)*(S.heT==='black'?3:1),pulse:W=>.006*third(W),glow:W=>.5*(W*1e6)**.25*(S.heT==='alu'?1.7:1),dig:1.65,sparks:CASE[S.heC][0],mk:CLEAN}}},
 fae:{n:'Fuel-air',kg:10000,rng:[1,8],what:'fuel',s:'Fuel sprayed out as a mist, then lit. It burns the oxygen of the air, so it needs to carry none.',rate:()=>4,
  fx:()=>{const k=SPREAD[S.faS];return{chem:1,blast:k.b,th:.22,Rf:W=>1.5*ballKg(W)*k.k,T0:2.75,soot:.26,smoke:[.17,.15,.135,.8],grow:W=>.010*third(W)*k.k,pulse:W=>.02*third(W),glow:W=>.8*(W*1e6)**.25,dig:.2,flat:1.5+.35*k.k,sparks:.04,mk:CLEAN}}},
 gas:{n:'Gas tank',ground:1,kg:50000,rng:[2,8],what:'fuel in the tank',s:'A tank of fuel bursts in a fire. A giant ball of flame, but hardly any blast.',rate:()=>GAS[S.gaT].e,
  fx:()=>{const g=GAS[S.gaT],m=S.kg;return{chem:1,slow:1,lift:1,blast:g.b??.07,th:g.th??.28,Rf:()=>2.9*Math.cbrt(m),T0:g.T0,soot:g.soot,smoke:g.smoke,grow:()=>.10*Math.cbrt(m),pulse:()=>.11*Math.cbrt(m),glow:()=>.40*Math.cbrt(m),sparks:.05,mk:CLEAN}}},
 sto:{n:'Stockpile',ground:1,kg:500000,rng:[3,9],what:'stored goods',s:'A whole warehouse goes up at once. The worst accidents were like this.',rate:()=>STORE[S.stT].e,
  fx:()=>{const g=STORE[S.stT];return{chem:1,blast:2,th:.07,Rf:W=>ballKg(W)*(S.stT==='works'||S.stT==='dust'?1.5:1),T0:g.T0??2.7,soot:g.soot,smoke:g.smoke,grow:W=>.005*third(W)*(S.stT==='dust'?5:1),pulse:W=>.008*third(W),glow:W=>.6*(W*1e6)**.25,dig:S.stT==='dust'?.2:1.6,sparks:g.sp,sparkKind:g.kind||0,cook:g.cook,mk:CLEAN}}},
 ast:{n:'Asteroid',auto:1,kg:1.4e7,rng:[4,16],what:'rock',s:'No explosive at all. A rock from space hits so fast that its speed does everything.',rate:()=>V2T(S.asV*1000),
  fx:()=>{const r=ROCK[S.asM],a=S.asA*Math.PI/180,D=rockD(),e=S.en=entry(D,r.r,S.asV*1000,a),air=e.h>0;S.h=air?e.h:2;return{...(air?{chem:1,slow:1,Rf:(W,h)=>.5*fireballR(W,h),grow:W=>1.4*(W/1000)**.4,pulse:W=>.0417*W**.44,glow:W=>9*W**.22}:{}),blast:1,th:air?.14:.05,T0:air?4.3:S.W>2e6?3.1:5.0,smoke:r.c,soot:air?.30:.7,hole:()=>e.hole,sparks:air?.35:.8,mk:CLEAN,fall:fall(S.asV*1000,a,D,80,1)}}},
 vol:{n:'Volcano',ground:1,kg:1e11,rng:[7,15],what:'ash and gas',s:'Not one bang but minutes of it: a hole in the ground that keeps blowing out hot ash.',rate:()=>.2,
  fx:()=>{const g=VOLC[S.voS];return{chem:1,slow:1,free:1,vol:vent(),blast:g.b,th:0,T0:1.3,soot:1.2,smoke:g.smoke,hole:()=>0,pulse:()=>.1,grow:()=>60,glow:()=>25,mk:CLEAN}}},
 rod:{n:'Orbital rod',auto:1,kg:9000,rng:[2,8],what:'metal rod',s:'A heavy metal rod dropped from orbit. No explosive in it, only speed.',rate:()=>V2T(S.roV*1000),
  fx:()=>{S.h=S.W>300?2:-.8;return{chem:1,blast:1.3,th:.03,T0:3,smoke:[.40,.33,.25,.4],soot:.6,sparks:.8,mk:CLEAN,fall:fall(S.roV*1000,1.45,Math.cbrt(S.kg/1000)*.55,30,.35)}}}};
// how wide a rock of the chosen weight is
const rockD=()=>Math.cbrt(6*S.kg/(Math.PI*ROCK[S.asM].r)),rockKg=(D,m)=>ROCK[m].r*sph(D);
// S.hm: the burst height keeps step with the size of the bomb (sub, air, psi). Empty once someone sets a height of their own
// weight to energy, height and behaviour. A scene of a real bomb keeps what that bomb really gave for its weight (S.eff)
const rateNow=()=>S.eff||KIND[S.kind].rate();
function derive(){const k=KIND[S.kind];S.W=Math.max(S.kg*rateNow()/1e6,1e-12);if(k.ground)S.h=2;S.fx=k.fx();if(S.hm&&!k.auto&&!k.ground)S.h=HOB[S.hm]()}
const isNuke=()=>!!KIND[S.kind].nuke;
// the size of the thing, for framing the view
const ballNow=()=>{derive();return S.fx.Rf?vast(S.fx.Rf(S.W,S.h)):fireballR(S.W,S.h)};
// orbit distances scale with the fireball, so a bomb a thousand times bigger still fits the screen
let free=0; // the distance it would be without limits, so that going tiny and back ends where it began
function refit(f){const a=ballNow();f();const b=ballNow();if(S.cam==='orbit'&&!S.dets.length){if(clamp(free,.01,1e6)!==S.dist)free=S.dist;free*=b/a;S.dist=clamp(free,.01,1e6)}}
const DESIGN={plain:{fu:0,jk:'lead'},boost:{fu:.12,jk:'lead'},full:{fu:.5,jk:'uranium'},clean:{fu:.97,jk:'lead'},neutron:{fu:.6,jk:'open'},salted:{fu:.6,jk:'cobalt'}};
const DSAY={plain:'Fission and nothing else. Half a megaton is about as far as it goes.',boost:'A pinch of fusion fuel helps more of the core split before it flies apart.',full:'Three steps: fission, fusion, then the jacket splits too. Most of the fallout comes from that last step.',clean:'Nearly all fusion, with a jacket that adds nothing. The Tsar Bomba was built this way.',neutron:'Small, and it lets its neutrons out. Less blast, a much deadlier flash.',salted:'A jacket chosen to become radioactive. Nobody is known to have built one.'};
const KGS={}; // each kind remembers the weight it was left at
function setKind(v){S.line=S.pair=0;KGS[S.kind]=S.kg;S.kind=v;S.m=null;S.eff=0;S.fleet=false;S.kg=KGS[v]??KIND[v].kg;kgU=bestU(S.kg);S.lvl=v==='hyd'?'fifties':'first';S.fu=0;S.jk='lead';
  if(isNuke())Object.assign(S,DESIGN[S.des=v==='fis'?'plain':'full']);S.hm=v==='he'?'surf':'air';derive();
  if(S.cam==='orbit')S.dist=clamp(ballNow()*13/1000+(S.h>0?S.h*.0012:0),.01,1e6)}
function setDesign(d){S.eff=0;S.des=d;Object.assign(S,DESIGN[d])}
/* ---------- things falling from space ---------- */
const incDir=q=>{const c=Math.cos(q.a);return[-c*.8,-Math.sin(q.a),-c*.6]};
function incHead(q){const d=incDir(q),s=Math.max(q.t-S.t,0)*q.v,p=[q.x-d[0]*s,q.h-d[1]*s,q.z-d[2]*s];return{p,I:p[1]>1e5+q.size?0:6e6*q.size*q.size/(1+(q.size/600)**2)*(q.v/19000)**3*(q.lum/80)*sstep(1e5+q.size,q.h+4000+q.size*.5,p[1])}}
/* ---------- which model stands there ---------- */
const kindModel=()=>({vol:16,fis:undefined,hyd:undefined,anti:22,he:S.h<-.5?undefined:S.h>12?15:S.kg>=2e4?14:16,fae:15,gas:S.kg>=2e5?17:18,sto:19,ast:20,rod:21})[S.kind];
const modelS=k=>{const t=S.kg/1000;return({14:Math.cbrt(t*.36),15:Math.cbrt(Math.max(t/10,.01)),16:Math.cbrt(Math.max(t,.02)),17:Math.cbrt(t/2.1),18:Math.cbrt(t/50),19:Math.max(Math.cbrt(t/600),.45),20:rockD()/2,21:Math.cbrt(t/9)})[k]??1};
PRE.push(
 {n:'Hunga Tonga',yr:2022,kind:'vol',env:2,tod:17.2,rh:.8,wind:6,cam:'orbit',d:95,pt:.12,cloud:'heaps',kg:3e12,p:{voS:'sea'},s:'15 January. A volcano under the sea threw up the tallest cloud ever measured from an eruption, 58 km, and the most lightning: 2,600 flashes a minute. Here its climax is squeezed into a quarter of an hour.'},
 {n:'Mount St. Helens',yr:1980,kind:'vol',env:4,tod:8.5,rh:.5,wind:8,wdir:0,cam:'orbit',d:26,pt:.12,yaw:2.69,kg:1.2e11,p:{voS:'side'},s:'Washington, 18 May. The north flank slid away and the mountain burst sideways. In all it gave off about 24 megatons, 7 of them as blast, and the ash passed 24 km in under 15 minutes.'},
 {n:'Starfish Prime',yr:1962,kind:'hyd',W:1400,h:4e5,env:2,tod:22.6,rh:.7,wind:5,cam:'iss',d:300,fu:.5,jk:'uranium',m:12,kg:750,s:'Above Johnston Island, 9 July. 1.4 Mt set off 400 km up, where the space station flies now. No cloud and no bang: an artificial aurora, seen as far away as New Zealand. The view is from the space station, which was not there yet.'},
 {n:'N1 moon rocket',yr:1969,kind:'gas',env:0,tod:23.3,rh:.35,wind:4,cam:'orbit',d:3.2,kg:2.3e6,p:{gaT:'rocket'},s:'Baikonur, 3 July. The Soviet moon rocket fell back on its pad with some 2,300 tonnes of fuel aboard. Estimates of the blast run from 250 tonnes of TNT to several kilotons. Most of the fuel never burned, here all of it does.'},
 {n:'Tianjin',yr:2015,kind:'sto',W:.336,env:1,tod:23.5,rh:.7,wind:3,cam:'orbit',d:1.3,kg:8e5,p:{stT:'nitrate',pair:31},s:'12 August. A fire in a port warehouse, a first explosion, and half a minute later one far larger, from about 800 tonnes of ammonium nitrate. 173 people died. The city here is a generic one.'},
 {n:'A string of comets',kind:'ast',num:6,spread:26e4,env:2,tod:15,rh:.6,wind:6,cam:'orbit',d:2600,pt:.35,kg:rockKg(700,'ice'),p:{asM:'ice',asV:30,asA:55,line:5},s:'A comet torn into a chain, as Shoemaker-Levy 9 was before it hit Jupiter in 1994. Six pieces, each 700 m wide, one after the other.'},
 {n:'Pinatubo',yr:1991,kind:'vol',env:4,tod:13.7,rh:.8,wind:9,wdir:60,cam:'orbit',d:55,pt:.12,kg:5e11,p:{voS:'col'},s:'Philippines, 15 June. The second largest eruption of the century. Its column reached about 35 km and spread out hundreds of kilometres wide. The real climax lasted hours, this one lasts minutes.'},
 {n:'A supervolcano',when:'640,000 years ago',yr:-64e4,kind:'vol',env:4,tod:15,rh:.45,wind:8,cam:'orbit',d:260,pt:.16,kg:1e14,p:{voS:'col'},s:'Yellowstone. About 1,000 cubic kilometres of rock came out, about a thousand times as much as Mount St. Helens. This is one hour of it. A column this wide cannot hold itself up, so most of it falls back and rushes outward as glowing ash.'},
 {n:'Halifax',yr:1917,kind:'he',W:2.9,h:2,env:1,tod:9.1,rh:.75,wind:4,cam:'orbit',d:2.2,cloud:'heaps',kg:29e5,p:{heT:'tnt',heC:'steel'},s:'Nova Scotia, 6 December. A French ship full of explosives burned in the harbour and went up with the force of 2.9 kt, the largest explosion people had made until then. The city here is a generic one.'},
 {n:'Sailor Hat',yr:1965,kind:'he',W:.45,h:2,env:2,tod:10,rh:.75,wind:6,cam:'orbit',d:1.5,cloud:'heaps',kg:454e3,p:{heT:'tnt',heC:'bare'},s:'Kahoolawe, Hawaii. 500 short tons of TNT blocks stacked in a dome beside the sea, to try out warships without an atomic bomb. It went off on the shore. Here it stands at sea.'},
 {n:'Minor Scale',yr:1985,kind:'he',W:3.87,h:2,env:0,tod:12.3,rh:.2,wind:4,cam:'orbit',d:2.8,kg:4304e3,p:{heT:'blast',heC:'bare'},s:'New Mexico, 27 June. 4,744 short tons of blasting agent, equal to about 4 kt of TNT: the largest planned conventional explosion. It stood in for an 8 kt nuclear blast.'},
 {n:'Beirut',yr:2020,kind:'sto',W:.55,h:2,env:1,tod:18.1,rh:.75,wind:3,cam:'orbit',d:1.5,kg:275e4,p:{stT:'nitrate'},s:'4 August. 2,750 tonnes of ammonium nitrate, kept in a port warehouse for six years. Studies put it at 0.5 to 1.1 kt. More than 200 people died. The city here is a generic one.'},
 {n:'Meteor Crater',yr:-50000,when:'50,000 years ago',kind:'ast',env:0,tod:15.5,rh:.35,wind:5,cam:'orbit',d:15,cloud:'heaps',kg:rockKg(50,'iron'),p:{asM:'iron',asV:13,asA:60},s:'Arizona. A lump of iron about 50 m across, at 12 to 20 km/s. It left a hole 1.2 km wide that is still there.'},
 {n:'Tunguska',yr:1908,kind:'ast',env:4,tod:7.25,rh:.6,wind:4,cam:'orbit',d:22,kg:rockKg(55,'stone'),p:{asM:'stone',asV:15,asA:40},s:'Siberia, 30 June. Something 50 to 60 m wide burst in the air and flattened the forest below. There is no crater.'},
 {n:'Chelyabinsk',yr:2013,kind:'ast',env:3,tod:8.6,rh:.45,wind:6,cam:'ground',d:40,kg:rockKg(19,'stone'),p:{asM:'stone',asV:19.2,asA:18},s:'Russia, 15 February. A rock 19 m wide came in at 19 km/s and burst about 30 km up. The shock took over a minute to reach the ground, and broken windows hurt about 1,500 people.'},
 {n:'Living room',W:100,h:900,env:1,tod:17.1,rh:.45,wind:3,cam:'ground',d:4.2,fu:.5,jk:'uranium',p:{shel:'house',siren:true},s:'A house on the edge of town, 4 km from 100 kt. The windows come in, the walls just hold. Move closer than 3 km and they do not.'},
 {n:'Stuck in traffic',W:100,h:900,env:1,tod:8.4,rh:.45,wind:3,cam:'ground',d:3.6,fu:.5,jk:'uranium',p:{shel:'car'},s:'In the driving seat, 3.6 km away.'},
 {n:'High-rise office',W:340,h:1500,env:1,tod:10.5,rh:.4,wind:4,cam:'ground',d:6,fu:.5,jk:'uranium',p:{shel:'office'},s:'Glass from floor to ceiling, many floors up. The worst place to stand and watch.'},
 {n:'Down in the basement',W:150,h:1000,env:1,tod:21.5,rh:.5,wind:3,cam:'ground',d:3.2,fu:.5,jk:'uranium',p:{shel:'base',siren:true},s:'One small window, a bare bulb and shelves of jars. The house above takes the blow.'},
 {n:'Annie house',yr:1953,W:16,h:91,env:0,tod:6.4,rh:.3,wind:2,cam:'ground',d:1.07,p:{shel:'house',h2:1,hv:'out',film:1},s:'Nevada, 17 March 1953. 16 kt on a 91 m tower, and a two-storey wooden house 1,070 m away, filmed from outside. The heat pulse makes the paint smoke, then the shock takes the house apart. The real shot was at 5:20 in the dark; here the sun is just up. Walk round it, or go in.'},
 {n:'Observation bunker',W:23,h:150,env:0,tod:5.6,rh:.3,wind:4,cam:'ground',d:1.6,p:{shel:'bunk'},s:'Desert test site, 1950s. Behind 90 cm of concrete and two blocks of armoured glass, 1.6 km from 23 kt.'},
 {n:'Gas tanker on fire',kind:'gas',env:1,tod:19.2,rh:.45,wind:3,cam:'ground',d:.45,kg:5e4,p:{gaT:'propane'}},
 {n:'Fireworks factory',kind:'sto',env:4,tod:20.2,rh:.45,wind:3,cam:'orbit',d:.6,kg:2e5,p:{stT:'works'}},
 {n:'Fuel-air bomb',kind:'fae',h:25,env:4,tod:17.6,rh:.5,wind:3,cam:'orbit',d:.8,kg:11e3,p:{faS:'norm'}},
 {n:'Rod from orbit',kind:'rod',env:0,tod:17.1,rh:.3,wind:4,cam:'orbit',d:.35,kg:9000,p:{roV:9}},
 {n:'One gram of antimatter',kind:'anti',h:600,env:0,tod:6.4,rh:.35,wind:4,cam:'orbit',d:4,kg:.001,p:{}},
 {n:'The end of the dinosaurs',yr:-66e6,when:'66 million years ago',kind:'ast',env:0,tod:13,rh:.5,wind:6,cam:'orbit',d:3400,pt:.16,kg:rockKg(1e4,'stone'),p:{asM:'stone',asV:20,asA:60},s:'Chicxulub, Mexico. A rock about 10 km wide, as tall as Everest is high. It dug a crater some 180 km across and ended the age of the dinosaurs. '});
