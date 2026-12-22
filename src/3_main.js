const $=s=>document.querySelector(s),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(a[0],a[1],a[2]),norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}};

/* ---------- blast physics ---------- */
const C0=340,KT=4.184e12,TX=17.3; // TX: the blast tables run from 10 m to 10 m times e to this, further than the moon
const pAmb=y=>101325*Math.exp(-y/7600);
const overP=z=>z<1.0877?6.7/z**3+1:.975/z+1.455/z**2+5.85/z**3;       // Brode, z in m/kg^(1/3), result / ambient
// what the ground adds. The wave bounces off it, catches up with itself and merges into one steep front (the Mach stem), which is why an
// airburst reaches further than a surface burst. h: burst height, x: distance along the ground, both in metres per cube root of a kiloton.
// Fitted to the published height-of-burst figures for 1 to 20 psi
const mach=(h,x)=>{const r=h/Math.max(x,1);return(1+0.932*r/(r+.12)+0.714*Math.exp(-(((r-0.554)/0.352)**2))*r/(r+.05))/(1+(Math.hypot(h,x)/3206)**1.998)};
// best burst height and the reach it gives for a wanted pressure, in metres per cube root of a kiloton
const HOBT={};function bestHob(psi){if(HOBT[psi])return HOBT[psi];const s=Math.cbrt(.875e6),P=(h,x)=>overP(Math.hypot(h,x)/s)*14.7*mach(h,x),at=h=>{let x=4000;while(x>4&&P(h,x)<psi)x-=4;return x};let b=[0,0];for(let h=0;h<1500;h+=10){const x=at(h);if(x>b[1])b=[h,x]}return HOBT[psi]={h:b[0],x:b[1],s:at(0)}}
// a fireball wider than the thick part of the air is not held in: the part above the weather bursts out into space and takes its share of the
// blast with it. Nothing this size was ever tested, so this is an estimate. 1 = all of it stays
const held=(W,h)=>h<2e4?(1+2.6*W/1e6)**-.5:1;
// how far away the curve of the earth still lets light from a height y be seen.
const horizon=y=>3570*Math.sqrt(Math.max(y,1));
// the shaking, as an earthquake magnitude. Buried shots couple best, airbursts hardly at all
const quake=D=>4.45+.75*Math.log10(D.W*(D.type>1?1:D.type?.004+.02*D.couple:.0015*Math.exp(-D.h/9000)));
function shockTable(W,hob){
  const k=pAmb(Math.max(hob,0))/101325,att=hob<0?.7:1;
  const cw=Math.cbrt(W),We=.5*W*1e6*(hob<0?.3:1.75)*held(W,hob),s=Math.cbrt(We/Math.max(k,1e-5)),o=new Float32Array(128);let t=0,pd=0;
  for(let i=0;i<64;i++){const d=10*Math.exp(TX*i/63),p=overP(d/s),u=C0*Math.sqrt(1+.857*p);
    t+=i?(d-pd)/((u+C0*Math.sqrt(1+.857*overP(pd/s)))*.5):.4*d/u;pd=d;o[i*2]=t;o[i*2+1]=p*att*(hob>8000?k**.6:mach(Math.max(hob,0)/cw,Math.sqrt(Math.max(d*d-hob*hob,0))/cw));}
  return o;}
const tabAt=(T,d,c)=>{const x=clamp(Math.log(Math.max(d,10)/10)/TX*63,0,62.99),i=x|0;return mix(T[i*2+c],T[i*2+2+c],x-i)};
const frontR=(T,t)=>{if(t<=T[0])return 10*Math.max(t/T[0],0)**.4;let i=0;while(i<62&&T[i*2+2]<t)i++;return 10*Math.exp(TX*(i+clamp((t-T[i*2])/(T[i*2+2]-T[i*2]),0,1))/63)};
const rangeFor=(T,p)=>{let i=0;while(i<62&&T[i*2+3]>p)i++;const a=T[i*2+1],b=T[i*2+3];return 10*Math.exp(TX*(i+clamp((a-p)/(a-b+1e-9),0,1))/63)};
function fireballR(W,h){const E=.45*W*KT*(h>45e3?.12:1),P=pAmb(Math.max(h,0));let r=Math.cbrt(3*E/(4*Math.PI*3.5*P*.95));return h>2e4?Math.min(r,17000*Math.max(W/1e6,1)**.27):vast(r);}
// past the depth of the air a ball of fire has nothing to push against but itself, so from there on it grows more slowly. No limit
const vast=r=>r>17000?17000*(r/17000)**.8:r;
// times that go with the size of the ball rather than with the energy, for the very largest
const slowT=R=>Math.sqrt(Math.max(R/13450,1));
// how long a cloud stays hot enough to glow. Big ones last longer, but not in step with their yield
const coolOf=W=>.15/(6.5*Math.min(Math.max(W,.005),100)**.4*Math.max(W/100,1)**.22);
// X: what sets this explosion apart from a nuclear one, see 3a_kinds.js. Empty means nuclear
function makeDet(W,x,z,h,X=S.fx||{}){
  const chem=!!X.chem;let Rf=X.vol?X.vol.r0:X.Rf?vast(X.Rf(W,h)):fireballR(W,h),type=0,couple=0;
  if(h<-.5)type=S.env===2?2:3;else{couple=X.lift?0:clamp(1-h/(Rf*.9),0,1);if(couple>0)type=1;if(!X.vol)Rf*=1+.22*couple;}
  const T=shockTable(W*(X.blast??1),h),D={W,x,z,h,Rf,type,couple,T,X,chem,t:0,seed:Math.random()*50,heard:false,thK:(X.th??.35)/.35,T0:X.T0??5.2,soot:X.soot??.45,smoke:X.smoke||[0,0,0,0],flat:X.flat||1,sp:X.sparks||0,sm:X.sparkKind||0};
  D.tmax=X.pulse?X.pulse(W):.0417*W**.44;D.Pmax=X.pulse?(X.th??.35)*W*KT/(2.64*D.tmax):3.18*W**.56*KT*D.thK;D.ts=Math.min(X.grow?X.grow(W):5*(W/1000)**.4,79*slowT(Rf));{const m=18.2*slowT(Rf);if(D.tmax>m){D.Pmax*=D.tmax/m;D.tmax=m}}D.cool=X.glow?.63/X.glow(W):coolOf(W);
  if(X.vol){D.ts=X.vol.T;D.Pmax=0;D.tmax=.1}
  const g=d=>d>Math.abs(h)?Math.sqrt(d*d-h*h):0;
  D.Rd=h<20000?g(rangeFor(T,.27)):0;D.Rfire=Math.max(h<30000?g(Math.min(530*Math.sqrt(W*D.thK),.72*horizon(h+Rf))):0,1);
  const land=S.env!==2;
  D.dust=type>1?.5:(land?[1,.85,0,.75,.6][S.env]:.32)*sstep(Rf*5+300,Rf*1.2,h);
  const sd=-h/W**(1/3);
  D.crater=!land?0:type===3?(sd>110?10:52)*W**.3*clamp(.6+sd/45,0,1.1):couple>0?(X.hole?X.hole(W):20*W**.3*(X.dig??1))*couple:0;
  D.H=type>1?1800*(W/20)**.28*(type===3?.6:1)*sstep(150,40,sd*(type===3?1:.6)):0;D.V=Math.sqrt(2*9.8*D.H);if(type>1)D.ts=Math.max(.3,D.V/9.8*.42);D.Rc=230*(W/20)**.3*(type===3?.62:1);D.vent=type===3?sstep(70,15,sd):0;
  if(type>1)D.Rf=Math.max(D.Rc*.95,D.H*.16);
  return D;}

/* ---------- state ---------- */
// real tests first, in order. m: which model stands at ground zero. Yields, heights and settings from public records
const PRE=[
 {n:'Trinity',kg:4700,yr:1945,W:24.8,h:30,env:0,tod:5.9,rh:.5,wind:4,wdir:315,cam:'orbit',d:2.6,m:0,s:'New Mexico, 16 July. The first nuclear explosion, on a 30 m steel tower. A 2021 reanalysis raised its yield from 21 to 24.8 kt.'},
 {n:'Little Boy',kg:4400,yr:1945,W:15,h:580,env:1,tod:8.25,rh:.65,wind:2,cam:'orbit',d:3.6,m:1,s:'Dropped on Hiroshima, 6 August. The city here is a generic one, not Hiroshima.'},
 {n:'Fat Man',kg:4700,yr:1945,W:21,h:503,env:1,tod:11,rh:.6,wind:3,cam:'orbit',d:3.8,m:2,cloud:'heaps',s:'Dropped on Nagasaki, 9 August, the last nuclear weapon used in war. The city here is a generic one.'},
 {n:'Crossroads Baker',kg:4700,yr:1946,W:23,h:-27,env:2,tod:8.6,rh:.85,wind:4,cam:'orbit',d:4.6,pt:.36,cloud:'heaps',fleet:1,m:10,s:'Bikini, 25 July. Hung 27 m below a landing ship in the middle of a fleet of old warships, it threw up a hollow column of water through a dome of mist.'},
 {n:'RDS-1',kg:4600,yr:1949,W:22,h:30,env:0,tod:7,rh:.45,wind:6,wdir:20,cam:'orbit',d:2.6,m:0,cloud:'heaps',s:'Semipalatinsk, 29 August. The first Soviet bomb, also on a 30 m tower.'},
 {n:'Ivy Mike',kg:74000,yr:1952,W:10400,h:3,env:2,tod:7.25,rh:.8,wind:7,cam:'orbit',d:24,fu:.3,jk:'uranium',m:4,s:'Enewetak, 1 November. The first full-size hydrogen bomb, the size of a building. It erased the island of Elugelab.'},
 {n:'Ivy King',kg:3900,yr:1952,W:500,h:450,env:2,tod:11.5,rh:.75,wind:6,cam:'orbit',d:9,m:2,s:'Enewetak, 16 November. Dropped from a B-36. The biggest bomb ever to run on fission alone.'},
 {n:'Upshot-Knothole Grable',kg:364,yr:1953,W:15,h:160,env:0,tod:8.5,rh:.25,wind:5,cam:'orbit',d:2.4,m:7,s:'Nevada, 25 May. Fired as a shell from a 280 mm cannon.'},
 {n:'Castle Bravo',kg:10700,yr:1954,W:15000,h:2,env:2,tod:6.75,rh:.8,wind:9,wdir:0,cam:'orbit',d:26,fu:.5,jk:'uranium',m:6,s:'Bikini, 1 March. Meant to be about 6 Mt, it gave 15. Its fallout drifted east over inhabited islands and a fishing boat.'},
 {n:'Castle Romeo',kg:17960,yr:1954,W:11000,h:4,env:2,tod:6.5,rh:.8,wind:7,cam:'orbit',d:24,fu:.57,jk:'uranium',m:5,s:'Bikini, 27 March. The first test on a barge. The source of some of the best-known mushroom cloud photographs.'},
 {n:'Plumbbob Hood',kg:200,yr:1957,W:74,h:457,env:0,tod:5.2,rh:.3,wind:4,cam:'orbit',d:4.6,m:8,s:'Nevada, 5 July. Hung from a balloon at 457 m. The largest blast in the air over the mainland United States. Its weight here is a guess.'},
 {n:'Hardtack Teak',kg:2900,yr:1958,W:3800,h:76800,env:2,tod:23.8,rh:.6,wind:5,cam:'ground',d:80,fu:.5,jk:'uranium',m:12,s:'Johnston Island, 1 August. Carried up by a Redstone rocket to 77 km.'},
 {n:'Tsar Bomba',kg:27000,yr:1961,W:50000,h:4000,env:3,tod:11.5,rh:.5,wind:8,cam:'orbit',d:42,fu:.97,m:3,cloud:'heaps',s:'Novaya Zemlya, 30 October. The largest ever. Its uranium jacket was swapped for lead, which halved the yield and kept it clean.'},
 {n:'Storax Sedan',kg:212,yr:1962,W:104,h:-194,env:0,tod:10,rh:.2,wind:5,cam:'orbit',d:2.6,fu:.7,m:11,s:'Nevada, 6 July. Buried 194 m down to see if bombs could dig. It left a crater nearly 400 m wide.'},
 {n:'Davy Crockett',kg:23,yr:1962,W:.018,h:9,env:0,tod:10,rh:.25,wind:3,cam:'orbit',d:.4,m:9,s:'Little Feller I, Nevada, 17 July. An 18-ton warhead fired by soldiers from a tripod. The last US test in the open air in Nevada.'},
 {n:'City street',W:100,h:900,env:1,tod:16.2,rh:.45,wind:3,cam:'ground',d:2.9,fu:.5,jk:'uranium'},
 {n:'Forest road',W:340,h:1500,env:4,tod:16.4,rh:.5,wind:4,cam:'ground',d:4.6,fu:.5,jk:'uranium'},
 {n:'Rain over a city',W:20,h:560,env:1,tod:10,rh:.8,wind:5,cam:'ground',d:2.6,cloud:'rain'},
 {n:'Six-warhead salvo',W:150,h:700,env:1,tod:19.0,rh:.5,wind:5,cam:'orbit',d:11,num:6,spread:3600,fu:.5,jk:'uranium'},
 {n:'Gnomon, 1 gigaton',W:1e6,h:60,env:0,tod:9.5,rh:.45,wind:8,cam:'orbit',d:120,pt:.12,fu:.5,jk:'uranium',s:'Never built. Edward Teller put it forward in 1954, as the trigger for one ten times bigger. Its fireball is wider than the thick part of the atmosphere.'},
];
// box around each model: centre height and half sizes. v: how far off to stand, up: where to look
const BOMB=[{b:[-12,15,18,15],v:8.5},{b:[0,2,2,2],v:4.2},{b:[0,2.2,2.2,2.2],v:4.6},{b:[14,11,20,11],v:15,up:1.5},{b:[0,31,9,27],v:21,up:1.5},{b:[0,17,14,7],v:24,up:-1},{b:[0,31,9,27],v:17,up:.5},{b:[0,1.2,1.2,1.2],v:2.1},{b:[-6,15,41,15],v:9,up:.4},{b:[0,.6,.6,.6],v:1.15},{b:[-5,33,27,7],v:58,up:5},{b:[7,12,9,7],v:24,up:6},{b:[-5,2.2,10,2.2],v:17,up:-5},{b:[0,1.2,1.2,1.2],v:2.9},
 {b:[.5,1.1,.6,1.1],v:3.4,up:.4},{b:[0,2.2,5,3],v:13},{b:[.5,1.1,.6,1.1],v:3.4,up:.4},{b:[1.4,1.9,1.5,1.9],v:6,up:1.3},{b:[2.4,9,2.6,2.6],v:21,up:2},{b:[5,24,5.6,17],v:56,up:4},{b:[0,1.3,1.3,1.3],v:4.2},{b:[0,.7,3.6,.7],v:8},{b:[1.2,1.5,1.4,1.5],v:4.6,up:1.1}];
const bombKind=()=>S.m??kindModel()??(S.h<-.5?S.env===2?10:11:S.W<1?9:S.h<12?S.env===2?S.h>2.5?5:6:6:S.h<60?0:S.h>4e4?12:13);
const bombAt=k=>k===10||k===11||k===14||k>15&&k<20||k===22?[0,0,0]:k===20?[0,Math.max(S.h,modelS(k)*.75),0]:k===21?[0,5*modelS(k),0]:[0,S.h,0];
// the newer models come in any size
const bombBox=k=>{const B=BOMB[k],s=modelS(k);return s===1?B:{b:B.b.map(x=>x*s),v:B.v*s,up:(B.up||0)*s}};
// Low is for phones: a coarser grid, fewer steps through the cloud, fewer pixels
const QUAL={Low:{N:96,v:.32,st:110},Medium:{N:128,v:.5,st:210},High:{N:160,v:.7,st:320},Ultra:{N:224,v:.85,st:440}};
const S={W:21,h:30,env:0,lat:33.677,lon:-106.475,tod:7.6,rh:.35,wind:6,num:1,spread:3000,speed:'auto',paused:false,follow:true,fly:1,cam:'orbit',dist:9,rings:false,sound:true,q:'High',rs:1,ev:0,
 dets:[],queue:[],t:0,cirrus:.35};
const FOV={orbit:46,ground:68,room:76,fly:60,planet:38,iss:52};
const away=()=>S.cam==='orbit'||S.cam==='planet'||S.cam==='iss';
// yaw/pitch/zoom/pan drive orbit, fy/fp drive ground and fly; g* are the goals the view eases toward
const cam={yaw:.6,pitch:.07,zoom:1,pan:[0,0,0],gyaw:.6,gpitch:.07,gzoom:1,gpan:[0,0,0],fy:0,fp:0,gfy:0,gfp:0,aim:true,p:[0,50,9000],vel:[0,0,0],gp:[0,0],bz:1,gbz:1,nr:.5,fov:46,scale:9000,ty:800,tx:0,tz:0,shake:0,bl:0,bd:.7,bp:[0,0,0],bf:[0,0,1],br:null,pl:{la:20,lo:0,alt:1.4e7,gla:20,glo:0,galt:1.4e7}};
const PHONE=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<=900;
try{const s=JSON.parse(localStorage.getItem('burst')||'{}');if(QUAL[s.q])S.q=s.q;else if(PHONE)S.q='Low';if(s.rs)S.rs=clamp(+s.rs,.4,1)}catch{}
const CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const save=()=>{try{localStorage.setItem('burst',JSON.stringify({q:S.q,rs:S.rs}))}catch{}};

/* ---------- gpu ---------- */
let dev,ctx,fmt,G={},N=160,cv=$('#c');
const DF=32; // numbers per burst in the uniforms
const ubuf=new Float32Array(4*(33+MAXD*DF/4+44));if(ubuf.length!==500)throw Error('uniforms '+ubuf.length);
const cacheBG=new Map();let uid=1;
const key=r=>r.__id??(r.__id=uid++);
/* Two things a card may lack. AA: how many samples a pixel has. 4 is the normal thing. 1 is for cards that cannot do it with these colours, or get it wrong (Snapdragon laptops): the view is then shifted by a part of a pixel every frame and the averaging over time (W_R.still) smooths the edges.
   CM: compatibility mode, for older cards that have no full WebGPU. The shaders are written for the full thing; port() rewrites them where the older rules differ */
let AA=4,CM=false;
// the last argument of every textureLoad(name, ..) becomes 0, and tail is put after it
function loads(c,name,tail){let o='',i=0;for(;;){const k=c.indexOf('textureLoad('+name+',',i);if(k<0)return o+c.slice(i);let d=0,j=k+11,q=0;for(;;j++){const x=c[j];if(x==='('||x==='[')d++;else if(x===')'||x===']'){if(!--d)break}else if(x===','&&d===1)q=j}o+=c.slice(i,q)+',0)'+tail;i=j+1}}
function port(c){
  if(AA===1){c=loads(loads(c.replace(/texture_depth_multisampled_2d|texture_multisampled_2d<f32>/g,'texture_2d<f32>'),'dep','.x'),'ms','');
    // leaves: how much of a pixel they cover becomes how often they are drawn
    c=c.replace(/if\(al<([.\d]+)\)\{discard;\}/g,'if(al<$1||al<.04+.92*fract(52.9829189*fract(dot(i.q.xy+fract(U.pcam.w*.125)*44.7,vec2f(.06711056,.00583715))))){discard;}')}
  if(CM){c=c.replace(/@interpolate\(flat\)/g,'@interpolate(flat,either)').replace(/@workgroup_size\(8,8,4\)/g,'@workgroup_size(8,8,2)');
    // a depth picture may be compared with or read, but not both under one name
    if(c.includes('textureLoad(sT,'))c=c.replace(/textureLoad\(sT,([^;]*?),k,0\)/g,'textureLoad(sTf,$1,k,0).x').replace(/(@group\(0\) @binding\(7\) var sT:texture_depth_2d_array;)/,'$1@group(0) @binding(17) var sTf:texture_2d_array<f32>;')}
  return c}
// where in the pixel this frame looks, in pixels from its middle
const shift=()=>{if(AA>1)return[0,0];const h=(i,b)=>{let f=1,r=0;for(;i>0;i=Math.floor(i/b)){f/=b;r+=f*(i%b)}return r},n=frame%8+1;return[h(n,2)-.5,h(n,3)-.5]};
const shiftVp=u=>{const[x,y]=shift();if(x||y)for(let k=0;k<4;k++){u[k*4]+=2*x/R.w*u[k*4+3];u[k*4+1]+=2*y/R.h*u[k*4+3]}};
function mod(code,label){code=port(code);const m=dev.createShaderModule({code:W_COMMON.replace('/*SMN*/',`const SMN=${G.smN||2048};`)+code,label});m.getCompilationInfo?.().then(i=>{for(const x of i.messages)if(x.type!=='info'&&G.cmsg.length<16)G.cmsg.push(`${label}: ${x.type} line ${x.lineNum}: ${x.message.slice(0,200)}`)}).catch(()=>{});return m;}
// at most four shaders are compiled at a time. All at once is no faster, and takes so much memory that small PCs run out of it
const gate=(q=>{let n=0;const go=()=>{while(n<4&&q.length){n++;const[f,a,b]=q.shift();f().then(a,b).finally(()=>{n--;go()})}};return f=>new Promise((a,b)=>{q.push([f,a,b]);go()})})([]);
function cp(code,label,constants){return gate(()=>dev.createComputePipelineAsync({layout:'auto',label,compute:{module:mod(code,label),entryPoint:'main',constants}}).then(p=>{if(CM&&code.includes('@workgroup_size(8,8,4)'))p.zk=2;return p}));}
function bg(pipe,map){const k=key(pipe)+'|'+Object.entries(map).map(([a,b])=>a+':'+key(b)).join(',');let g=cacheBG.get(k);if(!g){
  g=dev.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:Object.entries(map).map(([b,r])=>({binding:+b,resource:r instanceof GPUBuffer?{buffer:r}:r}))});cacheBG.set(k,g);}return g;}
const run=(pass,pipe,map,x,y=1,z=1)=>{if(!pipe)return;pass.setPipeline(pipe);pass.setBindGroup(0,bg(pipe,map));pass.dispatchWorkgroups(x,y,z*(pipe.zk||1))};
const tex3=(n,format,u=0)=>dev.createTexture({size:[n,n,n],dimension:'3d',format,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.STORAGE_BINDING|GPUTextureUsage.COPY_DST|u});
/* How fast is the card? A small, known piece of work of the kind the clouds are made of (looking things up in a block of numbers), timed, against the desktop card Burst is tuned on (1).
   Without this a slow card would get everything at full quality for its first picture, and anything that keeps a card busy for two seconds makes Windows restart the driver, which can take the browser down with it */
async function cardSpeed(){const n=64,t=dev.createTexture({size:[n,n,n],dimension:'3d',format:'rgba16float',usage:12|2}),o=dev.createTexture({size:[256,256],format:'rgba16float',usage:12}),p=await dev.createComputePipelineAsync({layout:'auto',compute:{entryPoint:'main',module:dev.createShaderModule({code:`@group(0) @binding(0) var t:texture_3d<f32>;@group(0) @binding(1) var s:sampler;@group(0) @binding(2) var o:texture_storage_2d<rgba16float,write>;
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){var p=vec3f(id.xyy)/vec3f(256.,256.,97.);var a=vec4f(0.);for(var i=0;i<64;i++){p=fract(p*1.01+a.xyz*.001+vec3f(.0137,.021,.0093));a+=textureSampleLevel(t,s,p,0.)*.9+sin(a*1.7+p.xyzx)*.01;}textureStore(o,id.xy,a);}`})}});
  const b=dev.createBindGroup({layout:p.getBindGroupLayout(0),entries:[{binding:0,resource:t.createView()},{binding:1,resource:dev.createSampler({magFilter:'linear',minFilter:'linear',addressModeU:'repeat',addressModeV:'repeat',addressModeW:'repeat'})},{binding:2,resource:o.createView()}]});
  const go=k=>{for(let i=0;i<k;i++){const e=dev.createCommandEncoder(),c=e.beginComputePass();c.setPipeline(p);c.setBindGroup(0,b);c.dispatchWorkgroups(32,32);c.end();dev.queue.submit([e.finish()])}},end=x=>{t.destroy();o.destroy();return x};
  const T=async k=>{const a=performance.now();go(k);await dev.queue.onSubmittedWorkDone();return performance.now()-a};
  // how late does the browser say that work is done? Some only look every tenth of a second
  go(1);await dev.queue.onSubmittedWorkDone();const e=[await T(1),await T(1),await T(1)].sort((a,b)=>a-b);CLK.late=Math.max(0,e[1]-1);
  // by the card's own clock, if it has one: right whatever the browser is doing meanwhile
  if(CLK.q){go(1);for(let k=16;;k*=4){const m=CLK.start();go(k);const x=await CLK.stop(m);if(!(x>=0))break;if(x>4||k>=256){
    // a card that has been idle runs at a crawl for a moment: keep it busy and take the best of a few
    const n=Math.min(1024,Math.ceil(k*Math.max(1,8/Math.max(x,.05))));let b=x/k;for(let i=0;i<4;i++){const m=CLK.start();go(n);const y=await CLK.stop(m);if(y>0)b=Math.min(b,y/n)}return end(Math.max(b,1e-4))}}}
  // or by when the browser says it is done, with far more work than the answer is late by
  let k=8,m=await T(k);while(m-e[0]<Math.max(24,e[2]*2.5)&&k<4096){k*=4;m=await T(k)}return end(Math.max(m-e[0]*.5,.5)/k)}
/* The card's own clock. A mark before a picture and one after it say how long the card worked on it, exactly and without waiting for anything.
   The browser's word for it (onSubmittedWorkDone) can be a tenth of a second late, in Firefox for one, and a fast card then looks like a very slow one. late: how late it is */
const CLK={q:null,late:0,free:[],init(){this.q=null;if(!dev.features.has('timestamp-query'))return;try{this.q=dev.createQuerySet({type:'timestamp',count:16});this.r=dev.createBuffer({size:16*256,usage:GPUBufferUsage.QUERY_RESOLVE|GPUBufferUsage.COPY_SRC});this.free=[0,1,2,3,4,5,6,7].map(i=>({i,b:dev.createBuffer({size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST})}))}catch{this.q=null}},
  mark(e,w){e.beginComputePass({timestampWrites:{querySet:this.q,...w}}).end()},
  start(){const f=this.q&&this.free.pop();if(!f)return null;const e=dev.createCommandEncoder();this.mark(e,{beginningOfPassWriteIndex:f.i*2});dev.queue.submit([e.finish()]);return f},
  // how many milliseconds, or -1 when the clock talks nonsense
  async stop(f){if(!f)return-1;const e=dev.createCommandEncoder();this.mark(e,{endOfPassWriteIndex:f.i*2+1});e.resolveQuerySet(this.q,f.i*2,2,this.r,f.i*256);e.copyBufferToBuffer(this.r,f.i*256,f.b,0,16);dev.queue.submit([e.finish()]);
    try{await f.b.mapAsync(GPUMapMode.READ);const a=new BigUint64Array(f.b.getMappedRange().slice(0)),x=Number(a[1]-a[0])/1e6;f.b.unmap();this.free.push(f);if(a[0]>0n&&a[1]>=a[0]&&x<2e4)return x}catch{}this.q=null;return-1}};
// the quality to start with, from how fast the card is. What the viewer has chosen stays, unless the browser died with it the last time
async function settle(){let had=null,q='';try{had=JSON.parse(localStorage.getItem('burst')||'{}').q;const r=JSON.parse(localStorage.getItem('burst-run')||'null');if(r&&Date.now()-r.t>5e3&&Date.now()-r.t<864e5)q=r.q}catch{}
  const m=await cardSpeed().catch(()=>.06),px=cv.clientWidth*cv.clientHeight*Math.min(devicePixelRatio||1,2)**2/1.23e6,sp=G.speed=.055/m,s=sp/Math.max(px,.4)**.6,Q=['Low','Medium','High','Ultra'],top=PHONE?0:s>.3?2:s>.1?1:0;
  if(!QUAL[had])S.q=Q[top];
  if(q&&Q.indexOf(S.q)>=Q.indexOf(q)&&q!=='Low'){S.q=Q[Q.indexOf(q)-1];G.died=1;save()}
  // the first pictures are drawn as small as a card like this may need. The size climbs from there within seconds if there is room
  if(s<.6)dynV=.5;if(s<.05)dyn=.6;
  // a note that Burst is running, wiped when the page is left. Finding it at the start means the browser went down
  const on=()=>{try{localStorage.setItem('burst-run',JSON.stringify({t:Date.now(),q:S.q}))}catch{}},off=()=>{try{localStorage.removeItem('burst-run')}catch{}};
  on();setInterval(()=>document.hidden||on(),2000);addEventListener('pagehide',off);document.addEventListener('visibilitychange',()=>document.hidden?off():on())}
/* Asks the browser for the graphics card. A refusal need not be final: for about two minutes after a graphics driver has restarted, browsers give the card to nobody, and that looks exactly as if acceleration were switched off.
   So keep asking, with every kind of request there is, and tell the viewer what is going on meanwhile */
async function getCard(){
  if(!navigator.gpu)throw Error('nogpu');let why='';const t0=performance.now();
  const dv=async(a,o)=>{const L=a.limits,tq=a.features.has('timestamp-query')?['timestamp-query']:[],lim={maxStorageBufferBindingSize:Math.min(L.maxStorageBufferBindingSize,268435456),maxBufferSize:Math.min(L.maxBufferSize,268435456)};
    if(CM)for(const[k,v]of[['maxStorageBuffersInVertexStage',4],['maxStorageBuffersInFragmentStage',5],['maxTextureDimension2D',8192]])if(L[k])lim[k]=Math.min(L[k],v);
    try{dev=await a.requestDevice({requiredFeatures:tq,requiredLimits:lim})}catch(e){why=e.message;const b=await navigator.gpu.requestAdapter(o);dev=await b.requestDevice()}CLK.init();waiting(0);return a};
  // #compat and #aa1 at the end of the address: try the ways of drawing meant for other cards on this one
  const tc=/compat/.test(location.hash);if(/aa1/.test(location.hash))AA=1;
  for(let n=0;;n++){
    if(!tc)for(const o of[{powerPreference:'high-performance'},{},{powerPreference:'low-power'}])try{const a=await navigator.gpu.requestAdapter(o);if(!a)continue;
      if(/qualcomm/i.test(a.info?.vendor||'')&&/Windows/.test(navigator.userAgent))AA=1;return await dv(a,o)}catch(e){why=e.message||String(e)}
    // no full WebGPU here. Older cards may still have the smaller set of it
    if(n>0||tc)try{const o={featureLevel:'compatibility'},a=await navigator.gpu.requestAdapter(o);if(a&&(tc||!a.features.has('core-features-and-limits'))){if((a.limits.maxStorageBuffersInVertexStage??8)<3)why='this card cannot read lists while it places corners';else{CM=true;AA=1;return await dv(a,o)}}}catch(e){CM=false;why=e.message||String(e)}
    const s=(performance.now()-t0)/1000;if(s>600)throw Error('nocard '+why);if(s>1.5)waiting(s,why);await new Promise(r=>setTimeout(r,n<4?400:2500))}}
async function initGPU(){
  const ad=await getCard();if(!window.__manual)await settle();dev.lost.then(i=>{if(i.reason!=='destroyed'){G.dead=true;lost()}});
  G.ad=ad;G.errs=[];G.cmsg=[];const note=m=>{if(G.errs.length<12&&!G.errs.includes(m)){G.errs.push(m);window.gfxWarn?.()}};dev.lost.then(i=>note('device lost: '+i.reason+' '+i.message));dev.addEventListener('uncapturederror',e=>{console.error('GPU',e.error.message);note(e.error.message.slice(0,400))});
  ctx=cv.getContext('webgpu');fmt=navigator.gpu.getPreferredCanvasFormat();ctx.configure({device:dev,format:fmt,alphaMode:'opaque'});
  G.U=dev.createBuffer({size:ubuf.byteLength,usage:72});G.shk=dev.createBuffer({size:MAXD*64*8,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});
  // quads share their corners: 4 vertex runs instead of 6. The terrain grid shares every vertex
  const ib=(a)=>{const b=dev.createBuffer({size:a.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});dev.queue.writeBuffer(b,0,a);return b};
  const qi=new Uint32Array(2160);for(let i=0;i<2160;i++)qi[i]=i-i%6+[0,1,2,2,1,5][i%6];G.ibQ=ib(qi);
  const ti=new Uint32Array(512*326*6);for(let r=0,n=0;r<326;r++)for(let a=0;a<512;a++){const b=(a+1)%512,p=r*512+a,q=p+512,u=r*512+b,v=u+512;ti.set([p,q,u,u,q,v],n);n+=6}G.ibT=ib(ti);
  G.US=dev.createBuffer({size:ubuf.byteLength,usage:72});
  G.SU=[0,1,2].map(()=>dev.createBuffer({size:ubuf.byteLength,usage:72}));
  G.smN=S.q==='Low'?1024:2048;const smt=dev.createTexture({size:[G.smN,G.smN,3],format:'depth32float',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING});G.smT=smt.createView({dimension:'2d-array'});G.smL=[0,1,2].map(i=>smt.createView({dimension:'2d',baseArrayLayer:i,arrayLayerCount:1}));
  G.smS=dev.createSampler({compare:'less-equal',magFilter:'linear',minFilter:'linear'});
  G.red=dev.createBuffer({size:64,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST});
  G.exp=dev.createBuffer({size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|GPUBufferUsage.COPY_SRC});
  G.rb=[0,1,2,3].map(()=>({b:dev.createBuffer({size:64,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),busy:false}));
  const sm=(a)=>dev.createSampler({magFilter:'linear',minFilter:'linear',addressModeU:a,addressModeV:a,addressModeW:a});
  G.sC=sm('clamp-to-edge');G.sR=sm('repeat');
  // Shaders are compiled when something first asks for them: about twenty seconds' work for one processor core in all, of which the first picture needs a fifth. Reading P.name of one that is not there yet starts it and gives nothing,
  // and whoever wanted to draw with it leaves it out until it is ready
  const PL={},PS={},ask=n=>PS[n]??=PL[n]().then(x=>P_[n]=x,e=>{console.error(n,e);G.errs.push(n+': '+String(e).slice(0,300))}),P_={},P=new Proxy(P_,{get:(t,n)=>t[n]??(PL[n]&&ask(n),undefined)});let sink=null;
  G.ask=ask;G.has=(...n)=>{let ok=true;for(const k of n)if(!P[k])ok=false;return ok};G.all=()=>Promise.all(Object.keys(PL).map(ask));
  const add=(n,p)=>{if(sink)sink.push((typeof p==='function'?p():p).then(x=>P_[n]=x));else PL[n]=p};
  for(const k of ['advect','div','restrict','prolong','project','vkeep','occ','reduce','light','glow','noise'])add(k,()=>cp(W_SIM[k],k));
  add('rb0',()=>cp(W_SIM.smooth,'rb0',{RB:0}));add('rb1',()=>cp(W_SIM.smooth,'rb1',{RB:1}));add('dA',()=>cp(W_SIM.disp,'dA',{PH:0}));add('dB',()=>cp(W_SIM.disp,'dB',{PH:1}));
  for(const k of ['skylut','march','taa','expo','blank'])add(k,()=>cp(W_R[k],k));
  for(const k of ['part'])add(k,()=>cp(W_N[k],k));
  const rp=(n,code,format,depth,o={})=>{add(n,()=>{const m=mod(code,n);return dev.createRenderPipelineAsync({label:n,layout:'auto',vertex:{module:m,entryPoint:'vs',constants:o.k},fragment:{module:m,entryPoint:'fs',constants:o.kf,targets:[{format,...(o.blend?{blend:o.blend}:{})}]},primitive:{topology:'triangle-list',cullMode:o.cull||'none'},
    ...(depth?{depthStencil:{format:'depth32float',depthWriteEnabled:depth===2,depthCompare:depth===2?'greater':'greater-equal'},multisample:{count:AA,alphaToCoverageEnabled:AA>1&&!!o.a2c}}:{})})})};
  const H='rgba16float';rp('sky',W_R.sky,H,1);rp('ter',W_R.ter,H,2);rp('terC',W_R.ter,H,2,{kf:{CEL:1}});rp('bld',W_R.bld,H,2);rp('globe',W_R.globe,H,2);rp('shard',W_R.shard,H,2);rp('ship',W_N.ship,H,2);
  rp('tree0',W_N.tree,H,2,{a2c:1,k:{LOD:0}});rp('tree1',W_N.tree,H,2,{a2c:1,k:{LOD:1}});rp('grass',W_N.grass,H,2,{a2c:1});rp('car',W_N.prop,H,2,{k:{KD:0}});rp('lamp',W_N.prop,H,2,{k:{KD:1}});rp('ctree',W_N.ctree,H,2);for(const i of[0,1,2])rp('rub'+i,W_N.rub,H,2,{k:{MODE:i}});
  // the same geometry seen from the light
  const sp=(n,code,k,fe)=>{add(n,()=>{const m=mod(code,n);return dev.createRenderPipelineAsync({label:n,layout:'auto',vertex:{module:m,entryPoint:'vs',constants:k},...(fe?{fragment:{module:m,entryPoint:fe,targets:[]}}:{}),primitive:{topology:'triangle-list',cullMode:'none'},depthStencil:{format:'depth32float',depthWriteEnabled:true,depthCompare:'less',depthBias:2,depthBiasSlopeScale:1.5}})})};
  sp('sbld',W_R.bld);sp('scar',W_N.prop,{KD:0});sp('slamp',W_N.prop,{KD:1});sp('sctree',W_N.ctree,{},'fsd');sp('srub0',W_N.rub,{MODE:0});sp('srub1',W_N.rub,{MODE:1});sp('stree',W_N.tree,{LOD:1,SH:1},'fsd');
  const PM={color:{srcFactor:'one',dstFactor:'one-minus-src-alpha',operation:'add'},alpha:{srcFactor:'zero',dstFactor:'one',operation:'add'}};
  rp('psprite',W_N.psprite,H,0,{blend:PM});for(const i of[0,1])rp('flame'+i,W_N.flame,H,0,{blend:PM,k:{MODE:i}});for(const i of[0,1,2])rp('shed'+i,W_N.shed,H,0,{blend:PM,k:{MODE:i}});rp('pchunk',W_N.pchunk,H,2);rp('plume',W_N.plume,H,0,{blend:PM});
  rp('bomb',W_N.bomb,H,2);rp('spark',W_N.spark,H,0,{blend:PM});rp('core',W_R.core,H,0,{blend:PM});rp('aur',W_R.aur,H,0,{blend:PM});rp('trail',W_N.trail,H,0,{blend:PM});G.inB=dev.createBuffer({size:MAXD*48,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});rp('fall',W_N.fall,H,0,{blend:PM});rp('comp',W_R.comp,H);rp('down',W_R.down,H);
  rp('up',W_R.up,H,0,{blend:{color:{srcFactor:'one',dstFactor:'one',operation:'add'},alpha:{srcFactor:'one',dstFactor:'one',operation:'add'}}});rp('post',W_R.post,fmt);rp('still',W_R.still,H);G.stB=dev.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
  // the rooms are made the first time someone goes inside: their shaders are the biggest, and most visits never need them
  G.roomInit=()=>G.roomP??=(sink=[],roomPipes(add,cp,rp,mod),roomAtlas(),Promise.all(sink.splice(0)).then(()=>{sink=null;G.roomOK=1},e=>{sink=null;console.error(e);G.errs?.push('rooms: '+String(e).slice(0,300))}));
  // the first picture, then what an explosion needs, then the rest one after another so the page stays smooth
  const FIRST=['skylut','sky','globe','taa','expo','blank','comp','down','up','post','still','noise'],SIM=['march','advect','div','rb0','rb1','restrict','prolong','project','dA','dB','vkeep','occ','light','glow','reduce'];
  let d=0;const jobs=[loadEarth(),...FIRST.map(ask)];jobs.forEach(j=>j.then(()=>{d++;$('#load i').style.width=100*d/jobs.length+'%'}));ask('ter');await Promise.all(jobs);G.P=P;
  G.simOK=()=>G.sOK||(G.sOK=G.has(...SIM));
  G.later=async()=>{await Promise.all(SIM.map(ask));for(const n of Object.keys(PL))if(n!=='terC'&&!P_[n]){await ask(n);await new Promise(r=>setTimeout(r,30))}};
  G.skyT=dev.createTexture({size:[192,192],format:H,usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.STORAGE_BINDING}).createView();
  const nt=tex3(128,'rgba8unorm',GPUTextureUsage.COPY_SRC);G.nz=nt.createView();
  // made in sixteen small pieces: a phone's graphics chip can cut short one long job and leave the texture blank without saying so. Checked, and made again if it came out empty
  const noise=async()=>{for(let z=0;z<128;z+=8){const b=dev.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});dev.queue.writeBuffer(b,0,new Uint32Array([z,0,0,0]));const e=dev.createCommandEncoder(),c=e.beginComputePass();run(c,P.noise,{0:G.U,1:G.nz,2:b},32,32,2);c.end();dev.queue.submit([e.finish()]);await dev.queue.onSubmittedWorkDone()}
    const rb=dev.createBuffer({size:512*4,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),e=dev.createCommandEncoder();e.copyTextureToBuffer({texture:nt,origin:[0,64,100]},{buffer:rb,bytesPerRow:512},[128,4,1]);dev.queue.submit([e.finish()]);await rb.mapAsync(GPUMapMode.READ);const a=new Uint8Array(rb.getMappedRange());let s=0,lo=255,hi=0;for(const v of a){s+=v;lo=Math.min(lo,v);hi=Math.max(hi,v)}const L=a.length;rb.destroy();G.noiseR=`noise texture: mean ${(s/L).toFixed(1)}, from ${lo} to ${hi}`;return hi>lo};
  for(let i=0;i<3&&!await noise();i++)console.error('noise texture came out empty, making it again');
  G.np={Low:18000,Medium:80000,High:140000,Ultra:260000};G.prt=dev.createBuffer({size:260000*48,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});
  G.foT=dev.createTexture({size:[FG,FG,3],format:'rg8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});G.foV=G.foT.createView({dimension:'2d-array'});G.crB=dev.createBuffer({size:CR.max*32,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});
  allocSim();}
let simTex=[];
function allocSim(){
  simTex.forEach(t=>t.destroy());simTex=[];cacheBG.clear();N=QUAL[S.q].N;
  const T=(n,f)=>{const t=tex3(n,f,GPUTextureUsage.COPY_SRC);simTex.push(t);return t.createView()},H='rgba16float';
  G.v=[T(N,H),T(N,H)];G.s=[T(N,H),T(N,H)];G.dA=[T(N/2,H),T(N/2,H)];G.dB=[T(N/2,H),T(N/2,H)];G.lt=T(N/2,H);G.vk=T(N/2,H);G.gl=[T(N/4,H),T(N/4,H)];G.oc=T(N/8,H);G.ocT=simTex[simTex.length-1];
  G.mg=[];for(let n=N;n>=6&&n%1===0;n/=2){G.mg.push({n,p:T(n,'r32float'),r:T(n,'r32float')});if(n%2)break;}
}
let R={w:0,h:0},rt=[];
function resize(){
  const d0=Math.min(devicePixelRatio||1,S.q==='Low'?1.25:2),dpr=d0*S.rs*dyn,ow=Math.max(16,Math.round(cv.clientWidth*d0)),oh=Math.max(16,Math.round(cv.clientHeight*d0)),w=Math.max(16,Math.round(cv.clientWidth*dpr)),h=Math.max(16,Math.round(cv.clientHeight*dpr)),q=QUAL[S.q].v*dynV;
  if(cv.width!==ow||cv.height!==oh){cv.width=ow;cv.height=oh}
  const vw=Math.ceil(w*q),vh=Math.ceil(h*q);if(R.w===w&&R.h===h&&R.vw===vw)return;
  // the last picture of the clouds is kept for one more frame, whatever its size, so a change of size does not show
  const was=R.hiT?.[hs],wasV=R.hi?.[hs];rt.forEach(t=>t!==was&&t.destroy());R.old?.destroy();rt=[];cacheBG.clear();R={w,h,vw,vh,old:was,oldV:wasV};
  const T=(w,h,format,u,sampleCount=1)=>{const t=dev.createTexture({size:[w,h],format,usage:u,sampleCount});rt.push(t);return t.createView()},H='rgba16float',RA=GPUTextureUsage.RENDER_ATTACHMENT,TB=GPUTextureUsage.TEXTURE_BINDING,SB=GPUTextureUsage.STORAGE_BINDING;
  R.ms=AA>1?T(w,h,H,RA|TB,AA):null;R.dep=T(w,h,'depth32float',RA|TB,AA);R.sc=T(w,h,H,RA|TB);R.hdr=T(w,h,H,RA|TB);R.air=T(Math.ceil(w/2),Math.ceil(h/2),H,RA|TB);R.ta=[T(w,h,H,RA|TB),T(w,h,H,RA|TB)];R.tk=0;
  R.vo=T(vw,vh,H,TB|SB|GPUTextureUsage.COPY_SRC);R.voT=rt[rt.length-1];R.vd=T(vw,vh,H,TB|SB);R.hi=[T(vw,vh,H,TB|SB),T(vw,vh,H,TB|SB)];R.hiT=rt.slice(-2);
  R.bl=[];for(let i=0,a=w,b=h;i<6;i++){a=Math.max(1,a>>1);b=Math.max(1,b>>1);R.bl.push(T(a,b,H,RA|TB))}
  if(!was)frame=0}

/* ---------- world ---------- */
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
let tiles=[];
// tiles that a camera can see, nearest first. Wreckage flies up to 150 m, so pad once anything has gone off
function seen(test){const pad=S.dets.length?190:8;return tiles.filter(t=>test(t.x,t.h/2,t.z,t.r+pad)).sort((a,b)=>a.k-b.k)}
// once a frame: how far each tile is, and whether the blast has knocked it down yet
function sortTiles(){const p=last.c.p,on=S.dets.length;if(sortTiles.g!==gen){sortTiles.g=gen;for(const t of tiles)t.fl=false}
  for(const t of tiles){t.k=Math.hypot(t.x-p[0],t.z-p[2])-t.r;if(on&&!t.fl)t.fl=S.dets.some(D=>{const a=Math.hypot(Math.max(Math.hypot(t.x-D.x,t.z-D.z)-t.r,0),D.h);return D.t>tabAt(D.T,a,0)&&tabAt(D.T,a,1)>.065})}}
// tiles where something has come down
const fallen=test=>!S.dets.length?[]:seen(test).filter(t=>t.fl);
const inView=()=>{const c=last.c,ex=Math.hypot(1,c.tx),ey=Math.hypot(1,c.ty);const r=V.mul(c.r,1/c.tx),u=V.mul(c.u,1/c.ty);return(x,y,z,R)=>{const v=[x-c.p[0],y-c.p[1],z-c.p[2]],f=V.dot(v,c.f);if(f<-R)return false;return Math.abs(V.dot(v,r))<f*c.tx+R*ex&&Math.abs(V.dot(v,u))<f*c.ty+R*ey}};
/* Trees and undergrowth stand on square grids round the viewer, G by G cells. Most of a grid lies outside the picture, so work out for every row of it which stretch can be seen: [first cell, how many], nearest rows first.
   P: planes [a,b,c,d] with a*x+b*y+c*z+d >= -pad inside. pad: how far anything can reach from its cell. y0, y1: between what heights it all stands. rad: nothing further off than this is drawn */
function gridRuns(G,cell,rad,pad,y0,y1,P){const px=Math.fround(last.c.p[0]),pz=Math.fround(last.c.p[2]),cx=Math.floor(px/cell)-G/2,cz=Math.floor(pz/cell)-G/2,out=[];
  for(let j=0;j<G;j++){const z0=(cz+j)*cell-pad,z1=(cz+j+1)*cell+pad,dz=Math.max(z0-pz,pz-z1,0);if(dz>rad)continue;const w=Math.sqrt(rad*rad-dz*dz)+pad+cell;let a=px-w,b=px+w,ok=true;
    for(const q of P){const k=-q[3]-Math.max(q[1]*y0,q[1]*y1)-Math.max(q[2]*z0,q[2]*z1);if(q[0]>1e-9)a=Math.max(a,k/q[0]-pad);else if(q[0]<-1e-9)b=Math.min(b,k/q[0]+pad);else if(k>0)ok=false}
    if(!ok||a>b)continue;const i0=Math.max(0,Math.floor(a/cell)-cx-2),i1=Math.min(G-1,Math.floor(b/cell)-cx+2);if(i1>=i0)out.push([j*G+i0,i1-i0+1,dz])}
  return out.sort((a,b)=>a[2]-b[2])}
// the planes of the picture, and of the square a shadow map covers
const viewPl=()=>{const c=last.c,p=c.p,pl=(n)=>[n[0],n[1],n[2],-V.dot(n,p)];return[pl(c.f),pl(V.sub(c.f,V.mul(c.r,1/(c.tx*c.tx)))),pl(V.add(c.f,V.mul(c.r,1/(c.tx*c.tx)))),pl(V.sub(c.f,V.mul(c.u,1/(c.ty*c.ty)))),pl(V.add(c.f,V.mul(c.u,1/(c.ty*c.ty))))]};
const lightPl=i=>{const m=ubuf.subarray(132+MAXD*DF+i*16,132+MAXD*DF+i*16+16),r=[];for(const k of[0,1])for(const s of[1,-1])r.push([s*m[k],s*m[4+k],s*m[8+k],1+s*m[12+k]]);return r};
// how high the ground near by lies, with room to spare for hills and for trees thrown about
const span=()=>{const y=groundY(last.c.p[0],last.c.p[2]);return S.dets.length?[y-120,y+160]:[y-90,y+90]};
const inLight=i=>{const m=ubuf.subarray(132+MAXD*DF+i*16,132+MAXD*DF+i*16+16),s=Math.hypot(m[0],m[4],m[8]);return(x,y,z,R)=>Math.abs(m[0]*x+m[4]*y+m[8]*z+m[12])<1+R*s&&Math.abs(m[1]*x+m[5]*y+m[9]*z+m[13])<1+R*s};
// what the viewer can bump into: building footprints by 110 m cell
const foot=new Map();
function bump(x,y,z,r){if(S.env!==1)return null;let hit=null;
  for(const b of foot.get(Math.floor(x/110)+','+Math.floor(z/110))||[]){const dx=x-b[0],dz=z-b[1],ox=b[2]+r-Math.abs(dx),oz=b[3]+r-Math.abs(dz);if(ox<=0||oz<=0||y>b[4]+.5)continue;
    // blown-in buildings no longer stop anyone
    if(S.dets.some(D=>{const d=Math.hypot(b[0]-D.x,D.h,b[1]-D.z);return D.t>tabAt(D.T,d,0)&&tabAt(D.T,d,1)>.14}))continue;
    if(ox<oz)x=b[0]+Math.sign(dx||1)*(b[2]+r);else z=b[1]+Math.sign(dz||1)*(b[3]+r);hit=[x,z]}return hit}
// the city plan on the CPU, same numbers as riverD, parkAt and boulD in 1_common.js
const riverD=(x,z)=>{const s=x*.42+z*.907;return x*.907-z*.42-1750-420*Math.sin(s/1900+.6)-170*Math.sin(s/730)};
const h12=(x,y)=>{const f=Math.fround,fr=v=>f(v-Math.floor(v));let a=fr(f(x*f(.1031))),b=fr(f(y*f(.1031))),c=a;const q=f(f(a*f(b+33.33))+f(b*f(c+33.33))+f(c*f(a+33.33)));a=f(a+q);b=f(b+q);c=f(c+q);return fr(f(f(a+b)*c))};
const parkAt=(x,z)=>{const a=Math.floor(Math.floor(x/110)/4),b=Math.floor(Math.floor(z/110)/3);return h12(a+61,b+17)<=.075&&Math.hypot((a*4+2)*110,(b*3+1.5)*110)>700};
const vn2=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return mix(mix(h12(i,j),h12(i+1,j),u),mix(h12(i,j+1),h12(i+1,j+1),u),v)};
const builtC=(a,b)=>{const x=(a+.5)*110,z=(b+.5)*110;return Math.hypot(x,z)*(.80+.42*vn2(x/2300+5,z/2300+5))+(vn2(x/800+9,z/800+9)-.5)*700<=6450};
const subC=(a,b)=>{const x=(a+.5)*110,z=(b+.5)*110;return Math.hypot(x,z)>=2300&&Math.hypot(x-2600,z+1500)>=850&&h12(a+7,b+7)>=.13};
const laneA=(k,r)=>k*Math.PI/3+.35+.16*Math.sin(r/2300+k*2);
const laneD=(x,z)=>{const r=Math.hypot(x,z),a=Math.atan2(z,x);let m=1e5;for(let k=0;k<6;k++){const d=a-laneA(k,r);m=Math.min(m,Math.abs(d-2*Math.PI*Math.round(d/2/Math.PI))*r)}return m};
const boulD=(x,z)=>Math.min(x*x+z*z>8.1e5?Math.abs(x*.62-z*.785):1e5,Math.abs(Math.hypot(x,z)-3650));
// trees in the city that stand within 120 m of the viewer, nearest first. They are drawn leaf by leaf
const CT={m:new Map(),n:0,p:null,max:420};
function cityTrees(){if(S.env!==1||!near()){CT.n=0;CT.p=null;return}const[x,,z]=last.c.p;if(CT.p&&Math.hypot(x-CT.p[0],z-CT.p[1])<3)return;CT.p=[x,z];const l=[],a=Math.floor(x/110),b=Math.floor(z/110);
  for(let i=a-2;i<=a+2;i++)for(let k=b-2;k<=b+2;k++)for(const t of CT.m.get(i+','+k)||[]){const d=Math.hypot(t[0]-x,t[2]-z);if(d<126&&!(RM.on&&Math.hypot(t[0]-RM.o[0],t[2]-RM.o[2])<RM.b.ext.d+2.5+t[4]*.4))l.push([d,t])}
  l.sort((p,q)=>p[0]-q[0]);CT.n=Math.min(l.length,CT.max);const f=new Float32Array(CT.max*8);for(let i=0;i<CT.n;i++)f.set(l[i][1],i*8);G.ctB??=dev.createBuffer({size:f.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});dev.queue.writeBuffer(G.ctB,0,f)}
// Cars: which ones stand or drive within four streets and 430 m of the viewer, and which of those are in the picture. Near ones first (h of n), they get mirrors and bumpers.
// Behind them in the same buffer: s cars that may throw a shadow
const CR={n:0,h:0,s:0,p:null,park:[],max:3600,f:null,ok:new Map(),seg:new Map()};
const street=(i,k)=>{const q=i*4096+k;let v=CR.ok.get(q);if(v===undefined)CR.ok.set(q,v=(builtC(i,k)?1:0)|(parkAt((i+.5)*110,(k+.5)*110)?2:0));return v};
// may a car be here? one: only if its own side of the street is built on
function carAt(x,z,one,brg){const i=Math.floor(x/110),k=Math.floor(z/110),v=street(i,k);if(v&2)return false;if(!(v&1)){if(one)return false;const u=x-i*110,w=z-k*110,a=u<10.2?-1:u>99.8?1:0,b=w<10.2?-1:w>99.8?1:0;if(!(a&&street(i+a,k)&1||b&&street(i,k+b)&1||a&&b&&street(i+a,k+b)&1))return false}
  return(Math.abs(riverD(x,z))>=99||brg)&&boulD(x,z)>=(brg?17:22)}
// is the street open between crossing i and the next one? ax 0 streets run along z, 1 along x
function segO(ax,l,i,sd){const q=((i+600)*1300+(l+600))*4+ax*2+(sd>0?1:0);let v=CR.seg.get(q);if(v!==undefined)return v;v=true;for(const f of[.12,.35,.5,.65,.88]){const al=(i+f)*110,ac=l*110+sd*2.6,x=ax?al:ac,z=ax?ac:al;if(!carAt(x,z,false,ax===1&&l%3===0&&Math.abs(riverD(x,z))<99)){v=false;break}}CR.seg.set(q,v);return v}
// where a moving car is. Where its street stops at a park or the river it turns the corner, to the right if it can, and runs on in the gap the traffic over there leaves. The same backwards: it came out of a side street
function drive(ax,l,sd,fw,al,out){const i=Math.floor(al/110),f=ax?[fw,0]:[0,fw],r=[-f[1],f[0]],lat=sd*2.6,put=(x,z,a)=>out.push([x,z,a]),C=c=>ax?[c*110,l*110]:[l*110,c*110],hd=g=>Math.atan2(g[0],g[1]);
  // the side street at crossing c, taken in direction g: free for n blocks?
  const side=(c,g,n)=>{const a2=1-ax,s2=a2?g[0]:g[1],d2=a2?s2:-s2;for(let k=0;k<n;k++)if(!segO(a2,c,s2>0?l+k:l-1-k,d2))return false;return true};
  const turn=(c,w)=>{ // w: metres to go along the old heading until the crossing's middle, negative once past it
    const P=C(c),R0=side(c,r,1),L0=!R0&&side(c,[-r[0],-r[1]],1);if(!R0&&!L0)return false;const q=R0?1:-1,p=R0?4:9,a=R0?6.6:6.4,s=a-w;if(s<0)return false;const n=Math.ceil(Math.max(s-p*1.5708+a,1)/110);if(n>4||!side(c,[r[0]*q,r[1]*q],n))return true;
    const o=[P[0]+r[0]*2.6-f[0]*a,P[1]+r[1]*2.6-f[1]*a],t=Math.min(s/p,1.5708),e=Math.max(s-p*1.5708,0),u=p*Math.sin(t),v=q*(p*(1-Math.cos(t))+e);put(o[0]+f[0]*u+r[0]*v,o[1]+f[1]*u+r[1]*v,hd([f[0]*Math.cos(t)+r[0]*q*Math.sin(t),f[1]*Math.cos(t)+r[1]*q*Math.sin(t)]));return true};
  const come=(c,w)=>{ // w: metres since the crossing's middle along the new heading, negative before it
    const P=C(c),bl=[-r[0],-r[1]],back=(g,n)=>{const a2=1-ax,s2=a2?g[0]:g[1],d2=a2?s2:-s2;for(let k=0;k<n;k++)if(!segO(a2,c,s2>0?l-1-k:l+k,d2))return false;return true},R0=back(bl,1),L0=!R0&&back(r,1);if(!R0&&!L0)return false;const g=R0?bl:r,p=R0?4:9,a=R0?6.6:6.4,s=a-w;if(s<0)return false;const n=Math.ceil(Math.max(s-p*1.5708+a,1)/110);if(n>4||!back(g,n))return true;
    const o=[P[0]+r[0]*2.6+f[0]*a,P[1]+r[1]*2.6+f[1]*a],t=Math.min(s/p,1.5708),e=Math.max(s-p*1.5708,0),u=-p*Math.sin(t),v=-(p*(1-Math.cos(t))+e);put(o[0]+f[0]*u+g[0]*v,o[1]+f[1]*u+g[1]*v,hd([f[0]*Math.cos(t)+g[0]*Math.sin(t),f[1]*Math.cos(t)+g[1]*Math.sin(t)]));return true};
  const step=fw>0?1:-1,cA=fw>0?i+1:i,cB=fw>0?i:i+1; // the crossing ahead and the one behind
  if(segO(ax,l,i,sd)){if(!segO(ax,l,i+step,sd)&&turn(cA,Math.abs(cA*110-al)))return;if(!segO(ax,l,i-step,sd)&&come(cB,Math.abs(al-cB*110)))return;const ac=l*110+lat;put(ax?al:ac,ax?ac:al,hd(f));return}
  for(let k=1;k<=4;k++)if(segO(ax,l,i-step*k,sd)){const c=fw>0?i-k+1:i+k;turn(c,-Math.abs(al-c*110));break}
  for(let k=1;k<=4;k++)if(segO(ax,l,i+step*k,sd)){const c=fw>0?i+k:i-k+1;come(c,-Math.abs(al-c*110));break}}
function cars(){if(S.env!==1||!near()){CR.n=CR.h=CR.s=0;CR.p=null;return}
  const c=last.c.p,fl=Math.floor,rs=4,L=CR.park;
  if(!CR.p||Math.hypot(c[0]-CR.p[0],c[2]-CR.p[1])>5||CR.rs!==rs){CR.p=[c[0],c[2]];CR.rs=rs;L.length=0;
    for(const ax of[0,1]){const al0=ax?c[0]:c[2],ac0=ax?c[2]:c[0],r0=fl(ac0/110+.5),s0=fl((al0-428)/6.9),s1=fl((al0+428)/6.9);
      for(let l=r0-rs;l<=r0+rs;l++)for(const sd of[-1,1])for(let s=s0;s<=s1;s++){const al=(s+.5)*6.9,kx=l*110*.013+ax*3+sd;if(Math.abs(al-110*fl(al/110+.5))<15||h12(kx+1,s+1)<.48)continue;
        const ac=l*110+sd*(7.2+.3*h12(kx*1.9+4,s*1.9+4)),x=ax?al:ac,z=ax?ac:al;if(carAt(x,z,true,false))L.push([x,z,ax?(sd>0?Math.PI/2:-Math.PI/2):sd>0?Math.PI:0,0,kx,s])}}}
  const M=[],Q=[];for(const ax of[0,1]){const al0=ax?c[0]:c[2],ac0=ax?c[2]:c[0],r0=fl(ac0/110+.5);
    for(let l=r0-rs-4;l<=r0+rs+4;l++)for(const sd of[-1,1]){const fw=ax?sd:-sd,T=TRF.x/220+l*.5+ax*.5,ph=T-fw*al0/220,far=Math.abs(l-r0)>rs;
      for(let m=fl(ph-2.31);m<=fl(ph+1.95);m++)for(let q=0;q<5;q++){const kx=l*7+ax*3+sd,ky=m*5+q;if(h12(kx+1,ky+1)>.62)continue;const al=fw*((T-m)*220-(9+q*15+5*h12(kx+6,ky+6)));if(Math.abs(al-al0)>428||far&&segO(ax,l,fl(al/110),sd))continue;
        Q.length=0;drive(ax,l,sd,fw,al,Q);for(const[x,z,a]of Q)if(Math.abs(x-c[0])<440&&Math.abs(z-c[2])<440)M.push([x,z,a,1,kx,ky])}}}
  const see=inView(),pad=S.dets.length?130:4,A=[],B=[],F=[];for(const l of[L,M])for(const t of l){if(RM.on&&S.cam==='ground'&&Math.hypot(t[0]-RM.o[0],t[1]-RM.o[2])<RM.b.ext.d+2.9)continue;const d=Math.hypot(t[0]-c[0],t[1]-c[2],c[1]);if(d<260+pad)F.push(t);if(see(t[0],1,t[1],pad))(d<70?A:B).push(t)}
  const f=CR.f??=new Float32Array(CR.max*8);let o=0;const put=l=>{for(const t of l){if(o>=CR.max)return;f[o*8]=t[0];f[o*8+1]=t[1];f[o*8+2]=t[2];f[o*8+3]=t[3];f[o*8+4]=t[4];f[o*8+5]=t[5];o++}};
  put(A);CR.h=o;put(B);CR.n=o;put(F);CR.s=o-CR.n;dev.queue.writeBuffer(G.crB,0,f,0,Math.max(o*8,8))}
// metres the traffic has driven. At the flash everybody brakes
const TRF={x:0,v:11};
function traffic(dt){const on=S.dets.length>0;if(on&&S.paused)return;TRF.v=on?Math.max(0,TRF.v-dt*Math.min(1,speedNow())*7):TRF.v+(11-TRF.v)*Math.min(1,dt);TRF.x+=TRF.v*dt*(on?Math.min(1,speedNow()):1)}
function buildInst(){
  const a=[],r=rng(7),low=S.q==='Low';
  foot.clear();HS.length=TW.length=0;CT.m.clear();CT.p=null;
  const tr2=rng(21),tree=(x,z,h)=>{if(Math.abs(riverD(x,z))<100)return;const w=h*(.55+.25*tr2()),t=[x,0,z,tr2()*100,w,h,w,-h],k=Math.floor(x/110)+','+Math.floor(z/110);a.push(...t);const l=CT.m.get(k);l?l.push(t):CT.m.set(k,[t])};
  const solid=(x,z,w,d,h)=>{for(const kx of[0,1])for(const kz of[0,1]){const k=Math.floor((x+(kx?1:-1)*w/2)/110)+','+Math.floor((z+(kz?1:-1)*d/2)/110);let l=foot.get(k);if(!l)foot.set(k,l=[]);const b=[x,z,w/2,d/2,h];if(!l.some(q=>q[0]===x&&q[1]===z&&q[2]>=w/2))l.push(b)}};
  // a house: walls and a pitched roof, marked by a negative seed
  const house=(x,z,w,d,h,front)=>{if(Math.abs(riverD(x,z))<106||boulD(x,z)<24)return;solid(x,z,w,d,h*.7);if(front)HS.push([x,z,w,d,front]);a.push(x,0,z,-(tr2()*100+.01),w,h,d,h)};
  const box=(x,z,w,d,h)=>{const q=Math.max(w,d)*.6;if(Math.abs(riverD(x,z))<100+q||boulD(x,z)<19+q*.9)return;solid(x,z,w,d,h);const big=h>34,nx=big&&!low?2:1,ny=Math.max(1,Math.min(big?9:2,Math.round(h/(big?17:7))));
    for(let i=0;i<nx;i++)for(let k=0;k<nx;k++)for(let j=0;j<ny;j++)a.push(x+(i-(nx-1)/2)*w/nx,j*h/ny,z+(k-(nx-1)/2)*d/nx,r()*100+.01,w/nx,h/ny,d/nx,h);
    // lift housing, plant rooms, water tanks
    if(h>13&&!low)for(let q=h>34?3:1+(tr2()<.5);q--;){const a1=.14+.22*tr2(),b1=.14+.22*tr2();a.push(x+(tr2()-.5)*w*(.9-a1),h,z+(tr2()-.5)*d*(.9-b1),tr2()*100+.01,w*a1,2.4+tr2()*3.2,d*b1,h)}};
  if(S.env===1){const p=110,m=80;
    for(let i=-m;i<=m;i++)for(let k=-m;k<=m;k++){const x=i*p+55-55+0,z=k*p,R0=Math.hypot(x,z);if(!builtC(i,k)||r()<.05)continue;
      const c=Math.exp(-((R0/950)**2))+.45*Math.exp(-((Math.hypot(x-2600,z+1500)/520)**2)),cx=x+55,cz=z+55,sb=subC(i,k);
      if(parkAt(cx,cz)){for(let q=low?7:16;q--;)tree(cx+(tr2()-.5)*112,cz+(tr2()-.5)*112,8+tr2()*9);continue}
      if(R0>1300&&!sb&&tr2()<.9)for(let q=(low?2:3)+tr2()*(low?2:5)|0;q--;){const e=tr2()<.6;tree(cx+(e?(tr2()-.5)*84:(tr2()<.5?-1:1)*41),cz+(e?(tr2()<.5?-1:1)*(tr2()<.5?41:2):(tr2()-.5)*84),6+tr2()*7)}
      if(sb){ // two rows of houses back to back, gardens between
        for(const s of[-1,1])for(let q=0;q<4;q++){if(tr2()<(low?.55:.10))continue;const w=9+tr2()*4.5,d=7.5+tr2()*2,two=tr2()<.62;house(cx-31.5+q*21+(tr2()-.5)*2,cz+s*(27.5+tr2()*2),w,d,(two?5.5:3)+.36*Math.min(w,d),s)}
        if(!low)for(const s of[-1,1])for(let q=0;q<5;q++){if(tr2()<.35)continue;tree(cx-40+q*20+(tr2()-.5)*7,cz+s*(39.6+tr2()),7+tr2()*8)} // along the street
        for(let q=(low?1:4)+tr2()*(low?2:5)|0;q--;){const e=tr2()<.5;tree(cx+(tr2()-.5)*84,e?cz+(tr2()<.5?-1:1)*(39+tr2()*2):cz+(tr2()-.5)*30,5+tr2()*8)}continue}
      if(c>.16){const w=42+r()*34,d=42+r()*34,h=18+c*(60+r()**2.2*230);box(cx,cz,w,d,h);if(h>26&&Math.abs(riverD(cx,cz))>150)TW.push([cx,cz,w,d,h]);if(h>95&&r()<.6)box(cx,cz,w*.55,d*.55,h*(1.1+.25*r()));}
      else{const n=c>.03||r()<.3?2:3,s=84/n;for(let u=0;u<n;u++)for(let v=0;v<n;v++){if(r()<.18)continue;const h=n===2?9+r()**2*26:5+r()*5;box(cx-42+s*(u+.5),cz-42+s*(v+.5),s*(.55+.3*r()),s*(.55+.3*r()),h)}}}
    // beyond the last street: roads out of town lined with trees, villages on them, farms, copses
    const free=(x,z,q=0)=>!builtC(Math.floor(x/p),Math.floor(z/p))&&Math.abs(riverD(x,z))>130+q&&laneD(x,z)>9+q;
    // the edge of town: trees in the hedge along the last street, here and there a smallholding behind it
    for(let i=-m;i<m;i++)for(let k=-m;k<m;k++){if(builtC(i,k))continue;const x0=i*p,z0=k*p;for(const[di,dk]of[[-1,0],[1,0],[0,-1],[0,1]]){if(!builtC(i+di,k+dk))continue;
      const at=(u,v)=>di?[x0+(di<0?v:p-v),z0+u]:[x0+u,z0+(dk<0?v:p-v)];
      for(let u=14;u<100;u+=low?22:8)if(tr2()<.42){const q=at(u+tr2()*5,14.5+tr2()*2);if(free(q[0],q[1],-2))tree(q[0],q[1],4.5+tr2()*8)}
      if(tr2()<.30){const u=30+tr2()*50,q=at(u,40+tr2()*18);if(free(q[0],q[1],14)){house(q[0],q[1],9+tr2()*4,8+tr2()*3,6.5);const g=at(u+(tr2()<.5?-1:1)*15,52+tr2()*10);house(g[0],g[1],7,12,5.5);for(let j=low?2:6;j--;){const t=at(u+(tr2()-.5)*46,26+tr2()*52);if(Math.hypot(t[0]-q[0],t[1]-q[1])>10&&Math.hypot(t[0]-g[0],t[1]-g[1])>10&&free(t[0],t[1],-2))tree(t[0],t[1],4+tr2()*8)}}}}}
    for(let k=0;k<6;k++){for(let q=5600;q<15000;q+=low?60:24)for(const s of[-1,1]){if(tr2()<.5)continue;const t=laneA(k,q),x=Math.cos(t)*q-Math.sin(t)*s*9.5,z=Math.sin(t)*q+Math.cos(t)*s*9.5;if(free(x,z,-2))tree(x,z,7+tr2()*8)}
      for(const c of[8900+tr2()*1500,12300+tr2()*1800]){const n=low?14:34;for(let q=0;q<n;q++){const e=c+(q/n-.5)*n*11,s=q&1?1:-1,o=s*(17+tr2()*5+(tr2()<.3?30:0)),t=laneA(k,e),x=Math.cos(t)*e-Math.sin(t)*o,z=Math.sin(t)*e+Math.cos(t)*o;if(!free(x,z,4))continue;house(x,z,8+tr2()*6,7.5+tr2()*5,5.5+tr2()*4);if(tr2()<.7)tree(x+12*(tr2()-.5),z+(tr2()<.5?-1:1)*(9+tr2()*6),6+tr2()*7)}
        const t=laneA(k,c),x=Math.cos(t)*c-Math.sin(t)*46,z=Math.sin(t)*c+Math.cos(t)*46;if(free(x,z,10)){house(x,z,26,12,13);box(x-16,z,6.5,6.5,25)}}}
    for(let q=low?90:260;q--;){const R1=6800+tr2()*7600,t=tr2()*6.2832,x=Math.cos(t)*R1,z=Math.sin(t)*R1;if(!free(x,z,28))continue;house(x,z,11,8,8);house(x+24,z+6,13,28,10);if(tr2()<.6)house(x+4,z+27,24,11,8);for(let j=5;j--;)tree(x+(tr2()-.5)*70,z-14-tr2()*16,8+tr2()*8)}
    for(let q=low?30:100;q--;){const R1=6900+tr2()*8000,t=tr2()*6.2832,x=Math.cos(t)*R1,z=Math.sin(t)*R1,w=40+tr2()*90,d=30+tr2()*60;for(let j=(low?12:46);j--;){const u=x+(tr2()+tr2()-1)*w,v=z+(tr2()+tr2()-1)*d;if(free(u,v))tree(u,v,9+tr2()*9)}}}
  if(S.env===4){const n=low?30000:90000;for(let i=0;i<n;i++){const R0=60+7000*Math.sqrt(r())*Math.sqrt(r()),t=r()*6.2832,h=13+r()*15,w=h*(.3+.12*r()),x=Math.cos(t)*R0,z=Math.sin(t)*R0,s=r()*100;
      a.push(x,h*.12,z,s,w,h*.55,w,-h, x,h*.42,z,s,w*.68,h*.58,w*.68,-h)}}
  // group by 660 m tile so whole tiles can be skipped when out of view
  const tl=new Map(),TS=660;for(let i=0;i<a.length;i+=8){const k=Math.floor(a[i]/TS)+','+Math.floor(a[i+2]/TS);let l=tl.get(k);if(!l)tl.set(k,l=[]);l.push(i)}
  const b2=new Float32Array(a.length);let o2=0;tiles=[];for(const l of tl.values()){if(S.env===1)l.sort((p,q)=>(a[p+7]<0)-(a[q+7]<0));const t={i:o2/8,n:l.length,nb:l.filter(i=>a[i+7]>=0).length,x0:1e9,x1:-1e9,z0:1e9,z1:-1e9,h:0};for(const i of l){for(let j=0;j<8;j++)b2[o2++]=a[i+j];const w=a[i+4]/2,d=a[i+6]/2;t.x0=Math.min(t.x0,a[i]-w);t.x1=Math.max(t.x1,a[i]+w);t.z0=Math.min(t.z0,a[i+2]-d);t.z1=Math.max(t.z1,a[i+2]+d);t.h=Math.max(t.h,a[i+1]+a[i+5])}
    t.x=(t.x0+t.x1)/2;t.z=(t.z0+t.z1)/2;t.r=Math.hypot(t.x1-t.x0,t.h,t.z1-t.z0)/2;tiles.push(t)}
  G.insB?.destroy();G.nIns=a.length/8;G.insEnv=S.env+S.q;if(G.nIns){G.insB=dev.createBuffer({size:a.length*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});dev.queue.writeBuffer(G.insB,0,b2);}cacheBG.clear();}
// far off, part of the trees will do: they stand last in each tile
const thin=t=>{if(S.env!==1)return t.n;const d=Math.hypot(t.x-last.c.p[0],t.z-last.c.p[2],last.c.p[1]);return t.nb+Math.ceil((t.n-t.nb)*clamp(1.35-d/6500,.22,1))};
// the weather layer: cover, base, depth, kind. Damp air condenses lower
const SKY={clear:[0,0,0,0,0],thin:[0,0,0,0,.35],heaps:[.45,2300,1200,1,.2],deck:[.80,1500,620,2,.2],rain:[1,1250,900,2,0]};
const skyNow=()=>{const s=SKY[S.cloud]||SKY.thin;return[s[0],s[1]*mix(1.35,.6,S.rh),s[2],s[3],s[4]]};
const gloom=()=>{const s=skyNow();return s[3]>1?sstep(s[1]+s[2],s[1]+s[2]*.3,last.c?.p[1]??0)*.95:0};
function sunState(){
  // the real sun for this latitude on a day in March: up in the east at six, highest toward the equator at noon
  const H0=(todNow()-12)*Math.PI/12,ph=S.lat*RAD,T=[-Math.sin(H0),Math.cos(ph)*Math.cos(H0),Math.sin(ph)*Math.cos(H0)],el=T[1],night=el<-.13,tl=Math.hypot(T[0],T[2])||1;
  let e=Math.asin(clamp(el,-1,1));if(night)e=.62;
  const d=night?[-T[0]/tl*Math.cos(e),Math.sin(e),-T[2]/tl*Math.cos(e)]:T,E=night?.011:10; // at night a moon stands opposite the sun
  const tr=h=>{const Re=6360e3,p=[0,Re+h,0],b=p[1]*d[1],disc=b*b-(p[1]**2-(6460e3)**2),L=-b+Math.sqrt(disc);const g=b*b-(p[1]**2-(Re-4000)**2);if(g>0&&-b-Math.sqrt(g)>0)return[0,0,0];
    let r=0,m=0,o=0;for(let i=0;i<24;i++){const t=L*((i+.5)/24)**2,ds=L*(((i+1)/24)**2-(i/24)**2),y=Math.hypot(d[0]*t,p[1]+d[1]*t,d[2]*t)-Re;r+=Math.exp(-Math.max(y,0)/8000)*ds;m+=Math.exp(-Math.max(y,0)/1300)*ds;o+=Math.max(0,1-Math.abs(y-25e3)/15e3)*ds}
    const M=4.6e-6*(1+3*S.rh*S.rh)*m;return[5.8e-6*r+.65e-6*o,13.5e-6*r+1.88e-6*o,33.1e-6*r+.085e-6*o].map(x=>Math.exp(-x-M))};
  const c0=tr(20),c1=tr(14000),tint=night?[.75,.9,1.15]:[1,1,1],f=night?0:sstep(-.14,.5,el);
  const am=night?[.0010,.0015,.0028]:[.030+.02*f,.050+.015*f,.092].map(x=>x*10*(.06+.94*f)*.75);
  const al=am[0]*.3+am[1]*.5+am[2]*.2,k=mix(.45,.12,f);am.forEach((x,i)=>am[i]=mix(x,al,k));
  // under a closed deck the light comes from everywhere, grey and weak
  const gl=gloom();if(gl){const g=(S.cloud==='rain'?.045:.085)*E*Math.max(d[1],.05)*(c0[0]+c0[1]+c0[2])/3+al*.15;am.forEach((x,i)=>am[i]=mix(x,g*[.97,1,1.05][i],gl))}
  // the biggest bombs throw so much soot and dust so high that the day itself goes dim for months
  {const D=S.dets[0],v=D?sstep(5e4,1e6,S.dets.reduce((m,D)=>m+D.W,0))*.55*sstep(500,9000,eT()):0;if(v){c0.forEach((x,i)=>c0[i]=x*(1-v*[.75,.95,1.1][i]));c1.forEach((x,i)=>c1[i]=x*(1-v*[.75,.95,1.1][i]));am.forEach((x,i)=>am[i]=x*(1-v*.7))}}
  return{d,T,E,night,c0:c0.map((x,i)=>x*E*tint[i]),c1:c1.map((x,i)=>x*E*tint[i]),am};}

/* ---------- simulation ---------- */
const dom={x:0,z:0,y:0,L:2000,ox:0,oz:0,oy:0,oL:2000};
let sw=0,sd=0,sg=0,phi=.5,fA=1,fB=1,rA=1,rB=1,umax=50,top=0,fire={p:[0,0,0],I:0,r:100},gen=0,lastRed=null;
const clearSim=()=>{allocSim();sw=sd=sg=0;fx=null;debt=solved=part=lagT=0}; // new textures start zeroed
const INC=[]; // things on their way down, and the trails they leave
function reset(){hush();S.dets=[];S.queue=[];INC.length=0;S.t=0;top=0;fire.I=0;fire.to=null;umax=50;gen++;lastRed=null;S.ep=0;ltReset();cam.shake=0;resetObs();foReset();last.sun=null;clearSim();frame=0;hud();}
function drop(x,z,W=S.W,h=S.h,X=S.fx){
  flush();if(S.dets.length>=MAXD)S.dets.shift();
  const D=makeDet(W,x,z,h,X);let first=!S.dets.length;D.mk=makeup(W,X);if(first){S.ep=S.t;LATE=X.vol?D.ts+420:600*slowT(D.Rf)}
  if(!first&&late()&&(LT.gone||dom.L/N>.3*D.Rf)){S.ep=S.t;ltReset();LATE=X.vol?D.ts+420:600*slowT(D.Rf);first=true;gen++;clearSim();lastRed=null;top=0;umax=50;CP.fill(0);fire.I=0;fire.to=null;foEpoch()}
  S.dets.push(D);
  const R=D.type>1?Math.max(D.Rc*.95,D.H*.16):D.Rf;
  let y0=0;if(first){if(h>6*R)y0=h-3.2*R;dom.x=x;dom.z=z;dom.y=y0;dom.L=Math.max((window.__LR??7.5)*R,(D.type>1?D.H*1.4:0),window.__LR?0:h+4*R-y0);if(S.queue.length){const q=S.queue,b=k=>[Math.min(x,...q.map(p=>p[k])),Math.max(x,...q.map(p=>p[k]))],u=b('x'),v=b('z');dom.x=(u[0]+u[1])/2;dom.z=(v[0]+v[1])/2;dom.L=Math.max(dom.L,u[1]-u[0]+6.5*R,v[1]-v[0]+6.5*R)}Object.assign(dom,{ox:dom.x,oz:dom.z,oy:dom.y,oL:dom.L});phi=.5;fA=fB=4.6/dom.L;rA=rB=1;}
  else{const a=Math.min(dom.x-dom.L/2,x-3*R),b=Math.max(dom.x+dom.L/2,x+3*R),c=Math.min(dom.z-dom.L/2,z-3*R),d=Math.max(dom.z+dom.L/2,z+3*R);dom.L=Math.max(b-a,d-c,h+4*R-dom.y,dom.L);dom.x=(a+b)/2;dom.z=(c+d)/2;if(h-3*R<dom.y)dom.y=Math.max(0,h-3*R);}
  const buf=new Float32Array(MAXD*128);S.dets.forEach((D,i)=>buf.set(D.T,i*128));dev.queue.writeBuffer(G.shk,0,buf);}
function detonate(){audioInit();const n=S.num,r=S.spread;S.queue=[];
  if(S.line)for(let i=0;i<n;i++){const q=(i-(n-1)/2)*r;launch(q*.92,q*.39,i*S.line)}
  else for(let i=0;i<n;i++){const a=i*2.4+.5,q=i?r*Math.sqrt(i/(n-1)):0;launch(Math.cos(a)*q,Math.sin(a)*q,i*1.6)}pump();}
// one explosion as its kind wants it: at once, at the end of a fall from the sky, or as a string of smaller ones
function launch(x,z,wait=0){const X=S.fx||{},q=(t,x,z,W,h)=>S.queue.push({t:S.t+t,x,z,W,h,X});
  if(X.fall&&!S.bomb){const t=wait+X.fall.t;X.fall.T=t;INC.push({x,z,h:Math.max(S.h,0),t:S.t+t,...X.fall});q(t,x,z,S.W,S.h)}
  else if(S.pair&&S.num===1){q(wait,x-40,z+25,S.W*.012,S.h);q(wait+S.pair,x,z,S.W,S.h)} // a small one first, then the big one
  else if(X.cook&&S.num===1){const w=[.55,.07,.12,.05,.13,.08],t=[0,1.1,2.3,4.2,6.1,9.4],r=X.Rf(S.W)*.7;w.forEach((f,i)=>q(wait+t[i],x+(i?Math.cos(i*2.4)*r:0),z+(i?Math.sin(i*2.4)*r:0),S.W*f,S.h))}
  else q(wait,x,z,S.W,S.h);S.queue.sort((a,b)=>a.t-b.t)}
function pump(){while(S.queue.length&&S.queue[0].t<=S.t+1e-6){const q=S.queue.shift();drop(q.x,q.z,q.W,q.h,q.X)}}
// the clock for rain, ash, grass and sparkle: real time, but it stops with the pause button and slows down with slow motion
let clk=0;
function speedNow(){if(S.speed!=='auto')return+S.speed;const D=S.dets[0];if(!D)return INC.length?Math.max(1,(INC[0].T||3.4)/6):1;if(S.bomb)return 1.5e-8+S.t*.85;if(!away()&&OB.need>0)return 1;if(inSpace())return D.t<20?1:clamp(D.t*.12,1,12);if(D.X.vol)return late()?clamp(30+(eT()-LATE)/22,30,LT.gone?3000:400):clamp(2+D.t*.2,2,Math.max(22,D.ts/60));if(broken())return clamp(45+D.t*.35,45,900);if(late())return clamp(26+(eT()-LATE)/22,26,LT.gone?3000:400);const k=Math.sqrt(D.Rf/300),t=away()?S.dets[S.dets.length-1].t:Math.max(OB.after,0)+2;return clamp(.35+t/(5.5*Math.max(k,.5)**.6),.35,26*Math.max(k,.35))}
// no mushroom cloud outgrows this. Without a limit the box and the faint dust in it could feed each other. An old cloud that drifts apart may take twice the room
const boxMax=()=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,W=0;for(const D of S.dets){x0=Math.min(x0,D.x);x1=Math.max(x1,D.x);z0=Math.min(z0,D.z);z1=Math.max(z1,D.z);W=Math.max(W,D.W)}return(68e3*(Math.max(W,.001)/1000)**.27+Math.max(x1-x0,z1-z0,0)*1.2+Math.max(0,...S.dets.map(D=>D.h>2e4?D.h+6*D.Rf:0)))*(1+sstep(LATE,LATE*4,eT()))};
function domStep(dt){
  Object.assign(dom,{ox:dom.gx??dom.x,oz:dom.gz??dom.z,oy:dom.gy??dom.y,oL:dom.gL??dom.L});
  if(lastRed){const b=lastRed,w=Math.max(b.x1-b.x0,b.z1-b.z0),low=S.dets.some(D=>D.type>1||D.Rf>2e4),ahead=umax*dt*8,need=Math.max((b.y1-dom.y+ahead)*1.14,(w+2*ahead)*(low?1.34:1.22));
    if(need>dom.L)dom.L=Math.max(dom.L,Math.min(dom.L*(1+clamp((need/dom.L-1)*.3,0,.05)),boxMax()));
    const k=.04,cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,mv=Math.max(dom.L*.004,late()?Math.min(dt*umax,dom.L*.02):0);dom.x+=clamp((cx-dom.x)*k,-mv,mv);dom.z+=clamp((cz-dom.z)*k,-mv,mv);
    if(dom.y>0){const ny=Math.max(0,b.y0-dom.L*.12);if(b.y0-dom.y>dom.L*.2)dom.y+=Math.min((ny-dom.y)*.03,dom.L*.004)}}
  Object.assign(dom,{gx:dom.x,gz:dom.z,gy:dom.y,gL:dom.L});}
// The clock, the shock and the light run every frame. A step of the fluid is cut into eight slices, and every picture gets its even share of them, so no picture has to wait for a whole step.
// The renderer carries the cloud along its own velocity from the moment it was solved for to the moment on show. That moment lags the clock by a step and a half,
// so the cloud is carried back as much as forward and does not jump when a new step comes in
// debt: time not yet solved. solved: the moment the cloud on show was solved for. part: slices owed. lagT: how far the moment on show lags the clock
let fx=null,debt=0,solved=0,part=0,lagT=0;
const snap=()=>({d:{...dom},phi,fA,fB,rA,rB}),back=s=>{Object.assign(dom,s.d);({phi,fA,fB,rA,rB}=s)};
const tick=dt=>{S.t+=dt;S.dets.forEach(D=>D.t+=dt);debt+=dt;pump();foStep(dt);if(Math.abs((last.sunT??0)-FO.sun)>60){last.sunT=FO.sun;last.sun=null}
  const f=fire.to;if(!f)return;const w=f.I?clamp(f.I/(f.I+fire.I*4+1),.05,1):0;if(f.q)fire.p=fire.I>0?fire.p.map((x,i)=>x+(f.q[i]-x)*w*.35):f.q;
  fire.I+=(f.I-fire.I)*.3;if(fire.I<1)fire.I=0;fire.r=Math.max(mix(fire.r,f.r,.05),f.m)};
function flush(){while(fx)slice()}
function simStep(dt){tick(dt);flush();begin(debt);flush();lagT=0}
// An old cloud is solved by the same fluid as a young one, until there is nothing left of it. age: seconds since its own lift ran out. From then on kh and kz (how hard the air stirs it) and vt (how fast its dust sinks)
// come in step by step. L0: how wide the box was then. gone: nothing left to see, so nothing left to solve
const LT={age:0,kh:0,kz:0,vt:0,L0:0,pk:0,wd:0,gone:false},ltReset=()=>Object.assign(LT,{age:0,kh:0,kz:0,vt:0,L0:0,pk:0,wd:0,gone:false});
function ageStep(){const t=eT(),b=lastRed;LT.age=Math.max(t-LATE,0);if(LT.age<=0||!b){LT.kh=LT.kz=LT.vt=0;return}if(!LT.L0)LT.L0=dom.L;
  // turbulence as clouds of this size meet on a lively day: sigma squared = half eps t cubed, with eps = 1e-4 m2/s3. Grains: those that could fall the height of the cloud in this time have done so
  const r=sstep(0,LATE,LT.age),sig=LT.wd=Math.max(LT.wd,(b.x1-b.x0)*.21,(b.z1-b.z0)*.21);LT.kh=r*.06*sig**(4/3);LT.kz=r*10;LT.pk=Math.max(LT.pk,top);LT.vt=r*Math.min(5,.4*LT.pk/t)}
const eT=()=>S.t-S.ep,late=()=>eT()>LATE;S.ep=0;
// above the air there is nothing to make a cloud of
const inSpace=()=>S.dets.length>0&&S.dets.every(D=>D.h>1.5e5);
// want: how far the clock should go for this picture, real: how many seconds the picture stays up
function advance(want,real){const all=()=>{tick(want);flush();debt=lagT=0;solved=S.t};
  if(!S.dets.length){tick(want);return}if(broken()||inSpace()){all();fire.I=0;fire.to=null;return}
  {const D=S.dets[0];if(S.dets.length<2&&D.type<2&&!D.chem&&D.t<D.ts*.3){tick(Math.min(want,D.ts/14));debt=0;solved=S.t;top=D.h+D.Rf*ballF(D);return}} // in the first instants only the ball of light grows, nothing flows yet

  if(LT.gone){all();fire.to=null;fire.I=0;return}
  // the longest step that stays true: a few cells of flow, a fraction of the ball's growth, and never so long that air which was pushed up and swings back (once round in five minutes) is caught at the wrong end of its swing
  const c=dom.L/N/umax,grow=S.dets.reduce((m,D)=>D.t<D.ts?Math.min(m,D.ts/14):m,1e9),lim=Math.min(3*c,grow,late()?12:20);
  // the graphics card can afford about sixty steps a second. When that is not enough the clock has to go slower
  const can=clamp(real*480,2,need>40?4:12)*(grow<1e8&&need<=40?2:1),w=Math.min(want,lim*can/8),d=clamp(Math.min(.7*c,grow*.6,Math.max(.12*c,.12*w/real)),w*8/can,lim); // no fewer than eight steps for every second that is watched, or the start of the rise comes out coarse
 
  tick(w);part=Math.min(part+w*8/d,can+1);
  for(;part>=1;part--){if(!fx){if(debt<=0)break;begin(Math.min(debt,lim*1.3))}slice()}
  const aim=1.5*d*sstep(1,2.5,S.dets[0].t/S.dets[0].ts);lagT+=clamp(aim-lagT,-.5*w,.5*w)}
function begin(dt){
  debt=Math.max(debt-dt,0);const old=snap();ageStep();domStep(dt);
  phi+=Math.min(dt*umax/dom.L*(S.kind==='vol'?26:8.5),.2);rA=0;rB=0;const pb=(phi+.5)%1,pp=simStep.pb??pb;
  if(phi>=1){phi-=1;rA=1;fA=4.6/dom.L}if(pb<pp){rB=1;fB=4.6/dom.L}simStep.pb=pb;
  if(eT()<=dt*1.5){rA=rB=1;fA=fB=4.6/dom.L}
  writeU(dt,G.US);fx={k:0,now:snap(),t:S.t-debt};back(old)}
function slice(){
  const k=fx.k++,e=dev.createCommandEncoder(),P=G.P,U=G.US;let c=e.beginComputePass();const w=N/8,wz=N/4,a=sw,b=1-sw;
  const sA=G.s[a],sB=G.s[b],v=G.v,m=G.mg;
  if(k===0){
    run(c,P.advect,{0:U,1:G.sC,2:v[0],3:sA,4:v[1],5:sB},w,w,wz)}
  if(k===1){
    run(c,P.div,{0:U,1:v[1],2:m[0].r},w,w,wz)}
  const sm=(l,n)=>{for(let i=0;i<n;i++){run(c,P.rb0,{0:U,1:l.p,2:l.r},Math.ceil(l.n/8),Math.ceil(l.n/8),Math.ceil(l.n/4));run(c,P.rb1,{0:U,1:l.p,2:l.r},Math.ceil(l.n/8),Math.ceil(l.n/8),Math.ceil(l.n/4))}};
  // two V-cycles for the pressure: down, up, down, up
  if(k===2||k===4)for(let i=0;i<m.length-1;i++){sm(m[i],2);const g=Math.ceil(m[i+1].n/4);run(c,P.restrict,{0:U,1:m[i].p,2:m[i].r,3:m[i+1].r,4:m[i+1].p},g,g,g)}
  if(k===3||k===5){sm(m[m.length-1],10);for(let i=m.length-2;i>=0;i--){run(c,P.prolong,{0:U,1:m[i].p,2:m[i+1].p},Math.ceil(m[i].n/8),Math.ceil(m[i].n/8),Math.ceil(m[i].n/4));sm(m[i],2)}}
  if(k===5){run(c,P.project,{0:U,1:v[1],2:m[0].p,3:v[0]},w,w,wz)}
  const q=N/16,x=sd,y=1-sd; // the spare displacement maps are not on screen yet, so they can be written early
  if(k===6){run(c,P.dA,{0:U,1:G.sC,2:v[0],3:G.dA[x],4:G.dA[y]},Math.ceil(q),Math.ceil(q),N/8);run(c,P.dB,{0:U,1:G.sC,2:v[0],3:G.dB[x],4:G.dB[y]},Math.ceil(q),Math.ceil(q),N/8)}
  if(k<7){c.end();dev.queue.submit([e.finish()]);return}
  // last slice: everything the renderer reads changes together
  back(fx.now);solved=fx.t;fx=null;
  sd=y;
  finish(e,c)}
function finish(e,c){const P=G.P,U=G.US,v=G.v,sB=G.s[1-sw],q=N/16;
  run(c,P.vkeep,{0:U,1:G.sC,2:v[0],3:G.vk},Math.ceil(q),Math.ceil(q),N/8);
  const o=Math.ceil(N/32);run(c,P.occ,{0:U,1:G.sC,2:v[0],3:sB,4:G.oc},o,o,o);
  run(c,P.light,{0:U,1:G.sC,2:sB,3:G.lt},Math.ceil(q),Math.ceil(q),N/8);
  for(let i=0;i<4;i++){run(c,P.glow,{0:U,1:G.sC,2:sB,3:G.gl[sg],4:G.gl[1-sg]},N/16,N/16,N/16);sg=1-sg}
  c.end();e.clearBuffer(G.red);c=e.beginComputePass();run(c,P.reduce,{0:U,1:G.oc,2:G.red},o,o,o);c.end();
  const rb=G.rb.find(r=>!r.busy);if(rb)e.copyBufferToBuffer(G.red,0,rb.b,0,64);
  dev.queue.submit([e.finish()]);sw=1-sw;
  if(rb){rb.busy=true;const g=gen,n=N/8,d={x:dom.x-dom.L/2,y:dom.y,z:dom.z-dom.L/2,L:dom.L};rb.b.mapAsync(1).then(()=>{const r=Float64Array.from(new Uint32Array(rb.b.getMappedRange()));rb.b.unmap();rb.busy=false;if(g!==gen)return;
    umax=Math.max(r[6]/16,4);const k=d.L/n;if(LT.age>LATE&&r[7]<40)LT.gone=true;if(r[3]||r[2]){for(let i=0;i<6;i++)r[i]=r[i]/64+.5;if(r[1]===.5&&r[0]===.5)r[0]=r[4]=r[1]=r[5]=n*.6;lastRed={x0:d.x+(n-r[0])*k,x1:d.x+r[1]*k,y0:d.y+(n-r[2])*k,y1:d.y+r[3]*k,z0:d.z+(n-r[4])*k,z1:d.z+r[5]*k};top=lastRed.y1-k*.5;if(r[13]||r[15])lastRed.cr=Math.min(r[13]-(n*64-r[12]),r[15]-(n*64-r[14]))/128*k+k*.5}
    // brightness-weighted centre of the hot gas, eased so the light never jumps
    const s=r[8];fire.to={I:s/2*k*k*.3,q:s>8?[d.x+r[9]*4/s*k,d.y+r[10]*4/s*k,d.z+r[11]*4/s*k]:null,r:lastRed?(lastRed.y1-lastRed.y0)*.22:0,m:k*1.5}},()=>{rb.busy=false});}}

/* ---------- what the viewer feels ---------- */
// t: seconds since the shock passed the camera, w: wind vector, q: heat dose cal/cm2, qr: its rate, need: seconds of real time still owed
const OB={w:[0,0,0],t:-1,dp:0,q:0,qr:0,dust:0,shim:0,conc:0,dtP:0,rs:1,need:0,after:0,kd:0,kv:[0,0],eta:-1,seis:0,wind:0,lastT:0,o:[0,1]};
function resetObs(){Object.assign(OB,{w:[0,0,0],t:-1,dp:0,q:0,qr:0,dust:0,shim:0,conc:0,rs:1,need:0,after:0,kd:0,kv:[0,0],eta:-1,seis:0,wind:0,lastT:0})}
// how much of a blow gets through to somebody inside: to the ears, to the legs, to the floor under them
const ROOMK={car:[.8,0,1],house:[.8,.5,1],office:[.8,.7,1],base:[.45,.25,.8],bunk:[.12,.04,.45]},roomRm=()=>inRoom()?[RM.O[0],RM.O[2],Math.cos(RM.yaw),Math.sin(RM.yaw),RM.b.ext.w,RM.b.ext.d,RM.k==='office'?RM.O[1]:-5,RM.b.sunk?2:1]:[0,0,1,0,0,0,0,0];
const near=()=>!away()&&last.c&&last.c.p[1]-groundY(last.c.p[0],last.c.p[2])<260;
const bwind=(dp,t,W)=>{if(t<0)return 0;const u=243*dp/Math.sqrt(1+.857*dp),td=.45*Math.cbrt(Math.max(W,.001))*(dp+.01)**-.2,x=t/td;return x<1?u*(1-x)*Math.exp(-.8*x):x<4.5?-.24*u*Math.sin(Math.PI*(x-1)/3.5):0};
function observe(p,dt){
  OB.w=[0,0,0];OB.t=-1;OB.dp=0;OB.q=0;OB.qr=0;OB.dust=0;OB.eta=1e9;OB.seis=0;let last_=-1;
  for(const D of S.dets){const v=[p[0]-D.x,p[1]-D.h,p[2]-D.z],d=V.len(v),a=tabAt(D.T,d,0),dp=tabAt(D.T,d,1),t=D.t-a,h=Math.hypot(v[0],v[2])||1,o=[v[0]/h,v[2]/h];
    if(D.type<2){const hc=D.h+D.Rf,Q=2.78e6*D.W*D.thK/(d*d)*Math.exp(-d/(18000*(1+hc/1500)))*(1-.97*sstep(horizon(Math.max(hc-D.Rf,30)),horizon(hc+D.Rf),d-horizon(Math.max(p[1],2)))),tm=2.5*D.tmax,e=Math.exp(-D.t/tm);OB.q+=Q*(1-e);OB.qr+=Q*e/tm}
    OB.eta=Math.min(OB.eta,t<0?-t:1e9);
    const ts=D.t-d/3200;if(ts>0&&t<1)OB.seis+=Math.min(.35,.9*Math.sqrt(dp))*(D.type?1.5:1)*Math.exp(-ts*.35)*(1-Math.exp(-ts*3));
    if(t>0){if(dp>OB.dp){OB.dp=dp;OB.t=t;OB.o=o}const w=bwind(dp,t,D.W);OB.w[0]+=o[0]*w;OB.w[2]+=o[1]*w;
      const r=h/Math.max(D.Rd*4.2,1),s=Math.max(0,1.22-r)**1.4;if(D.Rd&&D.type<2&&p[1]<30+D.Rd*.04)OB.dust+=s*Math.exp(-t/(8+16*s))*D.dust*(1+1.6*Math.exp(-t*7))*.045}
    last_=Math.max(last_,t)}
  OB.wind=Math.hypot(OB.w[0],OB.w[2]);OB.after=S.dets.length?S.dets.reduce((m,D)=>Math.min(m,D.t-tabAt(D.T,Math.hypot(p[0]-D.x,p[1]-D.h,p[2]-D.z),0)),1e9)-14:0;
  // stay in real time until 14 s after the last shock has gone by, unless it is absurdly far off
  OB.need=S.dets.length&&OB.after<0&&OB.eta<90||S.queue.length?1:S.dets.length&&OB.after<0&&OB.eta>1e8?1:0;
  OB.shim=clamp(OB.qr*.12,0,1)+clamp((OB.q-8)*.02,0,.25)*Math.exp(-Math.max(S.t-20,0)/60);
  const ds=Math.max(S.t-OB.lastT,0);OB.nP=clamp(Math.ceil(ds/.05),1,6);OB.dtP=Math.min(ds/OB.nP,.05);OB.lastT=S.t;if(!S.dets.length){OB.nP=1;OB.dtP=Math.min(dt,.04)}
  OB.conc*=Math.exp(-dt*.32);OB.kd=Math.max(0,OB.kd-dt);
  for(const D of S.dets)if(!D.felt){const d=Math.hypot(p[0]-D.x,p[1]-D.h,p[2]-D.z);if(D.t>=tabAt(D.T,d,0)){D.felt=true;const dp=tabAt(D.T,d,1),o=[(p[0]-D.x)/d,(p[2]-D.z)/d];
    const rm=inRoom()&&RM.in,IN=rm?ROOMK[RM.k]:[1,1,1];cam.shake=Math.min(1.6,cam.shake+(dp*6+.03)*IN[2]*(S.film?.5:1));if(!away()&&!CALM&&!S.film){OB.conc=Math.max(OB.conc,sstep(.06,.55,dp*IN[0]));if(dp*IN[1]>.10&&S.cam==='ground'){OB.kd=Math.min(2+dp*IN[1]*9,6.5);OB.kt=OB.kd}OB.kv=[o[0]*Math.min(dp*38,24),o[1]*Math.min(dp*38,24)]}
    hit(dp,d,D.W,D);if(inRoom()){ // the house takes the shock whether you are in it or out on the ground beside it; outside, it is the open air that throws you
      const k=rm?IN[1]*.35:.35;RM.kx=toRm([OB.kv[0]*k,0,OB.kv[1]*k]);RM.kx=[RM.kx[0],RM.kx[2]];OB.kv=[0,0];roomHit(dp,o)}}}
}
/* ---------- uniforms ---------- */
// mountains stand further back for bursts big enough to reach them
const farK=()=>clamp(Math.cbrt(Math.max(S.W,...S.dets.map(D=>D.W))/1000),1,4);
const CP=[0,0,0,0,0],CV=[0,0,0,0,0];
// in the first instants the ball is tiny, and no surface can throw out more light than its glow times its size
const eye=(D,I,r)=>D.chem?Math.min(I,90*(D.T0/2.6)**4*r*r):mix(Math.min(I,9000*Math.PI*r*r),I,sstep(.002,.03,D.t));
const ballF=D=>{if(D.X.slow)return Math.min(D.t/D.ts,1)**.55;const f=Math.min(D.t/D.ts,1)**.4;return f*(1+.6*(1-f)**3)*Math.min(1,(D.t/3e-7)**.8)};
let frame=0,pvp=new Float32Array(16),last={};
// The shock that the ground sends back seems to come from a point as deep below it as the burst is above. How fast it throws the thin gas of the ball up, m/s:
// speed of the air behind that shock x ln(density of the air / of the ball), less what the tail of the wave takes back, which is most of it. KICK is fitted to measured rise speeds.
// A ball that sits on the ground has swallowed its own reflection, one far up is out of reach
const KICK=.03;
function kickOf(){const D=S.dets.filter(D=>D.type<2&&!D.X.vol&&!D.X.slow&&D.t<D.ts*1.5).pop();if(!D||D.h>3e4)return 0;const H=D.h,R=D.Rf,dp=tabAt(D.T,2*H+1,1);
  return KICK*340*(5*dp/7)/Math.sqrt(1+6*dp/7)*(D.chem?1.9:3.5)*R/(2*H+R)*sstep(.12,.55,H/R)}
// how much smoke hides. A young cloud is drawn thicker than its grams would make it, because the grid cannot hold its solid billows. An old one has none left, and counts for what it weighs
const veil=R=>{const a=5.5*Math.min(Math.max(1,(LT.L0||dom.L)/(7.5*R))**1.8,14);return a**(1-sstep(0,LATE*3,LT.age))};
function writeU(dt,to=G.U){
  const u=ubuf,s=last.sun??(last.sun=sunState()),c=last.c;if(!c)return;
  const set=(i,a,w)=>{u[i*4]=a[0];u[i*4+1]=a[1];u[i*4+2]=a[2];u[i*4+3]=w};
  // the shaders work out every place relative to the eye (rel in 1_common.js), so the picture's matrix only turns and does not shift
  u.set(c.vp,0);u[12]=u[13]=u[15]=0;u[14]=c.near;set(4,c.r,c.tx);set(5,c.u,c.ty);set(6,c.f,c.near);u.set(pvp,28);if(to===G.U)shiftVp(u);
  set(11,c.p,clk);set(12,c.p,frame);u.set([R.w,R.h,R.vw,R.vh],52);
  set(14,s.d,s.E);set(15,s.c0,s.night?1:0);set(16,s.c1,skyNow()[4]);set(17,s.am,[.35,.18,.08,.8,.1][S.env]);
  const h=dom.L/N;set(18,[dom.x-dom.L/2,dom.y,dom.z-dom.L/2],h);set(19,[dom.ox-dom.oL/2,dom.oy,dom.oz-dom.oL/2],dom.oL/N);
  u.set([dt,S.t,N,S.dets.length, S.env,Math.max(S.rh,S.cloud==='rain'?.85:0,FO.rain*.85),...wind2()],80);
  const wA=1-Math.abs(2*phi-1);let W=0;S.dets.forEach(D=>W=Math.max(W,D.W));const cool=.15/(6.5*clamp(W,.005,1e7)**.4);
  u.set([fA,wA,rA,fB, 1-wA,rB,cool,window.__HA??.12],88);
  {const q=!S.dets.length&&INC.length?incHead(INC[0]):null;q?set(24,q.p,q.I):set(24,fire.p,fire.I)}
  const mR=S.dets.reduce((m,D)=>Math.max(m,D.Rf),1),vm=S.dets.reduce((m,D)=>Math.max(m,4.5*Math.sqrt(9.8*D.Rf)+20,D.type>1?D.V*1.8:0,D.X.vol?D.X.vol.v*1.9:0),20);
  let ref=0;S.dets.forEach(D=>{const dp=tabAt(D.T,frontR(D.T,D.t),1);ref=Math.max(ref,clamp(dp*3,0,1)*(D.type<2?1:.5)*(D.chem?.5:1))});
  const K=window.__K??150;u.set([S.ev-(S.bomb&&S.dets.length?2.6*sstep(.03,.005,S.t):0),last.dtR??.016,ref,vm, dom.L*.02,veil(mR),QUAL[S.q].st,K, tropY(),(S.dets.some(D=>D.type>1||D.Rf>2e4)?-9:9)*dom.L/K,1.6*Math.sqrt(9.8/mR)*(window.__CF??0),S.rings?1:0, surfT(),fire.r,farK(),0, ...OB.w,OB.t, OB.dp,OB.qr,OB.q,OB.dust, near()?1:0,OB.shim,OB.conc,OB.dtP, OB.rs,groundY(c.p[0],c.p[2]),Math.exp(-(last.dtR||.016)/6.5),away()?0:1],100);
  for(let i=0;i<MAXD;i++){const D=S.dets[i],o=132+i*DF;if(!D){u.fill(0,o,o+DF);u[o+3]=-1;continue}
    const tau=D.t/D.tmax,t2=tau*tau,P=D.type<2&&tau<60?D.Pmax*(2*t2/(1+t2*t2)+.5*Math.exp(-((tau/.04)**2)))*Math.exp(-Math.max(0,tau-1.2)/2.6):0,f=ballF(D),Rs=frontR(D.T,D.t),dp=tabAt(D.T,Rs,1);
    const wl=D.type===2?0:D.h<20000?clamp((S.rh-.30)/.5,0,1)*sstep(.75,.35,dp)*sstep(.085,.17,dp):0;
    u.set([D.x,D.h,D.z,D.t, D.W,D.Rf,Rs,D.Rd, eye(D,P*.35/(4*Math.PI)/100,D.Rf*f),D.type,D.type===3?D.vent:D.couple,wl, D.crater,D.dust,D.ts,D.seed, D.Rf*f,D.type>1||D.t>=D.ts*1.3||D.X.slow?0:D.chem?D.T0*(1.3-.35*Math.min(D.t/D.ts,1)):3.3-.9*sstep(.5,3,tau)+5.2*Math.sqrt(P/D.Pmax)+2.5*Math.exp(-tau*9),D.type<2?D.Rfire:D.V,D.type<2?0:D.Rc,
      D.T0,D.cool,D.soot,D.thK, ...D.smoke, 2.5*D.tmax,D.X.vol?-D.X.vol.st:D.flat,D.sp,D.sm],o);}
  {const o=132+MAXD*DF+52,k=skyNow(),b=lastRed,D=S.dets[0],cp=CP;
    if(D&&b&&D.type<2&&eT()>1){const r=Math.min((b.x1-b.x0)*.5,(b.z1-b.z0)*.5,Math.max(b.y1*.42,D.Rf*1.1))*.9,g=[(b.x0+b.x1)/2,(b.z0+b.z1)/2,b.y1,r,Math.max(b.cr||r,D.Rf*.6)];
      // follow position and speed together, so a steady climb is tracked without lag and a step in the measurement never shows
      if(!cp[3]){g.forEach((x,i)=>{cp[i]=x;CV[i]=0})}else if(to===G.U&&dt>0){const w=1.5*Math.sqrt(9.8/D.Rf),n=Math.ceil(Math.min(dt,9)*w/.2),h=Math.min(dt,9)/n;for(let q=n;q--;)g.forEach((x,i)=>{const e=x-cp[i];CV[i]+=w*w*e*h;cp[i]+=(CV[i]+2*w*e)*h})}}else if(!D)cp.fill(0);
    const lz=Math.exp(-LT.age/900);
    u.set([k[0],k[1],k[2],gloom(), k[3],FO.rain,FO.ash,Math.min(FO.black,FO.rain>0?1:0), cp[0],cp[1],cp[2],cp[3]*lz>60?cp[3]*lz:0, FO.n||FO.dirty?1:0,S.paint?1:0,0,TRF.x, ...FE,Math.random()*6.2832],o);
    u.set([0,1,LT.age,Math.min(LT.age/1500,1), 0,0,0,0, 0,0,0,0, 0,0,0,cv.width],o+20)}
  {const k=bombKind(),B=bombBox(k),q=bombAt(k),D=S.dets[0],R_=D&&D.type<2?D.Rf*ballF(D):0,o=132+MAXD*DF+88,sp=D&&k===0?sstep(2e-5,8e-5,D.t)*sstep(6e-3,2.5e-3,D.t):0,g=sp?R_*2.2:0;
    u.set([k,k===20?['ice','stone','iron'].indexOf(S.asM):Math.abs(S.h),modelS(k),R_, g?Math.min(B.b[0],0):B.b[0],Math.max(B.b[1],g),Math.max(B.b[2],g),Math.max(B.b[3],g), ...q,D?1+(sp?.5+.5*sp:0):0],o)}
  {const o=132+MAXD*DF+100,A=axes(S.lat,S.lon),y=Math.max(c.p[1],1.5),q=c.q,B=boxE([dom.x-dom.L/2,dom.y,dom.z-dom.L/2],[dom.x+dom.L/2,dom.y+dom.L,dom.z+dom.L/2]),w=worldFx();
    u.set([...c.pE,RE, ...q, A.e[0],A.u[0],A.s[0],Math.sqrt(y*(2*RE+y))/(RE+y), A.e[1],A.u[1],A.s[1],(S.t/3600+FO.sun/3600)*.0011, A.e[2],A.u[2],A.s[2],5.5, ...s.T,10, ...turnJ(s.T,q,-1),s.night?sstep(2e4,9e4,y):1, ...B[0],0, ...B[1],[3e4,1.3e4,3e4,3e4,2.6e4][S.env], ...w.gx, w.gy[0],w.gy[1],window.__RO??kickOf(),window.__SG??.029, LT.kh,LT.kz,LT.vt,cv.height, ...volc(),Math.min(1,S.dets[0]?.X.vol?S.dets[0].X.vol.li*sstep(8,40,S.t)*sstep(LATE+900,LATE,eT()):0),S.dets[0]?.X.vol?.v||0, ...aur(), ...roomRm()],o);
    // the rows above are the axes one by one, the shader wants them as columns
    for(const[i,v]of[[8,A.e],[12,A.u],[16,A.s]]){u[o+i]=v[0];u[o+i+1]=v[1];u[o+i+2]=v[2]}
    const M=hmSync(),f=Math.fround;u.set([c.p[0]-f(c.p[0]),c.p[1]-f(c.p[1]),c.p[2]-f(c.p[2]),HM.wood, HM.x,HM.z,HM.c,HM.n, M[0],M[1],G.P.ter?0:1,0],o+64)}
  if(to===G.U){shadowCams(u,s.d);u[132+MAXD*DF+51]=S.t-lagT-solved}dev.queue.writeBuffer(to,0,u);}
// light cameras: [close, far, burst], flat projections that follow the viewer in whole texels
const SHL=[0,0,0];
function shadowCams(u,sd){
  const c=last.c,o=132+MAXD*DF,nr=near(),p=c.p,f=c.f;SHL.fill(0);u.fill(0,o,o+52);
  if(S.env!==1&&!(S.env===4&&nr))return;
  const put=(i,d,q,r,bias)=>{const a=V.norm(V.cross(Math.abs(d[1])>.95?[1,0,0]:[0,1,0],d)),b=V.cross(d,a),tx=2*r/G.smN,x=Math.round(V.dot(a,q)/tx)*tx,y=Math.round(V.dot(b,q)/tx)*tx,Z=Math.max(12000,2.4*r/Math.max(d[1],.06)); // deep enough for a low sun raking across the whole square
    u.set([a[0]/r,b[0]/r,-d[0]/Z,0,a[1]/r,b[1]/r,-d[1]/Z,0,a[2]/r,b[2]/r,-d[2]/Z,0,-x/r,-y/r,.5+V.dot(d,q)/Z,1],o+i*16);u[o+48+i]=bias*12000/Z;SHL[i]=1};
  const fl=V.norm([f[0],0,f[2]]),at=k=>[p[0]+fl[0]*k,0,p[2]+fl[2]*k],gy=groundY(p[0],p[2]),H=p[1]-gy,forest=S.env===4;
  if(sd[1]>.02){
    if(nr){const r=clamp(H*1.2,forest?60:75,260);put(0,sd,V.add(at(r*.7),[0,gy,0]),r,.08+r*.0012)}
    if(forest)put(1,sd,V.add(at(330),[0,gy,0]),620,1);
    else{const r=clamp(H*1.7,1100,5200),k=f[1]<-.02?Math.min(H/-f[1],r*3):r;put(1,sd,at(k*Math.hypot(f[0],f[2])*(f[1]<-.02?1:.75)),r,r*.0016)}}
  if(nr){const D=[...S.dets].reverse().find(D=>D.type<2&&D.t<D.tmax*50),l=D?[D.x,Math.max(D.h,D.Rf*.45),D.z]:fire.I>0?fire.p:null;
    if(l){const v=V.sub(l,p),d=V.norm([v[0],Math.max(v[1],V.len(v)*.02),v[2]]);const r=forest?230:420;put(2,d,V.add(at(r*.45),[0,gy,0]),r,.3)}}}
// CPU copy of the terrain shader, so the camera stays above ground
const fr=x=>x-Math.floor(x),hh=(x,y)=>{let a=fr(x*.1031),b=fr(y*.1031),c=a;const d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33);a+=d;b+=d;c+=d;return fr((a+b)*c)};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return mix(mix(hh(i,j),hh(i+1,j),f),mix(hh(i,j+1),hh(i+1,j+1),f),g)};
function groundY(x,z){const r=Math.hypot(x,z),[vh,vr]=volc(),vy=vh&&r<vr?vh*((1-r/vr)**1.7-.16*Math.exp(-r*r/(vr*vr*.0025))):0;const R0=(S.env===1?34000:26000)*farK();
  const m=r*1.25<=R0?0:sstep(R0,R0*2.2,r*(.8+.45*vn(x/21000+3,z/21000+3)));let h=0;
  const fb=(p,q)=>{let a=.5,s=0;for(let i=0;i<4;i++){s+=a*vn(p,q);a*=.5;[p,q]=[1.6*p-1.2*q+9.1,1.2*p+1.6*q+9.1]}return s};
  if(S.env!==1&&S.env!==2&&r>1500&&m<1)h=sstep(1500,9000,r)*22*(fb(x/1800,z/1800)-.5);
  if(m>0){const[R,A]=hmAt(x,z);let p=x/11500+5,q=z/11500+5,a=.5,w=1,s=0;for(let i=0;i<6;i++){const n=(1-Math.abs(vn(p,q)*2-1))**2;s+=a*n*w;w=clamp(n*1.6,0,1);a*=.5;[p,q]=[1.6*p-1.2*q+17.3,1.2*p+1.6*q+17.3]}
    const y=R+A*s*1.25+Math.min(110,.6*A)*fb(x/2600,z/2600);h=S.env===2?Math.max(0,m*y-1):mix(h,y,m)}
  return h+vy;}
const dirOf=(y,p)=>[Math.sin(y)*Math.cos(p),Math.sin(p),Math.cos(y)*Math.cos(p)],wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const eyeH=()=>[1.75,1.75,6,1.75,1.75][S.env];
// on foot: stand in the road facing ground zero
const spot=a=>{let d=S.dist*1000;if(S.env===1||S.env===4){if(S.env===1){const k=Math.round(a/(Math.PI/2))*Math.PI/2;for(let i=0;i<12;i++){const x=Math.sin(k)*d,z=Math.cos(k)*d;if(Math.abs(riverD(x,z))>140&&!parkAt(x+20,z+20)&&!parkAt(x-20,z-20)&&boulD(x,z)>30)break;d+=60}}const q=S.env===4?(Math.cos(a)>=0?0:Math.PI):Math.round(a/(Math.PI/2))*Math.PI/2,o=S.env===1?2.6:.6;return[Math.sin(q)*d+Math.cos(q)*o,Math.cos(q)*d-Math.sin(q)*o]}return[Math.sin(a)*d,Math.cos(a)*d]};
function setCam(m){ // keep the current viewpoint where the new mode allows it, ease the rest
  S.bomb=false;const hi=/planet|iss/,pl=hi.test(m)||hi.test(S.cam);if(last.c){cam.bl=1;cam.bd=pl?1.8:.7;cam.bp=last.c.p.slice();cam.bf=last.c.f.slice();cam.br=V.norm(last.c.r)}
  const p=cam.p,f=last.c?.f||[0,0,-1],was=S.cam;S.cam=m;cam.vel=[0,0,0];
  if(m==='fly'){cam.gfy=cam.fy=Math.atan2(f[0],f[2]);cam.gfp=cam.fp=Math.asin(clamp(f[1],-1,1));cam.aim=false}
  if(m==='ground'){const a=was==='orbit'?cam.yaw:Math.atan2(p[0],p[2]);cam.gp=spot(a);cam.aim=true}
  if(m==='planet'){if(was!=='planet'){const a=Math.max(last.c?.p[1]||0,S.dets.length?Math.max(...S.dets.map(D=>D.Rf*5),top*4,0):0);Object.assign(cam.pl,{la:S.lat,lo:S.lon,gla:S.lat,glo:S.lon,alt:Math.max(a,1.1e7)});cam.pl.galt=cam.pl.alt}}
  if(m==='iss'){cam.iss=0;cam.aim=true;FOV.iss=issLens()}
  if(m==='orbit'&&hi.test(was)){Object.assign(cam,{gyaw:cam.yaw,gpitch:cam.pitch,gzoom:1,zoom:1,gpan:[0,0,0],pan:[0,0,0]});S.follow=true}
  else if(m==='orbit'){const d=[p[0]-cam.tx,p[1]-cam.ty*.35-8,p[2]-cam.tz];cam.gyaw=cam.yaw=Math.atan2(d[0],d[2]);cam.gpitch=cam.pitch=clamp(Math.asin(clamp(d[1]/(V.len(d)||1),-1,1)),-.02,1.5);cam.gzoom=cam.zoom=1;cam.gpan=[0,0,0];cam.pan=[0,0,0];S.follow=true}
}
function recenter(){if(S.cam==='orbit'){cam.gzoom=1;cam.gpan=[0,0,0];S.follow=true}else cam.aim=true;}
function camera(dt){hmSync();
  const D=S.dets[0],b=lastRed,ez=r=>1-Math.exp(-dt*r),k=ez(1.2),e=ez(14);
  if(S.follow||!D){
    let want=S.dist*1000;if(S.cam==='orbit'&&D&&b)want=Math.max(want,Math.max(b.y1,(b.x1-b.x0)*.95)*1.75);
    if(broken())want=4.2*RE+Math.min(D.t*2500*Math.sqrt(D.W/BREAK),2e8);
    cam.scale+=(want-cam.scale)*k;
    const ty=broken()?-RE*.8:D?Math.max(b?b.y1*.46:0,Math.max(D.h,0)*.8):Math.max(S.h,0)*.6+S.dist*35;cam.ty+=(ty-cam.ty)*k;
    if(b){cam.tx+=((b.x0+b.x1)/2-cam.tx)*k;cam.tz+=((b.z0+b.z1)/2-cam.tz)*k}else if(!D){cam.tx*=1-k;cam.tz*=1-k}}
  const ax=clamp((K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+STK.x,-1,1),az=clamp((K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)+STK.y,-1,1),ay=clamp((K.KeyE?1:0)-(K.KeyQ?1:0)+STK.up,-1,1),fast=K.ShiftLeft||K.ShiftRight?5:K.ControlLeft?.2:1;
  let p,f,rr=null;
  if(S.bomb){ // close to the bomb, then backing away at the pace of the fireball
    const k=bombKind(),B=bombBox(k),q=bombAt(k),R_=D&&D.type<2?D.Rf*ballF(D):0;cam.yaw+=(cam.gyaw-cam.yaw)*e;cam.pitch+=(cam.gpitch-cam.pitch)*e;cam.bz+=(cam.gbz-cam.bz)*ez(9);
    const d=Math.max(B.v*cam.bz,R_*3.3*Math.min(cam.bz,1.6)),cp=Math.cos(cam.pitch),tg=[q[0],q[1]+(B.up||0)*sstep(1.2,.3,R_/B.v),q[2]];
    p=[tg[0]+Math.sin(cam.yaw)*cp*d,tg[1]+Math.sin(cam.pitch)*d,tg[2]+Math.cos(cam.yaw)*cp*d];p[1]=Math.max(p[1],groundY(p[0],p[2])+Math.min(1.2,d*.2));f=V.norm(V.sub(tg,p));cam.nr=clamp(d*.03,.03,.5)}
  else if(S.cam==='planet'){cam.nr=.5;planetStep(dt);({p,f,r:rr}=planetPose())}
  else if(S.cam==='orbit'){cam.nr=.5;
    const r=[Math.cos(cam.yaw),0,-Math.sin(cam.yaw)],q=[-Math.sin(cam.yaw),0,-Math.cos(cam.yaw)],sp=cam.scale*cam.gzoom*.7*fast*dt;
    if(ax||az||ay)cam.gpan=V.add(cam.gpan,V.add(V.add(V.mul(r,ax*sp),V.mul(q,az*sp)),[0,ay*sp,0]));
    cam.yaw+=(cam.gyaw-cam.yaw)*e;cam.pitch+=(cam.gpitch-cam.pitch)*e;cam.zoom+=(cam.gzoom-cam.zoom)*ez(9);cam.pan=cam.pan.map((x,i)=>x+(cam.gpan[i]-x)*e);
    const pt=cam.pitch,d=cam.scale*cam.zoom,cp=Math.cos(pt),tg=V.add([cam.tx,cam.ty,cam.tz],cam.pan);
    // this view is laid out in straight space, so from far off the planet curves away under it
    const pS=[tg[0]+Math.sin(cam.yaw)*cp*d,cam.ty*.35+cam.pan[1]+Math.sin(pt)*d+8,tg[2]+Math.cos(cam.yaw)*cp*d];p=unbJ(pS);
    p[1]=Math.max(p[1],groundY(p[0],p[2])+(S.env===1?40+(250*sstep(1800,500,d)+60*sstep(4000,1800,d))*sstep(1500,700,Math.hypot(tg[0],tg[2])):S.env===4?45:4)); // close in, look down over the roofs
    // never park the view inside a closed cloud deck: ease to just under it or just over it
    {const s=skyNow(),a=s[1]-130,b=s[1]+s[2]+130,y=p[1],g=s[3]>1&&S.follow&&y>a&&y<b?(y<(a+b)/2+(cam.av>0?-200:200)?a-y:b-y):0;cam.av=(cam.av||0)+(g-(cam.av||0))*ez(2.5);p[1]+=cam.av}
    {const q=frameAt(p);f=turnJ(V.norm(V.sub(tg,bendJ(p))),q,-1);rr=turnJ([Math.cos(cam.yaw),0,-Math.sin(cam.yaw)],q,-1)}}
  else{cam.nr=.5;
    const walk=S.cam==='ground',rm=inRoom(),f0=dirOf(cam.fy,cam.fp),fl=walk?V.norm([f0[0],0,f0[2]]):f0,r=V.norm(V.cross(f0,[0,1,0]));
    const base=walk?5:(25+Math.max(cam.p[1]-groundY(cam.p[0],cam.p[2]),0)*.8)*S.fly;
    let m=V.add(V.mul(fl,az),V.mul(r,ax));if(!walk)m[1]+=ay;const n=V.len(m);m=n>1?V.mul(m,1/n):m;
    if(!rm){const gv=V.mul(m,base*fast),a=ez(n?7:10);cam.vel=cam.vel.map((x,i)=>x+(gv[i]-x)*a);if(!n&&V.len(cam.vel)<.02)cam.vel=[0,0,0]} // come to a real stop. In a room the walk is worked out in the room's own directions
    if(rm){cam.nr=.035;p=roomWalk(dt,f0,r,az,ax,fast)}
    else if(walk){cam.gp[0]+=cam.vel[0]*dt;cam.gp[1]+=cam.vel[2]*dt;const q=n&&bump(cam.gp[0],1,cam.gp[1],.45);if(q)cam.gp=q;if(n){S.dist=clamp(Math.hypot(...cam.gp)/1000,.01,1e6);show1('dist')}p=[cam.gp[0],groundY(...cam.gp)+eyeH()+(n>.1?Math.abs(Math.sin(performance.now()/190))*.05:0),cam.gp[1]]}
    else if(S.cam==='iss'){cam.vel=[0,0,0];if(!S.paused)cam.iss+=dt;p=issAt(cam.iss)}
    else{p=V.add(cam.p,V.mul(cam.vel,dt));const q=V.len(cam.vel)<120&&V.len(cam.vel)>.01&&bump(p[0],p[1],p[2],1.2);if(q){p[0]=q[0];p[2]=q[1]}p[1]=clamp(p[1],groundY(p[0],p[2])+2,4e5)}
    if(cam.aim){const g=turnJ(V.norm(V.sub(bendJ([cam.tx,Math.max(D?cam.ty:Math.max(S.h,0)*.8,eyeH()+S.dist*55),cam.tz]),bendJ(p))),frameAt(p),-1);cam.gfy=cam.fy+wrap(Math.atan2(g[0],g[2])-cam.fy);cam.gfp=Math.asin(clamp(g[1],-1,1))+(S.cam==='iss'?.0012*FOV.iss:.02)}
    const q=cam.aim?ez(5):ez(26);cam.fy+=(cam.gfy-cam.fy)*q;cam.fp+=(cam.gfp-cam.fp)*q;f=dirOf(cam.fy,cam.fp)}
  cam.p=p;
  if(cam.bl>0){cam.bl=Math.max(0,cam.bl-dt/cam.bd);const q=cam.bl*cam.bl*(3-2*cam.bl),lh=(a,b)=>Math.exp(mix(Math.log(Math.max(a,1)),Math.log(Math.max(b,1)),q)),y=cam.bd>1?lh(p[1],cam.bp[1]):mix(p[1],cam.bp[1],q); // between street and space the height changes by the same factor every moment
    const w=cam.bd>1?clamp((y-p[1])/(cam.bp[1]-p[1]||1),0,1):q;p=[mix(p[0],cam.bp[0],w),y,mix(p[2],cam.bp[2],w)];f=V.norm(V.add(V.mul(f,1-q+1e-3),V.mul(cam.bf,q)));if(rr||cam.bd>1&&cam.br){const a=rr||V.norm(V.cross(f,[0,1,0]));rr=cam.br?V.add(V.mul(a,1-q+1e-3),V.mul(cam.br,q)):a}}
  observe(S.bomb?[S.dist*1000,50,0]:p,dt);
  const gs=S.cam==='ground',tq=performance.now()/1000,n1=(a,b)=>Math.sin(tq*a+b)*.6+Math.sin(tq*a*1.73+b*2.1)*.4;let roll=0;
  if(S.bomb)cam.shake=0;else cam.shake*=Math.exp(-dt*(away()?1.1:.75));
  if(!CALM){
    const buf=away()?0:clamp(OB.wind/90,0,1.2)*(inRoom()&&RM.in?RM.open*.4:1),q=cam.shake+buf*.9+OB.seis*.22*(S.cam==='fly'?.2:1),sh=q*.026;
    f=V.norm(V.add(f,[n1(31,0)*sh,n1(37,1)*sh,n1(29,2)*sh]));roll=n1(19,3)*sh*1.6;
    if(!away()){const qk=inRoom()&&RM.in?.35:1;p=V.add(p,[n1(23,4)*q*.10*qk,n1(27,5)*q*.07*qk,n1(21,6)*q*.10*qk]);
      if(gs){if(inRoom()){const k=toRm([OB.kv[0],0,OB.kv[1]]);RM.kx[0]+=k[0]*dt*2.2;RM.kx[1]+=k[2]*dt*2.2}else{cam.gp[0]+=OB.kv[0]*dt;cam.gp[1]+=OB.kv[1]*dt}OB.kv=OB.kv.map(x=>x*Math.exp(-dt*3.2));
        // thrown to the ground, then back up
        if(OB.kd>0){const x=OB.kt-OB.kd,dn=sstep(0,.45,x)*sstep(0,1.6,OB.kd),side=Math.sin(OB.kt*7)>0?1:-1;p[1]-=((inRoom()?RM.b.h||.6:eyeH())-.38)*dn;roll+=side*.95*dn;f=V.norm(V.add(f,[0,.42*dn+.5*Math.sin(Math.min(x*5,Math.PI))*Math.exp(-x),0]))}}}
  }
  if(!inRoom())p[1]=Math.max(p[1],groundY(p[0],p[2])+.3);
  const r0=rr?V.norm(V.sub(rr,V.mul(f,V.dot(rr,f)))):V.norm(V.cross(f,[0,1,0])),u0=V.cross(r0,f),cr=Math.cos(roll),sr=Math.sin(roll),r=V.add(V.mul(r0,cr),V.mul(u0,sr)),u=V.sub(V.mul(u0,cr),V.mul(r0,sr)),ty2=Math.tan((cam.fov+=((inRoom()?FOV.room:FOV[S.cam])-cam.fov)*ez(8))*Math.PI/360),tx=ty2*R.w/R.h,near=cam.nr||.5,X=1/tx,Y=1/ty2;
  // everything up to here was level with the ground under the eye. The picture itself is taken in straight space
  const q=frameAt(p),pE=bendJ(p),a=turnJ(r,q),b2=turnJ(u,q),g=turnJ(f,q);
  const v=[a[0]*X,b2[0]*Y,0,g[0], a[1]*X,b2[1]*Y,0,g[1], a[2]*X,b2[2]*Y,0,g[2], -V.dot(a,pE)*X,-V.dot(b2,pE)*Y,near,-V.dot(g,pE)];
  // the last frame's view, taking places measured from where the eye is now, so that nothing trembles far out
  {const m=[...(last.c?last.c.vp:v)];for(let j=0;j<4;j++)m[12+j]+=m[j]*pE[0]+m[4+j]*pE[1]+m[8+j]*pE[2];pvp.set(m)}
  last.c={vp:v,r:V.mul(r,tx),u:V.mul(u,ty2),f,p,q,pE,tx,ty:ty2,near};}

/* ---------- frame ---------- */
let hs=0;
// the sky table changes only with these: height of the eye, damp, the dip of the horizon, the sun and moon. It is worked out again only when one of them moves
const SKYK=[45,85,435,447,56,57,58,59,63,448,449,450,451];
function render(dtR){
  if(S.bomb&&S.dets.length&&S.t>(S.dets[0].type>1?.01:Math.max(S.dets[0].tmax*1.6,.06))){setCam('orbit');sync()}
  last.dtR=dtR;clk+=Math.min(dtR,.1)*(S.dets.length?(S.paused?0:Math.min(1,speedNow())):1);resize();if(G.insEnv!==S.env+S.q)buildInst();roomSync();camera(dtR);sortTiles();cityTrees();traffic(Math.min(dtR,.1));cars();const ds=clamp(S.t-(render.t??S.t),0,2);render.t=S.t;if(inRoom())roomStep(ds,Math.min(dtR,.1));writeU(ds);if(inRoom())roomU(ds);
  const e=dev.createCommandEncoder(),P=G.P,U=G.U;let c;{let same=!!G.skK;const k=G.skK??=new Float32Array(SKYK.length);SKYK.forEach((j,i)=>{if(k[i]!==ubuf[j]){k[i]=ubuf[j];same=false}});if(!same){c=e.beginComputePass();run(c,P.skylut,{0:U,1:G.skyT},24,24);c.end()}}
  SHL.forEach((on,i)=>{if(!on)return;const v=G.shV??=new Float32Array(ubuf.length);v.set(ubuf);v.set(ubuf.subarray(132+MAXD*DF+i*16,132+MAXD*DF+i*16+16),0);v[132+MAXD*DF+103]=0;dev.queue.writeBuffer(G.SU[i],0,v);
    const q=e.beginRenderPass({colorAttachments:[],depthStencilAttachment:{view:G.smL[i],depthClearValue:1,depthLoadOp:'clear',depthStoreOp:'store'}}),w=(p,m,...n)=>{if(!p)return;q.setPipeline(p);q.setBindGroup(0,bg(p,m));q.setIndexBuffer(G.ibQ,'uint32');q.drawIndexed(...n)},B={0:G.SU[i],12:G.shk};
    if(S.env===4){const p=P.stree;if(p){q.setPipeline(p);q.setBindGroup(0,bg(p,{...B,21:G.hmV}));q.setIndexBuffer(G.ibQ,'uint32');for(const[a,n]of gridRuns(190,7,656,S.dets.length?95:35,...span(),lightPl(i)))q.drawIndexed(18,n,0,0,a)}}else{if(P.sbld){let f=true;for(const t of seen(inLight(i))){if(f){f=false;w(P.sbld,{...B,5:G.insB},36,thin(t),0,0,t.i)}else q.drawIndexed(36,thin(t),0,0,t.i)}}if(near()&&CT.n)w(P.sctree,{...B,5:G.ctB},2160,CT.n);if(i!==1){const C={...B,5:G.crB};w(P.slamp,C,216,384);if(CR.s)w(P.scar,C,798,CR.s,0,0,CR.n);for(const t of fallen(inLight(i))){const D=Math.hypot(t.x-last.c.p[0],t.z-last.c.p[2])-t.r;if(D<620)w(P.srub0,{...B,5:G.insB},600,t.n,0,0,t.i);if(D<260)w(P.srub1,{...B,5:G.insB},720,t.n,0,0,t.i)}}}q.end()});
  if(near()){c=e.beginComputePass();for(let i=0;i<(OB.rs?1:OB.nP||1);i++)run(c,P.part,{0:U,1:G.prt,12:G.shk,21:G.hmV},Math.ceil(G.np[S.q]/64));c.end();OB.rs=0}
  roomPre(e);
  let r=e.beginRenderPass({colorAttachments:[{...(R.ms?{view:R.ms,resolveTarget:R.sc}:{view:R.sc}),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,1]}],depthStencilAttachment:{view:R.dep,depthClearValue:0,depthLoadOp:'clear',depthStoreOp:'store'}});
  const d=(p,m,...n)=>{if(!p)return;r.setPipeline(p);r.setBindGroup(0,bg(p,m));if(n[0]%6)r.draw(...n);else if(n[0]){r.setIndexBuffer(G.ibQ,'uint32');r.drawIndexed(...n)}};
  // the stretches of a grid that can be seen, see gridRuns()
  const rows=(p,m,n,l)=>{if(!p||!l.length)return;r.setPipeline(p);r.setBindGroup(0,bg(p,m));r.setIndexBuffer(G.ibQ,'uint32');for(const q of l)r.drawIndexed(n,q[1],0,0,q[0])};
  roomDraw(r); // first, so that whatever its walls hide costs nothing
  d(P.sky,{0:U,3:G.nz,4:G.sR,10:G.skyT,11:G.sC,12:G.shk},3);
  const wreck=broken(),SM={16:G.smT,17:G.smS};let f0=true;if(G.nIns&&!wreck&&P.bld)for(const t of seen(inView())){if(f0){f0=false;d(P.bld,{0:U,5:G.insB,10:G.skyT,11:G.sC,12:G.shk,13:G.lt,...SM},36,thin(t),0,0,t.i)}else r.drawIndexed(36,thin(t),0,0,t.i)}
  const nr=near(),lo=S.q==='Low',NB={0:U,10:G.skyT,11:G.sC,12:G.shk,13:G.lt,...SM};
  if(nr&&(S.env===4||HM.wood>.05)){const TB={...NB,21:G.hmV};const V_=viewPl(),Y=span(),fl=S.dets.length?95:35;rows(P.tree0,TB,900,gridRuns(72,7,236,fl,...Y,V_));rows(P.tree1,TB,18,gridRuns(190,7,656,fl,...Y,V_));if(!lo)rows(P.grass,TB,18,gridRuns(128,.8,51,2,...Y,V_))}
  if(nr&&S.env===1){const n=lo?5:9;const C={...NB,5:G.crB};d(P.lamp,C,216,128*n);if(CR.h)d(P.car,C,1014,CR.h);if(CR.n>CR.h)d(P.car,C,798,CR.n-CR.h,0,0,CR.h);if(CT.n)d(P.ctree,{...NB,5:G.ctB},2160,CT.n)}
  if(!S.dets.length||S.ep===0&&S.dets[0].t<(S.dets[0].chem?S.dets[0].ts*.5:8e-3)){const k=bombKind(),q=bombAt(k);if(S.num<2&&S.kind!=='vol'&&Math.hypot(last.c.p[0]-q[0],last.c.p[1]-q[1],last.c.p[2]-q[2])<Math.max(4000,bombBox(k).v*9))d(P.bomb,{0:U,10:G.skyT,11:G.sC},36)}
  if(nr&&S.dets.length&&S.env!==2)d(P.pchunk,{0:U,1:G.prt,10:G.skyT,11:G.sC,13:G.lt,...SM},36,5000);
  if(S.fleet&&S.env===2)d(P.ship,{0:U,10:G.skyT,11:G.sC,13:G.lt},360,26);
  if(S.env===1)for(const t of fallen(inView())){const D=Math.hypot(t.x-last.c.p[0],t.z-last.c.p[2]),B={...NB,5:G.insB};if(D-t.r<620)d(P.rub0,B,600,t.n,0,0,t.i);if(D-t.r<260)d(P.rub1,B,720,t.n,0,0,t.i);if(D+t.r>620)d(P.rub2,B,54,t.n,0,0,t.i)}
  const EA={18:G.eaA,19:G.eaB,20:G.sE};if(!wreck){const ter=inRoom()&&RM.b.sunk&&P.terC||P.ter;d(ter,{21:G.hmV,0:U,3:G.nz,4:G.sR,10:G.skyT,11:G.sC,12:G.shk,13:G.lt,...SM,...EA},0);if(ter){r.setIndexBuffer(G.ibT,'uint32');r.drawIndexed(512*326*6)}}
  if(wreck)d(P.shard,{0:U,3:G.nz,4:G.sR,18:G.eaA,20:G.sE},54,2400);else d(P.globe,{0:U,3:G.nz,4:G.sR,10:G.skyT,11:G.sC,12:G.shk,...EA},3);r.end();
  c=e.beginComputePass();const clouds=P.march;if(clouds)run(c,clouds,{0:U,1:G.s[sw],2:G.dA[sd],3:G.nz,4:G.sR,5:G.dB[sd],6:G.lt,7:G.gl[sg],8:G.oc,9:R.dep,10:G.skyT,11:G.sC,12:G.vk,14:R.vo,15:R.vd},Math.ceil(R.vw/8),Math.ceil(R.vh/8));
  const h=hs,h2=1-hs;if(!clouds)run(c,P.blank,{0:U,1:R.hi[h2],2:R.vd},Math.ceil(R.vw/8),Math.ceil(R.vh/8));else run(c,P.taa,{0:U,1:R.vo,2:R.vd,3:frame&&!(S.bomb&&S.dets.length)?R.oldV||R.hi[h]:R.vo,4:G.sC,5:R.hi[h2],6:G.exp},Math.ceil(R.vw/8),Math.ceil(R.vh/8));c.end();hs=h2;
  const fs=(p,v,m,load)=>{r=e.beginRenderPass({colorAttachments:[{view:v,loadOp:load||'clear',storeOp:'store'}]});d(p,m,3);r.end()};
  fs(P.comp,R.hdr,{0:U,1:R.sc,2:R.hi[h2],3:R.vd,4:G.sC,5:R.dep,6:G.foV,7:R.ms||R.sc});
  if(wreck){r=e.beginRenderPass({colorAttachments:[{view:R.hdr,loadOp:'load',storeOp:'store'}]});d(P.core,{0:U,2:R.dep,3:G.nz,4:G.sR},3);r.end()}
  if(inSpace()){r=e.beginRenderPass({colorAttachments:[{view:R.hdr,loadOp:'load',storeOp:'store'}]});d(P.aur,{0:U,2:R.dep,3:G.nz,4:G.sR},3);r.end()}
  // tiles the heat or the shock is working on right now
  if((S.env===1||S.env===4)&&S.dets.length){const hot=t=>S.dets.some(D=>{const d=Math.hypot(t.x-D.x,t.z-D.z),a=Math.hypot(Math.max(d-t.r,0),D.h),b=Math.hypot(d+t.r,D.h);return D.t<tabAt(D.T,b,0)+8&&(D.t>tabAt(D.T,a,0)||D.type<2&&2.78e6*D.W*D.thK/(a*a)>4)});
    const L=seen(inView()).filter(hot),fo=S.env===4,B={0:U,2:R.dep,3:G.nz,4:G.sR,5:G.insB,6:R.hi[h2],7:R.vd,10:G.skyT,11:G.sC,12:G.shk,21:G.hmV};
    {r=e.beginRenderPass({colorAttachments:[{view:R.hdr,loadOp:'load',storeOp:'store'}]});if(S.t>5&&S.dets.some(D=>D.type<2)){const{5:_,12:_2,21:_3,...C}=B;d(P.plume,C,72,4096)}for(const t of L.reverse())d(fo?P.shed2:P.shed0,B,18,t.n,0,0,t.i);if(fo&&nr)rows(P.shed1,B,18,gridRuns(190,7,641,150,span()[0],span()[1]+60,viewPl()).sort((a,b)=>a[0]-b[0]));r.end()}}
  if(nr){const np=G.np[S.q];
    r=e.beginRenderPass({colorAttachments:[{view:R.hdr,loadOp:'load',storeOp:'store'}]});
    {const FB={0:U,2:R.dep,3:G.nz,4:G.sR,5:G.insB,12:G.shk,21:G.hmV};if(S.env===4)rows(P.flame0,FB,24,gridRuns(72,7,270,45,...span(),viewPl()).sort((a,b)=>a[0]-b[0]));
     if(S.env===1&&S.dets.length)for(const t of seen(inView()).filter(t=>t.k<460).reverse())d(P.flame1,FB,30,t.n,0,0,t.i)}
    d(P.psprite,{0:U,1:G.prt,2:R.dep,11:G.sC,13:G.lt,16:G.smT,17:G.smS},6,np-5000);if(FO.rain>.01||FO.ash>.01)d(P.fall,{0:U,2:R.dep,10:G.skyT,11:G.sC},6,11000);r.end()}
  const sparks=S.dets.some(D=>D.sp>0&&D.t<(D.sm===1?24:14*Math.sqrt(D.Rf/9.8)));
  if(sparks||INC.length){r=e.beginRenderPass({colorAttachments:[{view:R.hdr,loadOp:'load',storeOp:'store'}]});const B={0:U,2:R.dep,6:R.hi[h2],7:R.vd};
    if(INC.length){const a=new Float32Array(MAXD*12),n=Math.min(INC.length,MAXD);for(let i=0;i<n;i++){const q=INC[INC.length-n+i],d=incDir(q);a.set([q.x,q.h,q.z,q.t,...d,q.v,q.size,q.lum,q.smoke,0],i*12)}dev.queue.writeBuffer(G.inB,0,a);d(P.trail,{...B,3:G.nz,4:G.sR,5:G.inB,10:G.skyT,11:G.sC},966,n)}
    if(sparks)d(P.spark,B,6,3000*S.dets.length);r.end()}
  roomPost(e);
  // still scenes on Low (phones) do without
  let pic=R.hdr;if(P.still&&!wreck&&(!lo||AA===1||inRoom())){const a=R.ti=1-(R.ti||0),on=R.tk===gen+S.cam+S.shel&&frame>2;R.tk=gen+S.cam+S.shel;dev.queue.writeBuffer(G.stB,0,new Float32Array([on?1:0,window.__st0??.08,window.__st1??.14,0]));fs(P.still,R.ta[a],{0:U,1:R.hdr,2:R.ta[1-a],3:R.dep,4:G.sC,5:G.exp,6:R.hi[h2],7:R.vd,8:G.stB});pic=R.ta[a]}
  c=e.beginComputePass();run(c,P.expo,{0:U,1:pic,2:G.exp},1);c.end();
  let s=pic;for(const b of R.bl){fs(P.down,b,{0:U,1:s,2:G.sC});s=b}
  for(let i=R.bl.length-2;i>=0;i--)fs(P.up,R.bl[i],{0:U,1:R.bl[i+1],2:G.sC},'load');
  fs(P.post,(R.out??ctx.getCurrentTexture().createView()),{0:U,1:pic,2:R.bl[0],3:G.sC,4:G.exp});
  dev.queue.submit([e.finish()]);if(R.old){R.old.destroy();R.old=R.oldV=null}frame++;}
/* When to draw. Pictures have to come at an even beat: three quick ones and then a slow one look worse than four that are all a little slow. So every picture is shown for the same whole number of screen refreshes,
   just enough for what the graphics card needs, and never more than about 120 a second.
   Tr: time between two refreshes. beat: refreshes per picture. cost: what the last pictures took the card, need: four out of five took no longer than this */
let Tr=16.7,beat=1,rafT=0,doneT=0,need=12,cpuT=2,checkT=0,trialT=0,hold=4000,resT=0;const gaps=[],cost=[];
// dyn: size of the picture, dynV: size of the cloud layer. LOWR: how far the picture may shrink to keep up
const LOWR={Low:.5,Medium:.65,High:.85,Ultra:1};
let dyn=1,dynV=1,ema=16,pt=0,busy=0,hudT=0,rate=0,stepOnce=false;
const forget=()=>{cost.length=0;checkT=performance.now()+500};
function pace(now){checkT=now+350;if(gaps.length>=30){const g=[...gaps].sort((a,b)=>a-b);Tr=clamp(g[g.length>>2],3,40);gaps.length=0}
  if(cost.length<8)return;{const c=[...cost].sort((a,b)=>a-b);need=c[Math.floor(c.length*.8)]}
  // about 60 pictures a second is what the picture may be made smaller for. The clouds go first, they are soft anyway. Houses and trees only lose sharpness below Ultra, and only after that
  const most=Math.max(1,Math.floor(20.9/Tr+.1)),room=most*Tr*.86,low=Math.max(1,Math.ceil(7.9/Tr-.1)),fits=k=>need*1.12+.4<k*Tr&&cpuT*1.2+.5<k*Tr;
  // far too slow: everything small at once, below what the chosen quality would allow. A card that is kept busy for seconds gets its driver restarted
  if(S.autoRes!==false&&need>4*room&&(dynV>.5||dyn>.4)){dynV=.5;dyn=need>8*room?.4:Math.max(.4,dyn-.25);beat=most;forget();heavy();return}
  if(S.autoRes!==false&&now>resT){const lo=Math.min(LOWR[S.q],dyn);
    if(need>room&&(dynV>.55||dyn>lo+.01)){const f=need/room;if(dynV>.55)dynV=Math.max(.5,dynV-(f>1.6?.25:.125));else dyn=Math.max(lo,dyn-(f>1.4?.1:.05));beat=most;resT=now+900;forget();return}
    // larger again only when the card is sure to manage it
    const up=dyn<1?[Math.min(1,dyn+(dyn<.7?.1:.05)),dynV]:dynV<1?[1,Math.min(1,dynV+.125)]:null;
    if(up&&need*((up[0]*up[1])/(dyn*dynV))**2*1.1<room&&now>resT+4000){[dyn,dynV]=up;resT=now+1500;forget();return}}
  if(!fits(beat)){beat=Math.min(beat+1,Math.max(low,Math.ceil(120/Tr)));if(now-trialT<5000)hold=Math.min(hold*2,12e4);forget()}
  else if(beat>low&&(need*1.35+.4<(beat-1)*Tr||now>trialT+hold&&need*1.12<(beat-1)*Tr)){beat--;trialT=now;forget()}
  beat=Math.max(beat,low)}
const LD={t:0,n:0,full:0};
function loop(now){
  if(G.dead)return;if(!window.__manual)requestAnimationFrame(loop);
  const g=now-rafT;rafT=now;if(g>1&&g<200)gaps.push(g);if(document.hidden)return;
  // how many pictures may be on their way: two, or more where the browser only says late that one is done
  if(now-pt<(beat-.5)*Tr||busy>1+(CLK.late>5?Math.ceil(CLK.late*1.05/(beat*Tr)):0))return;
  const dt=Math.min((now-pt)/1000||.016,.1),c0=performance.now();pt=now;ema=mix(ema,dt*1000,.06);if(now>checkT)pace(now);const gm=CLK.start();
  if((S.dets.length||S.queue.length)&&(!S.paused||stepOnce)&&G.simOK()){const t0=S.t;
    if(stepOnce){simStep(Math.max(speedNow()/30,.002));stepOnce=false}else{const r=dt>.05?.05:dt;advance(r*speedNow(),r);const q=(S.t-t0)/r;rate=S.bomb?q:mix(rate,q,1-Math.exp(-dt*9))}}
  render(dt);pin();soundFrame(dt);foFrame(now);const t1=performance.now();cpuT=mix(cpuT,t1-c0,.08);busy++;
  const note=x=>{if(cost.push(x)>28)cost.shift();if(x>450&&G.sOK&&S.dets.length&&cost.length<9&&!document.hidden){while(cost.length<9)cost.push(x);checkT=0}}; // one very slow picture is warning enough
  if(gm)CLK.stop(gm).then(x=>{if(x>=0)note(x)});
  // no clock on the card: go by when the browser says it is done, or, where that comes late, by how many pictures get done
  dev.queue.onSubmittedWorkDone().then(()=>{busy--;const t=performance.now();if(!CLK.q){if(CLK.late<=5)note(t-Math.max(t1,doneT));else{LD.n++;if(busy>=Math.ceil(CLK.late*1.05/(beat*Tr)))LD.full++;if(t-LD.t>600){note(LD.full>LD.n*.25?(t-LD.t)/LD.n:Math.min(beat*Tr*.7,13));LD.t=t;LD.n=LD.full=0}}}doneT=t});
  if(now-hudT>120){hudT=now;hud()}}
// what the graphics report shows: the chip, its limits, what it complained about, and checks of the parts that have gone wrong on phones
async function gfxReport(){const a=G.ad,i=a?.info||{},L=dev.limits,o=[];o.push(`Burst ${document.querySelector('#h-f')?.parentNode?.textContent.match(/v[\d.]+/)?.[0]||''}, ${navigator.userAgent.replace(/^Mozilla\/5.0 /,'').slice(0,160)}`);
  o.push(`chip: ${[i.vendor,i.architecture,i.device,i.description].filter(Boolean).join(', ')||'not told'}`);o.push(`picture ${S.q}, drawing ${R.w}×${R.h}, cloud ${R.vw}×${R.vh}, grid ${N}, shadow maps ${G.smN}`);
  o.push(`limits: storage binding ${L.maxStorageBufferBindingSize>>20} MB, buffer ${L.maxBufferSize>>20} MB, 3D texture ${L.maxTextureDimension3D}, storage buffers/stage ${L.maxStorageBuffersPerShaderStage}, textures/stage ${L.maxSampledTexturesPerShaderStage}, storage textures/stage ${L.maxStorageTexturesPerShaderStage}`);
  o.push(G.noiseR||'noise texture: not checked');
  {const w=R.vw,bpr=Math.ceil(w*8/256)*256,rb=dev.createBuffer({size:bpr*3,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),e=dev.createCommandEncoder();e.copyTextureToBuffer({texture:R.voT,origin:[0,Math.floor(R.vh/2)-1]},{buffer:rb,bytesPerRow:bpr},[w,3,1]);dev.queue.submit([e.finish()]);await rb.mapAsync(GPUMapMode.READ);
   const h=new Uint16Array(rb.getMappedRange().slice(0)),f16=x=>{const s=x>>15?-1:1,e=(x>>10)&31,m=x&1023;return e===0?s*m/16777216:e===31?NaN:s*(1+m/1024)*2**(e-15)};let tr=0,lum=0,mn=1,nan=0,c=0;for(let y=0;y<3;y++)for(let x=0;x<w;x++){const k=y*bpr/2+x*4,a=f16(h[k+3]),l=f16(h[k])+f16(h[k+1])+f16(h[k+2]);if(!Number.isFinite(a+l)){nan++;continue}tr+=a;lum+=l;mn=Math.min(mn,a);c++}rb.destroy();
   o.push(`clouds across the middle of the screen: ${S.dets.length?'':'(nothing set off) '}see-through ${c?(tr/c).toFixed(3):'-'}, least ${mn.toFixed(3)}, brightness ${c?(lum/c).toPrecision(3):'-'}${nan?`, ${nan} broken pixels`:''}`)}try{o.push(await roomProbe())}catch(e){o.push('room check failed: '+e)}
  o.push(G.errs.length?'graphics errors:\n'+G.errs.join('\n'):'graphics errors: none');if(G.cmsg.length)o.push('shader messages:\n'+G.cmsg.join('\n'));return o.join('\n')}

