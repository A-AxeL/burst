/* ---------- inside: a car, a house, an office, a basement, a bunker ----------
   The rooms themselves are built in 3d_rooms.js. Here they are lit and drawn. The world outside is the same one as ever, seen through real openings.
   Light comes in three ways: straight from the sun or the burst through a shadow map with edges as soft as the source is wide, bounced off everything in the room
   (a grid of probes that follow rays through the room and remember), and from the lamps. The bounced light of the burst is kept for a burst of strength one,
   so the instant it flashes the whole room answers */
const R_RU=/*wgsl*/`
struct Ru{vp:mat4x4f, ro:vec4f, w0:vec4f,w1:vec4f,w2:vec4f, lo:vec4f,hi:vec4f, sun:vec4f,sunC:vec4f, bu:vec4f,buC:vec4f,
 // fx: dust in the air, heat that came in (cal/cm2), seconds since the shock, cracks. fy: power, scorch map in use, probe blend, clock. cl: curtains: swing in, ripple, -, number of boxes
 fx:vec4f,fy:vec4f,cl:vec4f, grd:vec4f, lp:array<vec4f,4>,lc:array<vec4f,4>, s0:mat4x4f,s1:mat4x4f,s2:mat4x4f, gn:vec4f, fl:array<vec4f,4>};
@group(0) @binding(1) var<uniform> R:Ru;
struct Bx{c:vec4f,h:vec4f,a:vec4f}; // centre and cosine, half size and sine, colour and glow
@group(0) @binding(2) var<storage,read> BX:array<Bx>;
fn toW(v:vec3f)->vec3f{return vec3f(dot(R.w0.xyz,v),dot(R.w1.xyz,v),dot(R.w2.xyz,v));}
fn toR(v:vec3f)->vec3f{return R.w0.xyz*v.x+R.w1.xyz*v.y+R.w2.xyz*v.z;}
fn rb(v:vec3f,b:Bx)->vec3f{return vec3f(v.x*b.c.w-v.z*b.h.w,v.y,v.x*b.h.w+v.z*b.c.w);}
fn rbi(v:vec3f,b:Bx)->vec3f{return vec3f(v.x*b.c.w+v.z*b.h.w,v.y,-v.x*b.h.w+v.z*b.c.w);}
fn mx3(v:vec3f)->f32{return max(v.x,max(v.y,v.z));}fn mn3(v:vec3f)->f32{return min(v.x,min(v.y,v.z));}
struct Ht{t:f32,i:i32,n:vec3f};
// the nearest box along a look
fn hitB(o:vec3f,d:vec3f,far:f32)->Ht{var r=Ht(far,-1,vec3f(0));for(var i=0;i<i32(R.cl.w);i++){let b=BX[i];let p=rb(o-b.c.xyz,b);if(all(abs(p)<b.h.xyz+.002)){continue;}let e=rb(d,b);let iv=1./select(e,vec3f(1e-6),abs(e)<vec3f(1e-6));let a=-p*iv;let k=abs(iv)*b.h.xyz;let t1=a-k;let tn=mx3(t1);let tf=mn3(a+k);
  if(tn>tf||tn<0.||tn>=r.t){continue;}let s=step(vec3f(tn),t1);r.t=tn;r.i=i;r.n=rbi(-sign(e)*s,b);}
 r.n=normalize(r.n+vec3f(1e-6));return r;}
// is anything in between? sz: how wide the light is for every metre of distance, which softens the edge
fn occl(o:vec3f,d:vec3f,far:f32,sz:f32)->f32{var s=1.;for(var i=0;i<i32(R.cl.w);i++){let b=BX[i];let p=rb(o-b.c.xyz,b);if(all(abs(p)<b.h.xyz+.006)){continue;}let e=rb(d,b);let iv=1./select(e,vec3f(1e-6),abs(e)<vec3f(1e-6));let a=-p*iv;let k=abs(iv)*b.h.xyz;let tn=mx3(a-k);let tf=min(mn3(a+k),far);
  if(tf<0.||tn>far){continue;}let w=sz*max(tn,0.)+.002;s*=1.-smoothstep(-w,w,tf-max(tn,0.));if(s<.004){return 0.;}}return s;}
`;
const R_GI=/*wgsl*/`
@group(0) @binding(3) var gA:texture_3d<f32>;
@group(0) @binding(4) var gB:texture_3d<f32>;
// light falling on a surface that faces n, from six probes' worth of directions
fn giS(t:texture_3d<f32>,p:vec3f,n:vec3f)->vec3f{let N=R.gn.xyz;let u=clamp((p-R.lo.xyz)/(R.hi.xyz-R.lo.xyz)*N,vec3f(.5),N-.5);let w=n*n;let S=vec3f(6.*N.x,N.y,N.z);
 let x=textureSampleLevel(t,smpL,(u+vec3f(select(1.,0.,n.x>0.)*N.x,0,0))/S,0.).xyz;let y=textureSampleLevel(t,smpL,(u+vec3f(select(3.,2.,n.y>0.)*N.x,0,0))/S,0.).xyz;let z=textureSampleLevel(t,smpL,(u+vec3f(select(5.,4.,n.z>0.)*N.x,0,0))/S,0.).xyz;return x*w.x+y*w.y+z*w.z;}
`;
const W_I={};
// the room as a block of numbers: the colour of the nearest thing and how far off it is. Baked once, and again when a wall comes down
W_I.sdf=R_RU+/*wgsl*/`
@group(0) @binding(3) var o:texture_storage_3d<rgba16float,write>;
@compute @workgroup_size(4,4,4) fn main(@builtin(global_invocation_id) id:vec3u){let N=textureDimensions(o);if(any(id>=N)){return;}let p=R.lo.xyz-.3+(vec3f(id)+.5)/vec3f(N)*(R.hi.xyz-R.lo.xyz+.6);var m=9.;var c=vec3f(.5);_=U.res.x;
 for(var i=0;i<i32(R.cl.w);i++){let b=BX[i];let q=abs(rb(p-b.c.xyz,b))-b.h.xyz;let d=length(max(q,vec3f(0)))+min(mx3(q),0.);if(d<m){m=d;c=b.a.xyz*(1.+b.a.w);}}textureStore(o,id,vec4f(c,m));}`;
const R_SD=/*wgsl*/`
@group(0) @binding(14) var sdT:texture_3d<f32>;
fn sdv(p:vec3f)->vec4f{return textureSampleLevel(sdT,smpL,(p-R.lo.xyz+.3)/(R.hi.xyz-R.lo.xyz+.6),0.);}
fn inside(p:vec3f)->bool{return all(p>R.lo.xyz-.3)&&all(p<R.hi.xyz+.3);}
// walk toward a light. How close the walk passes to things, for every metre it has come, says how much of a source sz wide they hide
fn see(o:vec3f,d:vec3f,far:f32,sz:f32)->f32{var t=.07;var s=1.;for(var i=0;i<9;i++){if(t>far){break;}let h=sdv(o+d*t).w;s=min(s,.5+.5*h/(sz*t+.012));if(s<=0.){return 0.;}t+=clamp(h,.045,.6);}s=sat(s);return s*s*(3.-2.*s);}
struct Hv{c:vec3f,p:vec3f,n:vec3f,ok:bool};
fn look(o:vec3f,d:vec3f)->Hv{var t=.03;var r=Hv(vec3f(0),o,-d,false);for(var i=0;i<24;i++){let p=o+d*t;if(!inside(p)){return r;}let s=sdv(p);if(s.w<.022){let e=.05;r.c=s.xyz;r.p=p;r.ok=true;r.n=normalize(vec3f(sdv(p+vec3f(e,0,0)).w,sdv(p+vec3f(0,e,0)).w,sdv(p+vec3f(0,0,e)).w)-s.w+vec3f(1e-5));return r;}t+=max(s.w*.95,.02);}let e=sdv(o+d*t);r.c=e.xyz;r.p=o+d*t;r.ok=e.w<.10;return r;}
// what a mirror held here would show
fn mirrorL(o:vec3f,d:vec3f)->vec3f{let h=look(o,d);if(h.ok){let q=clamp(h.p+h.n*.1,R.lo.xyz,R.hi.xyz);return h.c/PI*(giS(gA,q,h.n)+R.buC.xyz*giS(gB,q,h.n));}let w=toW(d);if(w.y<-.01){return R.grd.xyz/PI*(R.sunC.xyz*max(toW(R.sun.xyz).y,0.)+U.amb.xyz*PI+R.buC.xyz*max(toW(R.bu.xyz).y,.03));}return skyL(w);}
`;
// the probes
W_I.gi=R_SKY+R_RU+R_GI+/*wgsl*/`
@group(0) @binding(5) var oA:texture_storage_3d<rgba16float,write>;
@group(0) @binding(6) var oB:texture_storage_3d<rgba16float,write>;
@compute @workgroup_size(4,4,4) fn main(@builtin(global_invocation_id) id:vec3u){
 let N=vec3u(R.gn.xyz);if(any(id>=N)){return;}
 // once it has settled, a quarter of the probes a frame will do
 if(R.grd.w>.5&&((id.x+id.y*2u+id.z*3u+u32(U.pcam.w))&select(3u,7u,R.grd.w>1.5))!=0u){for(var k=0u;k<6u;k++){let c=vec3i(vec3u(id.x+k*N.x,id.y,id.z));textureStore(oA,c,textureLoad(gA,c,0));textureStore(oB,c,textureLoad(gB,c,0));}return;}
 let p=R.lo.xyz+(vec3f(id)+.5)/vec3f(N)*(R.hi.xyz-R.lo.xyz);
 var A:array<vec3f,6>;var B:array<vec3f,6>;let n=i32(R.gn.w);let h=h13(vec3f(id)+fract(U.pcam.w*.6180339)*77.)*6.2832;let h2=h13(vec3f(id).zxy+fract(U.pcam.w*.7548776)*91.);
 for(var i=0;i<n;i++){let z=1.-2.*fract((f32(i)+h2)/f32(n));let r=sqrt(max(1.-z*z,0.));let a=f32(i)*2.3999632+h;let d=vec3f(r*cos(a),z,r*sin(a));
  let t=hitB(p,d,60.);var La=vec3f(0);var Lb=vec3f(0);
  if(t.i<0){let w=toW(d);if(w.y>-.02){La=min(skyL(w),vec3f(30.));Lb=vec3f(.030);} // the air itself is lit up by a burst
  else{La=R.grd.xyz/PI*(R.sunC.xyz*max(toW(R.sun.xyz).y,0.)+U.amb.xyz*PI);Lb=R.grd.xyz/PI*max(toW(R.bu.xyz).y,.03);}}
  else{let b=BX[t.i];let q=p+d*t.t+t.n*.01;let al=b.a.xyz;let ns=dot(t.n,R.sun.xyz);let nb=dot(t.n,R.bu.xyz);
   var E=giS(gA,q,t.n);if(ns>0.&&R.sunC.x+R.sunC.y>0.){E+=R.sunC.xyz*ns*occl(q,R.sun.xyz,60.,.01);}
   for(var k=0;k<4;k++){let l=R.lp[k];if(l.w<=0.){continue;}let v=l.xyz-q;let d2=dot(v,v);let m=v/sqrt(d2);E+=R.lc[k].xyz*select(1.,2.*max(m.y,0.),R.lc[k].w>.5)*sat(dot(t.n,m))/(d2+.02)*occl(q,m,sqrt(d2)-l.w,.05);}
   La=al/PI*E+al*b.a.w*R.fy.x*3.;var F=giS(gB,q,t.n);if(nb>0.){F+=vec3f(nb*occl(q,R.bu.xyz,60.,.03));}Lb=al/PI*F;}
  let w=4.*PI/f32(n);A[0]+=La*max(d.x,0.)*w;A[1]+=La*max(-d.x,0.)*w;A[2]+=La*max(d.y,0.)*w;A[3]+=La*max(-d.y,0.)*w;A[4]+=La*max(d.z,0.)*w;A[5]+=La*max(-d.z,0.)*w;
  B[0]+=Lb*max(d.x,0.)*w;B[1]+=Lb*max(-d.x,0.)*w;B[2]+=Lb*max(d.y,0.)*w;B[3]+=Lb*max(-d.y,0.)*w;B[4]+=Lb*max(d.z,0.)*w;B[5]+=Lb*max(-d.z,0.)*w;}
 for(var k=0u;k<6u;k++){let c=vec3i(vec3u(id.x+k*N.x,id.y,id.z));textureStore(oA,c,vec4f(mix(textureLoad(gA,c,0).xyz,A[k],R.fy.z),1.));textureStore(oB,c,vec4f(mix(textureLoad(gB,c,0).xyz,B[k],R.fy.z),1.));}}`;
const R_RV=/*wgsl*/`
struct Vx{p:vec3f,n:u32,uv:vec2f,m:u32,k:f32};
// read as plain words, two groups of four to a corner: some phone drivers misread a group of three followed by a single number in a buffer
fn vx(i:u32)->Vx{let a=VXr[2u*i];let b=VXr[2u*i+1u];return Vx(bitcast<vec3f>(a.xyz),a.w,bitcast<vec2f>(b.xy),b.z,bitcast<f32>(b.w));}
struct Pt{a:vec4f,b:vec4f,c:vec4f,x:vec4f}; // x: gone, heat, crack, -
@group(0) @binding(5) var<storage,read> VXr:array<vec4u>;
@group(0) @binding(6) var<storage,read> PT:array<Pt>;
fn onrm(u:u32)->vec3f{let e=unpack2x16snorm(u);var n=vec3f(e,1.-abs(e.x)-abs(e.y));if(n.z<0.){n=vec3f((1.-abs(n.yx))*select(vec2f(-1.),vec2f(1.),n.xy>=vec2f(0.)),n.z);}return normalize(n);}
struct Vr{p:vec3f,n:vec3f};
// k: how far down a hanging cloth this is: the wind that comes in lifts it
fn place(v:Vx)->Vr{let q=PT[v.m>>8u];var p=v.p;var n=onrm(v.n);if(v.k>0.){let a=R.cl.x*v.k;let w=sin(p.x*9.+R.fy.w*7.)*.5+sin(p.x*17.+p.y*5.-R.fy.w*11.)*.3;let c=clamp(a,-1.3,1.45);let L=v.k*2.2;p+=vec3f(0.,L*(1.-cos(c)),L*sin(c)+w*R.cl.y*v.k);n=normalize(n+vec3f(cos(p.x*9.+R.fy.w*7.)*R.cl.y*2.*v.k,-sin(c)*.6,0.));}
 return Vr(vec3f(dot(q.a.xyz,p)+q.a.w,dot(q.b.xyz,p)+q.b.w,dot(q.c.xyz,p)+q.c.w),vec3f(dot(q.a.xyz,n),dot(q.b.xyz,n),dot(q.c.xyz,n)));}
`;
// depth alone, so that the dear part below runs once for every pixel
W_I.rz=R_RU+R_RV+/*wgsl*/`
struct Z{@invariant @builtin(position) q:vec4f};
@vertex fn vs(@builtin(vertex_index) i:u32)->Z{let v=vx(i);let q=PT[v.m>>8u];var O:Z;O.q=vec4f(0,0,-1,0);_=BX[0].c.x;_=U.res.x;if(q.x.x>.5||(v.k<-.5&&q.x.w>.5)){return O;}let r=place(v);O.q=R.vp*vec4f(r.p-R.ro.xyz,1.);O.q.z*=.999999;return O;}
@fragment fn fs()->@location(0) vec4f{return vec4f(0);}`;
W_I.rsh=R_RU+R_RV+/*wgsl*/`
override K:i32=0;
@vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{let v=vx(i);_=BX[0].c.x;_=U.res.x;let q=PT[v.m>>8u];if(q.x.x>.5||(v.m&255u)==0u||(v.k<-.5&&q.x.w>.5)){return vec4f(0,0,-1,0);}let p=place(v).p;if(K==0){return R.s0*vec4f(p,1.);}if(K==1){return R.s1*vec4f(p,1.);}return R.s2*vec4f(p,1.);}`;
const R_RSH=/*wgsl*/`
@group(0) @binding(7) var sT:texture_depth_2d_array;
const SMD=f32(SMN);
@group(0) @binding(8) var sS:sampler_comparison;
fn smx(k:i32,p:vec3f)->vec3f{var c:vec4f;if(k==0){c=R.s0*vec4f(p,1.);}else if(k==1){c=R.s1*vec4f(p,1.);}else{c=R.s2*vec4f(p,1.);}return vec3f(c.x*.5+.5,.5-c.y*.5,c.z);}
fn vog(i:i32,n:i32,a:f32)->vec2f{let r=sqrt((f32(i)+.5)/f32(n));let t=f32(i)*2.3999632+a;return vec2f(cos(t),sin(t))*r;}
// how much of a light of half width tn (a tangent) is in sight. Edges start sharp at whatever throws the shadow and widen with distance
fn soft(k:i32,p:vec3f,n:vec3f,l:vec3f,tn:f32,a:f32)->f32{let sc=R.lo.w;let tx=sc/SMD;let gz=1.-sat(abs(dot(n,l)));let c=smx(k,p+n*max(.006,tx*(1.5+3.*gz))+l*max(.004,tx*1.5));if(any(c.xy<vec2f(0.))||any(c.xy>vec2f(1.))){return 1.;}let dz=.0008;
 let rs=clamp(tn*R.hi.w*.42,.012,.42)/sc;var zb=0.;var nb=0.;for(var i=0;i<10;i++){let u=c.xy+vog(i,10,a)*rs;let z=textureLoad(sT,vec2i(clamp(u,vec2f(0),vec2f(.9999))*SMD),k,0);if(z<c.z-dz){zb+=z;nb+=1.;}}
 if(nb<.5){return 1.;}if(nb>9.5&&tn>.02&&gz<.85){return 0.;}let w=clamp((c.z-zb/nb)*R.hi.w*tn,.0022,.40)/sc;let m=select(16,36,w*sc>.05);var s=0.;for(var i=0;i<m;i++){s+=textureSampleCompareLevel(sT,sS,c.xy+vog(i,m,a)*w,k,c.z-dz);}return s/f32(m);}
fn one(k:i32,p:vec3f)->f32{let c=smx(k,p);if(any(c.xy<vec2f(0.))||any(c.xy>vec2f(1.))){return 1.;}return textureSampleCompareLevel(sT,sS,c.xy,k,c.z-.001);}
`;
// everything solid in the room
W_I.room=R_SKY+R_RU+R_GI+R_RV+R_RSH+R_SD+/*wgsl*/`
struct Mt{c:vec4f,d:vec4f}; // colour and roughness. d: how mirror-like, kind of surface, size of its pattern, how easily it burns
@group(0) @binding(9) var<storage,read> MT:array<Mt>;
@group(0) @binding(12) var atl:texture_2d<f32>;
@group(0) @binding(13) var smA:sampler;
struct V{@invariant @builtin(position) q:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) u:vec2f,@location(3) l:vec3f,@location(4) @interpolate(flat) m:vec4f};
@vertex fn vs(@builtin(vertex_index) i:u32)->V{var O:V;let v=vx(i);let q=PT[v.m>>8u];O.q=vec4f(0,0,-1,0);if(q.x.x>.5||(v.k<-.5&&q.x.w>.5)){return O;}let r=place(v);O.p=r.p;O.n=r.n;O.u=v.uv;O.l=v.p;O.m=vec4f(f32(v.m&255u),q.x.y,q.x.z,f32(v.m>>8u));O.q=R.vp*vec4f(r.p-R.ro.xyz,1.);return O;}
fn fb3(p:vec3f)->f32{return vn3(p)*.5+vn3(p*2.03+7.)*.28+vn3(p*4.1+3.)*.22;}
fn fb2(p:vec2f)->f32{return vn2(p)*.5+vn2(p*2.03+7.)*.28+vn2(p*4.1+3.)*.22;}
struct Pa{a:vec3f,h:f32,r:f32}; // colour, height in metres, change of roughness
fn ln(x:f32,w:f32,f:f32)->f32{return smoothstep(w+f,max(w-f,0.),abs(x));} // a line w wide, f being the size of a pixel
fn pat(k:i32,c:vec3f,u:vec2f,l:vec3f,s:f32,f:f32)->Pa{var o=Pa(c,0.,0.);let fine=smoothstep(.004,.0008,f);let mid=smoothstep(.03,.006,f);
 if(k==1){ // wood, the grain along u
  let w=fb2(vec2f(u.x*1.3,u.y*9.)*s+l.z*.7);let g=vn2(vec2f(u.x*5.*s,u.y*160.*s));let rg=fract((u.y*s+w*.32)*7.);let r2=smoothstep(0.,.75,rg)*smoothstep(1.,.85,rg);o.a=c*(.62+.40*w+.22*r2*mid)*(1.-.28*g*fine);o.h=-g*.00012*fine;o.r=.12*g;}
 else if(k==2){ // a floor of boards
  let v=u*s;let row=floor(v.y/.095);let x=v.x+h11(row)*3.7;let b=floor(x/1.15);let id=h12(vec2f(row,b));let e=min(abs(fract(v.y/.095)-.5)*-.095+.0475,(.575-abs(fract(x/1.15)-.5)*1.15));let w=fb2(vec2f(x*1.6+id*50.,v.y*11.));let g=vn2(vec2f(x*6.+id*9.,v.y*210.));let rg=fract((v.y+w*.05)*38.+id*7.);
  o.a=c*(.58+.42*id)*(.68+.50*w)*(1.-.22*smoothstep(.2,0.,abs(rg-.5))*mid)*(1.-.24*g*fine);let gap=smoothstep(.0016+f,.0004,e);o.a*=1.-.78*gap*mid;o.h=-gap*.0012*mid-g*.00008*fine;o.r=.10*w;}
 else if(k==3){ // woven cloth
  let v=u/(.0035*s);let t=abs(fract(v)-.5)*2.;let ck=step(.5,fract(floor(v.x)*.5+floor(v.y)*.5));let th=mix(1.-t.x*t.x,1.-t.y*t.y,ck);let fc=smoothstep(.45,.14,f/(.0035*s));let w=fb3(l*7.);o.a=c*(.80+.34*w)*mix(1.,.62+.50*th,fc);o.h=th*.0007*fc+w*.002;}
 else if(k==4){ // concrete cast against boards
  let bd=u.y/.16;let id=h11(floor(bd)+s*7.);let e=abs(fract(bd)-.5)*.16;let w=fb3(l*2.2+s);let w2=fb3(l*9.);let hole=smoothstep(.90,.96,vn3(l*vec3f(90.,120.,90.)))*smoothstep(.45,.6,w2)*.8*mid;let gr=vn2(vec2f(u.x*3.,u.y*90.)+id*30.);let st=smoothstep(.55,.8,fb2(vec2f(u.x*1.9+s,u.y*.25)))*.30;
  o.a=c*(.70+.22*id*.5+.42*w+.16*(w2-.5))*(1.-.45*hole)*(1.-st)*(1.-.10*gr*mid);o.h=-hole*.003+ln(e-.08,.0015,f)*.0018*mid+id*.0012+(w2-.5)*.0016+gr*.0005*mid;o.r=-.1*st;}
 else if(k==5){ // wallpaper: a leaf on a lattice, drawn for this room
  let v=u*s;let g=v/vec2f(.16,.22);let odd=floor(g.x)*.5;let q=vec2f(fract(g.x)-.5,fract(g.y+fract(odd))-.5)*vec2f(.16,.22);let a=atan2(q.x,q.y);let r=length(q);let leaf=smoothstep(.0,.006,.052*(.55+.45*cos(a*2.))*(.85+.15*cos(a*16.))-r);let stem=ln(q.x-.010*sin(q.y*42.),.0016,f)*step(abs(q.y),.10);let w=fb3(l*1.7);
  o.a=mix(c,c*vec3f(.80,.86,.82),max(leaf,stem*.8)*mid)*(.93+.12*w);o.h=max(leaf,stem)*.00012;}
 else if(k==6){ // pile: carpet and rugs
  let w=vn3(l*vec3f(260.,60.,260.));let w2=fb3(l*5.);o.a=c*mix(1.,.55+.75*w,fine)*(.84+.28*w2);o.h=w*.0022*fine;}
 else if(k==7){ // painted or bare steel, knocked about
  let w=fb3(l*6.);let w2=vn3(l*31.);let ch=smoothstep(.70,.78,w*.6+w2*.4)*s;o.a=mix(c*(.86+.26*w),vec3f(.19,.115,.07)*(.6+.8*w2),ch);o.h=-ch*.0004+w2*.00012;o.r=ch*.35+.12*(w-.5);}
 else if(k==11){ // grained plastic and leather
  let w=vn2(u*900.)*.6+vn2(u*420.)*.4;let w2=fb3(l*8.);o.a=c*(.90+.2*w2)*mix(1.,.82+.3*w,fine);o.h=w*.0003*fine*s;}
 else if(k==12){ // blocks and mortar
  let v=u/vec2f(.40,.20);let row=floor(v.y);let x=v.x+.5*fract(row*.5)*2.*.5;let q=vec2f(fract(x)*.40,fract(v.y)*.20);let e=min(min(q.x,.40-q.x),min(q.y,.20-q.y));let id=h12(vec2f(floor(x),row)+3.);let mo=smoothstep(.0065,.0035,e);let w=fb3(l*5.);let po=vn3(l*120.)*fine;
  o.a=mix(c*(.80+.22*id),c*1.12,mo)*(.74+.46*w)*(1.-.35*smoothstep(.62,.9,po));o.h=-mo*.004-smoothstep(.6,.9,po)*.0016+w*.0008;}
 else if(k==13){ // mineral ceiling tiles, with their holes
  let w=vn3(l*vec3f(310.,40.,310.));let w2=vn3(l*vec3f(150.,40.,150.));let ho=max(smoothstep(.70,.82,w)*.7,smoothstep(.86,.92,w2))*smoothstep(.006,.0015,f);o.a=c*(1.-.50*ho)*(.95+.08*fb3(l*2.));o.h=-ho*.0016;}
 else if(k==14){ // the ground outside
  let w=fb2(u*1.3);let w2=fb2(u*13.);o.a=c*(.60+.60*w)*(.75+.45*w2);o.h=w2*.01;}
 else if(k==18){ // bricks
  let v=u/vec2f(.225,.075);let row=floor(v.y);let x=v.x+.5*fract(row*.5)*2.;let q=vec2f(fract(x)*.225,fract(v.y)*.075);let e=min(min(q.x,.225-q.x),min(q.y,.075-q.y));let id=h12(vec2f(floor(x),row)+1.);let mo=smoothstep(.0065,.004,e);let w=fb3(l*14.);o.a=mix(c*(.60+.55*id)*(.75+.5*w),vec3f(.36,.34,.31)*(.8+.3*w),mo);o.h=-mo*.005+w*.001;}
 else if(k==21){ // clapboard: painted boards lapped one over the next, a line of shadow under each lap, the paint worn thin at the bottom edges
  let ex=.105;let v=u.y/ex;let row=floor(v);let t=fract(v);let id=h11(row*1.7+s*3.);let w=fb2(vec2f(u.x*.9+id*20.,u.y*4.));let g=vn2(vec2f(u.x*9.+id*30.,u.y*260.));let sh=smoothstep(.10,0.,t);let wear=smoothstep(.35,.95,fb2(vec2f(u.x*3.+id*9.,u.y*30.)))*smoothstep(.3,0.,t);
  o.a=c*(.90+.10*id)*(.92+.12*w)*(1.-.45*sh*mid)*(1.-.10*g*fine);o.a=mix(o.a,vec3f(.42,.33,.24)*(.8+.3*w),wear*.55);o.h=t*.012*mid-sh*.002*mid+g*.00005*fine;o.r=.12*w+.2*wear;}
 else if(k==20){ // asphalt shingles: courses of tabs, each a slightly different batch, the slots between tabs and the shadow of the course above
  let ex=.14;let v=u.y/ex;let row=floor(v);let t=fract(v);let x=u.x/.33+h11(row)*.5;let tab=floor(x);let id=h12(vec2f(tab,row));let e=abs(fract(x)-.5)*.33;let gr=vn2(u*900.);let w=fb2(u*2.3);
  let slot=smoothstep(.006,.003,e)*step(.35,t);let sh=smoothstep(.12,0.,t);o.a=c*(.72+.45*id)*(.85+.3*w)*(.82+.36*gr*fine)*(1.-.55*sh*mid)*(1.-.7*slot*mid);o.h=t*.006*mid-slot*.004*mid+gr*.0003*fine;o.r=.15*gr;}
 else{let w=fb3(l*3.1);let w2=vn2(u*240.);o.a=c*(.93+.12*w);o.h=w2*.00004*fine;o.r=.06*(w-.5);}
 return o;}
fn ggx(n:vec3f,v:vec3f,l:vec3f,ro:f32,f0:vec3f,wd:f32)->vec3f{let h=normalize(v+l);let a0=ro*ro;let a=sat(a0+wd*.5);let a2=a*a;let nh=sat(dot(n,h));let nl=sat(dot(n,l));let nv=max(dot(n,v),.02);let d=a2/(PI*pow(nh*nh*(a2-1.)+1.,2.))*(a0*a0/max(a2,1e-5)*.5+.5);let k=(ro+1.)*(ro+1.)/8.;let g=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));return (f0+(1.-f0)*pow(1.-sat(dot(h,v)),5.))*min(d*g,200.)*nl;}
// cracks run out from where the load was, forking
// cracks: lines along some of the edges between cells, so they run and branch instead of closing into a net. Wider strokes where the wall took more
fn crk(p:vec2f,am:f32,f:f32)->f32{if(am<=0.){return 0.;}var m=0.;for(var i=0;i<2;i++){let s=.9+f32(i)*2.1;let q=p*s+vec2f(vn2(p*2.3*s+9.),vn2(p*2.3*s+31.))*.7;let c=floor(q);var a=9.;var b=9.;var ca=vec2f(0);var cb=vec2f(0);
  for(var y=-1;y<2;y++){for(var x=-1;x<2;x++){let g=vec2f(f32(x),f32(y));let h=g+vec2f(h12(c+g),h12(c+g+17.3))-(q-c);let d=dot(h,h);if(d<a){b=a;cb=ca;a=d;ca=c+g;}else if(d<b){b=d;cb=c+g;}}}
  let e=(sqrt(b)-sqrt(a))/s;let pr=h12(ca+cb*1.618+f32(i)*7.);let reg=sat(vn2(p*.35+f32(i)*3.)*1.6-.25);let keep=step(pr,am*(.55-.2*f32(i))*reg+.02*am);
  m=max(m,smoothstep((.0009+.0011*am*(1.-f32(i)*.5))+f*.7,.0002,e)*keep);}return m;}
@fragment fn fs(i:V,@builtin(front_facing) ff:bool)->@location(0) vec4f{
 let M=MT[u32(i.m.x+.5)];let k=i32(M.d.y+.5);let v=i.p-R.ro.xyz;let dist=length(v);let d=v/dist;var n=normalize(i.n);let thinS=k==19||k==15;if(thinS&&dot(n,d)>0.){n=-n;}
 let f=dist*U.cr.w*2./U.res.x/max(abs(dot(n,d)),.15);let ux=dpdx(i.u);let uy=dpdy(i.u);let px=dpdx(i.l);let py=dpdy(i.l);let wx=dpdx(i.p);let wy=dpdy(i.p);
 var A=pat(k,M.c.xyz,i.u,i.l,M.d.z,f);var em=vec3f(0);
 // relief: what the pattern's height does to the way the surface faces
 if(k>0&&k!=8&&k!=9&&k!=10&&k!=16&&k!=17&&k!=15&&f<.02){let hx=pat(k,M.c.xyz,i.u+ux,i.l+px,M.d.z,f).h-A.h;let hy=pat(k,M.c.xyz,i.u+uy,i.l+py,M.d.z,f).h-A.h;let r1=cross(wy,n);let r2=cross(n,wx);let dt=dot(wx,r1);if(abs(dt)>1e-14){let g=sign(dt)*(hx*r1+hy*r2);n=normalize(abs(dt)*n-g);}}
 if(k==8||k==9){let t=textureSampleGrad(atl,smA,i.u,ux,uy);if(k==8){A.a=t.xyz*M.c.xyz;}else{A.a=vec3f(.012);let ln0=.88+.12*sin(i.l.y*2100.)*smoothstep(.0012,.0004,f);em=t.xyz*M.c.xyz*R.fy.x*ln0;}}
 if(k==10){em=M.c.xyz*R.fy.x*M.d.z*max(1.-R.fl[0].w*step(.5,fract(R.fy.w*11.)),0.);A.a=vec3f(.7);}
 var ro=clamp(M.c.w+A.r,.06,1.);let a0=fract(52.9829189*fract(dot(i.q.xy+fract(U.pcam.w*.125)*44.7,vec2f(.06711056,.00583715))))*6.2832;
 // what the flash burned: only where it could shine, so whatever stood in the way leaves its shape behind
 var sc=0.;let rest=i.m.w<.5||i.m.w>=0.;if(R.fy.y>.5&&R.fx.y>2.&&M.d.w>0.){let pr=i.l;let nl=dot(normalize(i.n),R.bu.xyz);let ob=n*max(.012,R.lo.w/SMD*4.)+R.bu.xyz*R.lo.w/SMD*2.;let q=R.fx.y*R.buC.w*(one(2,i.p+ob)+one(2,i.p+ob+vec3f(.011,.007,0.))+one(2,i.p+ob-vec3f(.009,.010,0.)))/3.*sat(select(dot(n,R.bu.xyz),abs(dot(n,R.bu.xyz)),thinS)-.03)+i.m.y;
  let e=q*M.d.w*(.8+.4*vn3(pr*31.));sc=smoothstep(3.5,16.,e);A.a=mix(A.a,A.a*vec3f(.62,.44,.28),smoothstep(2.,6.,e));A.a=mix(A.a,vec3f(.016,.014,.013),sc);ro=mix(ro,.9,sc);
  em+=vec3f(1.,.22,.03)*smoothstep(.80,.95,vn3(pr*38.+vec3f(0.,R.fy.w*.2,0.)))*smoothstep(9.,15.,e)*1.6*R.fl[0].z*(.6+.4*sin(R.fy.w*5.+pr.x*90.));}
 if((R.fx.w>0.||i.m.z>0.)&&(k==4||k==12||k==0||k==5||k==18)){let am=max(R.fx.w,i.m.z);let c=crk(i.u,am,f);A.a*=1.-.72*c;}
 // dust that came down settles on whatever faces up
 if(R.fl[1].x>.004&&n.y>.35){let s=R.fl[1].x*smoothstep(.35,.9,n.y)*(.45+.75*fb3(i.p*4.));let dc=R.fl[1].yzw;A.a=mix(A.a,dc*(.8+.35*vn3(i.p*60.)),sat(s));ro=mix(ro,.95,sat(s));}
 let metal=step(.5,M.d.x);let f0=mix(vec3f(M.d.x),A.a,metal);let df=A.a*(1.-metal);let V0=-d;
 // close corners are darker: how far the nearest thing is at three distances from the surface
 var ao=1.;if(inside(i.p)){let q=R.cl.z;let s1=sdv(i.p+n*.05*q).w/q;let s2=sdv(i.p+n*.13*q).w/q;let s3=sdv(i.p+n*.36*q).w/q;ao=sat(1.-(.05-clamp(s1,0.,.05))*4.-(.13-clamp(s2,0.,.13))*2.2-(.36-clamp(s3,0.,.36))*.8);ao=mix(.22,1.,ao);}
 // a house you can walk round: its outside (siding, shingles, and anything past the walls or below the floor) takes its light from the sky, not from the probes inside
 let ext=R.fl[0].y>.5&&(k==21||k==20||i.p.x<R.lo.x-.03||i.p.x>R.hi.x+.03||i.p.z<R.lo.z-.03||i.p.z>R.hi.z+.03||i.p.y<-.04);
 let inr=all(i.p>R.lo.xyz-.4)&&all(i.p<R.hi.xyz+.4)&&!ext;
 var E=vec3f(0);var Sp=vec3f(0);let gp=clamp(i.p+n*.10,R.lo.xyz,R.hi.xyz);
 var gi=giS(gA,gp,n)+R.buC.xyz*giS(gB,gp,n);if(!inr){gi=U.amb.xyz*PI*(.55+.45*n.y)+R.buC.xyz*R.grd.xyz*max(R.bu.y,.03)*(.5-.5*n.y);}if(thinS){gi=gi*.65+(giS(gA,gp,-n)+R.buC.xyz*giS(gB,gp,-n))*.35;}
 E+=gi*ao;
 let ns=dot(n,R.sun.xyz);let nb=dot(n,R.bu.xyz);let tr=select(0.,.55,thinS);
 if(R.sunC.x+R.sunC.y>0.&&(ns>0.||thinS)){let s=soft(0,i.p,n,R.sun.xyz,.0047,a0);E+=R.sunC.xyz*s*(max(ns,0.)+tr*max(-ns,0.));Sp+=R.sunC.xyz*s*ggx(n,V0,R.sun.xyz,ro,f0,.004);}
 if(R.buC.x>0.&&(nb>-.1||thinS)){let s=soft(1,i.p,n,R.bu.xyz,R.bu.w,a0);let w=min(R.bu.w,.6);E+=R.buC.xyz*s*(max((nb+w*.5)/(1.+w*.5),0.)+tr*max(-nb,0.));Sp+=R.buC.xyz*s*ggx(n,V0,R.bu.xyz,ro,f0,R.bu.w);}
 for(var j=0;j<4;j++){let l=R.lp[j];if(l.w<=0.||ext){continue;}let q=l.xyz-i.p;let d2=dot(q,q);let dl=sqrt(d2);let m=q/dl;let nl=dot(n,m);if(nl<=0.&&!thinS){continue;}let o=see(i.p+n*.05,m,dl-l.w*1.5-.05,l.w/dl);let c=R.lc[j].xyz*select(1.,2.*max(m.y,0.),R.lc[j].w>.5)/(d2+l.w*l.w)*o;E+=c*(max(nl,0.)+tr*.5*max(-nl,0.));Sp+=c*ggx(n,V0,m,ro,f0,l.w/dl*.5);}
 // small fires on what the flash lit
 for(var j=2;j<4;j++){let l=R.fl[j];if(l.w<=0.){continue;}let q=l.xyz-i.p;let d2=dot(q,q);let m=q/sqrt(d2);E+=vec3f(1.,.42,.12)*l.w*(.8+.2*sin(R.fy.w*13.+f32(j)*3.)*sin(R.fy.w*7.3))*sat(dot(n,m)*.7+.3)/(d2+.06);}
 // smooth things mirror the room, and through its openings the sky
 if(ro<.42||metal>.5){let L=mirrorL(i.p+n*.05,reflect(d,n));
  let F=f0+(max(vec3f(1.-ro),f0)-f0)*pow(1.-sat(dot(n,V0)),5.);Sp+=min(L,vec3f(400.))*F*mix(1.,.35,ro)*mix(ao,1.,.5);}
 else{Sp+=gi/PI*f0*ao*.6;}
 return vec4f(min(df/PI*E+Sp+em,vec3f(3e4)),1.);}`;
// panes. They are drawn over the finished picture of the outside
W_I.glass=R_SKY+R_RU+R_GI+R_SD+/*wgsl*/`
struct Pn{o:vec4f,x:vec4f,y:vec4f,s:vec4f}; // a corner and the kind (0 window, 1 windscreen, 2 side window of a car, 3 armoured block), its two edges, state: 0 whole, 1 cracked, 2 gone. y.w: where it was struck, x.w: seed
@group(0) @binding(5) var<storage,read> PN:array<Pn>;
@group(0) @binding(9) var dep:texture_depth_multisampled_2d;
struct V{@builtin(position) q:vec4f,@location(0) p:vec3f,@location(1) u:vec2f,@location(2) @interpolate(flat) i:u32};
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{let P=PN[ii];let c=array<vec2f,6>(vec2f(0,0),vec2f(1,0),vec2f(0,1),vec2f(0,1),vec2f(1,0),vec2f(1,1))[vi];var O:V;O.p=P.o.xyz+P.x.xyz*c.x+P.y.xyz*c.y;
 // a windscreen is curved, and bows in when it is struck
 O.u=c;O.i=ii;O.q=R.vp*vec4f(O.p-R.ro.xyz,1.);return O;}
// distance to the nearest edge between two pieces, and which piece this is
fn vor(p:vec2f)->vec3f{let c=floor(p);var a=9.;var b=9.;var id=0.;for(var y=-1;y<2;y++){for(var x=-1;x<2;x++){let g=vec2f(f32(x),f32(y));let h=g+vec2f(h12(c+g),h12(c+g+17.3))-(p-c);let d=dot(h,h);if(d<a){b=a;a=d;id=h12(c+g+5.1);}else if(d<b){b=d;}}}return vec3f(sqrt(b)-sqrt(a),id,sqrt(a));}
@fragment fn fs(i:V)->@location(0) vec4f{let P=PN[i.i];let z=textureLoad(dep,vec2i(i.q.xy),0);if(i.q.z<z*.9999){discard;}
 let v=i.p-R.ro.xyz;let dist=length(v);let d=v/dist;let X=P.x.xyz;let Y=P.y.xyz;var n=normalize(cross(X,Y));if(dot(n,d)>0.){n=-n;}let sz=vec2f(length(X),length(Y));let m=i.u*sz;let k=P.o.w;let sd=P.x.w;let f=dist*U.cr.w*2./U.res.x;
 let e=min(min(m.x,sz.x-m.x),min(m.y,sz.y-m.y));let st=P.s.x;if(st>2.5){discard;}var al=0.;var c=vec3f(0);var cr=0.;var tint=vec3f(1.);
 let hitp=vec2f(P.y.w,fract(P.y.w*7.3))*sz*.6+sz*.2;
 if(st>1.5){ // gone, but for the teeth left in the frame
  if(k>1.5&&k<2.5){discard;}let a=atan2(m.y-sz.y*.5,(m.x-sz.x*.5)*sz.y/sz.x);let t=vn2(vec2f(a*6.+sd*9.,sd))*.65+abs(fract(a*4.3+sd*3.)-.5)*.9;let len=.02+.26*min(sz.x,sz.y)*pow(t,2.6)*(.4+.6*h11(floor(a*4.3+sd*3.)+sd));if(e>len){discard;}cr=smoothstep(len-.006-f,len,e)*.8;}
 else if(st>.5){if(k>1.5&&k<2.5){let w=vor(m*115.+sd);cr=smoothstep(.16,.03,w.x)*.7;}
  else{let q=m-hitp;let r=length(q);let a=atan2(q.y,q.x);let w=vor(vec2f(a*3.2*(1.+.3*step(.25,r)),log2(r*9.+1.)*2.1)+vn2(m*5.)*.35+sd);let w2=vor(m*(select(7.,24.,k>.5&&k<1.5))+vn2(m*9.)*.6+sd*3.);cr=max(smoothstep(.035+f*8./max(r,.1),.008,w.x)*.9,smoothstep(.055+f*9.,.012,w2.x)*.55*step(.35,w2.y))*(1.-.4*smoothstep(0.,1.4,r));cr=max(cr,smoothstep(.10,.02,r)*.75);n=normalize(n+(w2.y-.5)*.10*normalize(X)+(w.y-.5)*.10*normalize(Y));}}
 // the room and its lamps mirrored in the pane
 let L=mirrorL(i.p+n*.07,reflect(d,n));
 let F=.04+.96*pow(1.-sat(-dot(n,d)),5.);al=F*.5;c=min(L,vec3f(300.))*F;
 // a little dirt, which lights up when something bright stands behind it
 let g=vn2(m*9.+sd)*.5+vn2(m*31.+sd)*.3+vn2(m*120.)*.2;let dirt=(.010+.055*smoothstep(.45,.85,g)+.05*smoothstep(.12,0.,e))*(1.+R.fx.x*1.5)*select(1.,.8,k>.5);
 let fs_=R.sunC.xyz*(.10+.9*pow(sat(dot(d,R.sun.xyz)),12.))*.5+U.amb.xyz*2.+R.buC.xyz*(.08+.92*pow(sat(dot(d,R.bu.xyz)),9.))*.5;
 c+=dirt*fs_*.5;al=al+dirt*(1.-al);
 if(cr>0.){let gl=.18+.35*pow(h12(floor(m*190.)+sd),3.);c=mix(c,fs_*gl+giS(gA,clamp(i.p,R.lo.xyz,R.hi.xyz),n)*.12,cr);al=mix(al,.62,cr);}
 if(k>2.5){al=max(al,.16);c+=vec3f(.012,.022,.018)*(U.amb.xyz+R.buC.xyz*.04);}
 return vec4f(min(c,vec3f(3e4)),al);}`;
// pieces: glass in the air and on the floor, grit, paper. And soft ones: dust, smoke, flames
W_I.bits=R_SKY+R_RU+R_GI+R_RSH+/*wgsl*/`
struct Bt{p:vec4f,a:vec4f,c:vec4f}; // place and size, turn (axis angle packed), kind: 0 glass 1 grit 2 paper 3 puff 4 flame 5 smoke. c: colour, strength
@group(0) @binding(5) var<storage,read> BT:array<Bt>;
@group(0) @binding(9) var dep:texture_depth_multisampled_2d;
struct V{@builtin(position) q:vec4f,@location(0) p:vec3f,@location(1) u:vec2f,@location(2) n:vec3f,@location(3) @interpolate(flat) c:vec4f,@location(4) @interpolate(flat) k:vec2f};
fn r3(v:vec3f,a:vec3f)->vec3f{let t=length(a);if(t<1e-5){return v;}let k=a/t;return v*cos(t)+cross(k,v)*sin(t)+k*dot(k,v)*(1.-cos(t));}
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{var O:V;O.q=vec4f(0,0,-1,0);let B=BT[ii];let k=B.a.w;if(B.p.w<=0.){return O;}let c=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1))[vi];let s=h11(f32(ii)*1.37);
 if(k<2.5){var q=vec3f(c*B.p.w,0.);if(k<.5){q=vec3f(c.x*B.p.w*(.35+.6*s),c.y*B.p.w*(1.+s)*(1.-.75*step(0.,c.x)*step(0.,c.y)),0.);}else if(k>1.5){q=vec3f(c.x*B.p.w*.72,c.y*B.p.w,.018*sin(c.x*2.+c.y+s*9.));}O.p=B.p.xyz+r3(q,B.a.xyz);O.n=r3(vec3f(0,0,1),B.a.xyz);}
 else{let X=toR(normalize(U.cr.xyz));let Y=toR(normalize(U.cu.xyz));let a=select(s*6.28+B.a.x,0.,k==4.);let x=X*cos(a)+Y*sin(a);let y=Y*cos(a)-X*sin(a);O.p=B.p.xyz+(x*c.x+y*c.y*select(1.,1.7,k==4.)+select(vec3f(0),Y*1.2,k==4.))*B.p.w;O.n=-toR(U.cf.xyz);}
 O.u=c;O.c=B.c;O.k=vec2f(k,s);O.q=R.vp*vec4f(O.p-R.ro.xyz,1.);return O;}
@fragment fn fs(i:V)->@location(0) vec4f{let z=textureLoad(dep,vec2i(i.q.xy),0);if(i.q.z<z){discard;}let k=i.k.x;let v=i.p-R.ro.xyz;let d=normalize(v);var n=normalize(i.n);if(dot(n,d)>0.){n=-n;}
 let g=clamp(i.p,R.lo.xyz,R.hi.xyz);
 // out of doors round a house the light is the sky's and the sun's, not the probes' inside
 let ext=R.fl[0].y>.5&&(i.p.x<R.lo.x-.05||i.p.x>R.hi.x+.05||i.p.z<R.lo.z-.05||i.p.z>R.hi.z+.05||i.p.y>R.hi.y+.4||i.p.y<-.05);
 if(k==4.){let t=R.fy.w*1.5+i.k.y*9.;let y=i.u.y*.5+.5;let q=vec2f(i.u.x*2.1+i.k.y*9.,y*2.6-t*1.7);let w=vn2(q)*.5+vn2(q*2.3+vec2f(3.,-t*.9))*.3+vn2(q*5.1+vec2f(7.,-t*2.2))*.2;let x=i.u.x+(vn2(vec2f(t*.9,y*2.5-t))-.5)*.9*y;let lim=(1.-x*x*1.25)*(.95-y)*1.15;let a=smoothstep(.02,.34,lim-(1.-w)*.62*(.35+y))*smoothstep(0.,.10,y);let core=smoothstep(.15,.55,lim-(1.-w)*.75);return vec4f(mix(vec3f(1.,.16,.015),vec3f(1.,.60,.17),core)*a*(.35+core)*i.c.w*7.,a*.18*sat(i.c.w));}
 var E=giS(gA,g,vec3f(0,1,0))*.5+giS(gA,g,n)*.5+R.buC.xyz*(giS(gB,g,vec3f(0,1,0))*.5+giS(gB,g,n)*.5);if(ext){E=U.amb.xyz*PI*(.62+.3*max(n.y,0.))+R.buC.xyz*R.grd.xyz*max(R.bu.y,.03)*.35;}let s0=one(0,i.p);let s1=one(1,i.p);
 if(k>2.5){let r=length(i.u);let w=vn2(i.u*1.7+i.k.y*40.)*.55+vn2(i.u*4.1+i.k.y*70.+R.fy.w*.1)*.45;let vz=dot(v,toR(U.cf.xyz));let zd=R.ro.w/max(z,1e-9);let a=i.c.w*sat((1.-r)*1.6)*smoothstep(.22,.72,w)*sat((zd-vz)*5.)*sat((vz-.15)*2.5);E+=R.sunC.xyz*s0*.35+R.buC.xyz*s1*.35;for(var j=0;j<4;j++){let l=R.lp[j];if(l.w>0.&&!ext){let q=l.xyz-i.p;E+=R.lc[j].xyz/(dot(q,q)+.1)*.4;}}return vec4f(min(i.c.xyz/PI*E,vec3f(3e4))*a,a);}
 E+=R.sunC.xyz*s0*abs(dot(n,R.sun.xyz))+R.buC.xyz*s1*abs(dot(n,R.bu.xyz));for(var j=0;j<4;j++){let l=R.lp[j];if(l.w>0.&&!ext){let q=l.xyz-i.p;let d2=dot(q,q);E+=R.lc[j].xyz*abs(dot(n,q/sqrt(d2)))/(d2+.05);}}
 if(k<.5){ // glass: nearly clear, but its faces and edges catch every light
  let e=min(1.-abs(i.u.x),1.-abs(i.u.y));let ed=smoothstep(.22,.04,e);let h=normalize(R.sun.xyz-d);let h2=normalize(R.bu.xyz-d);let sp=R.sunC.xyz*s0*pow(abs(dot(n,h)),600.)*30.+R.buC.xyz*s1*pow(abs(dot(n,h2)),180.)*6.;var sl=vec3f(0);for(var j=0;j<4;j++){let l=R.lp[j];if(l.w>0.&&!ext){let q=l.xyz-i.p;let d2=dot(q,q);sl+=R.lc[j].xyz/(d2+.05)*pow(abs(dot(n,normalize(q/sqrt(d2)-d))),300.)*6.;}}
  let F=.05+.9*pow(1.-abs(dot(n,d)),4.);let al=mix(.10,.55,ed)+F*.25;return vec4f(min(E/PI*mix(.10,.55,ed)*vec3f(.80,.95,.90)+sp+sl+skyL(toW(reflect(d,n)))*F*.3,vec3f(3e4)),al);}
 return vec4f(min(i.c.xyz/PI*E,vec3f(3e4)),1.);}`;
// the air in the room: shafts of light through the dust
W_I.air=W_R.fs+R_SKY+R_RU+R_GI+R_RSH+/*wgsl*/`
@group(0) @binding(9) var dep:texture_depth_multisampled_2d;
@fragment fn fs(@builtin(position) q0:vec4f)->@location(0) vec4f{let q=vec4f(min(q0.xy*2.,U.res.xy-.5),0.,0.);let nd=vec2f(q.x/U.res.x*2.-1.,1.-q.y/U.res.y*2.);let rd=toR(U.cf.xyz+U.cr.xyz*nd.x+U.cu.xyz*nd.y);let rl=length(rd);let d=rd/rl;let z=textureLoad(dep,vec2i(q.xy),0);let sd=select(99.,R.ro.w/max(z,1e-9)*rl,z>1e-9);
 let iv=1./(d+vec3f(1e-6));let a=(R.lo.xyz-.15-R.ro.xyz)*iv;let b=(R.hi.xyz+.15-R.ro.xyz)*iv;let t1=min(mn3(max(a,b)),sd);let t0=max(mx3(min(a,b)),0.);if(t1<=t0){discard;}
 let ig=fract(52.9829189*fract(dot(floor(q0.xy)+fract(U.pcam.w*.125)*44.7,vec2f(.06711056,.00583715))));let n=22;let st=(t1-t0)/f32(n);var L=vec3f(0);var T=1.;let D=R.fx.x;let ms=dot(d,R.sun.xyz);let mb=dot(d,R.bu.xyz);let ps=.05+.30*pow(sat(ms*.5+.5),6.);let pb=.030+.17*pow(sat(mb*.5+.5),6.);
 for(var i=0;i<n;i++){let p=R.ro.xyz+d*(t0+(f32(i)+ig)*st);let w=vn3(p*2.1+vec3f(R.fy.w*.13,-R.fy.w*.05,R.fy.w*.08))*.6+vn3(p*5.3-vec3f(0.,R.fy.w*.11,0.))*.4;let s=D*.55*(.35+1.3*w)*(1.+.8*sat(D-.25)*smoothstep(1.2,-.2,p.y));let tr=exp(-s*st);
  var E=R.sunC.xyz*one(0,p)*ps+R.buC.xyz*one(1,p)*pb+(giS(gA,p,vec3f(0,1,0))+giS(gA,p,vec3f(0,-1,0))+R.buC.xyz*(giS(gB,p,vec3f(0,1,0))+giS(gB,p,vec3f(0,-1,0))))*.07;
  for(var j=0;j<4;j++){let l=R.lp[j];if(l.w>0.){let q=l.xyz-p;E+=R.lc[j].xyz/(dot(q,q)+.06)*.08;}}
  L+=T*(1.-tr)*E*vec3f(.97,.92,.85);T*=tr;}
 return vec4f(min(L,vec3f(3e4)),1.-T);}`;
// the shafts are worked out at half size; this smooths them back up without bleeding over edges
W_I.airU=W_R.fs+/*wgsl*/`
@group(0) @binding(0) var dep:texture_depth_multisampled_2d;
@group(0) @binding(1) var air:texture_2d<f32>;
@fragment fn fs(@builtin(position) q:vec4f)->@location(0) vec4f{let sz=vec2i(textureDimensions(air));let ds=vec2i(textureDimensions(dep));let z=textureLoad(dep,vec2i(q.xy),0);let h=q.xy*.5-.5;let b=vec2i(floor(h+.5));var s=vec4f(0);var w=1e-5;
 for(var j=-2;j<3;j++){for(var i=-2;i<3;i++){let c=clamp(b+vec2i(i,j),vec2i(0),sz-1);let d=textureLoad(dep,min(c*2+1,ds-1),0);let e=abs(d-z)/max(max(d,z),1e-7);let v=vec2f(c)-h;let k=exp(-dot(v,v)*.28)*(1./(1.+e*e*900.)+1e-4);s+=textureLoad(air,c,0)*k;w+=k;}}
 return s/w;}`;
// the wide soft shadows are sampled sparsely, differently every frame; this averages them over time, following the camera
W_I.rta=W_R.fs+R_SKY+R_RU+/*wgsl*/`
struct Pv{vp:mat4x4f,ro:vec4f};
@group(0) @binding(4) var<uniform> Q:Pv;
@group(0) @binding(9) var dep:texture_depth_multisampled_2d;
@group(0) @binding(5) var cur:texture_2d<f32>;
@group(0) @binding(6) var old:texture_2d<f32>;
@group(0) @binding(11) var sL:sampler;
@group(0) @binding(12) var<storage,read> EX:array<f32>;
fn cmp(c:vec3f)->vec3f{return c/(1.+max(c.x,max(c.y,c.z))*EX[0]);}
fn unc(c:vec3f)->vec3f{return c/max(1.-max(c.x,max(c.y,c.z))*EX[0],1e-3);}
@fragment fn fs(@builtin(position) q:vec4f)->@location(0) vec4f{let px=vec2i(q.xy);let z=textureLoad(dep,px,0);if(z<1e-9){return vec4f(0);}
 let nd=vec2f(q.x/U.res.x*2.-1.,1.-q.y/U.res.y*2.);let p=R.ro.xyz+toR(U.cf.xyz+U.cr.xyz*nd.x+U.cu.xyz*nd.y)*R.ro.w/z;
 if(any(p<R.lo.xyz-.3)||any(p>R.hi.xyz+.3)){return vec4f(0);}
 let sz=vec2i(U.res.xy);var m=vec3f(0);var s=vec3f(0);var c=vec3f(0);
 for(var j=-1;j<2;j++){for(var i=-1;i<2;i++){let v=cmp(textureLoad(cur,clamp(px+vec2i(i,j),vec2i(0),sz-1),0).xyz);m+=v;s+=v*v;if(i==0&&j==0){c=v;}}}
 m/=9.;s=sqrt(max(s/9.-m*m,vec3f(0)));
 let h=Q.vp*vec4f(p-Q.ro.xyz,1.);let uv=vec2f(h.x/h.w*.5+.5,.5-h.y/h.w*.5);if(h.w<=0.||any(uv<vec2f(0.))||any(uv>vec2f(1.))){return vec4f(unc(c),1.);}
 let o=textureSampleLevel(old,sL,uv,0.);if(o.w<.5){return vec4f(unc(c),1.);}
 let mv=length(uv*U.res.xy-q.xy);let w=s*1.6+m*.015;let g=clamp(cmp(o.xyz/o.w),m-w,m+w);
 return vec4f(unc(mix(g,c,mix(.10,.34,sat(mv*.6)))),1.);}`;
W_I.rtb=W_R.fs+/*wgsl*/`
@group(0) @binding(0) var a:texture_2d<f32>;
@fragment fn fs(@builtin(position) q:vec4f)->@location(0) vec4f{let c=textureLoad(a,vec2i(q.xy),0);if(c.w<.5){discard;}return c;}`;
// a check for the graphics report: three corners of the room read back as the drawing would read them
W_I.probe=R_RU+R_RV+/*wgsl*/`
@group(0) @binding(15) var<storage,read_write> PO:array<vec4f>;
@compute @workgroup_size(1) fn main(){let n=arrayLength(&VXr)/2u;let ids=array<u32,3>(0u,n/2u,n-1u);
 for(var k=0u;k<3u;k++){let v=vx(ids[k]);let r=place(v);let c=R.vp*vec4f(r.p-R.ro.xyz,1.);PO[k*3u]=vec4f(v.p,bitcast<f32>(v.n));PO[k*3u+1u]=vec4f(r.p,bitcast<f32>(v.m));PO[k*3u+2u]=c;}}`;

