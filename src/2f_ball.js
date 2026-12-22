/* ---------- the round planet, on the program's side ----------
   Same rule as in the shaders: positions are flat (metres along the ground, height above the sea). bendJ() gives the straight-space place, unbJ() goes back */
const RE=6371e3;
const bendJ=p=>{const r=Math.hypot(p[0],p[2]),a=r/RE,s=Math.sin(a/2),k=r<1e-6?1+p[1]/RE:Math.sin(a)/a*(1+p[1]/RE);return[p[0]*k,p[1]-2*s*s*(RE+p[1]),p[2]*k]};
const unbJ=p=>{const h=RE+p[1],r=Math.hypot(p[0],p[2]),l=Math.hypot(r,h),k=r<1e-6?1:RE*Math.atan2(r,h)/r;return[p[0]*k,h>0?p[1]+r*r/(l+h):l-RE,p[2]*k]};
// the level frame at a flat place, as [ux, uz, sine, cosine]
const frameAt=p=>{const r=Math.hypot(p[0],p[2]),a=r/RE;return r<1e-6?[1,0,0,1]:[p[0]/r,p[2]/r,Math.sin(a),Math.cos(a)]};
const turnJ=(v,q,s=1)=>{const r=v[0]*q[0]+v[2]*q[1],S=q[2]*s,k=S*v[1]+(q[3]-1)*r;return[v[0]+q[0]*k,v[1]*q[3]-S*r,v[2]+q[1]*k]};
// east, up and south of a place, as directions of the planet itself
const RAD=Math.PI/180,axes=(la,lo)=>{const a=la*RAD,o=lo*RAD,c=Math.cos(a),s=Math.sin(a),C=Math.cos(o),Z=Math.sin(o);return{e:[-Z,C,0],u:[c*C,c*Z,s],s:[s*C,s*Z,-c]}};
// a flat place to latitude and longitude, and back
const toLL=(x,z)=>{const A=axes(S.lat,S.lon),b=bendJ([x,0,z]),n=[b[0]/RE,b[1]/RE+1,b[2]/RE],q=[0,1,2].map(i=>A.e[i]*n[0]+A.u[i]*n[1]+A.s[i]*n[2]);return[Math.asin(clamp(q[2],-1,1))/RAD,Math.atan2(q[1],q[0])/RAD]};
// the straight box that holds a flat one after bending
function boxE(a,b){const lo=[1e30,1e30,1e30],hi=[-1e30,-1e30,-1e30],n=b[0]-a[0]>1.5e6?16:6;for(let i=0;i<=n;i++)for(let k=0;k<=n;k++)for(const y of[a[1],b[1]]){const p=bendJ([a[0]+(b[0]-a[0])*i/n,y,a[2]+(b[2]-a[2])*k/n]);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}}
  if(a[0]<0&&b[0]>0&&a[2]<0&&b[2]>0)hi[1]=Math.max(hi[1],b[1]);const e=(b[0]-a[0])*(n>6?.02:.002);return[lo.map(x=>x-e),hi.map(x=>x+e)]}
/* the maps */
const EARTH={ok:false};
async function loadEarth(){
  // the browser undoes the text encoding itself, far faster than a loop. On a phone (Low) the maps come in at half size: a quarter of the memory
  const half=S.q==='Low',pic=k=>pic1(k).catch(e=>{console.warn('map',k,e);const F={ground:[40,70,40],height:[0,0,0],water:[255,255,255],lights:[0,0,0],clouds:[0,0,0]}[k],d=new Uint8ClampedArray(64*32*4);for(let i=0;i<d.length;i+=4)d.set([...F,255],i);return createImageBitmap(new ImageData(d,64,32))}),pic1=async k=>{const b=b64blob(EMAP[k],'image/webp'),o={colorSpaceConversion:'none',premultiplyAlpha:'none'};if(half){const i=await createImageBitmap(b,o);const w=i.width>>1,h=i.height>>1;i.close();Object.assign(o,{resizeWidth:w,resizeHeight:h,resizeQuality:'high'})}return createImageBitmap(b,o)};
  const[gr,he,wa,li,cl]=await Promise.all(['ground','height','water','lights','clouds'].map(pic)),A=GPUTextureUsage,W=gr.width,H=gr.height;
  const tex=(i,f,w,h,m=1)=>dev.createTexture({size:[w,h],format:f,mipLevelCount:m,usage:A.TEXTURE_BINDING|A.RENDER_ATTACHMENT|A.COPY_DST}),put=(b,f,m)=>{const t=tex(0,f,b.width,b.height,m);dev.queue.copyExternalImageToTexture({source:b},{texture:t},[b.width,b.height]);return t};
  const ML=Math.floor(Math.log2(Math.max(W,H)))+1;G.eaA=put(gr,'rgba8unorm-srgb',ML);G.eaB=tex(0,'rgba8unorm',W,H,ML);const sm=dev.createSampler({magFilter:'linear',minFilter:'linear'}),four=[he,wa,li,cl].map(b=>put(b,'rgba8unorm',1));
  G.sE=dev.createSampler({magFilter:'linear',minFilter:'linear',mipmapFilter:'linear',addressModeU:'repeat',addressModeV:'clamp-to-edge'});
  const pipe=(code,format)=>{const m=dev.createShaderModule({code});return dev.createRenderPipelineAsync({layout:'auto',vertex:{module:m,entryPoint:'vs'},fragment:{module:m,entryPoint:'fs',targets:[{format}]}})};
  const[pk,mA,mB]=await Promise.all([pipe(W_PACK,'rgba8unorm'),pipe(W_MIP,'rgba8unorm-srgb'),pipe(W_MIP,'rgba8unorm')]),e=dev.createCommandEncoder(),lv=(t,i)=>t.createView({baseMipLevel:i,mipLevelCount:1});
  const go=(p,out,ent)=>{const r=e.beginRenderPass({colorAttachments:[{view:out,loadOp:'clear',storeOp:'store'}]});r.setPipeline(p);r.setBindGroup(0,dev.createBindGroup({layout:p.getBindGroupLayout(0),entries:ent.map((x,i)=>({binding:i,resource:x}))}));r.draw(3);r.end()};
  go(pk,lv(G.eaB,0),[four[0].createView(),sm,...four.slice(1).map(t=>t.createView())]);for(const[t,p]of[[G.eaA,mA],[G.eaB,mB]])for(let i=1;i<ML;i++)go(p,lv(t,i),[lv(t,i-1),sm]);
  dev.queue.submit([e.finish()]);four.forEach(t=>dev.queue.onSubmittedWorkDone().then(()=>t.destroy()));G.eaA=G.eaA.createView();G.eaB=G.eaB.createView();
  // small copies for the program itself, to know what kind of ground a click has hit
  const read=b=>{const c=document.createElement('canvas');c.width=2048;c.height=1024;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0,2048,1024);return x.getImageData(0,0,2048,1024).data};EARTH.g=read(gr);EARTH.w=read(wa);EARTH.h=read(he);EARTH.ok=true;[gr,he,wa,li,cl].forEach(b=>b.close())}
// a map value between its pixels
const mapAt=(m,la,lo)=>{const x=(lo+180)/360*2048-.5,y=clamp((90-la)/180*1024-.5,0,1022.99),i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,v=(a,b)=>m[(b*2048+((a%2048)+2048)%2048)*4];return mix(mix(v(i,j),v(i+1,j),f),mix(v(i,j+1),v(i+1,j+1),f),g)};
/* the real relief around the viewer. A grid of 16 km squares, laid out in flat metres so that the program and the shaders read the very same numbers and nobody ends up under the ground.
   a: how far the land rises above the lowest ground near it. b: how high the ridges on it are, from how much the map's heights differ from square to square (the map is too coarse to hold single peaks and valleys, which differ by about twice as much). Both shrink to nothing at the sea */
const HM={x:0,z:0,c:16e3,n:128,k:'',wood:1,mc:[0,0],d:null};
function hmFill(cx,cz){const c=HM.c,n=HM.n,m=n+6,x0=(Math.round(cx/c)-n/2)*c,z0=(Math.round(cz/c)-n/2)*c,h=new Float32Array(m*m),l=new Float32Array(m*m),A=axes(S.lat,S.lon);
  for(let j=0;j<m;j++)for(let i=0;i<m;i++){const b=bendJ([x0+(i-3)*c,0,z0+(j-3)*c]),q=[b[0]/RE,b[1]/RE+1,b[2]/RE],e=[0,1,2].map(k=>A.e[k]*q[0]+A.u[k]*q[1]+A.s[k]*q[2]),la=Math.asin(clamp(e[2],-1,1))/RAD,lo=Math.atan2(e[1],e[0])/RAD;
    h[j*m+i]=(mapAt(EARTH.h,la,lo)/255)**2*6400;l[j*m+i]=1-sstep(.3,.6,mapAt(EARTH.w,la,lo)/255)}
  const d=HM.d=new Float32Array(n*n*2);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j+3)*m+i+3;let lo=1e9,a=1e9,b=-1e9;for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++){const y=h[k+v*m+u];lo=Math.min(lo,y);if(Math.abs(u)<2&&Math.abs(v)<2){a=Math.min(a,y);b=Math.max(b,y)}}
    d[(j*n+i)*2]=.6*(h[k]-lo)*l[k];d[(j*n+i)*2+1]=clamp((b-a)*2.2+h[k]*.09,25,4200)*l[k]}
  HM.x=x0;HM.z=z0;if(dev){G.hmT??=dev.createTexture({size:[n,n],format:'rg32float',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});G.hmV??=G.hmT.createView();dev.queue.writeTexture({texture:G.hmT},d,{bytesPerRow:n*8},[n,n])}}
// keeps the grid under the ground mesh. The mesh stays round ground zero unless the viewer is down in the air a long way from it
function hmSync(){const p=cam.p,r=Math.hypot(p[0],p[2]);HM.mc=!away()&&!S.bomb&&r>Math.max(12650,3*p[1])?[Math.floor(p[0]/16)*16,Math.floor(p[2]/16)*16]:[0,0];if(!EARTH.ok)return HM.mc;
  const[x,z]=HM.mc,k=S.lat+','+S.lon,h=HM.c*HM.n/2;if(HM.k!==k||Math.hypot(x-HM.x-h,z-HM.z-h)>2.2e5){HM.k=k;hmFill(x,z)}
  // are there woods here? On the scene's own ground that is settled, further out the map says so: dark, greener than red, dry land
  let w=S.env===4?1:0;if(r>2.5e4&&(HM.wl!==k||Math.hypot(p[0]-HM.wp[0],p[2]-HM.wp[1])>2e3)){HM.wp=[p[0],p[2]];HM.wl=k;const[la,lo]=toLL(p[0],p[2]),R=mapAt(EARTH.g,la,lo),i=mapAt(EARTH.g.subarray(1),la,lo),dry=1-sstep(.2,.5,mapAt(EARTH.w,la,lo)/255);HM.wv=dry*sstep(100,55,R)*sstep(.98,1.12,i/Math.max(R,1))}
  if(r>2.5e4)w=mix(w,HM.wv??w,sstep(2.5e4,4.5e4,r));HM.wood=w;return HM.mc}
// quadratic B-spline through the grid: smooth, without creases along the squares
function hmAt(x,z){const d=HM.d,n=HM.n;if(!d)return[0,0];const u=(x-HM.x)/HM.c,v=(z-HM.z)/HM.c,i=Math.floor(u+.5),j=Math.floor(v+.5),f=u-i,g=v-j,wx=[.5*(.5-f)**2,.75-f*f,.5*(.5+f)**2],wz=[.5*(.5-g)**2,.75-g*g,.5*(.5+g)**2];let a=0,b=0;
  for(let q=0;q<3;q++)for(let p=0;p<3;p++){const k=(clamp(j+q-1,0,n-1)*n+clamp(i+p-1,0,n-1))*2,w=wx[p]*wz[q];a+=d[k]*w;b+=d[k+1]*w}return[a,b]}
/* volcanoes: the mountain stands there before it goes off */
const volc=()=>S.kind!=='vol'?[0,1]:S.voS==='sea'?[170,2600]:[1900,8800];
// a burst in space: the shell of the magnetic field it lies on. Field lines stay on one shell, r = L cos^2(latitude)
const aur=()=>{const D=S.dets[0];if(!D||D.h<1.5e5)return[0,0,0,0];return[(RE+D.h)/RE/Math.cos(S.lat*RAD)**2,S.lon*RAD,D.t,Math.min(D.W/1400,30)**.5]};
/* places */
const CITY=__CITIES__.split(';').map(l=>{const a=l.split(',');return{n:a[0],la:+a[1],lo:+a[2],p:+a[3]}});
const arc=(a,b,c,d)=>{const u=axes(a,b).u,v=axes(c,d).u;return RE*Math.acos(clamp(V.dot(u,v),-1,1))};
const nearCity=(la,lo)=>{let b=null,m=1e12;for(const c of CITY){const d=arc(la,lo,c.la,c.lo);if(d<m){m=d;b=c}}return[b,m]};
// what stands there: 0 desert, 1 city, 2 ocean, 3 snow, 4 forest
function landAt(la,lo){const[c,m]=nearCity(la,lo);if(m<2e4+9e3*Math.sqrt(c.p))return 1;if(!EARTH.ok)return 0;const i=(clamp((90-la)/180*1024|0,0,1023)*2048+((((lo+180)/360*2048|0)%2048+2048)%2048))*4;if(EARTH.w[i]>120)return 2;const[r,g,b]=EARTH.g.subarray(i,i+3);return Math.min(r,g,b)>148&&b>r*.9?3:(r>g*1.07&&r>95)||(r>b*1.2&&r>150)?0:4}
// where scenes and hand-picked ground stand when nobody has chosen a spot on the globe
const HOME=[[37.1,-116.05],[41.6,-93.6],[11.66,162.2],[73.4,-41],[60.886,101.894]];
const SPOT={Trinity:[33.677,-106.475],'Little Boy':[34.395,132.454],'Fat Man':[32.774,129.863],'Crossroads Baker':[11.59,165.51],'RDS-1':[50.44,77.81],'Ivy Mike':[11.67,162.19],'Ivy King':[11.56,162.35],'Upshot-Knothole Grable':[36.80,-115.92],'Annie house':[37.05,-116.03],'Castle Bravo':[11.697,165.27],'Castle Romeo':[11.69,165.26],'Plumbbob Hood':[37.15,-116.04],'Hardtack Teak':[16.73,-169.53],'Tsar Bomba':[73.85,54.5],'Storax Sedan':[37.177,-116.046],'Davy Crockett':[37.12,-116.30],
  Halifax:[44.67,-63.60],'Sailor Hat':[20.50,-156.68],'Minor Scale':[33.63,-106.48],Beirut:[33.901,35.519],'Meteor Crater':[35.027,-111.022],Tunguska:[60.886,101.894],Chelyabinsk:[54.8,61.1],'The end of the dinosaurs':[21.3,-89.5],'Hunga Tonga':[-20.54,-175.39],'Mount St. Helens':[46.2,-122.19],'Starfish Prime':[16.7,-169.5],'N1 moon rocket':[45.99,63.56],Tianjin:[39.04,117.74],'A string of comets':[12,-35],'Pinatubo':[15.14,120.35],'A supervolcano':[44.43,-110.67]};
const fLL=(la,lo)=>Math.abs(la).toFixed(1)+'° '+(la<0?'S':'N')+', '+Math.abs(lo).toFixed(1)+'° '+(lo<0?'W':'E');
const placeName=()=>{const[c,m]=nearCity(S.lat,S.lon);return m<9e4?c.n:['Desert','City','Ocean','Ice and snow','Forest and fields'][S.env]};
// moves ground zero. The sun stays where it is, so a spot on the dark side is dark
function setPlace(la,lo,o={}){lo=((lo+180)%360+360)%360-180;la=clamp(la,-89,89);if(!o.keepTime)S.tod=((S.tod+(lo-S.lon)/15)%24+24)%24;S.lat=la;S.lon=lo;S.env=o.env??landAt(la,lo);S.fleet=false;S.m=null;curPre=-1;S.placed=true;
  if(S.cam==='planet'){cam.pl.gla=la;cam.pl.glo=lo}else{cam.gp=spot(0);cam.tx=cam.tz=0}reset();last.sun=null;sync()}
// the look of a screen point, in straight space, and where it meets the ground
function rayAt(sx,sy){const c=last.c,x=sx/cv.clientWidth*2-1,y=1-sy/cv.clientHeight*2,d=V.norm(turnJ(V.add(c.f,V.add(V.mul(c.r,x),V.mul(c.u,y))),c.q)),o=[c.pE[0],c.pE[1]+RE,c.pE[2]],b=V.dot(o,d),k=b*b-(V.dot(o,o)-RE*RE);if(k<0)return null;const t=-b-Math.sqrt(k);return t>0?unbJ(V.add(c.pE,V.mul(d,t))):null}
function pickAt(sx,sy){const p=rayAt(sx,sy);if(!p)return false;let[la,lo]=toLL(p[0],p[2]);const[c,m]=nearCity(la,lo);if(m<last.c.p[1]*2*last.c.ty/cv.clientHeight*9+8e3){la=c.la;lo=c.lo}setPlace(la,lo);return true}
// the view of the whole globe: over a latitude and longitude, north up
const planetPose=()=>{const P=cam.pl,A=axes(S.lat,S.lon),B=axes(P.la,P.lo),L=v=>[V.dot(v,A.e),V.dot(v,A.u),V.dot(v,A.s)],u=L(B.u),e=L(B.e),pE=[u[0]*(RE+P.alt),u[1]*(RE+P.alt)-RE,u[2]*(RE+P.alt)],p=unbJ(pE),q=frameAt(p);return{p,f:turnJ(V.mul(u,-1),q,-1),r:turnJ(e,q,-1)}};
function planetStep(dt){const P=cam.pl,k=1-Math.exp(-dt*7),d=((P.glo-P.lo+540)%360+360)%360-180;P.la+=(P.gla-P.la)*k;P.lo+=d*k;P.alt*=Math.exp(Math.log(P.galt/P.alt)*k)}
// the space station: 420 km up at 7.66 km/s on a circle tilted 51.6 degrees. It comes up from the south-west and passes about 300 km to the side of ground zero.
// Places nearer the poles than its orbit goes are seen from the edge of it. It flies on a clock of its own, so that speeding up the cloud does not whip it out of sight
// the lens an astronaut would pick: the whole view for something huge, a long one for a small cloud or a far one. It never shuts out the curve of the Earth
function issLens(){const p=issAt(40),D=S.dets[0],Rf=D?.Rf||fireballR(S.W,Math.max(S.h,0))||100;if((D?D.h:S.h)>1.5e5)return 52;return clamp(57.3*20*Math.min(Rf,1e5)/V.len(bendJ(p)),13,52)}
function issAt(t){const h=42e4,i=51.64,la=clamp(S.lat-2*Math.sign(S.lat||1),-i+.05,i-.05),A=axes(S.lat,S.lon),B=axes(la,S.lon+2/Math.max(Math.cos(la*RAD),.2)),z=Math.asin(clamp(Math.cos(i*RAD)/Math.cos(la*RAD),-1,1)),
  g=[0,1,2].map(k=>B.e[k]*Math.sin(z)-B.s[k]*Math.cos(z)),a=(t*7660-11e5)/(RE+h),q=[0,1,2].map(k=>(B.u[k]*Math.cos(a)+g[k]*Math.sin(a))*(RE+h));return unbJ([V.dot(q,A.e),V.dot(q,A.u)-RE,V.dot(q,A.s)])}
// where ground zero is on the screen, for the marker
function pinAt(){const c=last.c,v=V.mul(c.pE,-1),f=turnJ(c.f,c.q),r=turnJ(c.r,c.q),u=turnJ(c.u,c.q),z=V.dot(v,f);if(z<=0||V.dot(v,[0,1,0])>0)return null;return[(V.dot(v,r)/V.dot(r,r)/z*.5+.5)*cv.clientWidth,(.5-V.dot(v,u)/V.dot(u,u)/z*.5)*cv.clientHeight]}
/* what the very biggest bursts do to the whole planet. Energies in kilotons */
const BREAK=5.4e19; // pulls the Earth apart against its own gravity
const broken=()=>S.dets.some(D=>D.W>=BREAK*.98&&(D.type>0||D.h<D.Rf)&&D.t>2);
function worldFx(){let R=0,th=0,hot=0,melt=0,br=-1,bs=0;for(const D of S.dets){const ground=D.type>0||D.h<D.Rf;if(!ground)continue;const k=sstep(8,10.8,Math.log10(D.W)),t=D.t,l=Math.log10(D.W);
    if(k>0){const v=1500+3500*sstep(8.5,12,l),r=D.crater*2+v*Math.max(t-20,0);R=Math.max(R,r);th=Math.max(th,k*sstep(10,400,t));hot=Math.max(hot,k*1.1*sstep(10,200,t)*Math.exp(-t/9000))}
    if(l>14.5)melt=Math.max(melt,sstep(14.5,16.5,l)*sstep(0,1,t/(5400*Math.max(.03,(BREAK/D.W)**.25))));
    if(D.W>=BREAK*.98){br=Math.max(br,t);bs=Math.max(bs,D.W/BREAK)}}
  return{gx:[Math.max(Math.min(R,4e7),1),th,hot,melt],gy:[br,bs,0,0]}}
/* how big real clouds get. Height of the top after ten minutes, in metres, by yield in kilotons. Chemical blasts: Church 1969. Nuclear: Glasstone and Dolan 1977 (figure 2.16 and the
   table of climb for a megaton), Castle and Ivy cloud measurements, Tsar Bomba. Width after ten minutes: .873 W^.427 km, which gives 2.3 km for 10 kt, 17 for a megaton and 55 for Castle Bravo */
// the air over a place: where the weather layer ends, and how warm it is at the sea, by latitude
const tropY=()=>8800+7700*Math.cos(S.lat*RAD)**2.5,surfT=()=>301-45*Math.sin(S.lat*RAD)**2;
