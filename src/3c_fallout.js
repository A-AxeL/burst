/* ---------- what the weapon is made of ----------
   Three energies, nothing more: fission, fusion, and what the jacket adds. They decide the yield, the fallout and the
   radiation flash. Effects follow public sources (Glasstone and Dolan 1977); there are no masses, shapes or methods here */
// u: share of the fusion energy the jacket adds by fissioning. k, hl: dose rate at H+1 against plain fission products, half life in hours
const JACKET={
 lead:{n:'Lead',t:'Stops neutrons and adds nothing. The cleanest choice.',u:0,flash:.6},
 uranium:{n:'Uranium',t:'Splits in the fusion neutrons. Doubles the fusion energy and makes most of the fallout.',u:1,flash:.8},
 open:{n:'None',t:'Neutrons escape. A far deadlier radiation flash for the same blast.',u:0,flash:9},
 sodium:{n:'Sodium',t:'Fierce for two days, then gone.',u:0,k:1/3,hl:15,flash:.5},
 gold:{n:'Gold',t:'Dangerous for about two weeks.',u:0,k:1/128,hl:64.7,flash:.5},
 tantalum:{n:'Tantalum',t:'Dangerous for about two years.',u:0,k:1/1724,hl:2750,flash:.5},
 cobalt:{n:'Cobalt',t:'Weak at first, but it outlasts everything else. Dangerous for decades.',u:0,k:1/15000,hl:46200,flash:.5}};
S.fu??=0;S.jk??='lead';S.wdir??=37;S.cloud??='thin';S.shel??='out';S.map??='rate';S.paint??=false;S.geiger??=true;
// the split of a yield W into its parts, in kilotons
function makeup(W=S.W,X=S.fx){if(X?.mk)return X.mk;const j=JACKET[S.jk],base=W/(1+S.fu*j.u),fu=base*S.fu,fi=base-fu,ja=fu*j.u;
  return{fi,fu,ja,fk:fi+ja,sk:j.k?fu+.12*fi:0,k:j.k||0,hl:j.hl||1,n:(1-S.fu)*1+S.fu*1.6*(j.flash===9?1:.5)*1,flash:S.fu>0?mix(1,j.flash,Math.min(S.fu*1.4,1)):1}}

/* ---------- fallout ----------
   Parcels are drawn from the simulated cloud itself, each a grain size with its share of the radioactivity. They ride the wind at
   their height, sink at the speed of a real grain that size, are washed out by rain, and land on the ground grids */
const FN=4500,FG=256,FE=[16e3,128e3,1024e3]; // parcels, cells across a grid, half widths in metres
let LATE=600; // seconds until the fluid hands over: ten minutes, longer for the giants
const R1=5200;                                        // R/h one hour after the burst from 1 kt of fission spread over 1 km2
const SHEL={out:['Outside',1],car:['Car',1.5],house:['House',3],base:['Basement',20],bunk:['Shelter',1000]};
const FO={n:0,batch:0,t:0,sun:0,dose:0,prompt:0,rate:0,arr:0,flux:0,ash:0,rain:0,black:0,dirty:false,up:0,
  x:new Float32Array(FN),y:new Float32Array(FN),z:new Float32Array(FN),s:new Float32Array(FN),w:new Float32Array(FN),a:new Float32Array(FN),on:new Uint8Array(FN),
  mk:null,fk:0,sk:0,tot:0};
const foGrid=()=>FE.map(()=>({A:new Float32Array(FG*FG),B:new Float32Array(FG*FG),Zs:new Float32Array(FG*FG),Za:new Float32Array(FG*FG),M:new Float32Array(FG*FG)}));
// fallout of one round of bursts decays on its own clock: the current round, and everything older
FO.ep=[{g:foGrid(),t0:0,hl:1}];
const foBox=FE.map(()=>[FG,-1,FG,-1]); // the part of each grid that holds anything: x0, x1, z0, z1
// A: activity on the ground (R/h at H+1), B: the same times arrival^-0.2, Zs: salt activity counted back to the burst, Za: the same as it stood on arrival,
// M: dust, kg/m2. With these four the dose rate and the dose so far are exact at any moment, without stepping through time
const tH=(e=FO.ep[0])=>Math.max(S.t-e.t0,30)/3600;
function foEpoch(){if(FO.ep.length<2)FO.ep.push({g:foGrid(),t0:0,hl:1});const[a,b]=FO.ep;let any=false;for(let l=0;l<3;l++)for(const k in a.g[l]){const p=a.g[l][k],q=b.g[l][k];for(let i=0;i<p.length;i++){if(q[i])any=true;q[i]+=p[i]}p.fill(0)}if(!any)b.t0=a.t0;b.hl=a.hl;a.t0=S.t;Object.assign(FO,{n:0,batch:0,mk:null,nd:0});FO.on.fill(0)}
function foReset(){Object.assign(FO,{n:0,batch:0,t:0,sun:0,dose:0,prompt:0,rate:0,arr:0,flux:0,ash:0,rain:0,black:0,mk:null,fk:0,sk:0,tot:0,dirty:true,stat:null});FO.on.fill(0);FO.ep.length=1;foBox.forEach(b=>b.splice(0,4,FG,-1,FG,-1));FO.ep[0].t0=0;for(const g of FO.ep[0].g)for(const k in g)g[k].fill(0)}
const wind2=()=>{const a=S.wdir*Math.PI/180;return[S.wind*Math.cos(a),S.wind*Math.sin(a)]};
// same profile as windAt in 1_common.js: faster and turning with height
function windY(y){const[wx,wz]=FO.wv,s=clamp(Math.max(y,0)/1500,.02,6)**.35,a=y/9000*.8,c=Math.cos(a),d=Math.sin(a);return[(wx*c-wz*d)*s,(wx*d+wz*c)*s]}
FO.wv=[0,0];
// fall speed of a grain d micrometres across, m/s at sea level
function fallV(d){const m=d*1e-6,st=2600*9.8*m*m/(18*1.8e-5);let w=st;for(let i=0;i<24;i++){const re=w*m/1.5e-5;w=mix(w,st/(1+.15*re**.687),.5)}return w}
const GT=Float32Array.from({length:4096},()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.2832*Math.random()));let gi=0;const gauss=()=>GT[gi=gi+1+(Math.random()*3|0)&4095];
const qnorm=p=>{const q=p<.5?p:1-p,t=Math.sqrt(-2*Math.log(Math.max(q,1e-6))),x=t-(2.516+.8029*t+.01033*t*t)/(1+1.4328*t+.1893*t*t+.0013*t**3);return p<.5?-x:x};
// rain at a place: r in mm/h, b how sooty. Cities and forests that burn make their own, black
function rainAt(x,z){let r=S.cloud==='rain'?8:0,b=0;
  if((S.env===1||S.env===4)&&eT()>1100&&eT()<12600)for(const D of S.dets){if(D.type>1||D.Rfire<900)continue;const k=sstep(.45,.75,S.rh)*sstep(1100,2400,eT())*sstep(12600,8000,eT()),w=windY(400),dr=Math.min(eT(),5400)*.35,q=Math.hypot(x-D.x-w[0]*dr,z-D.z-w[1]*dr)/(D.Rfire*1.9),v=14*k*Math.exp(-q*q);r+=v;b=Math.max(b,sat1(v/5))}
  return[r,b]}
const GX=new Float64Array(FG),sat1=x=>clamp(x,0,1);
// spread act over the ground grids as a round patch s metres wide
function land(x,z,s,f){const tot=FO,t=tH(),A=f*tot.fk*R1,Z=f*tot.sk*R1*tot.mk.k,za=Math.exp(-.6931*t/tot.mk.hl),M=f*tot.tot*.3,q=t**-.2;
  for(let l=0;l<3;l++){const E=FE[l],h=2*E/FG,sg=Math.max(s,h*.9),R=sg*2.6,cx=(x+E)/h,cz=(z+E)/h,r=R/h;if(cx<-r||cz<-r||cx>FG+r||cz>FG+r)continue;
    const g=FO.ep[0].g[l],n=1e6/(2*Math.PI*sg*sg),i0=Math.max(0,Math.ceil(cx-r-.5)),i1=Math.min(FG-1,Math.floor(cx+r-.5)),k0=Math.max(0,Math.ceil(cz-r-.5)),k1=Math.min(FG-1,Math.floor(cz+r-.5)),c=h*h/(2*sg*sg);
    {const b=foBox[l];b[0]=Math.min(b[0],i0);b[1]=Math.max(b[1],i1);b[2]=Math.min(b[2],k0);b[3]=Math.max(b[3],k1)}for(let i=i0;i<=i1;i++)GX[i]=Math.exp(-((i+.5-cx)**2)*c);
    for(let k=k0;k<=k1;k++){const nz=n*Math.exp(-((k+.5-cz)**2)*c);for(let i=i0;i<=i1;i++){const v=nz*GX[i],o=k*FG+i;g.A[o]+=A*v;g.B[o]+=A*v*q;g.Zs[o]+=Z*v;g.Za[o]+=Z*v*za;g.M[o]+=M*v}}}
  FO.dirty=true}
// read one grid value, finest grid that covers the place
function foAt(k,x,z,G_=FO.ep[0].g){for(let l=0;l<3;l++){const E=FE[l],h=2*E/FG,u=(x+E)/h-.5,v=(z+E)/h-.5,i=Math.floor(u),j=Math.floor(v);if(i<0||j<0||i>FG-2||j>FG-2)continue;const g=G_[l][k],a=u-i,b=v-j,o=j*FG+i;return(g[o]*(1-a)+g[o+1]*a)*(1-b)+(g[o+FG]*(1-a)+g[o+FG+1]*a)*b}return 0}
const facs=(t,e)=>{t??=tH(e);const L=.6931/e.hl;return{x:Math.max(t,.02)**-1.2,q:Math.max(t,.02)**-.2,e:Math.exp(-L*t),L}};
const rateOf=(A,Zs,f)=>A*f.x+Zs*f.e,doseOf=(A,B,Zs,Za,f)=>5*Math.max(B-A*f.q,0)+Math.max(Za-Zs*f.e,0)/f.L;

// pull parcels out of the fluid: its coarse density says where the dust is
function foBatch(b){const n=N/8,T=G.ocT;if(!T)return;const row=256,bf=dev.createBuffer({size:row*n*n,usage:9}),e=dev.createCommandEncoder();e.copyTextureToBuffer({texture:T},{buffer:bf,bytesPerRow:row,rowsPerImage:n},[n,n,n]);dev.queue.submit([e.finish()]);
  const d={x:dom.x-dom.L/2,y:dom.y,z:dom.z-dom.L/2,k:dom.L/n},g0=gen;
  bf.mapAsync(1).then(()=>{const u=new Uint16Array(bf.getMappedRange()),w=new Float64Array(n*n*n);if(g0!==gen){bf.destroy();return}let sum=0;
    const half=h=>{const e=h>>10&31,m=h&1023;return e?2**(e-15)*(1+m/1024):m*2**-24};
    const hi=Math.max(top,500);for(let k=0;k<n;k++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){const m=half(u[(k*n+j)*row/2+i*4]&0x7fff),y=d.y+(j+.5)*d.k;sum+=m>.05?Math.min(m,2)*(FO.low?1:.04+.96*sstep(.12,.6,y/hi)):0;w[k*n*n+j*n+i]=sum}
    bf.unmap();bf.destroy();foSeed(b,n,d,w,sum)},()=>{})}
function foSeed(b,n,d,w,sum){const m=FN/3|0,D=S.dets.filter(D=>D.t<=S.t-S.ep+1).reduce((a,x)=>!a||x.W>a.W?x:a,null);if(!D)return;
  // grain sizes by radioactivity: coarse when the fireball swallowed ground, smoke-fine when it did not
  const med=D.type===3?250:D.type===2?90:mix(4,130,Math.sqrt(D.couple)),sg=1.1;
  for(let i=0;i<m;i++){const o=b*m+i;let x,y,z;if(sum>0){const r=Math.random()*sum;let lo=0,hi=w.length-1;while(lo<hi){const c=lo+hi>>1;w[c]<r?lo=c+1:hi=c}const J=(lo/n|0)%n,I=lo%n,Kz=lo/(n*n)|0;x=d.x+(I+Math.random())*d.k;y=d.y+(J+Math.random())*d.k;z=d.z+(Kz+Math.random())*d.k}
    else{x=D.x+gauss()*D.Rf;z=D.z+gauss()*D.Rf;y=D.h+D.Rf*(2+3*Math.random())}
    const q=(3-b-1+(i+.5)/m)/3,lofted=D.type<2&&Math.random()<.04*D.dust,s=lofted?50*Math.exp(.5*gauss()):med*Math.exp(sg*qnorm(q));
    FO.x[o]=x;FO.y[o]=Math.max(y,5);FO.z[o]=z;FO.s[o]=Math.max(d.k*.7,200);FO.w[o]=fallV(clamp(s,.3,4000));FO.a[o]=1/(3*m);FO.on[o]=1}
  FO.n=Math.max(FO.n,(b+1)*m)}
// how much of the radioactivity gets out, by burst type
const escape=D=>D.type===3?.04+.5*D.vent:D.type===2?.6:1;
function foStep(dt){
  if(!S.dets.length)return;FO.wv=wind2();const spd=dt/Math.max(last.dtR||.016,.004);FO.sun+=dt*Math.min(1,2500/Math.max(spd,1));
  if(!FO.mk||FO.nd!==S.dets.length){FO.nd=S.dets.length;const ds=S.dets.filter(D=>D.t<=S.t-S.ep+1);FO.mk=ds[ds.length-1].mk;FO.ep[0].hl=FO.mk.hl;FO.fk=FO.sk=FO.tot=0;FO.low=ds.every(D=>D.type>1);for(const D of ds){const e=escape(D);FO.fk+=D.mk.fk*e;FO.sk+=D.mk.sk*e;FO.tot+=D.W*(D.type>1?.6:Math.max(D.couple,.02))}}
  // soil near ground zero made radioactive by the neutrons themselves
  for(const D of S.dets)if(!D.act&&D.t>20){D.act=1;if(D.mk.flash&&D.h<1500&&D.type<2&&S.env!==2){const A0=10*D.mk.flash*Math.min(D.W/15,8)**.5*Math.exp(-Math.max(D.h-550,0)/220),sv=[FO.fk,FO.sk,FO.tot];FO.fk=A0*2*Math.PI*.2/R1;FO.sk=0;FO.tot=0;land(D.x,D.z,450,1);[FO.fk,FO.sk,FO.tot]=sv}}
  const bt=[.2,.5,.9].map(x=>x*LATE);if(FO.batch<3&&eT()>=bt[FO.batch]){foBatch(FO.batch++)}
  // the flash of neutrons and gamma rays
  const p=last.c?.p||[0,0,0],pf=S.cam==='ground'?SHEL[S.shel][1]:1;
  for(const D of S.dets){if(D.type>1&&D.h<-3||D.t-dt>25)continue;const r=Math.max(Math.hypot(p[0]-D.x,p[1]-D.h,p[2]-D.z),50),a=Math.max(D.h,0)>2e4?0:1,P=5.2e9*D.W*D.mk.flash/(r*r)*Math.exp(-r/(300*(1+.035*Math.cbrt(D.W))))*a,e=x=>Math.exp(-Math.max(x,0)/1.6);FO.prompt+=P*(e(D.t-dt)-e(D.t))/Math.max(pf*.6,1)}
  if(FO.n&&eT()<6*86400){const sub=clamp(Math.ceil(dt/120),1,6),h=dt/sub;for(let k=0;k<sub;k++)foMove(h)}
  // the viewer
  const x=p[0],z=p[2];FO.rate=FO.ep.reduce((a,e)=>a+rateOf(foAt('A',x,z,e.g),foAt('Zs',x,z,e.g),facs(undefined,e)),0)/pf;if(p[1]-groundY(x,z)>1500)FO.rate=0;
  FO.dose+=FO.rate*dt/3600;{const A=foAt('A',x,z),B=foAt('B',x,z);FO.arr=FO.rate>.01&&A>0?FO.ep[0].t0+3600*(B/A)**-5:0} // the mean arrival time follows from A and B
  const M=foAt('M',x,z),fl=Math.max(M-(FO.lm??M),0)/Math.max(dt,1e-3);FO.lm=M;FO.flux=mix(FO.flux,fl,1-Math.exp(-dt/40));FO.ash=mix(FO.ash,sat1(FO.flux*5e3),.08);
  const[r,b]=rainAt(x,z);FO.rain=mix(FO.rain,sat1(r/10),.05);FO.black=mix(FO.black,b,.05)}
const WT=new Float32Array(402);
function foMove(h){const K=Math.sqrt(2*150*h),rain=S.cloud==='rain'||(S.env===1||S.env===4)&&eT()>1100&&eT()<12600;for(let i=0;i<201;i++){const w=windY(i*200);WT[i*2]=w[0];WT[i*2+1]=w[1]}
  for(let i=0;i<FO.n;i++){if(!FO.on[i])continue;let y=FO.y[i];const v=FO.w[i]*(1+Math.min(y,20000)/45000)+0,th=v>0?y/v:1e9,q=Math.min(h,th),ym=Math.max(y-v*q*.5,0),o=Math.min(ym/200|0,200)*2;
    FO.x[i]+=WT[o]*q+gauss()*K;FO.z[i]+=WT[o+1]*q+gauss()*K;FO.s[i]=Math.sqrt(FO.s[i]**2+2*500*q);
    if(th<=h){FO.on[i]=0;land(FO.x[i],FO.z[i],FO.s[i],FO.a[i]);continue}
    y-=v*h;FO.y[i]=Math.max(y+(y<1500?gauss()*Math.sqrt(2*5*h)*.5:0),2);
    if(rain&&y<6000){const r=rainAt(FO.x[i],FO.z[i])[0];if(r>.2&&Math.random()<1-Math.exp(-2.5e-4*Math.sqrt(r)*h)){FO.on[i]=0;land(FO.x[i],FO.z[i],FO.s[i]*.6,FO.a[i])}}}}

/* ---------- showing it ---------- */
const FC_=[[-1,[255,236,150]],[0,[255,196,64]],[1,[248,128,32]],[2,[214,48,36]],[3,[140,16,90]],[4,[58,10,86]]]; // by power of ten of the dose rate
const foCol=l=>{if(l<-1)return null;let i=0;while(i<FC_.length-1&&FC_[i+1][0]<=l)i++;return FC_[i][1]};
const foTx=new Uint8Array(FG*FG*2);
// the value the map shows at one cell: dose rate now, dose since arrival, or the hour it arrived
const foF=()=>FO.ep.map(e=>({g:e.g,f:facs(undefined,e),f2:facs(Math.max(tH(e),48),e)}));
const foVal=(F,l,o)=>{let v=0;for(const e of F){const g=e.g[l],A=g.A[o],Z=g.Zs[o];if(A+Z>0)v+=S.map==='dose'?doseOf(A,g.B[o],Z,g.Za[o],e.f)/10:S.map==='two'?doseOf(A,g.B[o],Z,g.Za[o],e.f2)/10:rateOf(A,Z,e.f)}return v};
const foTwo=(F,l,o)=>{let v=0;for(const e of F){const g=e.g[l];if(g.A[o]+g.Zs[o]>0)v+=doseOf(g.A[o],g.B[o],g.Zs[o],g.Za[o],e.f2)}return v},foNow=(F,l,o)=>{let v=0;for(const e of F){const g=e.g[l];v+=rateOf(g.A[o],g.Zs[o],e.f)}return v};
// one small job per call, so no single frame pays for the whole map
let foJob=0;
function foShow(all){const F=foF();
  for(let n=all?6:1;n--;foJob=(foJob+1)%6){const l=foJob%3,[i0,i1,k0,k1]=foBox[l];
    if(foJob<3){foTx.fill(0);for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++){const o=k*FG+i,v=foVal(F,l,o);let M=0;for(const e of F)M+=e.g[l].M[o];foTx[o*2]=v>1e-3?clamp((Math.log10(v)+3)/8*255,1,255):0;foTx[o*2+1]=S.env===2?0:255*(1-Math.exp(-M*4))}
      dev.queue.writeTexture({texture:G.foT,origin:[0,0,l]},foTx,{bytesPerRow:FG*2},[FG,FG,1]);continue}
    // area where two days outdoors would kill most people, and the reach of the 1 R/h line
    const E=FE[l],h=2*E/FG,st=FO.st??=[[0,0],[0,0],[0,0]];let a=0,far=0;for(let k=k0;k<=k1;k++)for(let i=i0;i<=i1;i++){const x=(i+.5)*h-E,z=(k+.5)*h-E;if(l&&Math.max(Math.abs(x),Math.abs(z))<FE[l-1])continue;const o=k*FG+i;if(foTwo(F,l,o)>450)a+=h*h/1e6;if(foNow(F,l,o)>1)far=Math.max(far,Math.hypot(x,z))}
    st[l]=[a,far];if(l===2)FO.stat={a:st[0][0]+st[1][0]+st[2][0],far:Math.max(st[0][1],st[1][1],st[2][1])}}}
let mapW=12e3;
function foMap(){const c=$('#map');if(!c||!c.offsetParent)return;const n=c.width,q=c.getContext('2d'),im=q.createImageData(n,n),F=foF();
  // widen until the pattern, the cloud and the viewer fit
  const w=wind2(),wl=Math.hypot(...w)||1;let far=6e3;for(let l=0;l<3;l++){const E=FE[l],h=2*E/FG;const[i0,i1,k0,k1]=foBox[l];for(let k=k0;k<=k1;k+=4)for(let i=i0;i<=i1;i+=4){const o=k*FG+i;if(foVal(F,l,o)>.1)far=Math.max(far,Math.hypot((i+.5)*h-E,(k+.5)*h-E))}}
  if(S.dets.length)far=Math.max(far,S.dets[0].Rd*1.2);let want=12e3;while(want<far*1.25&&want<1.6e6)want*=2;mapW=want;
  // centred a little downwind, north up
  const cx=w[0]/wl*want*.32*Math.min(S.t/600,1),cz=w[1]/wl*want*.32*Math.min(S.t/600,1);FO.mc=[cx,cz];
  const bg=[[92,78,60],[86,84,80],[38,62,78],[150,154,158],[58,70,46]][S.env];
  for(let k=0;k<n;k++)for(let i=0;i<n;i++){const x=cx+((i+.5)/n-.5)*want,z=cz+((k+.5)/n-.5)*want,p=(k*n+i)*4;let v=0;
    for(let l=0;l<3;l++){const E=FE[l],h=2*E/FG,u0=(x+E)/h-.5,y0=(z+E)/h-.5,u=Math.floor(u0),y=Math.floor(y0);if(u<0||y<0||u>FG-2||y>FG-2)continue;const o=y*FG+u,a=u0-u,b=y0-y;v=(foVal(F,l,o)*(1-a)+foVal(F,l,o+1)*a)*(1-b)+(foVal(F,l,o+FG)*(1-a)+foVal(F,l,o+FG+1)*a)*b;break}
    const C=v>0?foCol(Math.log10(v)):null,e=C||bg;im.data[p]=e[0];im.data[p+1]=e[1];im.data[p+2]=e[2];im.data[p+3]=255}
  q.putImageData(im,0,0);const X=x=>((x-cx)/want+.5)*n,Z=z=>((z-cz)/want+.5)*n,px=n/240;q.lineWidth=1.5*px;
  // parcels still in the air
  q.fillStyle='#ffffff66';for(let i=0;i<FO.n;i+=5)if(FO.on[i])q.fillRect(X(FO.x[i])-px*.6,Z(FO.z[i])-px*.6,px*1.2,px*1.2);
  q.strokeStyle='#fff';for(const D of S.dets){q.beginPath();q.arc(X(D.x),Z(D.z),Math.max(D.Rd/want*n,3*px),0,7);q.stroke()}
  if(last.c){const p=last.c.p,a=Math.atan2(last.c.f[2],last.c.f[0]),u=clamp(X(p[0]),5*px,n-5*px),v=clamp(Z(p[2]),5*px,n-5*px);q.fillStyle='#fff';q.strokeStyle='#000';q.beginPath();for(const[r,t]of[[8,0],[6,2.5],[6,-2.5]])q.lineTo(u+Math.cos(a+t)*r*px,v+Math.sin(a+t)*r*px);q.closePath();q.stroke();q.fill()}
  const sc=10**Math.floor(Math.log10(want/3)),sl=sc*(want/3/sc>=5?5:want/3/sc>=2?2:1);$('#map-s').textContent=fD(sl);$('#map-b').style.width=sl/want*100+'%';
  const ar=$('#map-w');ar.style.transform=`rotate(${S.wdir}deg)`;ar.hidden=!S.wind;}
// radioactive haze still in the air, for the renderer: a thinned-out copy of the parcels
const foBuf=new Float32Array(900*4);
function foPuffs(){let n=0;if(FO.n){const st=FO.n/900;for(let i=0;i<900;i++){const o=i*st|0;if(!FO.on[o])continue;foBuf.set([FO.x[o],FO.y[o],FO.z[o],FO.s[o]*2.2+250],n*4);n++}if(n)dev.queue.writeBuffer(G.foB,0,foBuf,0,n*4)}return n}
const foLeft=()=>sstep(LATE,LATE+900,eT()); // how far the particle cloud has taken over from the fluid
const todNow=()=>S.tod+FO.sun/3600;
let foT0=0,foT1=0;
function foFrame(now){if(now-foT0>70&&(S.dets.length||FO.dirty)){foT0=now;if(FO.dirty||foJob||Math.abs(S.t/(FO.up||1)-1)>.01){if(!foJob){FO.up=S.t;FO.dirty=false}foShow()}}
  if(now-foT1>450){foT1=now;foMap()}}

// what a dose does to a body, in plain words
const harm=d=>d<50?'no symptoms':d<100?'mild':d<200?'radiation sickness':d<450?'severe sickness':d<1000?'half or more die':'fatal';
const fR=v=>v>=100?Math.round(v)+'':v>=10?v.toFixed(0):v>=1?v.toFixed(1):v>=.001?v.toFixed(3):'0';
const fClock=t=>t<3600?(t/60|0)+':'+String(Math.floor(t%60)).padStart(2,'0'):t<172800?(t/3600|0)+' h '+String(Math.floor(t%3600/60)).padStart(2,'0')+' min':t<5184e3?(t/86400).toFixed(1)+' days':t<63072e3?(t/2629800).toFixed(1)+' months':(t/31557600).toFixed(1)+' years';

// does any of it leave radioactivity behind?
const dirty=()=>S.dets.some(D=>!D.mk?.clean);
