// embedded files are decoded here rather than with fetch('data:...'), which some page hosts block
const b64bytes=s=>{const t=atob(s),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u},b64blob=(s,type)=>new Blob([b64bytes(s)],{type});
const MAXD=6;
const W_COMMON=/*wgsl*/`/*SMN*/
// p: place, age. a: yield kt, ball radius, shock radius, dust radius. b: light, type, how much ground it took in, vapour. c: crater, dust, growth time, seed
// d: ball radius now, its surface temperature, burn radius or jet speed, jet radius. e: gas temperature, cooling, smoke made, heat given off (1 = like a nuclear burst)
// f: smoke colour, how much of it. g: length of the heat pulse, flatness, sparks, kind of sparks
struct Det{p:vec4f,a:vec4f,b:vec4f,c:vec4f,d:vec4f,e:vec4f,f:vec4f,g:vec4f};
struct Uni{
 vp:mat4x4f, cr:vec4f,cu:vec4f,cf:vec4f, pvp:mat4x4f,
 cam:vec4f,pcam:vec4f,res:vec4f,
 sunD:vec4f,sunC0:vec4f,sunC1:vec4f,amb:vec4f,
 dom:vec4f,domO:vec4f,sim:vec4f,env:vec4f,nA:vec4f,nB:vec4f,
 fire:vec4f,post:vec4f,m0:vec4f,m1:vec4f,sim2:vec4f,obs0:vec4f,obs1:vec4f,obs2:vec4f,obs3:vec4f,
 det:array<Det,${MAXD}>, sm:array<mat4x4f,3>, smp:vec4f,
 // cl: cover, base, depth, gloom. cl2: kind (1 heaps, 2 deck), rain, ash, black. cap: x, z, top, radius. fo: any, paint, puffs, -. fo2: grid half widths
 cl:vec4f,cl2:vec4f,cap:vec4f,fo:vec4f,fo2:vec4f,
 // the cloud after it has stopped rising. lt: on, how far the grid is stretched, its age in seconds, how far it has turned from billows to haze. lt2: wind run so far, wind run per second of this frame. rb0, rb1: the box that holds it
 lt:vec4f,lt2:vec4f,rb0:vec4f,rb1:vec4f,
 // the bomb model. bm: kind, height, -, fireball radius. bb: box centre height and half sizes. bp: where, how lit
 bm:vec4f,bb:vec4f,bp:vec4f,
 // the planet. ce: the eye in straight space, radius (0: draw flat, as the shadow maps want it). cq: which way the eye lies from ground zero, sine and cosine of the angle between them
 // pe: east, up and south of ground zero as seen from the planet, and in w: sine of the dip of the horizon, how far the weather has turned, steepness of the relief
 // sunT: the real sun, also at night. sl: the same as the eye sees it, and how much of it lights the night sky. be0, be1: the straight box around the bent cloud
 // gx: ash round the planet: how far it has got, how thick, how hot. molten surface. gy: breaking up: seconds since, strength
 ce:vec4f,cq:vec4f,pe:array<vec4f,3>,sunT:vec4f,sl:vec4f,be0:vec4f,be1:vec4f, // be0.w: how high the hills are here, be1.w: where the real map takes over
 gx:vec4f,gy:vec4f,
 // gy.z: how fast the shock off the ground throws the fireball up. gz: the old cloud: eddy mixing sideways and up, width of its box in heights before this step and after it
 gz:vec4f,
 // vo: a volcano: height and half width of the mountain, how much lightning, speed of the vent. au: a burst in space: which shell of the magnetic field it is on, its longitude, seconds since, strength
 vo:vec4f,au:vec4f,
 // the room the viewer is in. rm: where, cosine and sine of its turn. rn: half width and depth, height of its floor (below zero: it takes up the whole plot), on (2: dug in)
 rm:vec4f,rn:vec4f,
 // eo: what is left of the eye's place after rounding to single precision, and how wooded the real map is there
 // hm: the real relief around the viewer, a grid of numbers in hmT: place of its first cell, size of a cell. mc: the middle of the ground mesh, always whole multiples of 16 m, and z: 1 while the shader of the close-up ground is still being compiled and the globe stands in for it
 eo:vec4f,hm:vec4f,mc:vec4f
};
@group(0) @binding(0) var<uniform> U:Uni;
const PI=3.14159265;
// depths are kept in half precision: one unit is at least 100 m, more when the picture spans continents
fn DSC()->f32{return max(100.,U.dom.w*U.sim.z*4e-4);}
fn sat(x:f32)->f32{return clamp(x,0.,1.);}
/* The world is kept flat: x and z are metres walked along the ground from ground zero, y is height above the sea. Everything that is drawn goes through
   bend() on its way to the screen, and every point along a ray comes back through unb(). Nothing else in the program needs to know the planet is round */
const RE=6371e3;
fn snc(x:f32)->f32{let q=x*x;return select(sin(x)/max(x,1e-6),1.-q/6.*(1.-q/20.*(1.-q/42.)),x<.6);} // sin(x)/x, exact for the tiny angles that matter most
fn bend(p:vec3f)->vec3f{let a=length(p.xz)/RE;let s=.5*a*snc(.5*a);let k=snc(a)*(1.+p.y/RE);return vec3f(p.x*k,p.y-2.*s*s*(RE+p.y),p.z*k);}
fn unb(p:vec3f)->vec3f{let h=RE+p.y;let r2=dot(p.xz,p.xz);
 if(r2<9e9&&p.y>-2e3){let k=RE/h;return vec3f(p.x*k,p.y+.5*r2/h,p.z*k);} // within 95 km this is right to a few centimetres in height, and it runs for every step of every ray
 let l=sqrt(r2+h*h);let r=sqrt(r2);let q=r/max(h,1.);let q2=q*q;
 let k=select(atan2(r,h)/max(r,1.),(1.-q2*(1./3.-q2*(.2-q2*(1./7.-q2/9.))))/h,h>0.&&q<.25)*RE;return vec3f(p.x*k,select(l-RE,p.y+r2/(l+h),h>0.),p.z*k);}
// directions: from level with the ground under the eye to straight space, and back
fn turn(v:vec3f,s:f32)->vec3f{let u=U.cq.xy;let r=dot(v.xz,u);let k=s*v.y-s*s/(1.+U.cq.w)*r;if(U.cq.w<-.999){return vec3f(v.x-2.*u.x*r,-v.y,v.z-2.*u.y*r);}return vec3f(v.x+u.x*k,v.y*U.cq.w-s*r,v.z+u.y*k);}
fn g2e(v:vec3f)->vec3f{return turn(v,U.cq.z);}
fn e2g(v:vec3f)->vec3f{return turn(v,-U.cq.z);}
// from the eye to p in straight space. The same as bend(p) less the eye, but worked out from their difference, so that nothing trembles when both are hundreds of kilometres from ground zero:
// a single-precision number that large only comes in steps of several centimetres
fn sinS(x:f32)->f32{return x*snc(x);}
fn rel(p:vec3f)->vec3f{let c=U.cam.xyz;let d=(p-c)-U.eo.xyz;let u=U.cq.xy;let rc=length(c.xz);let rp=length(p.xz);let dr=dot(d.xz,p.xz+c.xz)/max(rp+rc,1e-3);
 let hd=.5*dr/RE;let md=.5*(rp+rc)/RE;let s2=sinS(.5*md);let sh=2.*sinS(hd);let H=RE+p.y;
 let h=(d.xz-u*dr)*snc(rp/RE)*(1.+p.y/RE)+u*(H*(1.-2.*s2*s2)*sh+U.cq.z*d.y);return vec3f(h.x,d.y*U.cq.w-H*sinS(md)*sh,h.y);}
fn bvp(p:vec3f)->vec4f{if(U.ce.w<=0.){return U.vp*vec4f(p,1.);}return U.vp*vec4f(rel(p),1.);}
// where a look in direction d (level frame) crosses the ball of height h
fn sph(h:f32,d:vec3f)->vec2f{let b=(RE+U.cam.y)*d.y;let c=(U.cam.y-h)*(U.cam.y+h+2.*RE);let q=b*b-c;if(q<0.){return vec2f(1e9,-1e9);}let s=sqrt(q);let m=-(b+select(-s,s,b>=0.));let e=c/select(m,1e-3,abs(m)<1e-3);return vec2f(min(m,e),max(m,e));}
// the first stretch of that look between two heights, as far as the ground
fn layr(lo:f32,hi:f32,d:vec3f)->vec2f{let o=sph(hi,d);if(o.y<=0.){return vec2f(1e9,-1.);}let i=sph(lo,d);if(U.cam.y<lo){return vec2f(max(i.y,0.),o.y);}return vec2f(max(o.x,0.),select(o.y,min(o.y,i.x),i.y>0.&&i.x>0.));}
fn h11(p0:f32)->f32{var p=fract(p0*.1031);p*=p+33.33;p*=p+p;return fract(p);}
fn h13(p:vec3f)->f32{var q=fract(p*.1031);q+=dot(q,q.zyx+31.32);return fract((q.x+q.y)*q.z);}
fn h12(p:vec2f)->f32{var q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
fn vn3(p:vec3f)->f32{let i=floor(p);var f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h13(i),h13(i+vec3f(1,0,0)),f.x),mix(h13(i+vec3f(0,1,0)),h13(i+vec3f(1,1,0)),f.x),f.y),
 mix(mix(h13(i+vec3f(0,0,1)),h13(i+vec3f(1,0,1)),f.x),mix(h13(i+vec3f(0,1,1)),h13(i+vec3f(1,1,1)),f.x),f.y),f.z);}
fn vn2(p:vec2f)->f32{let i=floor(p);var f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h12(i),h12(i+vec2f(1,0)),f.x),mix(h12(i+vec2f(0,1)),h12(i+vec2f(1,1)),f.x),f.y);}
// does something at p, q wide, stand where the room is? What does is left out
fn roomAt(p:vec2f,q:vec2f)->bool{if(U.rn.w<.5){return false;}let c=abs(U.rm.z);let s=abs(U.rm.w);return all(abs(p-U.rm.xy)<q+vec2f(c*U.rn.x+s*U.rn.y,s*U.rn.x+c*U.rn.y));}
fn roomBox(p:vec2f,q:vec2f,y0:f32,y1:f32)->bool{return roomAt(p,q)&&(U.rn.z<0.||(y0<U.rn.z+3.6&&y1>U.rn.z-.6));}
fn inRoom(p:vec3f)->bool{return roomAt(p.xz,vec2f(.1))&&p.y>U.rn.z-.8&&p.y<max(U.rn.z,0.)+3.6;}
// the city plan, shared by everything that draws the city (3_main.js has the same three functions for the CPU)
fn riverD(p:vec2f)->f32{let s=p.x*.42+p.y*.907;return p.x*.907-p.y*.42-1750.-420.*sin(s/1900.+.6)-170.*sin(s/730.);}
fn parkAt(p:vec2f)->f32{let g=floor(floor(p/110.)/vec2f(4.,3.));return step(h12(g+vec2f(61.,17.)),.075)*step(700.,length((g*vec2f(4.,3.)+vec2f(2.,1.5))*110.));}
fn boulD(p:vec2f)->f32{return min(select(1e5,abs(p.x*.62-p.y*.785),dot(p,p)>8.1e5),abs(length(p)-3650.));}
// which blocks are built on: one town in one piece, with wide bays and fingers along its edge. c: block number (the CPU has the same two)
fn builtC(c:vec2f)->f32{let q=(c+.5)*110.;return step(length(q)*(.80+.42*vn2(q/2300.+5.))+(vn2(q/800.+9.)-.5)*700.,6450.);}
// blocks of houses with gardens, as against flats, shops and yards
fn subC(c:vec2f)->f32{let q=(c+.5)*110.;return step(2300.,length(q))*step(850.,distance(q,vec2f(2600.,-1500.)))*step(.13,h12(c+7.));}
// 1 on a built block or on the street along one
fn builtAt(p:vec2f)->f32{let c=floor(p/110.);let b=(fract(p/110.+.5)-.5)*110.;let n=vec2f(select(1.,-1.,b.x>0.),select(1.,-1.,b.y>0.));let k=step(abs(b),vec2f(10.2));
 var m=builtC(c);if(m<.5&&k.x>.5){m=builtC(c+vec2f(n.x,0.));}if(m<.5&&k.y>.5){m=builtC(c+vec2f(0.,n.y));}if(m<.5&&k.x*k.y>.5){m=builtC(c+n);}return m;}
// the deck of a street bridge: every third street that runs along x carries on over the river
fn onBr(p:vec2f)->bool{return abs((fract(p.y/330.+.5)-.5)*330.)<=13.&&builtAt(p)>.5;}
// what colour a car is, so that painted ones far off and modelled ones close by agree
fn carCol(h:f32)->vec3f{if(h<.26){return vec3f(.60,.60,.585);}if(h<.44){return vec3f(.024,.024,.026);}if(h<.60){return vec3f(.20,.205,.215);}if(h<.74){return vec3f(.40,.41,.42);}if(h<.83){return vec3f(.028,.060,.165);}if(h<.91){return vec3f(.26,.020,.018);}if(h<.96){return vec3f(.27,.235,.18);}return vec3f(.035,.075,.050);}
// metres to the nearest of the six roads that leave town
fn laneD(p:vec2f)->f32{let r=length(p);let a=atan2(p.y,p.x);var m=1e5;for(var k=0;k<6;k++){let d=a-(f32(k)*1.0471976+.35+.16*sin(r/2300.+f32(k)*2.));m=min(m,abs(d-6.2831853*round(d/6.2831853))*r);}return m;}
// anything but open water: the banks, and whatever bridges the river
fn landR(p:vec2f)->bool{return abs(riverD(p))>85.||onBr(p)||boulD(p)<17.||(dot(p,p)>2.7e7&&laneD(p)<6.);}
// fires take hold in clusters and leave gaps between them
fn roomF(id:vec2f,sd:f32,share:f32)->f32{let r=vn2(id*.33+sd)*.62+.38*h12(id+sd*.37);return smoothstep(share+.05,share-.05,r)*smoothstep(share-.62,share-.46,r);}
fn burnF(p:vec2f)->f32{return smoothstep(.43,.66,vn2(p/340.+3.)*.62+vn2(p/115.+9.)*.38);}
fn emis(T:f32)->f32{return 2.2*pow(max(T,0.)/2.,5.)*smoothstep(.65,1.1,T);}
fn bb(T:f32)->vec3f{
 let t=clamp(T,.8,12.);
 let r=1.;let g=sat(.39*log(t*10.)-.632);let b=select(select(sat(.543*log(t*10.-10.)-1.196),0.,t<1.9),1.,t>=6.6);
 var c=vec3f(r,pow(g,2.2),pow(b,2.2));
 if(t>6.6){c.x=pow(sat(1.293*pow(t*10.-60.,-.1332)),2.2);c.y=pow(sat(1.13*pow(t*10.-60.,-.0755)),2.2);}
 return c/max(dot(c,vec3f(.2126,.7152,.0722)),.05);}
// the real cloud stays optically thick as it spreads: scale material with growth
// smoke is counted per kilogram of air. High up a kilogram fills a great deal of space, and the same smoke hides less: a gram of it in every kilo blocks .15 x the weight of the air, per metre
fn thin(y:f32)->f32{return min(.18*exp(-max(y,0.)/7600.)*U.sim.z*U.dom.w/(U.m0.w*1.5),1.);}
fn vis(s:vec4f,uy:f32)->vec4f{let g=U.m0.y;let m=(s.y+s.z)*g;let k=g/(1.+m*.35)*thin(U.dom.y+uy*U.sim.z*U.dom.w);return vec4f(s.x,s.y*k,s.z*k,s.w);}
fn windAt(y:f32)->vec3f{return windP(y,U.env.zw);}
// the same profile applied to any wind at 1500 m, or to the distance such a wind has covered
fn windP(y:f32,w:vec2f)->vec3f{let s=pow(clamp(max(y,0.)/1500.,0.02,6.),.35);let a=y/9000.;
 let c=cos(a*.8);let d=sin(a*.8);return vec3f(w.x*c-w.y*d,0.,w.x*d+w.y*c)*s;}
/* the air itself. Temperature falls 6.5 degrees a kilometre up to the tropopause (U.m1.x, high over the tropics and low near the poles) and hardly changes above.
   Water is counted in grams per kilogram of air */
// how fast the air cools with height: 6.5 degrees a kilometre on average. Over a hot dry desert the lowest five kilometres are stirred by the ground and cool by 8.4, and the air above them still by 7.3, so clouds climb further through it
fn dry(y:f32)->f32{return select(0.,mix(.8e-3,1.9e-3,smoothstep(6000.,4800.,y)),U.env.x==0.);}
fn airT(y:f32)->f32{let t=U.m1.x;return max(U.sim2.x-6.5e-3*min(y,t)-select(0.,1.9e-3*(min(y,5400.)-2700.)+.8e-3*max(min(y,t)-5400.,0.),U.env.x==0.),196.)+1.1e-3*clamp(y-max(t,2e4),0.,27e3);}
fn airP(y:f32)->f32{return 1013.*exp(-y/7600.);}
// how much vapour air can hold at this temperature (Bolton 1980)
fn qsat(T:f32,p:f32)->f32{let e=6.112*exp(17.67*(T-273.15)/(T-29.65));return 622.*e/max(p-e,p*.05);}
fn rhA(y:f32)->f32{let t=U.m1.x;return U.env.y*mix(1.,.45,sat(y/t))*mix(1.,.04,smoothstep(t-1200.,t+1500.,y));}
// the cold of the tropopause freezes nearly all water out, so above it there are only about 4 milligrams in a kilo, all the way up
fn qair(y:f32)->f32{return min(rhA(y)*qsat(airT(y),airP(y)),mix(60.,.004,smoothstep(U.m1.x-500.,U.m1.x+2500.,y)));}
// how steeply it resists being lifted: share of its buoyancy a parcel loses per metre
fn N2g(y:f32)->f32{return mix(3.26e-3-dry(y),9.76e-3,smoothstep(U.m1.x-1200.,U.m1.x+1500.,y))/airT(y);}
// vapour q and droplets c in air of temperature T (buoyancy b) at height y settle into balance. Condensing gives off heat, evaporating takes it back
fn wet(b:f32,q:f32,c:f32,y:f32)->vec3f{let T0=airT(y);let T=T0/(1.-min(b,.6));let qs=qsat(min(T,372.),airP(y));
 let x=clamp((q-qs)/(1.+13.48e3*qs/(T*T)),-c,q);return vec3f(b+(1.-b)*2.49*x/T0,q-x,c+x);}
/* the weather already there, and what the blast does to it */
// overpressure in atmospheres at d metres from a burst of W kt (Brode)
fn dpB(W:f32,d:f32)->f32{let z=max(d/pow(.875e6*max(W,1e-5),.3333),.6);return .975/z+1.455/(z*z)+5.85/(z*z*z);}
struct CB{o:vec2f,k:f32,g:f32};
// o: how far the cloud here has been shoved, k: what is left of it, g: extra condensation in the ring behind the shock
fn clBlow(p:vec3f)->CB{var r:CB;r.o=vec2f(0);r.k=1.;r.g=0.;
 for(var i=0;i<i32(U.sim.w);i++){let D=U.det[i];if(D.p.w<0.||D.p.w>7200.){continue;}let v=p-D.p.xyz;let d=length(v);let ag=(D.a.z-d)/345.;if(ag<=0.){continue;}
  let dp=dpB(D.a.x,d)*step(D.p.y,3e4);let td=.45*pow(D.a.x,.333)*pow(dp+.01,-.2);let u=min(243.*dp/sqrt(1.+.857*dp),400.);let x=ag/td;let f=exp(-D.p.w/2400.);
  r.o+=normalize(v.xz+.01)*u*td*.40*(1.-exp(-x*2.2))*f;r.k*=1.-smoothstep(.030,.13,dp)*(1.-exp(-x*1.3))*f;
  r.g+=sat(dp*8.)*(exp(-x*x*30.)+select(0.,.9*sin(PI*(x-.8)/3.4),x>.8&&x<4.2));}
 // the rising cloud opens a hole and lifts the rim
 if(U.cap.w>1.&&U.cap.z>U.cl.y){let q=length(p.xz-U.cap.xy)/U.cap.w;r.k*=smoothstep(.55,1.25,q);}
 return r;}
fn clF(q0:vec2f)->f32{let q=q0-U.env.zw*U.sim.y*1.25;
 if(U.cl2.x>1.5){let n=vn2(q/4300.)*.5+vn2(q/1500.+4.)*.3+vn2(q/560.+9.)*.2;return sat(.5+(n-.5)*1.5+(U.cl.x-.5)*1.3);}
 let n=vn2(q/3900.+2.)*.46+vn2(q/1650.+7.)*.34+vn2(q/690.+3.)*.20;return smoothstep(1.-U.cl.x,1.22-U.cl.x,n);}
// sunlight that gets past the clouds to a place below them
fn clSh(p:vec3f)->f32{if(U.cl2.x<.5||p.y>U.cl.y){return 1.;}let m=U.cl.y+.3*U.cl.z;let q=p.xz+U.sunD.xz/max(U.sunD.y,.08)*(m-p.y);let B=clBlow(vec3f(q.x,m,q.y));return mix(1.,select(.22,.05,U.cl2.x>1.5),smoothstep(.06,.55,clF(q-B.o)*B.k));}
// rising column / ejecta fan of a buried or submerged burst
fn nozzle(p:vec3f,i:i32)->f32{let D=U.det[i];if(D.b.y<1.5||D.p.w<0.||D.p.w>D.c.z){return 0.;}
 let t=D.p.w;let q=p.xz-D.p.xz;let rr=length(q);let a=normalize(q+.01);let H=D.d.z*D.d.z/19.6;let y=max(p.y,0.);
 let earth=D.b.y>2.5;let n=vn3(vec3f(a*select(3.5,6.,earth),D.c.w));let n2=vn3(vec3f(a*11.,D.c.w+y/D.d.w*.6));
 let top=(D.d.z*t-4.9*t*t+select(.30*H*(1.-exp(-t*2.2)),0.,earth))*select(.80+.28*n,.45+.75*n*n+.2*n2,earth)+U.dom.w;
 let r0=D.d.w*(.55+.45*sat(t*.8))*select(1.+.45*smoothstep(.55,1.1,y/H),.7+1.5*y/H*(.6+.8*n2),earth)*(.9+.2*n2);
 let x=rr/r0;return smoothstep(1.12,.86,x)*(.35+.65*smoothstep(.2,.75,x))*smoothstep(top+U.dom.w,top-U.dom.w,y);}
`;
const W_SIM={};
W_SIM.advect=/*wgsl*/`
@group(0) @binding(1) var smp:sampler;
@group(0) @binding(2) var tv:texture_3d<f32>;
@group(0) @binding(3) var ts:texture_3d<f32>;
@group(0) @binding(4) var ov:texture_storage_3d<rgba16float,write>;
@group(0) @binding(5) var os:texture_storage_3d<rgba16float,write>;
fn cr(t:texture_3d<f32>,u:vec3f,N:f32)->vec4f{
 let x=u*N-.5;let b=floor(x);let f=x-b;
 let w0=f*(-.5+f*(1.-.5*f));let w1=1.+f*f*(-2.5+1.5*f);let w2=f*(.5+f*(2.-1.5*f));let w3=f*f*(-.5+.5*f);
 let w=w1+w2;let c=(b+.5+w2/w)/N;let a=(b-.5)/N;let d=(b+2.5)/N;
 let s0=textureSampleLevel(t,smp,c,0.);
 let s1=textureSampleLevel(t,smp,vec3f(a.x,c.yz),0.);let s2=textureSampleLevel(t,smp,vec3f(d.x,c.yz),0.);
 let s3=textureSampleLevel(t,smp,vec3f(c.x,a.y,c.z),0.);let s4=textureSampleLevel(t,smp,vec3f(c.x,d.y,c.z),0.);
 let s5=textureSampleLevel(t,smp,vec3f(c.xy,a.z),0.);let s6=textureSampleLevel(t,smp,vec3f(c.xy,d.z),0.);
 let k0=w.x*w.y*w.z;let k1=w0.x*w.y*w.z;let k2=w3.x*w.y*w.z;let k3=w.x*w0.y*w.z;let k4=w.x*w3.y*w.z;let k5=w.x*w.y*w0.z;let k6=w.x*w.y*w3.z;
 let r=(s0*k0+s1*k1+s2*k2+s3*k3+s4*k4+s5*k5+s6*k6)/(k0+k1+k2+k3+k4+k5+k6);
 let mn=min(s0,min(min(min(s1,s2),min(s3,s4)),min(s5,s6)));let mx=max(s0,max(max(max(s1,s2),max(s3,s4)),max(s5,s6)));
 return clamp(r,mn,mx);}
// the air is never still. Gusts of every size down to what the grid can hold, the smaller the weaker, as the law of the cascade has it (speed goes with the cube root of size).
// Near the ground the sun and the wind stir it, higher up it is calmer
fn gust(p:vec3f,h:f32)->vec3f{let w=windAt(p.y);let sg=(.45*mix(.10,1.,sat(U.sunT.y*1.8))+.088*length(w.xz))*mix(.30,1.,smoothstep(2600.,900.,p.y))*smoothstep(0.,60.,p.y+20.);var g=vec3f(0.);var l=1400.;
 for(var i=0;i<4;i++){if(l<5.*h){break;}let q=(p-vec3f(w.x,0.,w.z)*U.sim.y)/l+f32(i)*17.3+U.det[0].c.w;g+=(vec3f(vn3(q),vn3(q+31.7)*.8+.1,vn3(q+67.1))-.5)*pow(l/1400.,.3333);l*=.31;}return g*sg*3.2;}
// the motion and make-up around a point
// the middle has to weigh as much as the rest together: without it ripples about 2r long come out upside down and every step makes them bigger
fn wide(t:texture_3d<f32>,u:vec3f,r:f32)->vec4f{return .5*textureSampleLevel(t,smp,u,0.)+.5*(textureSampleLevel(t,smp,u+vec3f(r,0,0),0.)+textureSampleLevel(t,smp,u-vec3f(r,0,0),0.)+textureSampleLevel(t,smp,u+vec3f(0,r,0),0.)+textureSampleLevel(t,smp,u-vec3f(0,r,0),0.)+textureSampleLevel(t,smp,u+vec3f(0,0,r),0.)+textureSampleLevel(t,smp,u-vec3f(0,0,r),0.))/6.;}
@compute @workgroup_size(8,8,4) fn main(@builtin(global_invocation_id) id:vec3u){
 let N=U.sim.z;if(any(vec3f(id)>=vec3f(N))){return;}
 let dt=U.sim.x;let h=U.dom.w;let p=U.dom.xyz+(vec3f(id)+.5)*h;let LO=U.domO.w*N;
 let u0=(p-U.domO.xyz)/LO;
 var v1=textureSampleLevel(tv,smp,u0,0.).xyz;
 v1=textureSampleLevel(tv,smp,(p-.5*dt*v1-U.domO.xyz)/LO,0.).xyz;
 var q=p-dt*v1;if(U.dom.y<1.){q.y=max(q.y,h*.5);}
 let uq=(q-U.domO.xyz)/LO;
 let wnd=windAt(p.y)+gust(p,h);var v=wnd;var s=vec4f(0);var qx=0.; // qx: vapour beyond what the air at this height holds anyway
 let e=.25/N;
 if(all(uq>vec3f(-e))&&all(uq<vec3f(1.+e))){let a=cr(tv,uq,N);v=a.xyz;qx=a.w+qair(q.y)-qair(p.y);s=cr(ts,uq,N);}
 s=vec4f(s.x,max(s.yzw,vec3f(0)));
 // Eddies too small for the grid. They mix in proportion to how hard the flow around them is sheared, more where light gas lies under heavy, less where warm air lies over cold
 // (Smagorinsky 1963, with the .17 Lilly worked out in 1967). This is what makes the cloud take in air and go ragged at its edge
 var used=0.; // the share of what is in this cell that mixing has handed to its neighbours. Never more than all of it, or it would feed on itself
 {let u1=(p-U.domO.xyz)/LO;let e1=1./N;if(all(u1>vec3f(1.5*e1))&&all(u1<vec3f(1.-1.5*e1))){let hO=U.domO.w;let ex=vec3f(e1,0.,0.);let ey=vec3f(0.,e1,0.);let ez=vec3f(0.,0.,e1);
  let c0=textureSampleLevel(tv,smp,u1,0.);let xp=textureSampleLevel(tv,smp,u1+ex,0.);let xm=textureSampleLevel(tv,smp,u1-ex,0.);let yp=textureSampleLevel(tv,smp,u1+ey,0.);let ym=textureSampleLevel(tv,smp,u1-ey,0.);let zp=textureSampleLevel(tv,smp,u1+ez,0.);let zm=textureSampleLevel(tv,smp,u1-ez,0.);
  let gx=(xp-xm).xyz/(2.*hO);let gy=(yp-ym).xyz/(2.*hO);let gz=(zp-zm).xyz/(2.*hO);
  let S2=2.*(gx.x*gx.x+gy.y*gy.y+gz.z*gz.z)+(gy.x+gx.y)*(gy.x+gx.y)+(gz.x+gx.z)*(gz.x+gx.z)+(gz.y+gy.z)*(gz.y+gy.z);
  if(S2>1e-9){let d0=textureSampleLevel(ts,smp,u1,0.);let dxp=textureSampleLevel(ts,smp,u1+ex,0.);let dxm=textureSampleLevel(ts,smp,u1-ex,0.);let dyp=textureSampleLevel(ts,smp,u1+ey,0.);let dym=textureSampleLevel(ts,smp,u1-ey,0.);let dzp=textureSampleLevel(ts,smp,u1+ez,0.);let dzm=textureSampleLevel(ts,smp,u1-ez,0.);
   // and gas hot enough to glow evens out by its own light as well
   let B2=9.8*((dyp.x-dym.x)/(2.*hO)+N2g(p.y));let nu=U.gy.w*sqrt(clamp(S2-B2*2.5,0.,9.*S2))*dt;let kv=min(nu,.11);let ks=min(nu*2.5+min(dt*.6,.08)*smoothstep(1.5,4.,d0.w),mix(.13,.06,U.lt.w));used=6.*ks;
   // what is traded is momentum, not speed: a wisp of thin hot gas cannot shove dense cold air about, the cold air stops it
   // what one side gains the other loses, so each face carries the same amount both ways, never more than the lighter side can bear
   let ri=1.-clamp(d0.x,0.,.94);let r1=1.-clamp(vec4f(dxp.x,dxm.x,dyp.x,dym.x),vec4f(0.),vec4f(.94));let r2=1.-clamp(vec2f(dzp.x,dzm.x),vec2f(0.),vec2f(.94));
   let k1=min(kv*.5*(r1+ri),.11*min(r1,vec4f(ri)))/ri;let k2=min(kv*.5*(r2+ri),.11*min(r2,vec2f(ri)))/ri;
   v+=(k1.x*(xp-c0)+k1.y*(xm-c0)+k1.z*(yp-c0)+k1.w*(ym-c0)+k2.x*(zp-c0)+k2.y*(zm-c0)).xyz;qx+=ks*(xp+xm+yp+ym+zp+zm-6.*c0).w;let ds=ks*(dxp+dxm+dyp+dym+dzp+dzm-6.*d0);
   // what mixing brings may not lift a cell above the fullest one around, nor push it below the emptiest: in a fast flow the gas that arrives is not the gas that was measured here, and the difference would be made from nothing
   let top=max(s,max(d0,max(max(max(dxp,dxm),max(dyp,dym)),max(dzp,dzm))));let low=min(s,min(d0,min(min(min(dxp,dxm),min(dyp,dym)),min(dzp,dzm))));s=clamp(s+ds,low,top);}}}
 // Once a cloud has spent its own lift it is the air's turn. Eddies of every size up to that of the cloud tear at it, so it spreads the faster the wider it already is (Richardson 1926, on a lively day), and the dry air they stir in takes up its water. What is left of the dust sinks: the coarse grains have gone by now, so ever more slowly. gz: sideways mixing m2/s, upward mixing, sinking speed
 if(U.gz.x>0.){let u1=(p-U.domO.xyz)/LO;if(all(u1>vec3f(2./N,-.1/N,2./N))&&all(u1<vec3f(1.-2./N))){let hi=mix(1.,.6,smoothstep(U.m1.x-1000.,U.m1.x+1500.,p.y));var a=.06;let dx=sqrt(U.gz.x*hi*dt/(3.*a))/LO;
  var av=min(U.gz.y*hi*dt/(h*h),.06);var fd=(U.gz.z+150.*smoothstep(6e4,1e5,p.y)*U.lt.w)*dt/h;var fi=.7*dt/h;let f=min(1.,max(.9-used,0.)/(6.*a+2.*av+max(fd,fi)));a*=f;av*=f;fd*=f;fi*=f;
  let m0=textureSampleLevel(ts,smp,u1,0.);var S=m0*(-6.*a);var Q=vec4f(0.);let Q0=textureSampleLevel(tv,smp,u1,0.);var hiS=max(s,m0);
  for(var i=0;i<6;i++){let w=U.fo2.w+f32(i)*1.0471976;let u2=u1+vec3f(cos(w),0.,sin(w))*dx;let sn=textureSampleLevel(ts,smp,u2,0.);hiS=max(hiS,sn);S+=sn*a;Q+=(textureSampleLevel(tv,smp,u2,0.)-Q0)*a;}
  let up=u1+vec3f(0.,1./N,0.);let dn=u1-vec3f(0.,1./N,0.);let sU=textureSampleLevel(ts,smp,up,0.);let sD=textureSampleLevel(ts,smp,dn,0.);
  S+=(sU+sD-2.*m0)*av;Q+=(textureSampleLevel(tv,smp,up,0.)+textureSampleLevel(tv,smp,dn,0.)-2.*Q0)*av;S.y+=(sU.y-m0.y)*fd;S.z+=(sU.z-m0.z)*fi; // and crystals of ice fall at a walking pace
  // what is added may not push a cell past the fullest of its neighbours: stirring and sinking only ever even things out
  s=vec4f(s.x+S.x,min(max((s+S).yzw,vec3f(0.)),max(hiS.yzw,max(sU.yzw,sD.yzw))));v+=Q.xyz;qx+=Q.w;}} // the same eddies wear down the motion
 // where a fast flow along the ground lifts damp air, water condenses and the heat of it drives updraughts that grow quickest at the size of one cell. Real eddies would mix that away, so mix it
 if(U.det[0].g.y<0.){let u1=(p-U.domO.xyz)/LO;let y0=max(U.vo.x,U.det[0].a.y);let k=max(max(smoothstep(-.01,-.08,s.x),smoothstep(40.,110.,length(v.xz-wnd.xz))),.75*smoothstep(3.*y0,1.8*y0,p.y));
  if(k>0.&&all(u1>vec3f(.02))&&all(u1<vec3f(.98))){let a=wide(tv,u1,1.15/N)-textureSampleLevel(tv,smp,u1,0.);v+=k*a.xyz;qx+=k*a.w;let ws=wide(ts,u1,1.15/N);let b=ws-textureSampleLevel(ts,smp,u1,0.);s=vec4f(s.x+k*b.x,min(max((s+k*b).yzw,vec3f(0.)),max(s.yzw,ws.yzw)));}}
 // lifted through layers that grow warmer, for the same pressure, a cloud loses its lift a little with every metre. Only water condensing in it gives some back
 s.x-=dt*v.y*N2g(p.y)*(1.-s.x);
 // it cools by shining, and by spreading out as it climbs into thinner air. For clouds that leave the lower air the second matters most
 // hot gas loses its heat as light, but only where that light can get away. Gas buried in gas just as hot gets back nearly all it gives off, so the skin goes dark first and the heart of the ring glows on
 var ck=U.det[0].e.y;if(s.w>.25){let g1=(p-U.domO.xyz)/LO;let g=2.6/N;let X=vec3f(g,0.,0.);let w4=vec4f(textureSampleLevel(ts,smp,g1+X,0.).w,textureSampleLevel(ts,smp,g1-X,0.).w,textureSampleLevel(ts,smp,g1+X.zyx,0.).w,textureSampleLevel(ts,smp,g1-X.zyx,0.).w);let y2=vec2f(textureSampleLevel(ts,smp,g1+X.yxy,0.).w,textureSampleLevel(ts,smp,g1-X.yxy,0.).w);
  let q4=(dot(w4*w4,w4*w4)+dot(y2*y2,y2*y2))/6.;ck*=clamp(1.5*(1.-.92*q4/(s.w*s.w*s.w*s.w)),select(.80,.10,U.det[0].e.x>4.5),1.9);} // burning fuel gives its heat off from soot all through the flame, and only a few metres of it
 s.w=s.w/pow(1.+3.*ck*dt*s.w*s.w*s.w,1./3.);s.w*=exp(-dt*(ck*.35+max(v.y,0.)*3.7e-5));
 // the ordinary weather is drawn apart from this. Late on, only air with something of the bomb in it may grow a cloud here, or damp sea air stirred for an hour would fill the box with storms of its own
 {let q0=max(qx+qair(p.y),0.);var W=wet(s.x,q0,s.z,p.y);if(W.z>s.z){W=mix(vec3f(s.x,q0,s.z),W,mix(1.,smoothstep(.02,.15,s.y),U.lt.w));}s.x=W.x;qx=W.y-qair(p.y);s.z=W.z;s.z-=min(dt*mix(1.2e-3,3e-3,U.lt.w)*max(s.z-(1.-U.lt.w),0.),s.z);} // droplets beyond a gram in every kilo gather into rain and drop out. Given time, ice crystals cling together into snow until hardly any are left
 let nD=i32(U.sim.w);
 for(var i=0;i<nD;i++){
  let D=U.det[i];let t=D.p.w;if(t<0.){continue;}
  let rv=p-D.p.xyz;let rr=length(rv.xz);let Rf=D.a.y;
  if(D.g.y<0.){ // an eruption: a vent that keeps going. Ash, hot gas and steam shoot out, and whether they rise or fall back is up to the fluid
   let st=floor(-D.g.y+.5);let fall=sat((-D.g.y-st)*2.5);let r0=D.a.y;let on=smoothstep(0.,5.,t)*smoothstep(D.c.z,D.c.z*.8,t);let an=normalize(rv.xz+.01);let y0=U.vo.x;
   if(on>0.){let pul=.70+.6*vn2(vec2f(t*.21,D.c.w));let rim=r0*(.80+.40*vn3(vec3f(an*2.3,t*.13+D.c.w)));let side=select(0.,smoothstep(75.,55.,t),st>1.5&&st<2.5);
    var m=on*smoothstep(1.1,.75,rr/rim)*smoothstep(y0-1.5*h,y0-.5*h,p.y)*smoothstep(y0+max(3.5*h,r0*.9),y0+max(1.5*h,r0*.4),p.y);
    let hot=select(1.15,.75,st>2.5);let jit=vec3f(vn3(p/r0*3.+t*.2),vn3(p/r0*3.+9.+t*.2),vn3(p/r0*3.+17.-t*.2))-.5;
    if(m>0.&&side<1.){v=mix(v,(vec3f(an.x*.18,1.,an.y*.18)+jit*.6)*U.vo.w*pul,m*.9*(1.-side));s.x=max(s.x,m*.78*(1.-side));}
    // a flank gives way: for a minute it all goes one way, too heavy to rise, and runs along the ground
    if(side>0.){let f=vec2f(.8,.6);let q=rv.xz-f*r0*1.7;m=on*side*smoothstep(1.5,.9,length(q)/r0)*smoothstep(y0*.55+r0*.7,y0*.45+r0*.3,p.y);v=mix(v,vec3f(f.x,-.10,f.y)*U.vo.w*1.7+jit*U.vo.w*.5,m*.9);s.x=mix(s.x,-.35,m*.9);}
    // past a few billion kilos a second the column is too wide to draw in enough air. Most of it falls back round the vent and rushes off along the ground
    if(fall>0.){let q=rr/r0;let g=fall*on*smoothstep(1.,1.25,q)*smoothstep(2.4,1.9,q)*smoothstep(r0*.75,r0*.35,p.y)*smoothstep(.22,.5,vn3(vec3f(an*2.6,t*.02+D.c.w)));
     v=mix(v,vec3f(an.x,-.08,an.y)*U.vo.w*1.1+jit*U.vo.w*.5,g*.9);s.x=mix(s.x,-.30,g*.9);s.y=max(s.y,g*2.4);s.w=max(s.w,g*.95);}
    s.y=max(s.y,m*select(1.7,2.6,side>.3));s.w=max(s.w,m*hot*(.7+.6*vn3(p/r0*4.+t*.3)));qx=max(qx,m*select(select(9.,1.,side>.3),130.,st>2.5));}
  }else if(D.b.y<1.5){
   if(t<D.c.z+dt){
    let dir=normalize(rv+vec3f(.001));
    let n=vn3(dir*3.+D.c.w)*.35+vn3(dir*7.+D.c.w*2.)*.35+vn3(dir*15.+D.c.w*3.)*.30;
    let R=max(D.d.x*select(.99+.02*n,.78+.40*n,D.e.x<4.5),min(1.,h));let dd=length(rv*vec3f(1.,D.g.y,1.));let m=smoothstep(R+h,R-h,dd);
    let free=(1.-smoothstep(.05,.35,D.b.z))*step(4.5,D.e.x); // in open air the ball is hottest in the middle and fades into the air the shock has warmed (Sedov). One full of torn-up soil keeps a sharp edge
    s.x=mix(mix(s.x,max(s.x,.91-.04*n),smoothstep(R+3.5*h,R-3.5*h,dd)),max(s.x,.95-.95*pow(min(dd/(1.126*R),1.),7.)-.03*n*m),free);s.w=max(s.w,m*D.e.x*(1.+.31*n)*mix(1.,.52,smoothstep(.15,.9,t/D.c.z)*step(2e4,D.a.y))); // a ball this size takes minutes to swell and cools as it does
    let gnd=D.b.z;
    // a shock heats the air it runs through for good, less and less with distance. That warm shell holds about half as much heat again as the ball, and the ball climbs inside it
    if(D.p.y<3e4){let x=dd/R;s.x=max(s.x,U.nB.w*exp(-(x-1.)/.6)*smoothstep(3.4,2.4,x)*smoothstep(.5,.9,t/D.c.z));}
    s.y=max(s.y,m*(D.e.z+gnd*1.1*smoothstep(.75,.1,p.y/(R+1.))));
    if(U.env.x==2.&&gnd>0.){qx=max(qx,m*gnd*24.);}
    // The shock that comes back off the ground runs up through the ball. Thin hot gas is thrown forward harder than the dense air around it, which leaves spin
    // on the edge of the ball and nowhere else (Picone and Boris 1988). Inside a ball with spin on its skin the gas moves straight up as one. The roll into a ring follows by itself
    let roll=vec3f(0.,U.gy.z,0.);
    v=mix(v,wnd+roll+dir*D.d.x*.12/max(D.c.z,.05)*min(dd/R,1.)*step(D.p.y,4e4)+(vec3f(vn3(p/Rf*9.),vn3(p/Rf*9.+7.),vn3(p/Rf*9.+13.))-.5)*select(.012,.04,D.e.x<4.5)*sqrt(9.8*Rf),m*.7);
   }
  }else{
   let k=nozzle(p,i);
   if(k>0.){let V=max(D.d.z-9.8*t,0.)*mix(1.,.55,sat(p.y*19.6/(D.d.z*D.d.z)));let e=D.b.y>2.5;let rd=rv.xz/max(D.d.w,1.);
    v=mix(v,vec3f(rd.x*select(.06,.30,e),1.,rd.y*select(.06,.30,e))*V*(.8+.4*vn3(p/D.d.w*4.)),sat(k*1.6));
    if(e){s.y=mix(s.y,1.6,sat(k*2.));s.w=max(s.w,k*2.4*D.b.z*smoothstep(1.2,.2,t));}else{s.z=mix(s.z,1.6,sat(k*2.));}
    s.x=mix(s.x,-.22,sat(k*2.));}
  }
  // afterwind lofts loose surface
  // nothing on the ground moves until the shock has reached that spot: ar is seconds since it did
  let ar=(D.a.z-length(vec2f(rr,D.p.y)))/max(345.,.35*D.a.z/max(t,.02));let since=smoothstep(.0,1.2,ar);
  if(ar>0.&&p.y<3.*h&&D.c.y>0.&&U.dom.y<1.){let lay=smoothstep(3.*h,.9*h,p.y)*since*exp(-U.lt.z/150.); // the loose stuff has been used up by the time the cloud has stopped climbing, and by then the grid is too coarse to know the wind at the ground
   // dust goes up with the fourth power of the wind's grip on the ground, once that beats what holds the grains down (Gillette 1988). Ground that the shock and the flash have broken up gives way sooner.
   // k: how easily this ground gives. The grip follows from the wind half a cell up, by the law of the wall
   let g=array<vec2f,5>(vec2f(.42,1.),vec2f(.62,.8),vec2f(.60,.9),vec2f(.34,.8),vec2f(.85,.5))[i32(U.env.x)];let uh=length(v.xz);let us=uh*.4/log(max(.5*h,8.)/.05);let loose=mix(1.,.55,smoothstep(4.*Rf,1.2*Rf,rr));let over=max(us/(g.x*loose)-1.,0.);
   let patchy=.35+1.3*vn2(p.xz/max(Rf*.22,3.*h)+D.c.w);let f=g.y*mix(.02,1.,smoothstep(9.*Rf,3.*Rf,rr))*min(over*over,90.)*.030*patchy*dt*lay*sqrt(min(12./h,1.))*max(D.c.y,.25);
   // a bomb on the ground leaves a crater full of crushed rock, at sea the crushed reef it stood on. That is as loose as ground gets, and the draught under the rising ball carries it up as the stem
   let pit=D.b.z*smoothstep(1.5*Rf,.4*Rf,rr);let fp=pit*min(over*over,90.)*.10*patchy*dt*lay;s.y=min(s.y+fp,max(s.y,2.2));
   if(U.env.x==2.){s.z=min(s.z+f,max(s.z,1.2));}else{s.y=min(s.y+f,max(s.y,2.2));}
   // how near this spot was, against how far such a bomb sets things alight
   if(D.b.y<1.5){let nr=D.d.z/max(length(vec2f(rr,D.p.y)),Rf);
    // the blast wind tears dust loose as it passes, and from then on that dust goes wherever the air goes
    if(ar<2.&&D.c.y>.02){s.y=max(s.y,lay*g.y*sat(nr*.42-.40)*(.25+.9*patchy*.6)*min(D.c.y*1.5,1.));}
    // ground baked by the flash heats the air on it for as long as it stays hot. At 100 calories a square centimetre half the flash ends up as heat in the lowest 25 m of air, about 65 degrees of it. This is what lifts a column under a bomb that went off high up
    if(D.a.w>0.){let ht=sat(nr*nr*.08)*sat(D.e.w*1.6)*exp(-t/7.)*(1.-D.b.z);s.x=max(s.x,.16*min(25./h,1.)*lay*ht);}}
  }
 }
 // burning city / forest
 if((U.env.x==1.||U.env.x==4.)&&p.y<h*3.&&U.dom.y<1.&&nD>0){
  for(var i=0;i<nD;i++){let D=U.det[i];if(D.p.w<2.||D.b.y>1.5){continue;}
   let g=max(h*2.,90.);let c=floor(p.xz/g);let r=length(p.xz-D.p.xz);
   let on=step(.72,h12(c+D.c.w))*smoothstep(min(D.d.z,4.*D.a.y),min(D.d.z,4.*D.a.y)*.4,r)*smoothstep(4.,30.,D.p.w)*step(length(vec2f(r,D.p.y)),D.a.z-900.)*smoothstep(1500.,500.,D.p.w);
   let ly=smoothstep(3.*h,h,p.y);s.x=max(s.x,on*.018*ly);s.y=max(s.y,on*.28*ly);}
 }
 var load=0.;for(var i=0;i<nD;i++){let D=U.det[i];if(D.b.y>1.5&&D.b.y<2.5&&D.p.w>0.){load=.50*smoothstep(3.,14.,D.p.w)*exp(-max(D.p.w-20.,0.)/60.);}}
 if(load>0.){v.y-=9.8*dt*load*smoothstep(.05,.9,s.z);s.z*=exp(-dt*.006*smoothstep(60.,180.,U.det[0].p.w));}
 // lift. Where thin gas lies under dense air the two trade places faster than the same warmth would manage in air of even weight: 2/(2-b), which is Atwood's number against half the lift
 {let b=clamp(s.x,-3.,.95);v.y+=9.8*(b*select(1./(1.-.67*b),2./(2.-b),b>0.)-.001*s.z)*dt;} // thrown up into thin air, gas ends up far heavier than what is round it and simply falls. Water has weight too
 // clear air settles back to the wind once the cloud has pushed past, instead of sloshing for ever. Around an old cloud it does so sooner: waves that run up into thin air would grow without end, so like any weather model this one soaks them up. Above 60 km it does so in dust as well, and there the dust drops fast: there is hardly any air to hold it
 {var clear=1.-smoothstep(.0,mix(.10,.02,U.lt.w),s.y+s.z+.3*s.w);clear=max(clear,U.lt.w*smoothstep(5e4,8e4,p.y));s.x*=exp(-dt*U.lt.w*.02*clear);let k=1.-exp(-dt*mix(.002,.03,U.lt.w)*clear);v=mix(v,wnd,k);}
 s.x=clamp(s.x,-3.,.97);
 let uu=(vec3f(id)+.5)/N;let b=min(.5-length(uu.xz-.5),1.-uu.y);
 let sp=smoothstep(.06,0.,b);v=mix(v,wnd,1.-exp(-sp*dt*6.));s=mix(s,vec4f(0),1.-exp(-sp*dt*2.5));
 qx*=1.-smoothstep(.06,0.,b);textureStore(ov,id,vec4f(v,qx));textureStore(os,id,s);
}`;
const W_LD=`fn ld(t:texture_3d<f32>,p:vec3i)->vec3f{return textureLoad(t,clamp(p,vec3i(0),vec3i(i32(U.sim.z)-1)),0).xyz;}`;
W_SIM.div=W_LD+/*wgsl*/`
@group(0) @binding(1) var tv:texture_3d<f32>;
@group(0) @binding(2) var o:texture_storage_3d<r32float,write>;
@compute @workgroup_size(8,8,4) fn main(@builtin(global_invocation_id) id:vec3u){
 let i=vec3i(id);if(any(id>=vec3u(u32(U.sim.z)))){return;}
 let c=ld(tv,i);var yb=ld(tv,i-vec3i(0,1,0)).y;if(i.y==0&&U.dom.y<1.){yb=-c.y;}
 var d=.5*(ld(tv,i+vec3i(1,0,0)).x-ld(tv,i-vec3i(1,0,0)).x+ld(tv,i+vec3i(0,1,0)).y-yb+ld(tv,i+vec3i(0,0,1)).z-ld(tv,i-vec3i(0,0,1)).z);
 let h=U.dom.w;let py=U.dom.y+(f32(id.y)+.5)*h;let wl=clamp(3.6e6/max(U.det[0].a.y,1.),330.,3000.);let mq=c.y*c.y/(wl*wl);d-=h*c.y/8500./(1.+mq)*smoothstep(80e3,35e3,py)*(1.-U.lt.w); // (lt.w: a cloud that has stopped climbing no longer swells. Left in, slow sloshing near the ground would be blown up a hundredfold in the thin air on top)
  // rising gas swells as the air round it thins out. It keeps up as long as sound, some 420 m/s once it has mixed a little, crosses the ball sooner than the ball climbs through a layer of the air. Faster than that it is simply thrown
 let p=U.dom.xyz+(vec3f(id)+.5)*h;

 if(id.y==0u&&U.dom.y<1.){for(var k=0;k<i32(U.sim.w);k++){if(U.det[k].b.y>1.5){d-=nozzle(p,k)*max(U.det[k].d.z-9.8*U.det[k].p.w,0.);}}}
 textureStore(o,id,vec4f(d));}`;
// Pressure boundary: zero on the wall face itself (odd mirror), closed ground (even mirror).
// The wall must sit in the same place on every multigrid level or the V-cycle slowly diverges.
const W_PG=`fn pg(t0:vec3i,n:i32)->f32{var p=t0;var sg=1.;
 if(p.y<0){p.y=0;if(U.dom.y>=1.){sg=-sg;}}if(p.y>=n){p.y=n-1;sg=-sg;}
 if(p.x<0){p.x=0;sg=-sg;}if(p.x>=n){p.x=n-1;sg=-sg;}if(p.z<0){p.z=0;sg=-sg;}if(p.z>=n){p.z=n-1;sg=-sg;}`;
W_SIM.smooth=/*wgsl*/`
override RB:i32=0;
@group(0) @binding(1) var pr:texture_storage_3d<r32float,read_write>;
@group(0) @binding(2) var rh:texture_3d<f32>;
${W_PG} return sg*textureLoad(pr,p).x;}
@compute @workgroup_size(8,8,4) fn main(@builtin(global_invocation_id) id:vec3u){
 let n=i32(textureDimensions(rh).x);let i=vec3i(id);if(any(i>=vec3i(n))||((i.x+i.y+i.z)&1)!=RB){return;}
 let s=pg(i+vec3i(1,0,0),n)+pg(i-vec3i(1,0,0),n)+pg(i+vec3i(0,1,0),n)+pg(i-vec3i(0,1,0),n)+pg(i+vec3i(0,0,1),n)+pg(i-vec3i(0,0,1),n);
 let e=vec3i(n-1);let c=select(vec3f(0),vec3f(1),i==vec3i(0))+select(vec3f(0),vec3f(1),i==e);
 var k=-c.x-c.y-c.z;if(i.y==0&&U.dom.y<1.){k+=2.;} // mirrored neighbours are this cell, so they belong in the diagonal
 textureStore(pr,i,vec4f((s-k*textureLoad(pr,i).x-textureLoad(rh,i,0).x)/(6.-k)));}`;
W_SIM.restrict=/*wgsl*/`
@group(0) @binding(1) var pr:texture_3d<f32>;
@group(0) @binding(2) var rh:texture_3d<f32>;
@group(0) @binding(3) var cr:texture_storage_3d<r32float,write>;
@group(0) @binding(4) var cp:texture_storage_3d<r32float,write>;
${W_PG} return sg*textureLoad(pr,p,0).x;}
fn rs(i:vec3i,n:i32)->f32{
 let s=pg(i+vec3i(1,0,0),n)+pg(i-vec3i(1,0,0),n)+pg(i+vec3i(0,1,0),n)+pg(i-vec3i(0,1,0),n)+pg(i+vec3i(0,0,1),n)+pg(i-vec3i(0,0,1),n);
 return textureLoad(rh,i,0).x-(s-6.*pg(i,n));}
@compute @workgroup_size(4,4,4) fn main(@builtin(global_invocation_id) id:vec3u){
 let n=i32(textureDimensions(rh).x);let i=vec3i(id)*2;if(any(i>=vec3i(n))){return;}
 var a=0.;for(var k=0;k<8;k++){a+=rs(i+vec3i(k&1,(k>>1)&1,k>>2),n);}
 textureStore(cr,id,vec4f(a*.5));textureStore(cp,id,vec4f(0));}`;
W_SIM.prolong=/*wgsl*/`
@group(0) @binding(1) var pr:texture_storage_3d<r32float,read_write>;
@group(0) @binding(2) var cp:texture_3d<f32>;
${W_PG} return sg*textureLoad(cp,p,0).x;}
@compute @workgroup_size(8,8,4) fn main(@builtin(global_invocation_id) id:vec3u){
 let i=vec3i(id);let n=i32(textureDimensions(cp).x);if(any(i>=vec3i(n*2))){return;}
 let c=i/2;let d=(i&vec3i(1))*2-1;var a=0.;
 for(var k=0;k<8;k++){let o=vec3i(k&1,(k>>1)&1,k>>2);let w=select(vec3f(.75),vec3f(.25),o==vec3i(1));a+=w.x*w.y*w.z*pg(c+o*d,n);}
 textureStore(pr,i,vec4f(textureLoad(pr,i).x+a*step(0.,U.sim.x)));}`;
W_SIM.project=/*wgsl*/`
@group(0) @binding(1) var tv:texture_3d<f32>;
@group(0) @binding(2) var pr:texture_3d<f32>;
@group(0) @binding(3) var o:texture_storage_3d<rgba16float,write>;
${W_PG} return sg*textureLoad(pr,p,0).x;}
@compute @workgroup_size(8,8,4) fn main(@builtin(global_invocation_id) id:vec3u){
 let n=i32(U.sim.z);let i=vec3i(id);if(any(i>=vec3i(n))){return;}
 let g=vec3f(pg(i+vec3i(1,0,0),n)-pg(i-vec3i(1,0,0),n),pg(i+vec3i(0,1,0),n)-pg(i-vec3i(0,1,0),n),pg(i+vec3i(0,0,1),n)-pg(i-vec3i(0,0,1),n));
 // collocated grid: damp the odd-even mode, more strongly at the ground
 let m=i32(U.sim.z)-1;var av=vec3f(0);for(var k=0;k<6;k++){var o=vec3i(0);o[k/2]=(k&1)*2-1;var q=i+o;var f=vec3f(1);if(q.y<0&&U.dom.y<1.){f.y=-1.;}av+=f*textureLoad(tv,clamp(q,vec3i(0),vec3i(m)),0).xyz/6.;}
 let kd=U.sim.x*sqrt(9.8/U.dom.w);
 let vv=mix(textureLoad(tv,i,0).xyz,av,select(min(kd*.12,.03),min(kd,.2),i.y<5&&U.dom.y<1.));
 textureStore(o,id,vec4f(clamp(vv-.5*g,vec3f(-U.post.w),vec3f(U.post.w)),textureLoad(tv,i,0).w));}`;
// advected noise coordinates, two phases
W_SIM.disp=/*wgsl*/`
override PH:i32=0;
@group(0) @binding(1) var smp:sampler;
@group(0) @binding(2) var tv:texture_3d<f32>;
@group(0) @binding(3) var td:texture_3d<f32>;
@group(0) @binding(4) var o:texture_storage_3d<rgba16float,write>;
@compute @workgroup_size(8,8,4) fn main(@builtin(global_invocation_id) id:vec3u){
 let N=U.sim.z*.5;if(any(vec3f(id)>=vec3f(N))){return;}
 let rst=select(U.nB.y,U.nA.z,PH==0);if(rst>.5){textureStore(o,id,vec4f(0));return;}
 let h=U.dom.w*2.;let p=U.dom.xyz+(vec3f(id)+.5)*h;let LO=U.domO.w*U.sim.z;let dt=U.sim.x;
 let v=textureSampleLevel(tv,smp,(p-U.dom.xyz)/(U.dom.w*U.sim.z),0.).xyz;
 let u=(p-dt*v-U.domO.xyz)/LO;var d=vec3f(0);
 if(all(u>=vec3f(0))&&all(u<=vec3f(1))){d=textureSampleLevel(td,smp,u,0.).xyz;}
 if(U.det[0].g.y<0.&&all(u>vec3f(.02))&&all(u<vec3f(.98))){let r=2.5/N;d=mix(d,(textureSampleLevel(td,smp,u+vec3f(r,0,0),0.)+textureSampleLevel(td,smp,u-vec3f(r,0,0),0.)+textureSampleLevel(td,smp,u+vec3f(0,r,0),0.)+textureSampleLevel(td,smp,u-vec3f(0,r,0),0.)+textureSampleLevel(td,smp,u+vec3f(0,0,r),0.)+textureSampleLevel(td,smp,u-vec3f(0,0,r),0.)).xyz/6.,.35);}
 textureStore(o,id,vec4f(d+v*dt,0));}`;
// the gas velocity kept for drawing: lets the renderer carry the cloud along between fluid steps
W_SIM.vkeep=/*wgsl*/`
@group(0) @binding(1) var smp:sampler;
@group(0) @binding(2) var tv:texture_3d<f32>;
@group(0) @binding(3) var o:texture_storage_3d<rgba16float,write>;
@compute @workgroup_size(8,8,4) fn main(@builtin(global_invocation_id) id:vec3u){
 let N=U.sim.z*.5;if(any(vec3f(id)>=vec3f(N))){return;}
 textureStore(o,id,vec4f(textureSampleLevel(tv,smp,(vec3f(id)+.5)/N,0.).xyz,0.));}`;
W_SIM.occ=/*wgsl*/`
@group(0) @binding(1) var smp:sampler;
@group(0) @binding(2) var tv:texture_3d<f32>;
@group(0) @binding(3) var ts:texture_3d<f32>;
@group(0) @binding(4) var o:texture_storage_3d<rgba16float,write>;
@compute @workgroup_size(4,4,4) fn main(@builtin(global_invocation_id) id:vec3u){
 let N=U.sim.z;if(any(vec3f(id)*8.>=vec3f(N))){return;}
 var m=0.;var w=0.;var e=0.;var u=0.;
 for(var k=0;k<125;k++){let q=(vec3f(id)*8.+vec3f(f32(k%5),f32((k/5)%5),f32(k/25))*2.5-1.)/N;
  let s=vis(textureSampleLevel(ts,smp,q,0.),q.y);m=max(m,s.y+s.z+.5*smoothstep(.7,2.,s.w));w=max(w,s.w);e+=emis(s.w);}
 for(var k=0;k<8;k++){let q=(vec3f(id)*8.+vec3f(f32(k&1),f32((k>>1)&1),f32(k>>2))*4.+2.)/N;u=max(u,length(textureSampleLevel(tv,smp,q,0.).xyz));}
 textureStore(o,id,vec4f(m,w,e/125.,u));}`;
W_SIM.reduce=/*wgsl*/`
@group(0) @binding(1) var t:texture_3d<f32>;
@group(0) @binding(2) var<storage,read_write> b:array<atomic<u32>,16>;
@compute @workgroup_size(4,4,4) fn main(@builtin(global_invocation_id) id:vec3u){
 let n=textureDimensions(t).x;if(any(id>=vec3u(n))){return;}
 let o=textureLoad(t,id,0);
 atomicMax(&b[6],u32(o.w*16.));atomicMax(&b[7],u32(max(o.x,0.)*65536.));
 // in 64ths of a cell, by how full the outermost cell is, so the edges glide instead of jumping a cell at a time
 let th=mix(.07,.012,U.lt.w);if(o.x>th){let f=u32(64.*sat((o.x-th)/.55));atomicMax(&b[2],(n-1u-id.y)*64u+f);atomicMax(&b[3],id.y*64u+f);if(U.dom.y+(f32(id.y)+.5)*8.*U.dom.w>.52*U.cap.z&&U.cap.z>0.){atomicMax(&b[12],(n-1u-id.x)*64u+f);atomicMax(&b[13],id.x*64u+f);atomicMax(&b[14],(n-1u-id.z)*64u+f);atomicMax(&b[15],id.z*64u+f);}
  if(id.y>0u||U.m1.y<0.){atomicMax(&b[0],(n-1u-id.x)*64u+f);atomicMax(&b[1],id.x*64u+f);atomicMax(&b[4],(n-1u-id.z)*64u+f);atomicMax(&b[5],id.z*64u+f);}}
 let e=u32(min(o.z,400.)*8.);let g=e>>2u;if(g>0u){atomicAdd(&b[8],g);atomicAdd(&b[9],(e*(id.x*2u+1u))>>5u);atomicAdd(&b[10],(e*(id.y*2u+1u))>>5u);atomicAdd(&b[11],(e*(id.z*2u+1u))>>5u);}
}`;
W_SIM.light=/*wgsl*/`
@group(0) @binding(1) var smp:sampler;
@group(0) @binding(2) var ts:texture_3d<f32>;
@group(0) @binding(3) var o:texture_storage_3d<rgba16float,write>;
fn den(u:vec3f)->f32{let s=vis(textureSampleLevel(ts,smp,u,0.),u.y);return (s.y+s.z)*smoothstep(0.,.12,s.y+s.z);}
@compute @workgroup_size(8,8,4) fn main(@builtin(global_invocation_id) id:vec3u){
 let N=U.sim.z*.5;if(any(vec3f(id)>=vec3f(N))){return;}
 let u=(vec3f(id)+.5)/N;let L=U.sim.z*U.dom.w;
 var a=0.;var st=.009;var t=st*(.6+.5*h13(vec3f(id)));
 for(var i=0;i<22;i++){let q=u+U.sunD.xyz*t;if(any(q<vec3f(0))||any(q>vec3f(1))){break;}a+=den(q)*st;st*=1.13;t+=st;if(a>.1){break;}}
 var s=0.;st=.02;t=st;
 for(var i=0;i<7;i++){let q=u+vec3f(.25*f32((i&1)*2-1),1.,.25*f32((i&2)-1))*t;if(q.y>1.){break;}s+=den(q)*st;st*=1.35;t+=st;}
 var bl=0.;var ws=0.;for(var i=0;i<27;i++){let c=vec3f(f32(i%3),f32((i/3)%3),f32(i/9))-1.;let w=1.-.28*dot(c,c);let q=vis(textureSampleLevel(ts,smp,u+c*1.15/N,0.),u.y);bl+=w*smoothstep(0.,.5,q.y+q.z+.55*smoothstep(.7,2.4,q.w));ws+=w;}
 let K=U.m0.w;textureStore(o,id,vec4f(min(a*K,40.),exp(-s*K*.22),bl/ws,0.));}`;
W_SIM.glow=/*wgsl*/`
@group(0) @binding(1) var smp:sampler;
@group(0) @binding(2) var ts:texture_3d<f32>;
@group(0) @binding(3) var tg:texture_3d<f32>;
@group(0) @binding(4) var o:texture_storage_3d<rgba16float,write>;
fn g(p:vec3i,n:i32)->vec3f{if(any(p<vec3i(0))||any(p>=vec3i(n))){return vec3f(0);}return textureLoad(tg,p,0).xyz;}
@compute @workgroup_size(4,4,4) fn main(@builtin(global_invocation_id) id:vec3u){
 let n=i32(textureDimensions(tg).x);let i=vec3i(id);if(any(i>=vec3i(n))){return;}
 var e=vec3f(0);var d=0.;
 for(var k=0;k<8;k++){let s=vis(textureSampleLevel(ts,smp,(vec3f(id)+.25+.5*vec3f(f32(k&1),f32((k>>1)&1),f32(k>>2)))/f32(n),0.),(f32(id.y)+.5)/f32(n));d+=s.y+s.z;e+=min(emis(s.w),400.)*bb(s.w);}
 d/=8.;e/=8.;let tr=exp(-d*U.m0.w/f32(n)*.16)*.975;
 let a=(g(i+vec3i(1,0,0),n)+g(i-vec3i(1,0,0),n)+g(i+vec3i(0,1,0),n)+g(i-vec3i(0,1,0),n)+g(i+vec3i(0,0,1),n)+g(i-vec3i(0,0,1),n))/6.;
 textureStore(o,id,vec4f(a*tr+e*.16,0));}`;
W_SIM.noise=/*wgsl*/`
@group(0) @binding(1) var o:texture_storage_3d<rgba8unorm,write>;
@group(0) @binding(2) var<uniform> Z0:vec4u;
fn hv(p:vec3f,f:f32)->vec3f{let q=p-floor(p/f)*f;return vec3f(h13(q+3.1),h13(q*1.7+11.3),h13(q*2.3+27.9));}
fn wor(p:vec3f,f:f32)->f32{let x=p*f;let i=floor(x);let r=x-i;var d=9.;
 for(var k=0;k<27;k++){let c=vec3f(f32(k%3),f32((k/3)%3),f32(k/9))-1.;let q=c+hv(i+c,f)-r;d=min(d,dot(q,q));}return 1.-sqrt(d);}
fn per(p:vec3f,f:f32)->f32{let x=p*f;let i=floor(x);let r=x-i;let w=r*r*r*(r*(r*6.-15.)+10.);var a=0.;
 for(var k=0;k<8;k++){let c=vec3f(f32(k&1),f32((k>>1)&1),f32(k>>2));let g=hv(i+c,f)*2.-1.;let m=mix(1.-w,w,c);a+=m.x*m.y*m.z*dot(g,r-c);}return a;}
@compute @workgroup_size(4,4,4) fn main(@builtin(global_invocation_id) id0:vec3u){
 let id=id0+vec3u(0,0,Z0.x);let n=f32(textureDimensions(o).x);if(any(vec3f(id)>=vec3f(n))){return;}
 let p=(vec3f(id)+.5+U.sim.x*0.)/n;
 let a=wor(p,4.);let b=wor(p,8.);let c=wor(p,16.);let d=wor(p,30.);
 let f=per(p,4.)+.5*per(p,8.)+.25*per(p,16.)+.12*per(p,32.);
 textureStore(o,id,vec4f(a*.58+b*.28+c*.14,b*.55+c*.3+d*.15,f*.6+.5,c*.6+d*.4));}`;
