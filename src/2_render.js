const R_SKY=/*wgsl*/`
@group(0) @binding(10) var skyT:texture_2d<f32>;
@group(0) @binding(11) var smpL:sampler;
// d is level with the ground under the eye
fn skyUV(d:vec3f)->vec2f{let dip=asin(U.pe[0].w);let e0=asin(clamp(d.y,-1.,1.))+dip;let e=e0/select(PI*.5-dip,PI*.5+dip,e0>=0.);
 let s=normalize(U.sl.xz+vec2f(1e-5,0));let a=acos(clamp(dot(normalize(d.xz+vec2f(1e-6)),s),-1.,1.))/PI;
 return vec2f(a*.992+.004,.5+.5*sign(e)*sqrt(abs(e)));}
fn skyL(d:vec3f)->vec3f{return textureSampleLevel(skyT,smpL,skyUV(d),0.).xyz;}
const BR=vec3f(5.8e-6,13.5e-6,33.1e-6);
fn extT(dist:f32,ya:f32,yb:f32)->vec3f{
 let hz=.42+1.7*U.env.y*U.env.y;
 let a=min(ya,yb);let dy=max(abs(yb-ya),20.);let b=a+dy;
 let r=8000.*(exp(-max(a,0.)/8000.)-exp(-max(b,0.)/8000.))/dy;let m=1300.*(exp(-max(a,0.)/1300.)-exp(-max(b,0.)/1300.))/dy;
 return exp(-dist*(BR*vec3f(1.,.92,.70)*r+vec3f(5.5e-6)*hz*m));}
// the same seen from high up, where the look comes in at its own angle
fn hiT(d:vec3f,dist:f32,y0:f32)->vec3f{let y=max(y0,0.);let m=-((RE+U.cam.y)*d.y+dist)/(RE+y);let hz=.42+1.7*U.env.y*U.env.y;
 let T=exp(-mass(m)*(BR*vec3f(1.,.92,.70)*8000.*abs(exp(-y/8000.)-exp(-U.cam.y/8000.))+vec3f(5.5e-6)*hz*1300.*abs(exp(-y/1300.)-exp(-U.cam.y/1300.))));return T;}
// light scattered in along the way: blue sky, or grey under a closed deck
// haze over the ground. At sunrise it is lit by the whole sky, not only by the yellow strip along the horizon, which alone would turn it olive
fn airL(d:vec3f)->vec3f{let s=skyL(d);let a=U.amb.xyz;let lu=vec3f(.25,.6,.15);let g=a*dot(s,lu)/max(dot(a,lu),1e-6);return mix(mix(s,g*vec3f(1.12,.96,1.),.62*smoothstep(.26,.03,U.sunD.y)*step(U.sunC0.w,.5)),a*.95,U.cl.w);}
fn hzd(d:vec3f)->vec3f{return normalize(vec3f(d.x,max(d.y,.012-U.pe[0].w)+.01,d.z));}
// how much air there is along a slanted path, compared to straight up. m: sine of the angle above the horizon
fn mass(m:f32)->f32{return 1./(max(m,0.)+.50572*pow(max(degrees(asin(clamp(m,-1.,1.))),0.)+6.07995,-1.6364));}
fn aerial(c:vec3f,d:vec3f,dist:f32,y:f32)->vec3f{
 let T=extT(dist,U.cam.y,y);let hd=hzd(d);// haze is whiter than pure scattering says: dust and moisture mix in
 let w=1.-T;let lo=c*T+airL(hd)*mix(vec3f(dot(w,vec3f(.35,.45,.20))),w,mix(.45,1.,smoothstep(.35,.95,w.y)));let A=smoothstep(3e3,16e3,U.cam.y);if(A<=0.){return lo;}
 // from high up the sky map already holds the light scattered in along the whole way down
 return mix(lo,c*hiT(d,dist,y)+skyL(d)*exp(-max(y,0.)/7000.),A);}
`;
const R_FIRE=/*wgsl*/`
const FC=vec3f(1.,.86,.68);
fn fireAt(p:vec3f,n:vec3f,wrap:f32)->vec3f{var s=vec3f(0);
 for(var i=0;i<i32(U.sim.w);i++){let D=U.det[i];if(D.b.x<=0.){continue;}
  let v=vec3f(D.p.x,max(D.p.y,D.d.x*.45),D.p.z)-p;let d2=dot(v,v)+D.d.x*D.d.x*.3;let l=v/sqrt(d2);
  s+=select(FC,vec3f(1.,.52,.20)*1.3,D.e.x<4.5)*D.b.x/d2*sat((dot(n,l)+wrap)/(1.+wrap));}
 if(U.fire.w>0.){let v=U.fire.xyz-p;let d2=dot(v,v)+U.sim2.y*U.sim2.y;s+=select(vec3f(1.,.45,.14),vec3f(1.,.88,.74),U.sim.w<.5)*U.fire.w/d2*sat((dot(n,v/sqrt(d2))+wrap)/(1.+wrap));}
 return s;}
`;
const R_SHK=/*wgsl*/`
@group(0) @binding(12) var<storage,read> shk:array<vec2f>;
fn shkAt(i:i32,d:f32)->vec2f{let x=clamp(log(max(d,10.)/10.)/17.3*63.,0.,62.99);let k=i32(x);return mix(shk[i*64+k],shk[i*64+k+1],x-f32(k));}
`;
const R_SHAD=/*wgsl*/`
@group(0) @binding(13) var ltT:texture_3d<f32>;
@group(0) @binding(16) var smT:texture_depth_2d_array;
@group(0) @binding(17) var smS:sampler_comparison;
// shadow maps: 0 sun close by, 1 sun far, 2 the burst. 1 = lit
fn smap(k:i32,p:vec3f,bias:f32,w:f32)->vec2f{let c=U.sm[k]*vec4f(p,1.);let e=max(abs(c.x),abs(c.y));if(e>=.99||c.z>=.999||c.z<=0.){return vec2f(1.,0.);}
 let uv=vec2f(c.x*.5+.5,.5-c.y*.5);let t=w/2048.;let z=c.z-bias/12000.;var s=textureSampleCompareLevel(smT,smS,uv,k,z)*2.;
 s+=textureSampleCompareLevel(smT,smS,uv+vec2f(.95,.35)*t,k,z)+textureSampleCompareLevel(smT,smS,uv+vec2f(-.35,.95)*t,k,z)+textureSampleCompareLevel(smT,smS,uv+vec2f(-.95,-.35)*t,k,z)+textureSampleCompareLevel(smT,smS,uv+vec2f(.35,-.95)*t,k,z);
 s+=textureSampleCompareLevel(smT,smS,uv+vec2f(1.1,-1.2)*t,k,z)+textureSampleCompareLevel(smT,smS,uv+vec2f(-1.2,-1.1)*t,k,z)+textureSampleCompareLevel(smT,smS,uv+vec2f(1.2,1.1)*t,k,z)+textureSampleCompareLevel(smT,smS,uv+vec2f(-1.1,1.2)*t,k,z);
 return vec2f(s*.1,smoothstep(.99,.86,e));}
fn sunMap(p:vec3f)->f32{var a=vec2f(1.,0.);if(U.smp.x>0.){a=smap(0,p,U.smp.x,1.6);}if(a.y>=1.||U.smp.y<=0.){return mix(1.,a.x,a.y);}let f=smap(1,p,U.smp.y,1.2);return mix(mix(1.,f.x,f.y),a.x,a.y);}
fn burstMap(p:vec3f)->f32{if(U.smp.z<=0.){return 1.;}let f=smap(2,p,U.smp.z,2.6);return mix(1.,f.x,f.y);}
fn shadow(p:vec3f)->f32{return shadC(p)*clSh(p);}
fn shadC(p:vec3f)->f32{let L=U.dom.w*U.sim.z;let o=(p-U.dom.xyz)/L;let iv=1./(U.sunD.xyz+vec3f(1e-6));
 let a=(vec3f(0)-o)*iv;let b=(vec3f(1)-o)*iv;let t0=max(max(min(a.x,b.x),min(a.y,b.y)),max(min(a.z,b.z),0.));let t1=min(min(max(a.x,b.x),max(a.y,b.y)),max(a.z,b.z));
 if(t1<=t0||U.sim.w<.5){return 1.;}
 let s=.10+.90*exp(-.5*textureSampleLevel(ltT,smpL,o+U.sunD.xyz*(t0+.004),0.).x);return s;}
`;
const R_TER=/*wgsl*/`
@group(0) @binding(21) var hmT:texture_2d<f32>;
var<private> gSp:f32=0.; // how far apart the points are that ask for the height, metres. Ridges too fine for that are left out, or the mountains would crawl whenever the mesh moves with the viewer
// k: size of the first ridges in metres
fn ridg(p0:vec2f,k:f32)->f32{var p=p0;var a=.5;var s=0.;var w=1.;var l=k;for(var i=0;i<6;i++){let f=smoothstep(1.4,3.6,l/max(gSp,1.));if(f<=0.){s+=a*.42*w;break;}let n0=1.-abs(vn2(p)*2.-1.);let n=n0*n0;s+=a*mix(.42,n*w,f);w=mix(w*.6,sat(n*1.6),f);a*=.5;l*=.5;p=mat2x2f(1.6,1.2,-1.2,1.6)*p+17.3;}return s;}
fn fb(p0:vec2f,k:f32)->f32{var p=p0;var a=.5;var s=0.;var l=k;for(var i=0;i<4;i++){let f=smoothstep(1.4,3.6,l/max(gSp,1.));if(f<=0.){s+=a;break;}s+=a*mix(.5,vn2(p),f);a*=.5;l*=.5;p=mat2x2f(1.6,1.2,-1.2,1.6)*p+9.1;}return s;}
// the real relief here (see HM in 2f_ball.js): how far the land stands above the lowest ground around, how high its ridges are, and the slope of the first
fn hmAt(p:vec2f)->vec4f{let u=(p-U.hm.xy)/U.hm.z;let i=floor(u+.5);let f=u-i;let wx=vec3f(.5*(.5-f.x)*(.5-f.x),.75-f.x*f.x,.5*(.5+f.x)*(.5+f.x));let wz=vec3f(.5*(.5-f.y)*(.5-f.y),.75-f.y*f.y,.5*(.5+f.y)*(.5+f.y));
 let dx=vec3f(f.x-.5,-2.*f.x,.5+f.x);let dz=vec3f(f.y-.5,-2.*f.y,.5+f.y);var r=vec4f(0.);
 for(var q=0;q<3;q++){for(var k=0;k<3;k++){let t=textureLoad(hmT,clamp(vec2i(i)+vec2i(k-1,q-1),vec2i(0),vec2i(i32(U.hm.w)-1)),0).xy;r+=vec4f(t*wx[k]*wz[q],t.x*dx[k]*wz[q],t.x*wx[k]*dz[q]);}}
 return vec4f(r.xy,r.zw/U.hm.z);}
fn farM(p:vec2f,r:f32)->f32{let R0=select(26000.,34000.,U.env.x==1.)*U.sim2.z;if(r*1.25<=R0){return 0.;}return smoothstep(R0,R0*2.2,r*(.8+.45*vn2(p/21000.+3.)));}
fn farH(p:vec2f,q:vec4f)->f32{return q.x+q.y*ridg(p/11500.+5.,11500.)*1.25+min(110.,.6*q.y)*fb(p/2600.,2600.);}
fn vo_h(r:f32)->f32{let k=max(1.-r/U.vo.y,0.);return U.vo.x*(pow(k,1.7)-.16*exp(-r*r/(U.vo.y*U.vo.y*.0025)));}
fn terH(p:vec2f)->f32{let r=length(p);let t=U.env.x;var h=0.;
 if(t==2.){let q=p-vec2f(2600.,-1800.);let a=atan2(q.y,q.x);let rr=length(q);let R=9500.*(.8+.35*vn2(vec2f(cos(a),sin(a))*1.7+4.));
  let w=700.*(.35+1.1*vn2(vec2f(cos(a),sin(a))*9.));let e=(rr-R)/w;
  h=mix(-60.,-16.,smoothstep(1.2,-1.5,e))+ (18.5+6.*(vn2(p/160.)-.5))*exp(-e*e)*smoothstep(.36,.6,vn2(vec2f(cos(a),sin(a))*6.+20.))+10.*exp(-e*e*.4);}
 else if(t!=1.&&r>1500.){h=smoothstep(1500.,9000.,r)*22.*(fb(p/1800.,1800.)-.5);}
 // beyond the scene's own ground the real land takes over, at sea as well
 {let m=farM(p,r);if(m>0.){let y=farH(p,hmAt(p));h=select(mix(h,y,m),max(h,m*y-1.),t==2.);}}
 if(U.vo.x>0.){let c=vo_h(r);h=select(h+c,max(h,c-32.),t==2.);}
 for(var i=0;i<i32(U.sim.w);i++){let D=U.det[i];if(D.c.x<=0.){continue;}let q=length(p-D.p.xz)/D.c.x;
  let w=1.+.12*(vn2(normalize(p-D.p.xz+.01)*5.+D.c.w)-.5);let x=q/w;
  let Z=select(D.c.x,2000.*pow(D.c.x/2000.,.3),D.c.x>2000.); // the biggest holes are wide and shallow: their walls cannot hold
  h+=Z*(.0+.07*smoothstep(1.,1.12,x)*exp(-(x-1.)*3.2)-select(0.,.36*(1.-x*x*.85),x<1.08)*smoothstep(1.08,.9,x))*smoothstep(0.,max(D.c.z,.4),D.p.w);}
 return h;}
`;
const W_R={};
/* ---------- the planet ----------
   Maps: NASA Visible Earth (Blue Marble, topography, clouds, city lights), worked over by earth/bake.py. They are 5 km to the pixel; noise fills in below that */
const R_GLOBE=/*wgsl*/`
@group(0) @binding(18) var eaA:texture_2d<f32>; // colour of the ground
@group(0) @binding(19) var eaB:texture_2d<f32>; // height, water, night lights, clouds
@group(0) @binding(20) var smpE:sampler;
fn ecef(v:vec3f)->vec3f{return U.pe[0].xyz*v.x+U.pe[1].xyz*v.y+U.pe[2].xyz*v.z;}
fn euv(q:vec3f)->vec2f{return vec2f(atan2(q.y,q.x)/(2.*PI)+.5,.5-asin(clamp(q.z,-1.,1.))/PI);}
fn nzw(p:vec3f)->vec4f{return textureSampleLevel(nz,smpR,p,0.);}
fn lg(s:f32,px:f32)->f32{return smoothstep(.6,.15,px/s);}
// noise that repeats every w metres. Its smallest lumps are about an eighth of that, so it fades out before they get finer than a pixel
fn nzf(p:vec3f,w:f32,px:f32)->vec4f{let k=lg(w*.14,px);if(k<=0.){return vec4f(.5);}return mix(vec4f(.5),nzw(p/w),k);}
// sunlight that reaches height h when the sun stands at sine m
fn sunTr(m:f32,h:f32)->vec3f{let a=mass(m);let M=4.6e-6*(1.+3.*U.env.y*U.env.y);return exp(-a*(vec3f(5.8e-6,13.5e-6,33.1e-6)*8000.*exp(-h/8000.)+M*1300.*exp(-h/1300.)+vec3f(.0098,.028,.0013)))*smoothstep(-.035,.012,m);}
fn skyE(m:f32)->vec3f{let f=smoothstep(-.14,.5,m);return vec3f(.030+.02*f,.050+.015*f,.092)*(.04+.96*f)*7.5*smoothstep(-.16,-.02,m);}
// the weather: how much cloud (x) and how high its top stands, in metres (y). The satellite map says where, noise breaks it up into heaps finer than the map can show
fn cld(q:vec3f,lod:f32,px:f32)->vec2f{let x=q*RE;let a=nzf(x,1.9e5,px);let b=nzf(x.zxy,5.1e4,px);let e=nzf(x.yzx,1.35e4,px);var f=.5;if(px<500.){f=nzf(x,3.6e3,px).x;}
 let uv=euv(q)+vec2f(U.pe[1].w,0.)+(vec2f(a.z,b.z)-.5)*.0013*lg(2.5e4,px);var c=textureSampleLevel(eaB,smpE,uv,max(lod-1.,0.)).w;c=sat((c-.045)*1.12);
 let n=sat((a.x*.34+b.x*.34+e.x*.22+f*.10-.33)/.28);let k=lg(1.6e4,px);let u=c*1.32-(1.-n)*.86;let g=smoothstep(0.,1.,u/.46);
 // fair weather: small heaps in streets and patches, over sea and land alike, too small for the map
 var w=0.;if(px<2.2e3){let z=nzf(x.zyx,2.6e5,px).z;w=smoothstep(.60,.74,e.x*.50+f*.22+b.x*.16+(z-.5)*.55+.06)*lg(2.6e3,px)*(1.-smoothstep(.15,.5,c));}
 return vec2f(max(mix(c,g*mix(.45+.9*c,1.,smoothstep(.25,.6,c)),k*.9),w*.92),max(350.+mix(c*.75,sat(u*1.05),k)*(1400.+8600.*c),w*1900.));}
fn cH(k:vec2f)->f32{return k.y*smoothstep(.03,.30,k.x);}
var<private> gTop:f32=0.; // height of what the look ended on
var<private> gDet:f32=1.; // fine detail lent by the ground around ground zero
var<private> gH:f32=0.; // height of the ground looked at: no sea on a hillside
var<private> gN:vec4f=vec4f(0.); // which way the drawn hills face there (level with the ground), and how much to believe it
// p: flat place, P: the same in straight space, d, dE: look, level and straight
fn globe(p:vec3f,P:vec3f,d:vec3f,dE:vec3f,dist:f32)->vec3f{
 let up=normalize(vec3f(P.x,P.y+RE,P.z));let q=ecef(up);let x=q*RE;let V=ecef(dE);let S=ecef(U.sunT.xyz);
 let mv=max(-dot(up,dE),.03);let px=dist*U.cr.w*2./U.res.x/sqrt(mv);let lod=log2(max(px,1.)*f32(textureDimensions(eaA).x)/4.0075e7);let l0=max(lod,0.);let r=length(p.xz);
 let n1=nzf(x,1.5e5,px);let n2=nzf(x.zxy,4.7e4,px);let n3=nzf(x.yzx,1.3e4,px);let n4=nzf(x,3.1e3,px);
 let near=sat(-lod*.8);let uv=euv(q)+((vec2f(n1.z,n2.z)-.5)*.00022+(vec2f(n2.y,n3.z)-.5)*.00014)*near;
 let B=textureSampleLevel(eaB,smpE,uv,l0);let map=textureSampleLevel(eaA,smpE,uv,l0).xyz;
 let sh=mix(.42,.10,near);let wat=smoothstep(.5-sh,.5+sh,B.y+((n2.x-.5)*.35+(n3.x-.5)*.25)*near)*smoothstep(60.,12.,gH);
 // relief: the real mountains, with finer ridges wherever it is already steep
 let E0=vec3f(-q.y,q.x,0.);let E=E0/max(length(E0),1e-4);let Nn=cross(q,E);let e=exp2(l0)/f32(textureDimensions(eaB).x);let cl=max(length(E0),.08);
 let hx=textureSampleLevel(eaB,smpE,uv+vec2f(e/cl,0.),l0).x-textureSampleLevel(eaB,smpE,uv-vec2f(e/cl,0.),l0).x;let hy=textureSampleLevel(eaB,smpE,uv-vec2f(0.,e*2.),l0).x-textureSampleLevel(eaB,smpE,uv+vec2f(0.,e*2.),l0).x;
 let g=vec2f(hx,hy)*B.x*6400.*2./(2.*(4.0075e7/f32(textureDimensions(eaB).x))*exp2(l0))*U.pe[2].w*1.6;let rough=smoothstep(.02,.35,length(g))*.8+B.x*.25;
 var N=normalize(q-(E*g.x+Nn*g.y)*(1.-wat)+((n2.xyz-.5)+(n3.xyz-.5)*1.1+(n4.xyz-.5)*.8)*rough*(1.-wat)*.9);
 if(gN.w>0.){let a=length(p.xz)/RE;let u=p.xz/max(length(p.xz),1e-3);let k=dot(gN.xz,u);let c=1.-2.*sinS(.5*a)*sinS(.5*a);let s=sinS(a);N=normalize(mix(N,normalize(ecef(vec3f(gN.x+u.x*(s*gN.y+(c-1.)*k),gN.y*c-s*k,gN.z+u.y*(s*gN.y+(c-1.)*k)))),gN.w*(1.-wat)));}
 // the satellite picture was brightened for the eye: bring it back to what the ground really reflects
 let lu=dot(map,vec3f(.3,.55,.15));var alb=mix(vec3f(lu),map,.80);alb=alb*(.92/(1.+.85*lu))+vec3f(.006,.005,.003);
 alb*=mix(1.,(.84+.32*n1.x)*(.86+.28*n2.x)*(.80+.40*n3.x)*(.8+.4*n4.x),1.-wat);alb*=mix(gDet,1.,wat);
 // deep water sends back almost nothing but a little blue. Shelves and river mouths show their colour
 alb=mix(alb,map*.55+vec3f(.0012,.0060,.0130),wat);
 // towns are crumbs of light, not a glow: up close the map's smooth patches break up into them
 let cm=lg(2.2e3,px);var li=pow(B.z,3.3)*1.5;if(cm>0.){let a=nzw(x/2.3e4).x*.55+nzw(x.zxy/6.7e3).x*.45;li*=mix(1.,(.10+4.2*smoothstep(.50,.74,a+.14*B.z))*(.55+.9*n4.x),cm);}
 let m0=dot(q,S);
 // clouds stand up from the ground: walk down the look until it meets one
 let vis=smoothstep(1.2e4,5e4,U.cam.y)*mix(smoothstep(1.3e5,2.8e5,r+(n1.x-.5)*2e5),max(smoothstep(3e4,1.3e5,r+(n1.x-.5)*8e4),step(.5,U.cl2.x)),smoothstep(9e4,2.6e5,U.cam.y));
 var ck=vec2f(0.);var qc=q;var hc=0.;
 if(vis>0.){let mw=max(mv,.10);let O=P+vec3f(0.,RE,0.);
  if(px<3.5e3){var hp=11500.;for(var i=1;i<=8;i++){let h=11500.*(1.-f32(i)/8.);let qh=ecef(normalize(O-dE*(h/mw)));let k=cld(qh,lod,px);let f=h-cH(k);if(f<=0.||i==8){if(f<=0.){var lo=h;var hi=hp;for(var j=0;j<4;j++){hc=.5*(lo+hi);qc=ecef(normalize(O-dE*(hc/mw)));ck=cld(qc,lod,px);if(hc<cH(ck)){lo=hc;}else{hi=hc;}}}else{hc=h;qc=qh;ck=k;}break;}hp=h;}}
  else{ck=cld(q,lod,px);hc=ck.y;}}
 var c0=ck.x*vis;gTop=hc*c0;
 // each burst leaves its mark: burned ground, dark cities, the crater and what was thrown out of it
 var em=vec3f(0);var ring=0.;var flash=vec3f(0);
 for(var i=0;i<i32(U.sim.w);i++){let D=U.det[i];if(D.p.w<0.){continue;}let rr=distance(p.xz,D.p.xz);let sk=shkAt(i,length(vec2f(rr,D.p.y)));let b=D.p.w-sk.x;
  if(b>0.){li*=1.-smoothstep(.04,.16,sk.y);c0*=1.-smoothstep(.04,.30,sk.y)*(1.-exp(-b/25.))*exp(-b/5400.);let w=max(18.,px*1.3/340.);ring+=exp(-(b-w)*(b-w)/(w*w))*sat(sk.y*16.);}
  if(D.b.y<1.5&&b>0.){let br=smoothstep(D.d.z*1.12,D.d.z*.5,rr*(.85+.3*n2.z));alb=mix(alb,alb*.20+vec3f(.010),br*(1.-wat));em+=vec3f(1.,.30,.07)*br*(1.-wat)*smoothstep(.58,.8,n2.x*.6+n3.x*.5)*.5*exp(-D.p.w/5e3)*smoothstep(5.,60.,b);}
  if(D.c.x>0.){let k=rr/D.c.x*(.9+.2*n2.z);let on=smoothstep(0.,max(D.c.z,.5),D.p.w);let ej=smoothstep(3.4,.9,k*(.75+.5*n1.z))*on;alb=mix(alb,vec3f(.17,.145,.12)*(.7+.6*n2.x),ej);
   let hot=smoothstep(1.06,.80,k)*on*smoothstep(2e3,3e4,D.c.x);let T=2.1*exp(-D.p.w/(900.+D.c.x*.12))*(.72+.5*n3.x+.2*(n2.x-.5));em+=bb(T)*min(emis(T),60.)*hot;alb=mix(alb,vec3f(.03),hot);}
  if(D.b.x>0.){let v=bend(vec3f(D.p.x,max(D.p.y,0.)+D.d.x*.55,D.p.z))-P;let l2=dot(v,v)+D.d.x*D.d.x*.2;flash+=select(vec3f(1.,.86,.68),vec3f(1.,.52,.20),D.e.x<4.5)*D.b.x/l2*sat(dot(up,v/sqrt(l2)));}}
 if(U.fire.w>0.){let v=bend(U.fire.xyz)-P;let l2=dot(v,v)+U.sim2.y*U.sim2.y;flash+=vec3f(1.,.45,.14)*U.fire.w/l2*sat(dot(up,v/sqrt(l2)));}
 // light
 let sT=sunTr(m0,0.)*U.sunT.w;let sk=skyE(m0);let ns=sat(dot(N,S))*smoothstep(-.05,.05,m0);
 let sc=S-q*m0;let so=sc/max(length(sc),1e-3);let cot=sqrt(max(1.-m0*m0,0.))/max(m0,.05);var shd=0.;
 if(vis>0.&&m0>-.05&&px<6e4){for(var i=0;i<2;i++){let h=select(1800.,6000.,i==1);let k=cld(normalize(q+so*min(h*cot,9e4)/RE),lod+.4,px);shd=max(shd,k.x*smoothstep(h*.45,h*.95,k.y)*vis);}}
 let mo=U.sunC0.w*U.sunD.w*.8*sat(dot(up,U.sunD.xyz));let night=smoothstep(.02,-.12,m0);
 let Es=sT*(1.-.80*shd)+vec3f(.75,.9,1.15)*mo;
 var c=alb/PI*(Es*ns+sk*PI*(1.-.35*shd)+vec3f(.75,.9,1.15)*mo*.4+flash);
 if(wat>0.){ // the sea: dark water, the sky in it, and the sun broken up on the waves (Cox and Munk). Wind makes patches of it rougher
  let nw=normalize(q+((n2.xyz-.5)*.03+(n3.xyz-.5)*.05+(n4.xyz-.5)*.05)*.6);let hv=normalize(S-V);let F=.02+.98*pow(1.-sat(-dot(nw,V)),5.)*.5;let al=.009+.022*smoothstep(.3,.7,n1.z*.6+n2.z*.4);let nh=sat(dot(nw,hv));let gl=al/(PI*pow(nh*nh*(al-1.)+1.,2.))*.25/max(mv,.10);
  let Fs=.02+.98*pow(1.-sat(dot(hv,S)),5.);var w=alb/PI*(Es*sat(m0)+sk*PI+flash)+F*sk*.9+Es*Fs*gl*sat(m0*6.);w+=flash*.02;c=mix(c,w,wat);}
 c+=em;c+=mix(vec3f(1.,.56,.22),vec3f(1.,.80,.55),sat(li*.8))*li*night*(1.-.75*c0)*.30;
 // weather on top: lit by the sun on its slopes, shaded by taller cloud beside it, with blue light from the sky in the folds
 let rg=sat(ring)*vis*(.35+.65*smoothstep(.30,.7,n1.z+.2));let cc=max(c0,rg*.85);
 if(cc>.002){let mc=dot(qc,S);let cT=sunTr(mc,hc)*U.sunT.w;var lit=sat(mc*.95+.05);var ao=1.;
  if(px<2.5e4&&ck.x>.02){let de=max(px*1.4,900.);let h0=cH(ck);let gx=(cH(cld(normalize(qc+E*de/RE),lod,px))-h0)/de;let gy=(cH(cld(normalize(qc+Nn*de/RE),lod,px))-h0)/de;let nc=normalize(qc-(E*gx+Nn*gy)*1.25);
   let tn=1./max(cot,.05);var s=1.;for(var i=0;i<3;i++){let l=array<f32,3>(1.6e3,4.6e3,1.3e4)[i];let k=cH(cld(normalize(qc+so*max(l,px*(1.5+f32(i)))/RE),lod,px));s*=1.-.62*smoothstep(0.,2600.,k-h0-l*tn);}
   lit=mix(lit,(sat(dot(nc,S))*.86+.14*sat(mc*2.))*s,lg(5e4,px));ao=mix(1.,.55+.45*smoothstep(500.,6500.,h0),lg(5e4,px)*.6);}
  lit*=smoothstep(-.07,.03,mc);
  let cl=vec3f(.86,.865,.87)/PI*(cT*(lit*.90+.10*sat(mc))+sk*PI*.85*ao+vec3f(.75,.9,1.15)*mo+flash)+vec3f(1.,.64,.30)*li*night*.04;c=mix(c,cl,cc*.97);}
 return c;}
`;
// what went round the whole planet after the very biggest impacts: a veil of dust and falling debris that glows where it comes back in
const R_VEIL=/*wgsl*/`
// w: how much of the view it covers. It lies above nearly all the air, so the blue haze is behind it
fn veilG(c:vec3f,p:vec3f,P:vec3f)->vec4f{var o=c;var cov=0.;if(U.gx.y>0.){let q=ecef(normalize(vec3f(P.x,P.y+RE,P.z)));let x=q*RE;let w=normalize(p.xz+.1);let n=nzw(vec3f(w*2.3,length(p.xz)/5e6)).z*.5+nzw(x/2.6e6).x*.3+nzw(x.zxy/7e5).x*.2;
  let k=length(p.xz)/U.gx.x+(n-.5)*.5;let v=smoothstep(1.,.62,k)*U.gx.y*(.45+1.1*smoothstep(.3,.6,n));let m0=dot(q,ecef(U.sunT.xyz));cov=sat(v);
  let hot=U.gx.z*exp(-(k-.88)*(k-.88)*34.)*(.25+.75*smoothstep(.30,.70,n));o=mix(c,vec3f(.13,.105,.08)/PI*(sunTr(m0,9e3)*U.sunT.w*sat(m0)+skyE(m0)*PI),sat(v))+vec3f(1.,.17,.028)*hot*(.5+1.5*smoothstep(.45,.75,nzw(x.yzx/1.1e6).x));}
 if(U.gx.w>0.){let x=normalize(vec3f(P.x,P.y+RE,P.z))*RE;let n=nzw(x/1.9e6).x*.5+nzw(x.zxy/5.3e5).x*.3+nzw(x.yzx/1.7e5).z*.2;let k=U.gx.w*1.5-length(p.xz)/2e7*.9;let T=2.5*smoothstep(0.,.55,k)*(.55+.9*smoothstep(.35,.62,n));let cr=smoothstep(.0,.5,k);o=mix(o,vec3f(.012),cr)+bb(T)*min(emis(T),40.)*cr;cov=max(cov,cr);}
 return vec4f(o,cov);}
`;
const R_SCAT=/*wgsl*/`
const Ra=RE+1e5;
fn ray(p:vec3f,d:vec3f,r:f32)->vec2f{let b=dot(p,d);let c=dot(p,p)-r*r;let q=b*b-c;if(q<0.){return vec2f(-1);}let s=sqrt(q);return vec2f(-b-s,-b+s);}
fn dens(h:f32)->vec3f{return vec3f(exp(-h/8000.),exp(-h/1300.),max(0.,1.-abs(h-25e3)/15e3));}
const bR=vec3f(5.8e-6,13.5e-6,33.1e-6);const bO=vec3f(.65e-6,1.88e-6,.085e-6);
// light scattered toward the eye by the air along a look, up to the ground, out into space or as far as the thing that is in the way, and what gets through. Good from any height, the far side of the planet included
struct SC{L:vec3f,T:vec3f};
fn scat(p0:vec3f,d:vec3f,sun:vec3f,bM:f32,n:i32,far:f32)->SC{
 let q0=ray(p0,d,Ra);if(q0.y<=0.){return SC(vec3f(0),vec3f(1.));}let t0=max(q0.x,0.);var tm=q0.y;let g=ray(p0,d,RE);if(g.x>0.){tm=min(tm,g.x);}tm=max(min(tm,far),t0);
 let mu=dot(d,sun);let pR=3./(16.*PI)*(1.+mu*mu);let gg=.76;let pM=3./(8.*PI)*((1.-gg*gg)*(1.+mu*mu))/((2.+gg*gg)*pow(1.+gg*gg-2.*gg*mu,1.5));
 let pw=select(mix(2.,1.,smoothstep(3e3,5e4,U.cam.y)),1.,far<1e9);var od=vec3f(0);var L=vec3f(0);var pt=t0;
 for(var i=0;i<n;i++){let x=f32(i+1)/f32(n);let t=t0+(tm-t0)*pow(x,pw);let ds=t-pt;let tt=.5*(t+pt);pt=t;
  let p=p0+d*tt;let l0=length(p);let h=l0-RE;let q=dens(max(h,0.))*ds;od+=q;
  var s=vec3f(0);var tr=1.;let l=ray(p,sun,Ra).y;let gr=ray(p,sun,RE-6000.);if(gr.x>0.){tr=0.;}
  for(var k=0;k<7;k++){let y=length(p+sun*l*(f32(k)+.5)/7.)-RE;s+=dens(max(y,0.))*l/7.;}
  let T=exp(-(bR*(od.x+s.x)+bM*1.1*(od.y+s.y)+bO*(od.z+s.z)))*tr;
  let Tv=exp(-(bR*od.x+bM*1.1*od.y+bO*od.z));
  let ms=exp(-bR*s.x*.35)*smoothstep(-.12,.12,dot(p,sun)/l0)*mix(vec3f(.07),vec3f(.010,.017,.030),smoothstep(4e3,5e4,U.cam.y));
  L+=T*(bR*q.x*pR+bM*q.y*pM)+Tv*(bR*q.x+bM*q.y)*ms;}
 return SC(L,exp(-(bR*od.x+bM*1.1*od.y+bO*od.z)));}
`;
W_R.skylut=R_SCAT+/*wgsl*/`
@group(0) @binding(1) var o:texture_storage_2d<rgba16float,write>;
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){
 let sz=vec2f(textureDimensions(o));if(any(vec2f(id.xy)>=sz)){return;}
 let uv=(vec2f(id.xy)+.5)/sz;let a=uv.x*PI;let v=uv.y*2.-1.;let dip=asin(U.pe[0].w);let e=select(-v*v*(PI*.5-dip),v*v*(PI*.5+dip),v>=0.);let el=e-dip; // e counts from the real horizon
 let d=vec3f(cos(el)*cos(a),sin(el),cos(el)*sin(a));let p0=vec3f(0,RE+max(U.cam.y,2.),0);let n=select(26,44,U.cam.y>1.2e4);
 let bM=4.2e-6*(1.+3.*U.env.y*U.env.y);let hi=U.cam.y;let sx=length(U.sl.xz);let low=exp(-hi/9e3);
 var c=vec3f(0);if(U.sl.w>0.){c=scat(p0,d,vec3f(sx,U.sl.y,0.),bM,n,1e12).L*U.sunT.w*U.sl.w*vec3f(1.02,.99,1.);}
 if(U.sunC0.w>.5){c+=scat(p0,d,vec3f(-sqrt(max(1.-U.sunD.y*U.sunD.y,0.)),U.sunD.y,0.),bM,n,1e12).L*U.sunD.w*vec3f(1.02,.99,1.)*exp(-hi/2e5);c+=vec3f(.0011,.0016,.0030)*(1.+1.5*exp(-abs(e)*5.))*low;}
 // the last few degrees above the horizon are pale: light that has bounced through a lot of air
 let hl=dot(c,vec3f(.3,.5,.2));c=mix(c,hl*vec3f(1.04,1.,.97),.42*exp(-abs(e)*7.)*smoothstep(-.05,.2,U.sl.y)*low);
 textureStore(o,id.xy,vec4f(c,1));}`;
W_R.fs=/*wgsl*/`@vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32((i&1)*4)-1.,f32((i&2)*2)-1.,0.,1.);}`;
W_R.sky=W_R.fs+R_SKY+R_SHK+/*wgsl*/`
@group(0) @binding(3) var nz:texture_3d<f32>;
@group(0) @binding(4) var smpR:sampler;
@fragment fn fs(@builtin(position) q:vec4f)->@location(0) vec4f{
 let n=vec2f(q.x/U.res.x*2.-1.,1.-q.y/U.res.y*2.);let d=normalize(U.cf.xyz+U.cr.xyz*n.x+U.cu.xyz*n.y);
 let dE=g2e(d);let eh=asin(clamp(d.y,-1.,1.))+asin(U.pe[0].w);
 var c=skyL(d);let mu=dot(dE,U.sunD.xyz);let hi=smoothstep(-.003,.004,eh);let spc=smoothstep(3e4,1.2e5,U.cam.y);
 // above the air the sky is black and full of stars, day or night
 if(spc>0.){let sd=floor(dE*420.);let r=h13(sd+7.);let f=fract(dE*420.)-.5;let g=h13(sd+19.);c+=spc*hi*step(.9965,r)*exp(-dot(f,f)*30.)*mix(vec3f(1.,.82,.62),vec3f(.72,.85,1.),g)*(.03+.5*pow(fract(r*9e3),6.));
  // the upper air glows by itself, a thin line above the night side
  let O=U.ce.xyz+vec3f(0.,RE,0.);let tp=-dot(O,dE);if(tp>0.){let ht=length(O+dE*tp)-RE;let g1=(ht-9.4e4)/4.5e3;let g2=(ht-2.3e5)/7e4;c+=spc*(vec3f(.40,1.,.30)*.011*exp(-g1*g1)+vec3f(.35,1.,.30)*.0022*smoothstep(2e4,9.4e4,ht)*step(ht,9.4e4)+vec3f(1.,.18,.12)*.0007*exp(-g2*g2));}
  let mt=dot(dE,U.sunT.xyz);c+=spc*smoothstep(-.001,.004,eh)*(smoothstep(.99998,.99999,mt)*vec3f(9e3)+vec3f(1.,.93,.82)*(.9*pow(max(mt,0.),9e3)+.05*pow(max(mt,0.),500.)));}
 if(U.sunC0.w>.5){
  let sd=floor(d*420.);let r=h13(sd+7.);let f=fract(d*420.)-.5;c+=hi*step(.9975,r)*exp(-dot(f,f)*26.)*vec3f(.8,.9,1.)*.05*(.2+fract(r*9e3));
  let md=acos(clamp(mu,-1.,1.));c+=hi*smoothstep(.0052,.0047,md)*vec3f(.55,.53,.48)*(.6+.6*vn3(d*260.));c+=hi*.004*exp(-md*18.);
 }else{c+=hi*(1.-spc)*smoothstep(.99998,.99999,mu)*U.sunC0.xyz*900.;}
 if(U.cl.w>0.&&U.cam.y<U.cl.y){c=mix(c,U.amb.xyz*.95,U.cl.w*smoothstep(.16,.05,eh));} // under a closed deck the horizon is as grey as the rest
 // high thin cloud, swept clear by the shock
 let H=9500.;if(U.sunC1.w>0.&&eh>0.&&U.cam.y<H){let t=sph(H,d).y;let p=unb(U.ce.xyz+dE*t);
  let g=vec2f(p.x*.91+p.z*.41,p.z*.91-p.x*.41);let wz=vec2f(textureSampleLevel(nz,smpR,vec3f(g.x/71000.,.3,g.y/43000.),0.).z,textureSampleLevel(nz,smpR,vec3f(g.y/39000.,.6,g.x/83000.),0.).z)-.5;
  let m=smoothstep(.40,.66,textureSampleLevel(nz,smpR,vec3f(g.x/118000.+.3,.15,g.y/97000.),0.).z);
  var k=textureSampleLevel(nz,smpR,vec3f(g.x/57000.+wz.x*1.3,.7,g.y/15500.+wz.y*1.6),0.).z*.60+textureSampleLevel(nz,smpR,vec3f(g.x/17300.+wz.x*3.1,.1,g.y/4100.+wz.y*3.7),0.).z*.28+textureSampleLevel(nz,smpR,vec3f(g.x/6100.+wz.y*6.,.4,g.y/1300.+wz.x*7.),0.).z*.12;
  k=smoothstep(.50-.14*U.sunC1.w,.86,k)*m*exp(-t/90000.)*smoothstep(H,H*.7,U.cam.y);
  for(var i=0;i<i32(U.sim.w);i++){let D=U.det[i];let s=shkAt(i,distance(p,D.p.xyz));let b=D.p.w-s.x;if(b>0.){k*=1.-sat(b*.5)*sat(s.y*9.);k*=1.+1.6*sat(s.y*14.)*exp(-b*b*.9);k+=.35*sat(s.y*10.)*exp(-(b-3.5)*(b-3.5)*.25)*U.env.y;}
   let rr=length(p.xz-D.p.xz);let wf=(D.p.w-40.)*55.;if(wf>0.){k*=1.+.65*sin((rr-wf)/(700.+.6*D.a.y))*exp(-abs(rr-wf)/(5000.+4.*D.a.y))*sat(D.a.y/900.);}}
  let lit=U.sunC1.xyz*(.05+.16*pow(sat(mu),6.)+.6*pow(sat(mu),90.))+U.amb.xyz*.5;c=mix(c,lit,k*.75);}
 return vec4f(min(c,vec3f(3e4)),1);}`;
W_R.ter=R_SKY+R_FIRE+R_SHK+R_SHAD+R_TER+R_GLOBE+R_VEIL+/*wgsl*/`
@group(0) @binding(3) var nz:texture_3d<f32>;
@group(0) @binding(4) var smpR:sampler;
struct V{@builtin(position) q:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) l:vec2f,@location(3) e:vec3f}; // l: from the middle of the mesh, e: from the eye in straight space
@vertex fn vs(@builtin(vertex_index) vi:u32)->V{
 let S=512u;let ri=vi/S;let a=f32(vi%S)/f32(S)*2.*PI;
 var r=0.;if(ri>0u){let k=f32(ri-1u);r=4.*pow(1.0365,min(k,292.))*pow(1.0519,max(k-292.,0.));} // fine rings out to 140 km, wider ones to 750. The globe itself takes over from there
 // someone standing far out gets the fine part of the mesh under their own feet
 let l=vec2f(cos(a),sin(a))*r;let p=l+U.mc.xy;gSp=r*.02;let h=terH(p);let e=max(r*.012,3.);
 let edge=smoothstep(7.4e5,5.2e5,r);let y=select(h,max(h,0.),U.env.x==2.)*edge;
 var O:V;O.n=normalize(vec3f(h-terH(p+vec2f(e,0)),e,h-terH(p+vec2f(0,e))));
 let P=vec3f(p.x,y,p.y);O.p=P;O.l=l;O.e=rel(P);O.q=U.vp*vec4f(O.e,1.);return O;}
// where the finest patterns lie. Far from ground zero a place in metres is too coarse a number for them, and they would tremble. So the middle of the mesh, which is a whole number,
// is turned into its share of a repeat with whole numbers, and only the short way from there is worked out in fractions. a, b: 4096ths of a repeat per metre along x and z
var<private> pL:vec2f;
fn tc(a:vec2i,b:vec2i)->vec2f{let H=vec2i(U.mc.xy);return vec2f(vec2i(H.x*a.x+H.y*a.y,H.x*b.x+H.y*b.y)&vec2i(4095))/4096.+vec2f(dot(pL,vec2f(a)),dot(pL,vec2f(b)))/4096.;}
fn nt(p:vec2f,z:f32)->vec4f{return textureSampleLevel(nz,smpR,vec3f(p,z),0.);}
fn lod(s:f32,px:f32)->f32{return smoothstep(.5,.12,px/s);}
// detail too fine to see is never sampled
fn ntl(a:vec2f,za:f32,b:vec2f,zb:f32,l:f32)->vec4f{if(l<=0.){return vec4f(.5);}return mix(vec4f(.5),mix(nt(a,za),nt(b,zb),.5),l);}
fn nt1(a:vec2f,z:f32,l:f32)->vec4f{if(l<=0.){return vec4f(.5);}return mix(vec4f(.5),nt(a,z),l);}
fn relief(a:vec2f,e:vec2f,z:f32,l:f32)->f32{if(l<=0.){return 0.;}return (nt(a+e,z).z-nt(a,z).z)*l;}
override CEL:bool=false; // with a hole for a cellar
// the ground of the real land far from ground zero, seen from close by. mp: what the satellite picture has here. It sets the colour; what grows and lies there is told from it
fn landA(mp:vec3f,a0:vec4f,a1:vec4f,a2:vec4f,a3:vec4f,a4:vec4f,a5:vec4f,cp:f32,slope:f32,px:f32,y:f32)->vec3f{let lu=dot(mp,vec3f(.3,.55,.15));let gr0=smoothstep(.0,.3,(mp.y-mp.x)/(lu+.02));let base=mix(vec3f(lu),mp,mix(.80,.55,gr0))*(.92/(1.+.85*lu))*mix(1.,.72,gr0)+vec3f(.006,.005,.003); // close to, grass and leaves are duller than the picture taken from space
 let gr=smoothstep(-.02,.20,(mp.y-mp.x)/(lu+.02));let wood=gr*smoothstep(.13,.05,lu);let snow=smoothstep(.42,.62,min(mp.x,mp.z));let open=(1.-wood)*(1.-snow);
 var c=base*(.80+.28*a1.x+.22*(a2.z-.5)+.12);
 // open land: bare and grown-over patches, low scrub, dry washes
 let pt=smoothstep(.40,.62,a2.x*.45+a1.z*.45+.12*(a3.x-.5)+.05);c=mix(c,base*mix(vec3f(.60,.62,.46),vec3f(.62,.80,.50),gr),pt*.62*open);
 c=mix(c,base*vec3f(1.22,1.14,1.02),smoothstep(.07,0.,abs(a1.z-.5+.25*(a2.z-.5)))*.45*open);
 c=mix(c,base*mix(vec3f(.36,.40,.24),vec3f(.40,.56,.28),gr),smoothstep(.57,.67,a3.x*.6+a2.y*.5)*lod(9.,px)*.75*open);
 // woods: crowns with dark between them
 c*=mix(1.,(.42+1.2*smoothstep(.30,.66,mix(.5,cp,lod(26.,px)))),wood*smoothstep(.15,1.,px));
 c*=mix(1.,.66+.68*a3.z,lod(7.,px)*(1.-.6*snow))*(.80+.22*a4.z+.2*a5.z-.01);
 // steep ground is bare rock
 let rk=smoothstep(.05,.20,slope+.12*(a2.x-.5)+.05*(a1.x-.5))*(1.-.65*snow);c=mix(c,mix(vec3f(.21,.19,.17),base,.30)*(.55+.9*a2.y)*(.7+.6*a3.x),rk);
 // and high up, where the air never warms much above freezing, lies snow that does not melt
 let sn=smoothstep(268.5,263.5,airT(y)+7.*(a1.x-.5)+3.*(a2.x-.5))*smoothstep(.30,.14,slope);return mix(c,vec3f(.74,.78,.83)*(.9+.2*a3.z),sn);}
@fragment fn fs(i:V)->@location(0) vec4f{
 if(CEL){if(roomAt(i.p.xz,vec2f(0.))){discard;}}
 pL=i.l;let v=i.e;let PE=v+U.ce.xyz;let dist=length(v);let dE=v/dist;let d=e2g(dE);let p=i.p.xz;let ty=U.env.x;
 let px=dist*U.cr.w*2./U.res.x/pow(max(abs(d.y),.02),.72);var n=normalize(i.n);
 let a0=ntl(p/9000.,.13,vec2f(p.x*.6+p.y*.8,-p.x*.8+p.y*.6)/23700.,.43,lod(2400.,px));let a1=ntl(p/1400.,.37,vec2f(p.x*.83-p.y*.56,p.x*.56+p.y*.83)/2310.,.61,lod(400.,px));let a2=ntl(tc(vec2i(24,0),vec2i(0,24)),.71,tc(vec2i(4,14),vec2i(-14,4)),.17,lod(40.,px));let c3=tc(vec2i(216,0),vec2i(0,216));let a3=ntl(c3,.29,tc(vec2i(64,59),vec2i(-59,64)),.53,lod(7.,px));let c4=tc(vec2i(886,-664),vec2i(664,886));let c5=tc(vec2i(4935,0),vec2i(0,4935));
 let r00=length(p);gSp=px*1.3;
 // the finer ridges of far mountains are too small for the mesh: light them pixel by pixel. Phones (few steps through the cloud) go without
 if(ty!=1.||r00>3e4){let fm=farM(p,r00);if(fm>.01&&U.m0.z>150.&&px<900.){let q=hmAt(p);let e=max(px*1.6,6.);let h0=farH(p,q);let hx=farH(p+vec2f(e,0.),q+vec4f(q.z*e,0.,0.,0.));let hz=farH(p+vec2f(0.,e),q+vec4f(q.w*e,0.,0.,0.));n=normalize(mix(n,normalize(vec3f(h0-hx,e,h0-hz)),fm));}}
 var bu=0.;var alb=vec3f(.3);var plan=0.;var rough=1.;var em=vec3f(0);let slope=1.-n.y;
 if(ty==0.){alb=mix(vec3f(.52,.40,.28),vec3f(.40,.29,.20),sat(a0.z*1.6-.3));alb*=.78+.3*a1.x+.22*(a2.z-.5)+.25*(a3.z-.5);
  let veg=smoothstep(.30,.62,a0.x*.5+a1.z*.5+.10*(a2.x-.5))*(.25+.75*smoothstep(500.,2600.,length(p)+700.*(a1.x-.5)));let wash=smoothstep(.06,.0,abs(a1.z-.5+.25*(a2.z-.5)));
  alb=mix(alb,vec3f(.175,.145,.095)*(.75+.5*a2.x),veg*.62);alb=mix(alb,vec3f(.50,.41,.31),wash*.35*veg);
  let sc=smoothstep(.56,.66,a3.x*.6+a2.y*.5)*lod(9.,px);alb=mix(alb,vec3f(.12,.115,.06),sc*.85*(.3+.7*veg));alb=mix(alb,vec3f(.33,.25,.2),sat(slope*3.));}
 else if(ty==1.){
  let r=length(p);let g=vec3f(.19,.175,.14);alb=mix(g,vec3f(.115,.135,.075),smoothstep(.45,.65,a1.x+a2.z*.2));
  var b=(fract(p/110.+.5)-.5)*110.;let ob=abs(riverD(p))<97.&&onBr(p);if(ob){b.x=50.+fract(p.x/7.)*7.;}let e=min(abs(b.x),abs(b.y));var rd=1.-smoothstep(9.,10.+px,e);let f=lod(60.,px);
  bu=select(builtAt(p),1.,r<4600.);if(r>9200.){bu=0.;}let urb=bu;let ce=floor(p/110.);let sbc=subC(ce);let lq=p-(ce+.5)*110.;let lan=select(1e5,laneD(p),r>5200.&&bu<.5);let rv=riverD(p);let bl=boulD(p);let pk=parkAt(p)*step(11.,e)*step(95.,abs(rv));
  // inside a park the block streets disappear
  let pin=parkAt(p+sign(b)*-14.)*parkAt(p);if(pin>.5){rd=0.;}plan=max(max(parkAt(p)*pin,select(step(abs(rv),95.),0.,ob)),step(bl,17.));
  let sub=max(sbc,smoothstep(1300.,3000.,r)*(1.-.75*step(.62,h12(floor(p/110.)+7.))));
  // farmland around the city: fields of different crops, tracks and hedges between them
  if(urb<1.){let wq=p+vec2f(a0.x-.5,a0.z-.5)*900.;let rg=floor(p/6400.+.3);let an=h12(rg+3.)*1.2;let fp=vec2f(wq.x*cos(an)+wq.y*sin(an),wq.y*cos(an)-wq.x*sin(an))/vec2f(820.,430.);var fc=floor(fp);var ff=fract(fp);
   let sp=step(.5,h12(fc+9.));ff.x=mix(ff.x,fract(ff.x*2.),sp);fc.x+=sp*.5*floor(fract(fp.x)*2.);let fh=h12(fc*1.3+5.);
   var fa=mix(vec3f(.118,.128,.062),vec3f(.215,.185,.115),step(.40,fh));fa=mix(fa,vec3f(.082,.102,.045),step(.64,fh));fa=mix(fa,vec3f(.165,.130,.092),step(.86,fh));fa*=.84+.32*h12(fc+21.);
   fa=mix(fa,vec3f(.135,.135,.078),.30+.25*(a0.x-.3));fa*=.80+.28*a1.x+.16*a2.x;
   let row=.5+.5*sin(ff.y*mix(140.,90.,fh));fa*=1.-.10*row*lod(6.,px);fa*=1.-.34*smoothstep(-.3,.9,sin(ff.y*430.*7.4+.9*(a3.x-.5)))*lod(.5,px)*step(fh,.86);fa*=mix(1.,.72+.56*a3.z,lod(9.,px));
   // swaths of the drill, and the pairs of wheel marks the sprayer leaves every 24 m
   {let w=ff.y*430.;let crop=step(fh,.86);fa*=1.+.07*sin(w*2.1)*lod(3.,px);let tl=abs(fract(w/24.)-.5)*24.;fa=mix(fa,vec3f(.16,.125,.085)*(.7+.6*a3.x),.65*crop*sat((.28-abs(tl-.95))/max(px,.08)+.5)*lod(2.4,px));
    let bare=smoothstep(.60,.72,a2.x*.6+a1.z*.5);fa=mix(fa,fa*vec3f(1.22,1.10,.95),bare*.5);}let ed=min(min(ff.x,1.-ff.x)*820.*(1.-.5*sp),min(ff.y,1.-ff.y)*430.);fa=mix(fa,vec3f(.05,.07,.03)*mix(1.,.45+1.2*(vn2(p/3.1)*.6+vn2(p/1.1)*.4),lod(5.,px)),smoothstep(5.5+px,3.,ed+2.5*(a3.x-.5))*step(.45,h12(fc+31.))*.9);
   // the road out: asphalt, worn edges, a dashed line, grass verges and a ditch
   fa=mix(fa,vec3f(.105,.125,.055)*(.8+.4*a3.x),smoothstep(12.+px,9.,lan));let ro=smoothstep(3.6+px,3.4,lan+.5*(a3.z-.5));
   let wd=smoothstep(.52,.57,a0.x*.62+a1.x*.30+a2.x*.10)*step(13.,lan);fa=mix(fa,vec3f(.045,.065,.028)*(.7+.6*a2.x),wd);fa=mix(fa,vec3f(.10,.10,.102)*(.85+.3*a3.x),ro);fa=mix(fa,vec3f(.42),ro*lod(1.,px)*step(lan,.07)*step(.5,fract(r/8.)));fa=mix(fa,vec3f(.40),ro*lod(1.,px)*step(abs(lan-3.15),.06));
   // where the town ends: a mown verge along the last street, then a hedge
   if(e<24.){let nx=abs(b.x)<abs(b.y);let pc=p-select(vec2f(0.,b.y-sign(b.y)*9.),vec2f(b.x-sign(b.x)*9.,0.),nx);if(builtAt(pc)>.5){let hg=vn2(p/2.3)*.5+vn2(p/.9)*.3+.2*a3.x;let wv=1.2*(a3.x-.5);
     fa=mix(fa,vec3f(.095,.115,.045)*(.65+.7*a3.x),smoothstep(21.,18.,e+wv*2.));fa=mix(fa,vec3f(.13,.115,.085),smoothstep(11.2+px,10.2,e+wv*.3)*.6);
     fa=mix(fa,vec3f(.038,.058,.022)*(.45+1.3*hg),smoothstep(1.35+px,.75,abs(e-15.2+wv))*step(.12,vn2(p/17.+3.)));}}
   alb=mix(fa,alb,urb);}
  let lawn=mix(vec3f(.085,.105,.045),vec3f(.155,.140,.080),smoothstep(.4,.62,a2.x*.6+h12(floor(p/55.)+3.)*.4))*(.75+.5*a3.x)*mix(1.,.45+.75*nt1(p/1.9,.21,1.).x+.40*nt1(p/.47,.77,1.).z,lod(.12,px));let yard=mix(mix(vec3f(.125,.125,.125),vec3f(.21,.20,.185),step(.45,h12(ce+17.)))*(.8+.4*a3.x),lawn,sub);
  alb=mix(alb,mix(alb,vec3f(.100,.118,.058),.72),(1.-urb)*smoothstep(1.5e4,5e4,U.cam.y)); // from the edge of space single fields melt together
  alb=mix(alb,mix(yard,vec3f(.085,.085,.09),rd),urb*f);
  // traffic and parked cars too far off to be modelled: the same cars in the same places as the real ones in 2b_near.js, which take over from here
  {let va=abs(b.x)<abs(b.y);let al=select(p.x,p.y,va);let ac=select(b.y,b.x,va);let cA=select(U.cam.xz,U.cam.zx,va);let rn=floor(select(p.y,p.x,va)/110.+.5);
   let real=U.obs2.x*step(abs(al-cA.x),428.)*step(abs(rn-floor(cA.y/110.+.5)),4.5);
   var k=smoothstep(.05,.16,-d.y)*(1.-real)*lod(5.,px)*rd*urb*(1.-sat(pin))*step(17.,bl);
   if(k>0.&&U.sim.w>.5){var m=0.;for(var j=0;j<i32(U.sim.w);j++){let s=shkAt(j,distance(i.p,U.det[j].p.xyz));m=max(m,s.y*step(s.x,U.det[j].p.w));}k*=1.-smoothstep(.10,.22,m);}
   if(k>0.){let sa=abs(ac);let sd=select(-1.,1.,ac>0.);let park=sa>5.2;let fw=select(sd,-sd,va);let ax=select(1.,0.,va);var key=vec2f(rn*110.*.013+ax*3.+sd,floor(al/6.9));var da=(fract(al/6.9)-.5)*6.9;var on=0.;
    if(park){on=builtC(ce)*step(.48,h12(key+1.))*step(15.,abs((fract(al/110.+.5)-.5)*110.))*step(97.,abs(rv));}
    else{let T=U.fo.w/220.+rn*.5+ax*.5;let x=T-fw*al/220.;let m=floor(x);let u=(x-m)*220.;let c=clamp(floor((u-9.)/15.),0.,4.);key=vec2f(rn*7.+ax*3.+sd,m*5.+c);da=u-(9.+c*15.+5.*h12(key+6.));on=step(h12(key+1.),.62);}
    let h0=h12(key*2.7+8.);let mk=sat((2.2-abs(da))/max(px,.1)+.5)*sat((.93-abs(sa-select(2.6,7.35,park)))/max(px,.1)+.5)*on;
    let col=carCol(h0);alb=mix(alb,mix(col,vec3f(.02,.025,.03),.55*step(abs(da+.2),1.0)*lod(1.5,px)),mk*k);}}
  alb=mix(alb,mix(vec3f(.150,.147,.140),vec3f(.088,.098,.060),sub)*(.75+.5*a1.x),urb*(1.-f)*.8);
  // the tops of garden and street trees, then roofs too far off to be drawn one by one
  {let tc=vec2f(a2.x-.5,a3.x-.5)*6.+p;let c=floor(tc/12.5);let k=h12(c+3.);let u=fract(tc/12.5)-.5-vec2f(h12(c+8.)-.5,h12(c+12.)-.5)*.45;let rr=.24+.20*fract(k*13.);let l=length(u);let on=step(k,mix(.16,.58,sub))*step(11.,e)*(1.-sat(pin));
   let tv=sat((rr-l)/max(px/12.5,.04)+.5)*on*lod(16.,px);let sd=dot(u,normalize(U.sunD.xz+1e-4))/rr;alb=mix(alb,vec3f(.050,.070,.028)*(.85+.55*sd)*(.6+.8*a3.x),tv*urb*smoothstep(.10,.35,px)*smoothstep(.22,.5,-d.y)*smoothstep(500.,1100.,dist));}
  // gardens: a drive up to every house, hedges between the lots, beds along the fence
  if(sbc*urb>.5&&e>13.1){let lx=fract((lq.x+42.)/21.);let ay=abs(lq.y);let lf=lod(5.,px);let inx=step(abs(lq.x),42.);
   alb=mix(alb,vec3f(.27,.262,.25)*(.85+.3*a3.x),inx*step(.70,lx)*step(lx,.84)*step(27.,ay)*lf);alb=mix(alb,vec3f(.036,.055,.022),(smoothstep(.035+px/21.,.02,min(lx,1.-lx))*step(ay,39.)*inx+smoothstep(.9+px,.5,ay)*inx)*lf*.9);
   alb=mix(alb,vec3f(.105,.075,.05)*(.7+.6*a3.z),step(ay,3.2)*step(1.,ay)*inx*step(.45,h12(floor(p/21.)+5.))*lf*.8);}
  let grass=mix(vec3f(.060,.078,.034),vec3f(.112,.110,.058),a2.x)*(.7+.6*a3.z);let path=smoothstep(2.6+px*.5,1.4,abs(sin(p.x/61.+1.7*sin(p.y/83.))*26.))*lod(8.,px);
  alb=mix(alb,mix(grass,vec3f(.30,.27,.22),path),max(pin,pk*parkAt(p))*urb);
  // boulevard and ring road: dark lanes either side of a planted strip
  let bw=smoothstep(17.+px,15.5,bl)*urb;alb=mix(alb,mix(vec3f(.082,.082,.086),vec3f(.075,.100,.045),smoothstep(3.2+px*.5,2.4,bl)),bw);alb=mix(alb,vec3f(.42),bw*lod(1.2,px)*step(abs(bl-9.3),.12)*step(.4,fract((p.x+p.y)/9.)));
  // embankment
  alb=mix(alb,vec3f(.23,.22,.20),select(urb,0.,ob)*smoothstep(97.+px,92.,abs(rv))*step(84.,abs(rv)));
  alb=mix(alb,vec3f(.5),urb*rd*(1.-plan)*lod(1.,px)*step(e,.14)*step(16.5,max(abs(b.x),abs(b.y)))*step(.5,fract((b.x+b.y)/7.)));
  alb*=.8+.4*a3.z;
  if(U.sunC0.w>.5&&U.sim.w<.5){let l=fract(p/55.+.25)-.5;let fl=lod(14.,px);let va=abs(b.x)<abs(b.y);let al=select(p.x,p.y,va);let ac=abs(select(b.y,b.x,va));let dl=(fract(al/27.5)-.5)*27.5;let pool=exp(-(dl*dl+(ac-9.2)*(ac-9.2))/34.);em=vec3f(1.,.60,.27)*urb*(mix(.030*rd*exp(-dot(l,l)*14.),.042*pool+.0012,fl)*f+.016*(1.-f))*(1.-step(.5,plan)*step(17.,bl));}
 }else if(ty==2.){}
 else if(ty==3.){alb=mix(vec3f(.80,.84,.88),vec3f(.66,.72,.80),sat(a0.z*1.5-.4));alb*=.93+.12*(a1.z-.5)+.1*(a2.z-.5)+.08*a3.z;alb=mix(alb,vec3f(.14,.13,.13),smoothstep(.22,.5,slope+.1*(a1.x-.5)));}
 else{let fr=smoothstep(1.,14.,px);alb=mix(vec3f(.045,.075,.028),vec3f(.085,.11,.045),a1.x)*(.55+.9*a2.x)*mix(1.,1.75,fr);alb=mix(alb,vec3f(.15,.15,.075),fr*.55*smoothstep(.50,.66,a0.z*.6+a1.x*.4));let cp=nt(p/96.,.33).x*.5+nt(vec2f(p.x*.7+p.y*.7,p.y*.7-p.x*.7)/37.,.77).x*.5;alb*=mix(1.,.35+1.35*smoothstep(.30,.66,mix(.5,cp,lod(26.,px))),smoothstep(.15,1.,px));
  let st=smoothstep(.42,.58,a1.z*.6+a2.z*.4);alb=mix(alb,alb*select(vec3f(.80,.86,.88),vec3f(1.20,1.10,.90),st>.5),.5*fr);alb=mix(alb,vec3f(.15,.17,.07),smoothstep(.62,.75,a0.x));alb=mix(alb,vec3f(.2,.19,.17),smoothstep(.3,.55,slope));
  // from the edge of space a forest is nearly black-green
  alb=mix(alb,vec3f(.050,.064,.040)*(.75+.5*a0.x),.85*smoothstep(25.,220.,px));}
 let a4=nt1(c4,.83,lod(.9,px));let a5=nt1(c5,.47,lod(.16,px));
 if(ty==1.&&plan<.5&&bu>.5){var bb=(fract(p/110.+.5)-.5)*110.;if(abs(riverD(p))<97.&&onBr(p)){bb.x=50.;}let ee=min(abs(bb.x),abs(bb.y));let walk=smoothstep(9.95,10.05,ee)*smoothstep(13.05,12.95,ee);let f1=lod(2.,px);
  let jo=step(.97,max(fract(p.x/1.5),fract(p.y/1.5)));alb=mix(alb,vec3f(.30,.295,.28)*(1.-.35*jo*lod(.2,px)),walk*f1);alb*=1.-.6*f1*smoothstep(.12,.0,abs(ee-10.));
  let crk=smoothstep(.022,.0,abs(a4.z-.5))*lod(.3,px)*smoothstep(.52,.66,a2.z+.25*(a3.z-.5));alb*=1.-.32*crk*step(ee,10.);
  let am=max(abs(bb.x),abs(bb.y));let cr2=select(bb.x,bb.y,abs(bb.y)<abs(bb.x));let lnk=lod(1.5,px)*step(ee,9.);
  alb=mix(alb,vec3f(.42),lnk*step(11.2,am)*step(am,14.2)*step(.5,fract(cr2/1.25))*(.55+.45*smoothstep(.35,.6,a5.x)));alb=mix(alb,vec3f(.42),lnk*step(15.2,am)*step(am,15.7)*.8);
  let mh=vec2f(abs(cr2)-3.1,(fract(am/18.3)-.5)*18.3);let mr=length(mh);alb=mix(alb,vec3f(.045)*(1.+step(.5,fract(mr*9.))),lod(.4,px)*step(mr,.36)*step(ee,9.));alb*=1.-.3*lod(1.,px)*smoothstep(.55,.15,abs(abs(cr2)-5.2+1.6*(a3.z-.5)))*step(ee,9.)*a3.x;alb*=.80+.40*a5.z;alb*=.9+.2*a4.x;}
 else if(ty==4.){let tr=smoothstep(3.6,2.6,abs(p.x)+.9*(a4.z-.5)*2.);let litr=mix(vec3f(.105,.070,.036),vec3f(.055,.065,.022),smoothstep(.45,.62,a4.x+.3*(a2.z-.5)));let nr=lod(30.,px)*.9;
  alb=mix(alb,litr*(.55+.9*a5.x),nr);let rut=smoothstep(.45,.15,abs(abs(p.x)-.85));alb=mix(alb,vec3f(.20,.155,.105)*(1.-.35*rut)*(.75+.5*a5.z),tr*lod(25.,px));}
 else{alb*=.82+.22*a4.z+.2*a5.z-.02;}
 let nn=relief(c5,vec2f(.02),.47,lod(.16,px))+relief(c4,vec2f(.0151,.0114),.83,lod(.9,px));
 let nd=relief(c3,vec2f(.013),.29,lod(4.,px))+nn*1.4;let pr=vec2f(p.x*.8-p.y*.6,p.x*.6+p.y*.8);let l5=lod(50.,px);let nd2=(relief(p/211.,vec2f(.013),.71,l5)*.6+relief(pr/83.,vec2f(.013),.22,l5)*.35+relief(pr/641.,vec2f(.013),.4,l5)*.7)*(.35+1.1*a0.z)*select(1.,2.4,ty==4.);
 if(ty!=2.){n=normalize(n+vec3f(nd+nd2,0.,nd-nd2)*.45);}

 if(U.vo.x>0.){let k=smoothstep(U.vo.y,U.vo.y*.45,length(p)+U.vo.y*.25*(a1.x-.5));alb=mix(alb,mix(vec3f(.085,.078,.072),vec3f(.12,.085,.065),a2.z)*(.6+.8*a3.x),k);}
 if(length(p)>U.be1.w*.8){gDet=mix(1.,clamp(dot(alb,vec3f(.3,.55,.15))/select(select(select(.31,.155,ty==1.),.80,ty==3.),mix(.07,.11,smoothstep(1.,14.,px)),ty==4.),.55,1.7),step(.1,abs(ty-2.))*smoothstep(2.6e5,9e4,length(p))*smoothstep(5e4,1.5e4,U.cam.y));}
 // further out the made-up country around ground zero gives way to the real one
 let wfar=smoothstep(1.,3.6,r00/U.be1.w+(a0.x-.5)*1.6+(a1.x-.5)*.7);var sea=false;
 if(wfar>0.&&px<220.){let q=ecef(normalize(vec3f(PE.x,PE.y+RE,PE.z)));let uv=euv(q)+((a0.xz-.5)*.00030+(a1.xz-.5)*.00006);let mp=textureSampleLevel(eaA,smpE,uv,0.).xyz;let wm=textureSampleLevel(eaB,smpE,uv,0.).y+(a1.x-.5)*.25;
  sea=wm>.5&&wfar>.5&&i.p.y<14.;if(!sea){let cp=nt(p/96.,.33).x*.5+nt(vec2f(p.x*.7+p.y*.7,p.y*.7-p.x*.7)/37.,.77).x*.5;alb=mix(alb,landA(mp,a0,a1,a2,a3,a4,a5,mix(cp,a1.y*.4+a2.y*.6,.35),slope,px,i.p.y),wfar);}}
 // blast marks
 var wet=0.;var ring=vec3f(0);var mdp=0.;
 for(var k=0;k<i32(U.sim.w);k++){let D=U.det[k];if(D.p.w<0.){continue;}let r=distance(p,D.p.xz);let s=shkAt(k,distance(i.p,D.p.xyz));mdp=max(mdp,s.y*step(s.x,D.p.w));
  if(D.b.y<1.5){let sc=smoothstep(D.d.z*1.1,D.d.z*.25,r*(.85+.3*a1.x))*smoothstep(0.,2.,D.p.w);
   if(ty==3.){alb=mix(alb,vec3f(.30,.28,.26)*(.6+.6*a2.x),sc);}else if(ty==4.){alb=mix(alb,mix(vec3f(.175,.105,.045)*(.7+.6*a2.x),vec3f(.035,.030,.026),smoothstep(.55,.98,sc+.25*(a1.x-.5))),smoothstep(0.,.5,sc));}else if(ty!=2.){alb=mix(alb,alb*.22+vec3f(.012),sc);}}
  if(D.c.x>0.&&ty!=2.){let q=r/D.c.x;let ej=smoothstep(3.6,.9,q*(.7+.6*a1.x))*smoothstep(0.,1.,D.p.w);alb=mix(alb,vec3f(.27,.23,.19)*(.7+.5*a2.x),ej);}
  let b=D.p.w-s.x;if(b>0.){let w=exp(-b*1.2)*sat(s.y*7.);if(ty==2.){wet=max(wet,w);}else{alb=mix(alb,alb*1.25+.05,w*.7);}}
 }
 if(ty==1.&&mdp>.02){let g=smoothstep(.02,.22,mdp);let w=vn2(p/5.1)*.30+vn2(p/1.3+4.)*.30+a3.x*.22+a5.x*.18;alb=mix(alb,vec3f(.185,.170,.148)*(.70+.6*a3.x),g*(.30+.50*smoothstep(.34,.64,w)));
  let g1=nt1(p/.31,.15,lod(.05,px));let g2=nt1(vec2f(p.x*.6+p.y*.8,p.y*.6-p.x*.8)/1.13,.65,lod(.18,px));let pat=smoothstep(.45,.68,vn2(p/3.1+20.)*.6+a3.x*.4);
  let gr=max(smoothstep(.66,.74,g1.x)*(.35+.65*pat),smoothstep(.74,.80,g2.x)*pat);alb=mix(alb,mix(vec3f(.185,.172,.155),vec3f(.125,.085,.070),step(.60,g2.y))*(.6+.8*g1.y),gr*g*.7);alb*=1.-.22*sat((.42-g1.x)*4.)*g*lod(.05,px);
  alb*=1.-.22*g*smoothstep(.50,.74,vn2(p/9.)*.6+a3.x*.4);n=normalize(n+vec3f(g1.x-.5,0.,g1.z-.5)*.8*g*lod(.05,px)+vec3f(g2.x-.5,0.,g2.z-.5)*.5*g*lod(.18,px));}
 var c=vec3f(0);let sh=shadow(i.p);let up=vec3f(0,1,0);
 // a few hundred kilometres away the sun stands somewhere else
 let fS=smoothstep(1e5,3.5e5,r00);var sD=U.sunD.xyz;var sC=U.sunC0.xyz;var aC=U.amb.xyz;if(fS>0.){sD=normalize(mix(sD,U.sl.xyz,fS));sC=mix(sC,sunTr(U.sl.y,0.)*U.sunT.w,fS);aC=mix(aC,skyE(U.sl.y),fS);}
 // the river lies 5.5 m below the streets, between stone banks. The mesh is level, so follow the look on down to the water and see what it meets on the way
 let riv=ty==1.&&dot(p,p)<2.4e8&&!landR(p);var wp=p;var ush=1.;var wall=false;
 if(riv&&px<3.){let hz=max(length(d.xz),1e-4);let dir=d.xz/hz;let sl=max(-d.y,.004)/hz;let L=min(5.5/sl,170.);var t0=0.;var t1=-1.;
  for(var k=0;k<12;k++){let t=L*f32(k+1)/12.;if(landR(p+dir*t)){t1=t;break;}t0=t;}
  wp=p+dir*L;
  if(t1>0.){for(var k=0;k<6;k++){let m=.5*(t0+t1);if(landR(p+dir*m)){t1=m;}else{t0=m;}}
   let h=p+dir*t1;let y=t1*sl;let rh=riverD(h);let bank=abs(rh)>84.5;let al=select(h.x,dot(h,vec2f(.42,.907)),bank);let pier=abs(fract(al/27.5)-.5)<.045;
   if(bank||y<1.5||pier){wall=true;n=select(vec3f(0.,0.,-sign(dir.y)),normalize(vec3f(-sign(rh)*.907,.06,sign(rh)*.42)),bank);
    let cs=vec2f(al/1.5+.5*floor(y/.62),y/.62);let jn=max(step(.965,fract(cs.x)),step(.92,fract(cs.y)))*lod(.35,px);let blk=h12(floor(cs)+3.);
    alb=mix(vec3f(.30,.295,.28),vec3f(.215,.20,.175)*(.72+.5*blk)*(1.-.5*jn),select(0.,1.,bank));alb*=.8+.4*vn2(vec2f(al*.35,y*1.3));
    alb=mix(alb,vec3f(.040,.050,.026),smoothstep(4.1,5.0,y+.5*vn2(vec2f(al*.8,3.))));if(!bank){alb*=mix(.45,1.,step(y,1.5))*mix(1.,.7,step(1.25,y));}}
   else{ush=.16;}}
 }
 if((ty==2.&&!sea&&terH(p)<0.)||sea||(riv&&!wall)){
  let t=U.sim.y;let dp=select(-terH(p),40.,riv||sea);var g=vec2f(0);var amp=select(.10,.035,riv);var s=select(90.,34.,riv);
  let wd=normalize(U.env.zw+vec2f(.01));
  for(var k=0;k<5;k++){let f=lod(s*.25,px);let q=wp/s+wd*t*(.9/sqrt(s));let a=nt(q,.17*f32(k)).z;g+=vec2f(nt(q+vec2f(.01,0),.17*f32(k)).z-a,nt(q+vec2f(0,.01),.17*f32(k)).z-a)*amp*22.*f;s*=.37;amp*=.82;}
  n=normalize(vec3f(-g.x,1.,-g.y));let lost=sat(px/40.);let a=.0012+.012*lost+.002;
  if(dot(n,-d)<.02){n=normalize(n-d*(.02+dot(n,d)));}
  let F=.02+.98*pow(1.-sat(dot(n,-d)),5.)*(1.-.35*lost);let rf=reflect(d,n);
  var refl=skyL(normalize(vec3f(rf.x,abs(rf.y)+.02+.1*lost,rf.z)));
  if(riv){let r0=riverD(wp);let rl=max(length(rf.xz),1e-4);let g=(riverD(wp+rf.xz/rl*4.)-r0)/4.;let hb=(select(-85.,85.,g>0.)-r0)/select(g,1e-3,abs(g)<1e-3);
   refl=mix(refl,vec3f(.17,.16,.14)*(U.sunC0.xyz*.12*sh+U.amb.xyz*.7),smoothstep(7.5,4.5,hb*abs(rf.y)/rl)*.85)*mix(1.,ush,.8);}
  let sea=mix(vec3f(.03,.20,.21),vec3f(.004,.024,.045),smoothstep(1.,30.,dp))*(.8+.5*a0.z)*select(vec3f(1.),vec3f(7.5,1.9,.62),riv);
  let foam=select(1.,0.,riv)*smoothstep(3.5,0.,dp)*smoothstep(.35,.6,a3.x)*.7;
  // the shock coming up through the water whips the surface white in a sharp-edged disc
  var slick=0.;for(var k=0;k<i32(U.sim.w);k++){let D=U.det[k];if(D.b.y>1.5&&D.b.y<2.5&&D.p.w>0.&&D.p.w<16.){let m=1750.*pow(D.a.x/23.,.3333);let rs=m*(1.-exp(-(D.a.z+60.)/m*1.12))*1.06;let q=length(p-D.p.xz);wet=0.;
   slick=max(slick,smoothstep(rs*1.004,rs*.988,q)*smoothstep(16.,3.5,D.p.w)*(1.+.35*(a2.x-.5)+.5*(a1.x-.5)-.15*smoothstep(.5,.95,q/rs)));}}
  let body=mix(sea,vec3f(.85),max(max(foam,sat(slick)),wet*.4*smoothstep(.2,.7,a1.x+a2.z*.3)));
  let E=sC*sat(sD.y)*sh+aC*PI+fireAt(i.p,up,0.);
  c=body/PI*E*(1.-F)+refl*F*(1.-.8*sat(slick));
  if(riv){c*=mix(1.,ush,.75);}
  let hv=normalize(sD-d);let al=a*3.+.004;let nh=sat(dot(n,hv));c+=sC*sh*ush*F*min(al/(PI*pow(nh*nh*(al-1.)+1.,2.)),60.)*.25;
  for(var k=0;k<=i32(U.sim.w);k++){var lp=U.fire.xyz;var I=U.fire.w;var col=vec3f(1.,.45,.14);var sz=U.sim2.y;
   if(k<i32(U.sim.w)){lp=vec3f(U.det[k].p.x,max(U.det[k].p.y,U.det[k].d.x*.5),U.det[k].p.z);I=U.det[k].b.x;col=FC;sz=U.det[k].d.x;}
   if(I>0.){let lv=lp-i.p;let l2=dot(lv,lv);let h2=normalize(lv/sqrt(l2)-d);let al2=al*2.+min(sz*sz/l2*.12,.2);let nh2=sat(dot(n,h2));c+=col*I/l2*F*min(al2/(PI*pow(nh2*nh2*(al2-1.)+1.,2.)),50.)*.25;}}
 }else{
  if(ty==2.){alb=vec3f(.72,.64,.48)*(.8+.4*a2.z);alb=mix(alb,vec3f(.06,.12,.035),smoothstep(3.,6.,i.p.y)*smoothstep(.4,.5,a2.x));}
  let sm=sunMap(i.p+i.n*.05);let E=sC*sat(dot(n,sD))*sh*sm+aC*PI*(.5+.5*n.y)*(.6+.4*sh)*(.72+.28*sm)+fireAt(i.p,n,.05)*burstMap(i.p+i.n*.05);
  c=alb/PI*E+em;}
 if(U.m1.w>.5&&U.sim.w>.5){let L=array<vec2f,4>(vec2f(1.38,0.),vec2f(.345,.33),vec2f(.138,.66),vec2f(.069,1.));
  for(var k=0;k<4;k++){let w=fwidth(mdp);let e=abs(mdp-L[k].x)/max(w,1e-6);c=mix(c,mix(vec3f(1.,.12,.05),vec3f(1.,.85,.3),L[k].y)*8.,smoothstep(1.8,.8,e)*.9);}}
 // from far off it is the satellite picture itself that is seen, up close the ground made from it above
 let lr=max(select(select(4e3,1.05e4,ty==1.),1.6e4,ty==2.),U.vo.y*1.3*step(1.,U.vo.x));gH=i.p.y;gN=vec4f(n,smoothstep(2500.,700.,px)*smoothstep(2.6e4,6e4,r00));let wr=max(wfar*smoothstep(25.,110.,px),smoothstep(3e4,1e5,U.cam.y)*smoothstep(lr,lr*1.5,length(p)+(a1.x-.5)*lr*.3));var hy=i.p.y;if(wr>0.){let g=veilG(globe(i.p,PE,d,dE,dist),i.p,PE);c=mix(c,g.xyz*mix(1.,mix(.22,1.,shadC(i.p)),smoothstep(0.,.05,U.sunD.y)*step(U.sunC0.w,.5)),wr);hy+=(4e4*g.w+gTop)*wr;}
 return vec4f(min(aerial(c,d,dist,hy),vec3f(3e4)),1);}`;
W_R.bld=R_SKY+R_FIRE+R_SHK+R_SHAD+/*wgsl*/`
struct I{p:vec4f,s:vec4f};
@group(0) @binding(5) var<storage,read> ins:array<I>;
struct V{@builtin(position) q:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) l:vec3f,@location(3) @interpolate(flat) m:vec4f,@location(4) @interpolate(flat) z:vec4f,@location(5) e:vec2f,@location(6) @interpolate(flat) hz:vec3f};
fn rot(v:vec3f,k:vec3f,a:f32)->vec3f{let c=cos(a);let s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
// how much of a pixel w wide a stripe from a to b covers, f being the place in a pattern that repeats every 1
fn pul(f:f32,a:f32,b:f32,w:f32)->f32{return mix(sat((min(f+w*.5,b)-max(f-w*.5,a))/w),b-a,smoothstep(.45,1.,w));}
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 let J=ins[ii];if(roomBox(J.p.xz,J.s.xz*.5,J.p.y,J.p.y+J.s.y)){var N:V;N.q=vec4f(0,0,-1,0);return N;}let f=vi/6u;let k=vi%6u;let c=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1))[k];
 let ax=f/2u;let sg=f32(f&1u)*2.-1.;var n=vec3f(0);var q=vec3f(0);
 let cc=vec2f(c.x*sg,c.y);
 if(ax==0u){n=vec3f(sg,0,0);q=vec3f(sg,cc.y,-cc.x);}else if(ax==1u){n=vec3f(0,sg,0);q=vec3f(cc.x,sg,-cc.y);}else{n=vec3f(0,0,sg);q=vec3f(cc.x,cc.y,sg);}
 let tree=J.s.w<0.;let sz=J.s.xyz*.5;var lc=q*sz;
 var wb=0.;if(tree&&U.obs2.x>.5&&distance(J.p.xz,U.cam.xz)<select(640.,103.,U.env.x==1.)){var N:V;N.q=vec4f(0,0,-1,0);return N;}
 if(tree){let tp=select(1.,select(.03,1.,U.env.x==1.),q.y>0.);lc.x*=tp;lc.z*=tp;}if(tree&&n.y==0.){n=normalize(n+vec3f(0,.35,0));}
 let hs=J.p.w<0.;var he=vec2f(0.,2.); // a house: the ends run up to the ridge and are trimmed to the gable later, the top face becomes two slopes with eaves
 if(hs){let ax0=sz.x>=sz.z;let lh=max(sz.x,sz.z);let sh=min(sz.x,sz.z);let rise=.72*sh;let ev=sz.y-rise;
  if(ax==1u){let t=c.y*.5+.5;let al=c.x*(lh+.35);let ac=sg*mix(sh+.5,0.,t);let y=mix(ev-.5*rise/sh,sz.y,t)+.06;lc=select(vec3f(ac,y,al),vec3f(al,y,ac),ax0);let m=normalize(vec2f(sg*rise,sh));n=select(vec3f(m.x,m.y,0.),vec3f(0.,m.y,m.x),ax0);}
  else if((ax==0u)==ax0){he=vec2f(select(lc.x,lc.z,ax0)/sh,(sz.y-lc.y)/rise);}else if(q.y>0.){lc.y=ev;}}
 let ct=vec3f(J.p.x,J.p.y+sz.y,J.p.z);let sd=J.p.w;let H=abs(J.s.w);
 var P=ct+lc;var dmg=0.;var burn=0.;var off=step(.5,U.sim.w);
 for(var i=0;i<i32(U.sim.w);i++){let D=U.det[i];if(D.p.w<0.){continue;}
  // a building stands or falls as one: every piece goes by what its foot is hit with
  let r=distance(select(vec3f(ct.x,min(ct.y,12.),ct.z),ct,tree),D.p.xyz);let s=shkAt(i,r);let t0=D.p.w-s.x;
  burn=max(burn,smoothstep(D.d.z*1.05,D.d.z*.7,length(ct.xz-D.p.xz))*smoothstep(.1,1.5,D.p.w)*step(D.b.y,1.5));
  if(t0<=0.){continue;}
  let o=normalize(ct.xz-D.p.xz+vec2f(.01));let ra=h11(sd*91.7+.3);let rb=h11(sd*37.1+5.);let rc=h11(sd*53.3+9.);
  if(tree){let g=sat((s.y-.10-.12*ra)*5.);let a=g*1.5*(1.-exp(-t0*2.2))*(1.+.04*sin(t0*9.)*exp(-t0));
   let base=vec3f(J.p.x,0.,J.p.z);let kx=normalize(vec3f(o.y,0.,-o.x));P=base+rot(P-base,kx,a);n=rot(n,kx,a);dmg=max(dmg,g);
   if(length(ct.xz-D.p.xz)<D.a.y*1.3){P=base-vec3f(0,40,0);}continue;}
  wb=max(wb,smoothstep(.015,.07,s.y)*step(0.,t0));
  let bid=select(h11(H*7.317+.13),h11(floor(J.p.x/55.)*7.1+floor(J.p.z/55.)*3.7),hs);
  let res=(.16+.28*bid+.0012*H)*select(1.,.72,hs);let hf=J.p.y/max(H,1.);let ov=s.y/res*(1.+.08*min(hf,1.));
  dmg=max(dmg,smoothstep(.15,1.,ov));
  let top=select(0.,1.,ov>1.||(ov>.45&&hf>.95-(ov-.35)*1.3*select(fract(bid*57.3),h11(J.p.x*1.31+J.p.z*.77),hs))||(ov>.38&&hf>=1.));if(top<.5){continue;}
  let tt=max(t0-(1.-sat(ov-1.))*(.3+1.6*(1.-hf))*(.6+rb),0.);
  let push=min(s.y*45.,110.)*(.4+ra)*select(1.,.45,hs);let vy=min(s.y*7.,16.)*(rb-.3);
  let y0=ct.y;let yl=sz.y*.25+2.5*rc;let tl=(vy+sqrt(vy*vy+19.6*max(y0-yl,0.)))/9.8;let te=min(tt,tl);
  let dr=push*(1.-exp(-te*1.1))/1.1;let kx=normalize(vec3f(o.y+.5*(ra-.5),.3*(rb-.5),-o.x+.5*(rc-.5)));
  let an=te*(.4+1.6*rb)*min(ov,3.)*select(1.,.12,hs);
  var cp=ct+vec3f(o.x*dr,vy*te-4.9*te*te,o.y*dr)+vec3f(ra-.5,0.,rc-.5)*te*6.;cp.y=max(cp.y,yl);
  var sc=mix(vec3f(1.),select(vec3f(.75,.5,.75),vec3f(1.08,.24,1.08),hs),sat(tt));if(hs){cp.y-=(1.-sc.y)*sz.y*.9;cp.y=max(cp.y,sz.y*sc.y*.8);}if(s.y>6.){sc*=sat(1.-tt*3.);}
  P=cp+rot(lc*sc,kx,an);n=rot(n,kx,an);
 }
 P.y=max(P.y,-60.);let dd=P.xz;
 var O:V;O.q=bvp(P);O.p=P;O.n=n;O.l=lc+vec3f(0,ct.y,0);O.m=vec4f(sd,dmg,burn,select(off,2.,tree));
 O.z=vec4f(f32(ax),select(select(h11(H*7.317+.13),h11(J.p.x*.71+J.p.z*.37),hs),J.s.x,tree),H,wb);O.e=he;O.hz=vec3f(sz.x,sz.z,select(0.,1.,J.p.y>=H&&!tree));return O;}
@fragment fn fs(i:V,@builtin(front_facing) ff:bool)->@location(0) vec4f{
 let v=i.p-U.cam.xyz;let dist=length(v);let d=v/dist;var n=normalize(i.n);let px=dist*U.cr.w*2./U.res.x;
 var alb=vec3f(.1);var em=vec3f(0);var sp=0.;let dm=i.m.y;let hs=i.m.x<0.;if(i.e.y<abs(i.e.x)){discard;}
 if(i.m.w<=1.5&&dm>.02){ // chew the walls into ragged edges and holes as damage grows
  let bay=vec3f(3.4,3.6,3.4);let lq=(floor(i.l/bay+vec3f(0.,.04,0.))+.5)*bay;let hole=vn3(lq*.21+i.m.x*13.)*.60+vn3(lq*.9+i.m.x*7.)*.18+vn3(i.l*1.5+i.m.x*7.)*.14+vn3(i.l*4.3)*.08; // whole bays go, with a torn edge
  if(hole<dm*.47-.03*sat(px*2.)){discard;}}
 if(!ff){n=-n;}
 if(i.m.w>1.5&&U.env.x==1.){let H=i.z.z;var tk=false;
  if(U.obs2.x>.5&&h12(floor(i.q.xy)+.5)>=smoothstep(104.,121.,distance(i.p.xz-i.l.xz,U.cam.xz))){discard;} // the detailed tree takes over here
  if(dm<.02){let ce=vec3f(i.p.x-i.l.x,H*.64,i.p.z-i.l.z);let ra=vec3f(i.z.y*.5,H*.36,i.z.y*.5);let o=(U.cam.xyz-ce)/ra;let e=d/ra;let A=dot(e,e);let bb=dot(o,e);let h1=bb*bb-A*(dot(o,o)-1.);
   let ol=U.cam.xz-ce.xz;let dn=normalize(d.xz+vec2f(1e-6));let ds=abs(ol.x*dn.y-ol.y*dn.x);
   if(h1>0.){let hp=o+e*((-bb-sqrt(h1))/A);let w=hp*ra;let lv=vn3(w*.75+i.m.x*9.)*.55+vn3(w*1.9+i.m.x)*.45;let rim=h1/A;if(lv<.52-rim*.9*(1.+px*.4)){if(ds>.022*H||i.p.y>H*.6){discard;}tk=true;}n=normalize(hp/ra+(vec3f(vn3(w*1.1),vn3(w*1.1+7.),vn3(w*1.1+13.))-.5)*1.5);}
   else if(ds<.022*H&&i.l.y<H*.5){tk=true;}else{discard;}}
  else{let lv=vn3(i.p*.62+i.m.x)*.6+vn3(i.p*1.9)*.4;if(lv<.52){discard;}}
  if(tk){alb=vec3f(.07,.055,.04);n=normalize(vec3f(-d.x,.2,-d.z));}}
 if(i.m.w>1.5){if(alb.x!=.07){alb=mix(vec3f(.055,.085,.030),vec3f(.125,.145,.050),fract(i.m.x*7.7))*(.5+.9*sat(i.l.y/max(i.z.z,1.)))*select(1.,.62,U.env.x==1.);}let hz=fract(i.m.x*13.7);alb=mix(alb,mix(vec3f(.21,.115,.042)*(.6+.8*hz),vec3f(.024,.020,.018),smoothstep(.6,1.,i.m.z+.3*(hz-.5))),smoothstep(0.,.45,i.m.z));
  em=vec3f(1.,.28,.05)*i.m.z*step(.75,fract(i.m.x*31.+U.sim.y*.02))*.5*vn3(i.p*.4+vec3f(0,-U.sim.y*3.,0))*smoothstep(400.,60.,U.det[0].p.w);}
 else{
  var wq=1.;var pat=1.;let h=i.z.y;let pk=fract(h*23.7);let mech=i.hz.z>.5; // concrete, limestone, white render, red and tan brick, dark stone
  alb=array<vec3f,6>(vec3f(.33,.32,.305),vec3f(.43,.39,.32),vec3f(.55,.54,.51),vec3f(.185,.105,.078),vec3f(.285,.225,.165),vec3f(.13,.13,.135))[i32(min(pk*6.,5.))]*(.86+.28*fract(h*91.3));if(hs){alb=mix(alb,vec3f(.50,.48,.43),.45);}if(mech){alb=vec3f(.27,.275,.28)*(.7+.6*h11(i.m.x));}
  if(i.z.x!=1.){let u=select(i.l.xy,i.l.zy,i.z.x==0.);let g=u/vec2f(3.4,3.6);let id=floor(g);let f=fract(g);
   let fw=px/vec2f(3.4,3.6)/vec2f(max(abs(dot(n.xz,d.xz)),.10),max(sqrt(1.-d.y*d.y),.25))+1e-4;let aa=sat(1.5-max(fw.x,fw.y)*1.5);let gl=step(.62,fract(h*13.))*step(40.,i.z.z);
   // panes in holes, bands of glass, strips from top to bottom, or glass all over
   let sty=fract(h*41.9);let band=step(sty,.22)*(1.-gl)*step(16.,i.z.z);let strip=step(.22,sty)*step(sty,.42)*(1.-gl)*step(26.,i.z.z);let wx=select(select(.22,.02,band>.5),.05,gl>.5);let wy=select(select(.30,.04,strip>.5),.05,gl>.5);
   let w=pul(f.x,wx,1.-wx,fw.x)*pul(f.y,wy,.94,fw.y);let cov=(1.-2.*wx)*(.94-wy);let W=w*step(1.,i.e.y)*select(1.,mix(.78,step(.22,h12(id+i.m.x)),aa),hs)*select(1.,0.,mech);
   let mul=gl*(1.-pul(fract(g.x*2.),.03,.97,fw.x*2.));alb=mix(alb,vec3f(.16,.165,.17),gl*.85);
   let near=sat(1.2-px*9.);wq=mix(1.,.08+1.5*W*smoothstep(1.,.2,f.y*.6)+.5*smoothstep(.75,1.,f.y)*step(.2,f.x)*step(f.x,.8),near);let wo=step(h12(id*1.7+i.m.x*31.),i.z.w);let jag=step(.5+.4*vn2(f*7.+id*3.),abs(f.x-.5)*2.+abs(f.y-.5));let gls=W*(1.-wo*(1.-jag*.8*near));
   let tint=mix(vec3f(.030,.036,.042),vec3f(.022,.046,.060),step(.5,fract(h*61.))*gl);alb=mix(alb*.97,tint*mix(1.,.55+.9*h12(id+i.m.x*3.),aa),W*(1.-mul*.6)*(1.-dm*.5));sp=gls*(1.-dm)*(1.+(.5+1.3*fract(h*77.))*gl)*mix(.35,1.,smoothstep(4.,60.,i.p.y));
   // close up: frames, sills, brick courses, curtains and dark rooms behind broken glass
   let frm=near*W*step(min(min(f.x-wx,1.-wx-f.x),min(f.y-wy,.92-f.y)),.022);alb=mix(alb,vec3f(.30,.30,.29),frm*(1.-gl));sp*=1.-frm;
   let sil=near*step(abs(f.y-wy+.025),.022)*step(wx-.04,f.x)*step(f.x,1.04-wx)*(1.-gl);alb=mix(alb,vec3f(.42,.41,.38),sil);
   let br=u*vec2f(4.2,13.);let mor=near*(1.-W)*(1.-gl)*step(.35,h)*(step(.88,fract(br.y))+step(.94,fract(br.x+.5*floor(br.y))));alb*=1.-.35*sat(mor);alb*=mix(1.,.86+.28*h12(floor(vec2f(br.x+.5*floor(br.y),br.y))),near*(1.-W)*step(.35,h));
   alb=mix(alb,vec3f(.30,.27,.22)*(.5+.5*sin(f.x*60.)),near*W*wo*(1.-jag)*step(.6,h12(id+9.))*.4);
   alb*=1.-near*.35*W*smoothstep(.14,0.,.92-f.y);
   // street level: shop fronts with signs on the bigger blocks, doors and a stone plinth on the rest
   let gk=sat(1.5-px*1.3)*step(u.y,4.35);var shopL=0.;
   if(gk>0.){let sx=(u.x+i.z.x*1.7)/5.4;let sid=floor(sx);let sf=fract(sx);let hs=h12(vec2f(sid*3.1+h*57.,i.z.z*.37));var ga=alb;var gs=0.;
    if(i.z.z>11.&&h12(vec2f(h*91.,i.z.z))>.35){
     let pil=step(sf,.05)+step(.95,sf);let gy=step(.55,u.y)*step(u.y,3.05);let dr=step(.70,sf)*step(sf,.90)*step(u.y,2.6);let gg=max(gy,dr)*(1.-sat(pil));
     let fr2=step(min(abs(sf-.38),min(abs(sf-.70),abs(sf-.90))),.008)+step(abs(u.y-2.6),.035);let brk=step(.30+.5*vn2(vec2f(sf*9.,u.y*2.)+sid*7.),.75)*i.z.w;
     ga=mix(vec3f(.30,.29,.27),vec3f(.16,.15,.14),step(.5,hs));ga=mix(ga,vec3f(.03,.036,.042),gg);ga=mix(ga,vec3f(.24),gg*sat(fr2)*(1.-brk));gs=gg*(1.-brk)*(1.-sat(fr2));
     let sg2=step(3.2,u.y)*step(u.y,4.05)*step(.07,sf)*step(sf,.93);let pal=.5+.5*cos(6.283*(vec3f(0.,.33,.62)+hs*3.7));ga=mix(ga,pal*pal*.34+.02,sg2);
     let tx=step(.5,vn2(vec2f(sf*46.+sid*9.,floor(u.y*4.)*3.)))*step(3.45,u.y)*step(u.y,3.82)*step(.2,sf)*step(sf,.2+.5*fract(hs*7.));ga=mix(ga,vec3f(.62,.60,.52),tx*sg2*.8);
     let aw=step(.55,fract(hs*5.))*step(2.62,u.y)*step(u.y,3.2)*(1.-sat(pil));ga=mix(ga,mix(pal*.42+.04,vec3f(.55),step(.5,fract(sf*9.))),aw);gs*=1.-aw;ga*=1.-.5*smoothstep(2.0,2.62,u.y)*step(u.y,2.62)*step(.55,fract(hs*5.));
     shopL=gg*(1.-brk)*step(.5,fract(hs*11.));
    }else{let dr=step(.40,sf)*step(sf,.60)*step(u.y,2.35)*step(.35,hs);let df=step(.375,sf)*step(sf,.625)*step(u.y,2.5)*step(.35,hs);
     ga=mix(ga,vec3f(.42,.41,.38),df);ga=mix(ga,mix(vec3f(.10,.035,.02),mix(vec3f(.02,.06,.09),vec3f(.04,.05,.03),step(.66,fract(hs*9.))),step(.4,fract(hs*9.)))*(.75+.25*step(.04,abs(fract(u.y*.9)-.5))),dr);
     ga=mix(ga,vec3f(.25,.245,.235),step(u.y,.55)*(1.-dr));gs=sp*(1.-df);}
    alb=mix(alb,ga,gk);sp=mix(sp,gs,gk);}
   // string courses, drips and grime under the sills
   alb*=1.+.22*near*step(f.y,.045)*(1.-gl)-.16*near*smoothstep(.3,.0,f.y)*vn2(vec2f(u.x*5.,u.y*.35));
   let lit=mix(.38,step(.62,h12(id+i.m.x*77.+h*40.)),aa);
   if(U.sunC0.w>.5&&i.m.w<.5){em=mix(vec3f(1.,.68,.36),vec3f(.75,.86,1.),step(.75,h12(id+3.)))*lit*w*.28*(1.-gk);em+=vec3f(1.,.80,.55)*shopL*gk*.16*(.6+.4*vn2(u*3.));}
   // fire lives in the rooms. It breaks out of one window after another, licks up the wall to the floor above and leaves soot there, and burnt-out rooms go dark
   let fB=i.m.z*burnF(i.p.xz)*step(.45,fract(i.m.x*17.3));let age=U.det[0].p.w-2.-12.*fract(i.m.x*5.1);pat=0.;
   if(fB>.02&&age>0.){let sh0=mix(.22,.80,smoothstep(0.,80.,age))*sat(fB*1.8);let sd=i.m.x*37.;let T=U.sim.y;
    let on=roomF(id,sd,sh0);let ob=roomF(id-vec2f(0.,1.),sd,sh0);let oc=roomF(id-vec2f(0.,2.),sd,sh0);let dy=smoothstep(1500.,400.,U.det[0].p.w);
    let fk=vn3(vec3f(u.x*.9,u.y*.55-T*1.6,T*.7+sd))*.55+vn3(vec3f(u.x*2.6,u.y*1.5-T*4.2,T*1.3+sd))*.45;
    let hv=h12(id*3.7+sd);let v1=(f.y+.06)/(.35+.95*hv);let wob=(vn2(vec2f(u.y*1.6-T*3.1,id.x*7.+sd))-.5)*.34*v1;let hw=max(.5-wx,.15)*(1.-.72*v1);
    let tg=ob*smoothstep(hw+.05,hw-.10,abs(f.x-.5+wob+(hv-.5)*.3*v1))*smoothstep(.36,.66,fk+.34-.55*v1)*step(1.,id.y);
    let hot=on*W*(.45+1.1*fk)*mix(1.25,.55,f.y);let fine=sat(aa*1.4);
    let st=sat(ob*smoothstep(1.15,.0,v1)*smoothstep(.56,.22,abs(f.x-.5))+oc*.55*smoothstep(1.,.2,f.y)*smoothstep(.6,.2,abs(f.x-.5))+.35*on);alb*=1.-.85*st*fine;sp*=1.-max(on,st)*fine;
    let av=sh0*(.45+.9*vn2(id*.33+sd))*.34;
    em+=dy*(mix(vec3f(1.,.24,.035),vec3f(1.,.52,.17),sat(fk*1.6-.35))*mix(av,max(hot*.95,tg*1.35),fine));}
  }else{ // roofs: white or grey sheet, gravel, tar, each with its own age
   let rk=fract(h*57.3);alb=select(select(select(vec3f(.47,.47,.455),vec3f(.085,.085,.09),rk<.80),vec3f(.245,.225,.195),rk<.52),vec3f(.335,.335,.33),rk<.28)*(.82+.36*fract(h*19.1));if(mech){alb=vec3f(.30,.305,.31);}
   if(i.z.z<14.){let rh=h11(i.m.x*7.7);alb=mix(vec3f(.215,.105,.070),vec3f(.135,.130,.130),step(.34,rh));alb=mix(alb,vec3f(.150,.112,.085),step(.60,rh));alb=mix(alb,vec3f(.30,.29,.27),step(.84,rh));alb*=.85+.3*h11(i.m.x*3.1);}
   if(hs){let rw=i.l.y*1.9/.3;alb*=1.-.28*smoothstep(.5,.12,px/.3)*step(.82,fract(rw))-.10*smoothstep(.5,.12,px/.3)*step(.5,fract(i.l.x*2.2+i.l.z*2.2+.5*floor(rw)));}
   if(!hs&&!mech&&i.z.z>=14.){let q=i.l.xz;let ed=min(i.hz.x-abs(q.x),i.hz.y-abs(q.y));
    // the parapet and the shadow it throws, stains where water stands, seams in the sheet
    alb*=1.+.35*smoothstep(.45+px,.45,ed)-.45*smoothstep(1.9+px,1.2,ed)*smoothstep(.45,.6+px,ed)*.6;alb*=.86+.26*vn2(q*.11+i.m.x)+.14*(vn2(q*.6)-.5)*sat(1.5-px);
    alb*=1.-.22*(1.-pul(fract(q.x/3.1),.03,.97,px/3.1));
    // fans and coolers with their shadows
    let cs=vec2f(8.4,7.2);let sh0=U.sunD.xz/max(U.sunD.y,.25)*1.1;for(var j=0;j<2;j++){let qq=q+select(vec2f(0.),sh0,j==0);let c=floor(qq/cs);let k=h12(c+floor(h*97.));let u=abs(fract(qq/cs)-.5)*cs;let hw=vec2f(1.7,1.15)*(.6+.8*fract(k*31.));
     let bx=sat((hw.x-u.x)/max(px,.05)+.5)*sat((hw.y-u.y)/max(px,.05)+.5)*step(.60,k)*step(2.5,ed)*sat(2.2-px);if(j==0){alb*=1.-.6*bx;}else{alb=mix(alb,vec3f(.40,.41,.41)*(.75+.5*fract(k*7.)),bx);}}}}
  if(!ff){let fl=fract(i.l.y/3.6);alb=mix(vec3f(.16,.15,.14),vec3f(.34,.33,.31),step(fl,.09))*(.5+.5*vn3(i.l*.8));sp=0.;em*=.3;}
  alb*=.82+.3*vn3(i.l*.35+i.m.x*50.);let soot=smoothstep(.25,.75,vn3(vec3f(i.l.x*.22,i.l.y*.09,i.l.z*.22)+i.m.x*11.)*.7+vn3(i.l*.9)*.3+i.m.z*.12);alb=mix(alb,alb*.22,max(i.m.z*(.25+.75*soot),dm*.40));
  let fl=i.m.z*burnF(i.p.xz)*step(.45,fract(i.m.x*17.3))*smoothstep(1.,8.,U.det[0].p.w-9.*fract(i.m.x*5.1))*smoothstep(1400.,300.,U.det[0].p.w);
  let fq=vec3f(i.p.x,i.p.y*.55,i.p.z);let fnz=vn3(fq*.55+vec3f(0,-U.sim.y*1.1,0))*.45+vn3(fq*1.9+vec3f(0,-U.sim.y*3.2,0))*.33+vn3(fq*5.7+vec3f(0,-U.sim.y*7.,0))*.22;let fa=smoothstep(.6,3.,px);em+=mix(vec3f(1.,.20,.03),vec3f(1.,.46,.13),smoothstep(.55,.8,fnz))*fl*pat*smoothstep(.50,.72,vn3(i.l*.13+i.m.x*5.))*mix(2.4*wq*smoothstep(.45,.78,fnz),.95*smoothstep(.52,.74,vn3(vec3f(i.p.x*.045,i.p.y*.05-U.sim.y*.25,i.p.z*.045)+i.m.x)),fa);
 }
 let sh=shadow(i.p);let ao=.55+.45*sat(i.p.y/22.);
 let sm=sunMap(i.p+n*.06);let E=U.sunC0.xyz*max(U.sunD.y,0.)*(.5-.5*n.y)*.46*(.3+.7*sh)+U.sunC0.xyz*sat(dot(n,U.sunD.xyz))*sh*sm+U.amb.xyz*PI*(.78+.22*n.y)*ao*(.4+.6*sh)+fireAt(i.p,n,0.)*burstMap(i.p+n*.06);
 var c=alb/PI*E+em;
 if(sp>0.){let rf=reflect(d,n);let F=.05+.6*pow(1.-sat(-dot(n,d)),5.);c+=sp*F*skyL(normalize(vec3f(rf.x,abs(rf.y)+.02,rf.z)))+sp*F*U.sunC0.xyz*sh*sm*pow(sat(dot(rf,U.sunD.xyz)),250.)*6.;}
 return vec4f(min(aerial(c,d,dist,i.p.y),vec3f(3e4)),1);}`;
W_R.march=R_SKY+R_SCAT+R_FIRE+/*wgsl*/`
@group(0) @binding(1) var ts:texture_3d<f32>;
@group(0) @binding(12) var vk:texture_3d<f32>;
@group(0) @binding(2) var tdA:texture_3d<f32>;
@group(0) @binding(3) var nz:texture_3d<f32>;
@group(0) @binding(4) var smpR:sampler;
@group(0) @binding(5) var tdB:texture_3d<f32>;
@group(0) @binding(6) var lt:texture_3d<f32>;
@group(0) @binding(7) var gl:texture_3d<f32>;
@group(0) @binding(8) var oc:texture_3d<f32>;
@group(0) @binding(9) var dep:texture_depth_multisampled_2d;
@group(0) @binding(14) var o:texture_storage_2d<rgba16float,write>;
@group(0) @binding(15) var od:texture_storage_2d<rgba16float,write>;
// billow noise riding on the gas: two overlapping generations, kept at full contrast while they cross-fade
fn nse(p:vec3f,u:vec3f,f:f32)->vec4f{
 let a=(p-textureSampleLevel(tdA,smpL,u,0.).xyz)*U.nA.x;let b=(p-textureSampleLevel(tdB,smpL,u,0.).xyz)*U.nA.w+.37;
 var A=textureSampleLevel(nz,smpR,a,0.);var B=textureSampleLevel(nz,smpR,b,0.);
 if(f>.01){let a2=vec3f(a.x*.8+a.z*.6,a.y,a.z*.8-a.x*.6)*3.3+.19;let b2=vec3f(b.x*.8+b.z*.6,b.y,b.z*.8-b.x*.6)*3.3+.19;
  A.x=mix(A.x,A.x*.60+.40*textureSampleLevel(nz,smpR,a2,0.).x,f);B.x=mix(B.x,B.x*.60+.40*textureSampleLevel(nz,smpR,b2,0.).x,f);
  if(f>.9){let a3=vec3f(a2.z*.6-a2.y*.8,a2.x,a2.y*.6+a2.z*.8)*2.9+.41;let b3=vec3f(b2.z*.6-b2.y*.8,b2.x,b2.y*.6+b2.z*.8)*2.9+.41;A.x+=.20*(textureSampleLevel(nz,smpR,a3,0.).x-.5);B.x+=.20*(textureSampleLevel(nz,smpR,b3,0.).x-.5);}}
 let w=U.nA.y;let r=mix(B,A,w);return (r-.5)/sqrt(w*w+(1.-w)*(1.-w))+.5;}
fn bsp(u:vec3f,n:f32)->vec4f{let x=u*n-.5;let i=floor(x);let f=x-i;let f2=f*f;let f3=f2*f;
 let w0=(1.-f)*(1.-f)*(1.-f)/6.;let w1=(4.-6.*f2+3.*f3)/6.;let w3=f3/6.;let g0=w0+w1;let g1=1.-g0;
 let a=(i-.5+w1/g0)/n;let b=(i+1.5+w3/g1)/n;
 let z0=mix(mix(textureSampleLevel(lt,smpL,vec3f(b.x,b.y,a.z),0.),textureSampleLevel(lt,smpL,vec3f(a.x,b.y,a.z),0.),g0.x),mix(textureSampleLevel(lt,smpL,vec3f(b.x,a.y,a.z),0.),textureSampleLevel(lt,smpL,vec3f(a.x,a.y,a.z),0.),g0.x),g0.y);
 let z1=mix(mix(textureSampleLevel(lt,smpL,vec3f(b.x,b.y,b.z),0.),textureSampleLevel(lt,smpL,vec3f(a.x,b.y,b.z),0.),g0.x),mix(textureSampleLevel(lt,smpL,vec3f(b.x,a.y,b.z),0.),textureSampleLevel(lt,smpL,vec3f(a.x,a.y,b.z),0.),g0.x),g0.y);
 return mix(z1,z0,g0.z);}
fn erB(b:f32,n:f32,m:f32)->f32{ // b: widened occupancy 0..1, carved by billow noise
 let k=.08+(1.-sat((n-.24)/.46))*.84;return sat((b-k)*21.)*max(min(m,1.7),.22)*smoothstep(0.,.04,b);}
fn erode(b:f32,n:f32)->f32{
 let x=smoothstep(0.,.42,b);let k=(1.-sat((n-.22)/.52))*.86;let e=sat((x-k)/(1.-k));return sat(e*3.2)*max(min(b,1.6),.18)*smoothstep(0.,.05,b);}
fn hg(m:f32,g:f32)->f32{return (1.-g*g)/(4.*PI*pow(1.+g*g-2.*g*m,1.5));}
fn phase(m:f32,k:f32)->f32{return mix(hg(m,.78*k),hg(m,-.22*k),.45);}
fn dustCol()->vec3f{let t=U.env.x;if(t==0.){return vec3f(.62,.47,.34);}if(t==1.){return vec3f(.42,.37,.33);}if(t==2.){return vec3f(.80,.77,.72);}if(t==3.){return vec3f(.78,.77,.77);}return vec3f(.38,.31,.25);}
struct S{d:f32,alb:vec3f,e:vec3f,h:f32,v:f32,o:f32};
fn nzl(p:vec3f)->vec4f{return textureSampleLevel(nz,smpR,p,0.);}
// h: size of the local billows, v: how open to the sky this point is
// the dust's own clock and how much of it is left. Heavy grit drops out at once, fine dust hangs for half an hour and more
fn dAge(D:Det)->f32{return max(D.p.w-U.rb0.w,0.);}
// grains of every size, half the mass falling faster than 6 cm a second, out of a bank H metres deep that the daily churning of the air keeps stretching upward
fn dLeft(t:f32)->f32{let H=max(bankH(U.det[0].a.w,0.),60.);let f=t*.06/H;return 1./((1.+pow(f,1.15))*sqrt(1.+t*20./(H*H)))*smoothstep(2.2e5,1.2e5,t);}
// how far the low wind has carried it
fn dRun(t:f32)->vec2f{return windAt(120.).xz*.7*t;}
// dust walls do not grow with the blast for ever: the air is only so deep
fn hk(Rd:f32)->f32{return 1./sqrt(1.+Rd*Rd/3.0e9);}
fn bankH(Rd:f32,t:f32)->f32{return (12.+Rd*hk(Rd)*.055)*1.3*(1.+.5*smoothstep(20.,900.,t));}
fn domeR(D:Det)->f32{let m=1750.*pow(D.a.x/23.,.3333);return .84*m*(1.-exp(-D.a.z/m*1.12));}
fn aux(p:vec3f)->S{var r:S;r.d=0.;r.alb=vec3f(0);r.e=vec3f(0);r.h=0.;r.v=0.;r.o=0.;let up=max(smoothstep(40.,900.,U.cam.y),1.-U.obs3.w);
  for(var i=0;i<i32(U.sim.w);i++){let D=U.det[i];if(D.p.w<0.){continue;}let R=D.a.z;
   let dt=dAge(D);let left=dLeft(dt);let q=p.xz-D.p.xz-dRun(dt);let rr=length(q);
   if(D.a.w>0.&&left>.002){let Rd=D.a.w;let ef=sqrt(max(R*R-D.p.y*D.p.y,0.));let Ro=min(ef,Rd*(1.-.25*exp(-max(ef-Rd,0.)/Rd)));let b=Ro-rr;
    if(b>0.&&p.y<Rd*.3){let w=b/Rd;let fr=rr/Rd;let age=min(dt*U.nB.z,3.);
     // the pattern is carried outward with the spreading dust, so it never streaks or tiles
     let g=q*(Rd/max(Ro,1.))/Rd;let sd0=D.c.w*.137;
     let b1=nzl(vec3f(g*.61+sd0,.31+age*.12)).z;let b2=nzl(vec3f(g.x*1.31-g.y*.94,g.x*.94+g.y*1.31,.67+sd0+age*.25)).x;
     let lob=sat(.5+(b1-.5)*1.5+(b2-.52)*1.15);
     let toe=exp(-w*w*60.);let H=Rd*hk(Rd)*(1.55+.35*step(abs(U.env.x-1.),.5))*(.010+.075*toe*smoothstep(0.,.06,w)*(1.2-fr)+.060*(1.-exp(-w*3.))*(1.-fr*.75)+.034*(1.-exp(-age*1.6)))*(.22+1.55*lob)*(1.+.55*up*smoothstep(.75,.2,fr))
      // the dust has to climb: nothing stands tall the moment the front goes by
      *(1.-exp(-max(R-length(vec2f(rr,D.p.y)),0.)/max(345.,.4*R/D.p.w)*1.5/(1.+Rd/2500.)))+1.;
     let y=p.y/H;
     // coverage thins from a solid skirt to separate tongues and then haze
     let cov=smoothstep(.02,.40,mix(1.02-fr*1.02,.78-fr*1.42,up)+(lob-.5)*1.15)*smoothstep(1.,.86,fr);
     if(y<1.25&&cov>.004){let s=vec3f(g.x,p.y*1.7/Rd-age*.35,g.y)*3.3;
      let n0=nzl(s).x*.48+nzl(s.zyx*2.9+.37).x*.32+nzl(s*8.3).x*.20;let n=(n0-.5)*1.35+.5;
      let b0=(1.-smoothstep(.05,1.2,y))*cov*smoothstep(.3,.2,p.y/Rd)*smoothstep(0.,.03,w)*D.c.y;
      let dn=(erode(b0*.62,n)*smoothstep(0.,.12,b0)*46.*(.35+.65*smoothstep(.2,.6,n))+b0*b0*(mix(.5,.15,up)+.35*(1.-exp(-age*.9))))*left*mix(1.,.55,1.-exp(-age*.7))*U.dom.w*U.sim.z/(U.m0.w*Rd);
      r.h=max(r.h,H*.55);r.o+=dn*max(H*1.1-p.y,0.)*.5/max(U.sunD.y,.2);r.v+=dn*sat(y*.8+.10)*mix(1.,.16+1.04*smoothstep(.34,.64,n),max(up,.75));r.d+=dn;r.alb+=dn*select(dustCol()*(.86+.28*b1)*mix(1.,1.14,up),vec3f(.92),U.env.x==2.);}}}
   if(D.a.w>0.&&D.b.y<1.5&&D.c.y>.05){let Ro=sqrt(max(R*R-D.p.y*D.p.y,0.));let Rf=D.a.w*4.2;let hm=bankH(D.a.w,dt);
    if(left>.002&&rr<min(Ro,Rf)&&p.y<hm){let x=Ro-rr;let ag=x/345.;let s=pow(sat(1.22-rr/Rf),1.4)*smoothstep(1.,.8,rr/Rf);
     let hang=select(select(.0085,.004,U.env.x==3.),0.,U.env.x==2.);let fast=(1.-hang)*exp(-ag/(8.+16.*s));let slow=hang*left*(1.+1.5*exp(-ag/240.));let am0=s*D.c.y*(1.+1.6*exp(-x/45.))*mix(1.,.05+.42*s*s,up);
     if(am0*(fast+slow)>.0003){let dir=q/max(rr,1.);let lq=q-dir*s*75.*(1.-exp(-ag*.8));let sc=48.+D.a.w*.012;
      // broad drifts first: where the dust is deep, where the ground shows through
      let wd=nzl(vec3f(lq.x*.8+lq.y*.6,min(ag,90.)*9.+max(ag-90.,0.)*.6,lq.y*.8-lq.x*.6)/(sc*13.)).z;
      // what hangs on lies in separate low banks with clear air between them
      let am=am0*(fast+slow*mix(1.,3.2*smoothstep(.44,.68,wd),smoothstep(30.,150.,ag)));var wm=.5;if(up>.01){wm=nzl(vec3f(lq.x*.5-lq.y*.87,ag*6.,lq.x*.87+lq.y*.5)/(sc*4.3)+.21).x;}
      // drawn out into streamers by the wind that carried it
      var sk=.5;if(up>.01){sk=nzl(vec3f(dir*1.9+wd*.10,rr/(Rf*1.6)-ag*.004)).z*.6+nzl(vec3f(dir*5.3+wd*.2,rr/(Rf*.7)-ag*.008)+.37).z*.4;}
      let dr=sat(.5+(sk-.5)*2.6+(wd-.5)*.8+(wm-.52)*.6);
      // from the air the front has a ragged, filling-in edge; spray over water and powder snow are thinner than soil
      let edge=x/min(Ro,Rf)+(sk-.5)*.55+(wm-.5)*.22;let lift=mix(1.,smoothstep(.02,.42,edge),up)*select(select(1.,.5,U.env.x==3.),mix(.35,.10,up),U.env.x==2.);
      let hf=min((8.+D.a.w*hk(D.a.w)*.034*s)*(1.-exp(-x/(22.+D.a.w*.016)))*(1.+.35*(1.-exp(-ag*.25))+.25*(1.-exp(-ag/420.)))*(.45+1.15*dr)*mix(1.,.35+1.1*smoothstep(.40,.70,wd),smoothstep(30.,150.,ag))+2.5,hm*.95);
      if(p.y<hf*1.02){let c3=vec3f(lq.x,p.y*1.5-min(ag,60.)*3.-max(ag-60.,0.)*.5,lq.y)/sc;
       let n=nzl(c3*.5).x*.42+nzl(c3.zyx*1.27+.4).x*.33+nzl(c3*3.1).x*.25;
       // a deep bank seen from inside it; from the air it thins to drifts over bare ground
       let y=p.y/hf;
       let dn=am*smoothstep(1.,.2,y)*mix(sat((n-.36)*3.+.2+(dr-.5)*.6),sat(.10+.95*dr*dr+(n-.5)*(.5+1.5*dr)),up)*mix(.060,.026,up)*lift*U.dom.w*U.sim.z/(U.m0.w*1.5);
       if(dn>0.){r.h=max(r.h,hf*.5);r.o+=dn*(hf-p.y)*.45/max(U.sunD.y,.2);r.v+=dn*sat(y+.1);r.d+=dn;r.alb+=dn*select(dustCol()*(.88+.24*wm),vec3f(.92),U.env.x==2.);}}}}}
  // a burst in shallow water: the shock leaves damp sea air cold behind it and a smooth dome of mist stands there for a few seconds
  if(D.b.y>1.5&&D.b.y<2.5&&D.p.w<7.){let t=D.p.w;let rd=domeR(D);let q=(p-vec3f(D.p.x,.34*rd,D.p.z))/vec3f(rd,rd*.74,rd);let l=length(q);
   if(l<1.04&&p.y>0.){let n=nzl(p/(rd*1.3)+D.c.w).x*.6+nzl(p.zyx/(rd*.42)+.3).x*.4;let gone=smoothstep(2.2,6.,t);let on=smoothstep(.25,.8,t)*smoothstep(.42,.60,U.env.y);
    let ed=smoothstep(1.+.05*(n-.5),.93+.05*(n-.5)-.12*smoothstep(.2,-.45,q.y),l);let w=ed*on*mix(1.,smoothstep(gone-.12,gone+.22,n*.9+.12*l),smoothstep(0.,.15,gone))*(1.-gone*gone);
    if(w>.003){let dn=w*mix(.7,1.2,smoothstep(.4,.95,l))*mix(24.,3.,smoothstep(0.,.6,gone))/rd*U.dom.w*U.sim.z/(U.m0.w*1.5);r.h=max(r.h,rd*.12);r.o+=dn*rd*.55*max(1.-l,0.)/max(U.sunD.y,.3);r.v+=dn*sat(.45+.55*q.y+.3*l);r.d+=dn;r.alb+=dn*vec3f(.985);}}}
  if(D.b.w>0.){let dv=p-D.p.xyz;let dd=length(dv)/R;
   if(dd<.97&&p.y>0.){let s=p/(R*.55+400.);let n=textureSampleLevel(nz,smpR,s,0.).z;let n3=textureSampleLevel(nz,smpR,s.zxy*3.1+.3,0.).x;let s1=vn2(vec2f(p.y/170.,7.3+D.c.w))*.55+vn2(vec2f(p.y/610.,1.7))*.45;let hy=(.85+.15*sin(p.y/(260.+.06*R)+n*9.))*mix(2.6*smoothstep(.50,.80,s1+.22*(n-.5)+.10*(n3-.5)),1.,smoothstep(.60,.90,U.env.y));
    let sh=smoothstep(.97,.92,dd)*smoothstep(.45,.80,dd);let dn=D.b.w*sh*sat((n-.50)*3.4+(n3-.5)*1.3+.20)*hy*.6*exp(-max(p.y-2500.,0.)/2600.)*abs(U.m1.y)/R;r.d+=dn;r.v+=dn*.8;r.alb+=dn*vec3f(.98);}}
  if(D.p.y>45e3&&D.p.y<1.5e5){let dd=distance(p,D.p.xyz)/max(R,1.);let kx=(dd-.93)/.05;let k=exp(-kx*kx)*step(45e3,p.y)*exp(-D.p.w*.02);r.e+=vec3f(1.,.10,.08)*k*.004*exp(-D.p.w*.03)*(.5+.9*vn3(normalize(p-D.p.xyz)*5.))/R*U.m0.x;}
  // where the shock of a huge bomb runs up into the thin air it makes the air itself shine: green near 100 km, red above
  if(D.a.x>2e5&&D.g.y>=0.&&D.p.y<45e3&&p.y>52e3){let dd=distance(p,D.p.xyz)/max(R,1.);let kx=(dd-.91)/.050;let hi=smoothstep(52e3,105e3,p.y)*exp(-max(p.y-210e3,0.)/60e3);
   let e0=normalize(p-D.p.xyz);let n0=vn3(e0*vec3f(17.,4.,17.)+vec3f(0.,D.p.w*.01,0.))*.6+vn3(e0*vec3f(46.,9.,46.))*.4;let n=smoothstep(.22,.80,n0);let cg=mix(vec3f(.16,1.,.42),vec3f(1.,.055,.07),smoothstep(84e3,122e3,p.y));
   r.e+=cg*(exp(-kx*kx)+.035*smoothstep(1.,.5,dd))*hi*(.25+1.4*n)*exp(-max(R-70e3,0.)/1.15e5)*4.4e-7;}
 }
 let pc=pil(p);if(pc>.002){let dn=pc*6.5/U.cap.w*U.dom.w*U.sim.z/(U.m0.w*1.5);r.d+=dn;r.v+=dn*.95;r.alb+=dn*vec3f(.985);}
 if(r.d>0.){r.alb/=r.d;r.v/=r.d;}return r;}
// ice caps: where the rising cloud lifts a damp layer, the lifted part turns to a thin smooth white hood that hugs the top.
// Away from the cloud the layer is not lifted, so nothing shows there. Takes really damp air
fn pil(p:vec3f)->f32{let Rc=U.cap.w;if(Rc<60.||U.env.y<.55){return 0.;}let q=(p.xz-U.cap.xy)/Rc;let rr=length(q);if(rr>1.45){return 0.;}
 let hood=U.cap.z/Rc+.09-.60*(1.-sqrt(max(1.-rr*rr/2.1,0.)));var s=0.;
 for(var k=0;k<5;k++){let Hk=array<f32,5>(2900.,5200.,8300.,12200.,17000.)[k]*(.9+.2*h11(f32(k)*3.1+U.det[0].c.w))/Rc;let A=U.cap.z/Rc-Hk;if(A<-.25||A>1.25||Hk<1.4){continue;}
  let d0=hood-Hk;let up=.5*(d0+sqrt(d0*d0+.006));let th=.026+.020*rr;let e=(p.y/Rc-Hk-up)/th;if(abs(e)>2.6){continue;}
  let n=nzl(vec3f(q*.27,f32(k)*.23+U.sim.y*.002)).z;
  s+=exp(-e*e)*smoothstep(.05,.30,up)*smoothstep(1.4,.75,rr)*smoothstep(1.2,.45,A)*(.45+.9*smoothstep(.35,.62,n));}
 return s*smoothstep(.55,.82,U.env.y);}
// the cloud layer: thickness of cloud per metre, and how high in the layer
fn wx(p:vec3f,t:f32,fine:bool)->f32{let h=(p.y-U.cl.y)/U.cl.z;if(h<=0.||h>=1.){return 0.;}let B=clBlow(p);let q=p.xz-B.o;var c=clF(q)*B.k;c=sat(c+B.g*.40*smoothstep(0.,.35,c+.25*U.env.y)*(1.-h)*B.k);if(c<.02){return 0.;}
 let dk=U.cl2.x>1.5;let hh=h/select(.30+.70*c,.55+.45*c,dk);let pr=smoothstep(0.,select(.10,.16,dk),h)*smoothstep(1.,select(.55,.70,dk),hh);let b=c*pr;if(b<.02){return 0.;}
 let w=vec3f(q.x-U.env.z*U.sim.y*1.25,p.y*1.15,q.y-U.env.w*U.sim.y*1.25);let w2=vec3f(w.x*.8+w.z*.6,w.y+w.x*.21,w.z*.8-w.x*.6);var n=nzl(w2/1700.).x;if(fine){n=n*.50+nzl(w.zxy/610.+.3).x*.30+nzl(w2/430.).x*.20;} // turned against each other and topped with a fine layer, so the grid of the noise never shows as ribs
 return select(.034,.026,dk)*sat((smoothstep(0.,select(.50,.62,dk),b)-(1.-sat((n-.22)/.5))*select(.80,.82,dk))*2.6)*smoothstep(1.,.6,t/(85e3+U.cam.y*6.))*mix(1.,smoothstep(2.4e5,1.2e5,length(p.xz)),smoothstep(3e4,8e4,U.cam.y))*smoothstep(2.6e5,9e4,U.cam.y);} // seen from space the painted weather of the globe carries on where this stops
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){
 if(any(vec2f(id.xy)>=U.res.zw)){return;}
 let uv=(vec2f(id.xy)+.5+(vec2f(U.cam.w*0.+fract(U.pcam.w*.7549),fract(U.pcam.w*.5698))-.5)*.9)/U.res.zw;
 let nd=vec2f(uv.x*2.-1.,1.-uv.y*2.);let rd=U.cf.xyz+U.cr.xyz*nd.x+U.cu.xyz*nd.y;let rl=length(rd);let dl=rd/rl;let d=g2e(dl); // dl: level with the ground here, d: straight space
 let z=textureLoad(dep,vec2i((vec2f(id.xy)+.5)/U.res.zw*U.res.xy),0);let sd=select(1e9,U.cf.w/max(z,1e-12)*rl,z>1e-9);
 let ro=U.ce.xyz;let L=U.dom.w*U.sim.z;let h=U.dom.w;
 var T=1.;var C=vec3f(0);var md=0.;var mw=0.;var mv=vec3f(0);var vg=vec3f(0);
 if((U.sim.w<.5&&U.cl2.x<.5)||U.gy.x>2.){ // nothing in the air, or no air left
 textureStore(o,id.xy,vec4f(0,0,0,1));textureStore(od,id.xy,vec4f(999.,min(sd,6e4*DSC())/DSC(),0,0));return;}
 let iv=1./(d+vec3f(1e-7));let old=U.lt.w;let a=(U.be0.xyz-ro)*iv;let b=(U.be1.xyz-ro)*iv;
 var d0=max(max(min(a.x,b.x),min(a.y,b.y)),max(min(a.z,b.z),0.));var d1=min(min(max(a.x,b.x),max(a.y,b.y)),max(a.z,b.z));if(d1<=d0||U.sim.w<.5){d0=1e9;d1=-1.;}
 var xi:array<vec3f,20>;var xn=0;var x0=1e9;var x1=-1.;var ft=1e9;var fe=vec3f(0);var fa=0.;
 for(var i=0;i<i32(U.sim.w);i++){let D=U.det[i];if(D.p.w<0.){continue;}let oc=ro-D.p.xyz;
  let dt=dAge(D);let left=dLeft(dt);let oq=oc.xz-dRun(dt);
  if(D.a.w>0.&&left>.002){let Rd=D.a.w;let q=oq;let A=dot(d.xz,d.xz)+1e-9;let B=dot(q,d.xz);let top=Rd*.3;let Rw=Rd*(1.+top/RE);let k=B*B-A*(dot(q,q)-Rw*Rw);
   let yy=layr(0.,top,dl);let y0=yy.x;let y1=yy.y;
   if(k>0.&&D.c.y>0.){let s=sqrt(k);let t0=max((-B-s)/A,y0);let t1=min((-B+s)/A,y1);if(t1>t0&&t0<sd){x0=min(x0,t0);x1=max(x1,t1);xi[xn]=vec3f(t0,t1,Rd*mix(.0105,.0065,smoothstep(.05,.7,abs(dl.y))));xn++;}}}
  if(D.a.w>0.&&D.b.y<1.5&&D.c.y>.05&&left>.002&&(U.env.x!=2.||dt<240.)){let Ro=sqrt(max(D.a.z*D.a.z-D.p.y*D.p.y,0.));let Rf=min(D.a.w*4.2,Ro);let q=oq;let A=dot(d.xz,d.xz)+1e-9;let B=dot(q,d.xz);let k=B*B-A*(dot(q,q)-Rf*Rf*1.01);let hm=bankH(D.a.w,dt);
   let yy=layr(-60.,hm,dl);let y0=yy.x;let y1=yy.y;
   if(k>0.&&Ro>1.){let s=sqrt(k);let t0=max((-B-s)/A,y0);let t1=min((-B+s)/A,y1);if(t1>t0&&t0<sd){x0=min(x0,t0);x1=max(x1,t1);xi[xn]=vec3f(t0,t1,-hm*.13/max(abs(dl.y),.02));xn++;}}}
  if(D.b.y>1.5&&D.b.y<2.5&&D.p.w<7.){let rd=domeR(D);let sc=vec3f(1.,1./.74,1.);let o1=(ro-vec3f(D.p.x,.34*rd,D.p.z))*sc;let d1=d*sc;let A=dot(d1,d1);let B=dot(o1,d1);let k=B*B-A*(dot(o1,o1)-1.09*rd*rd);
   if(k>0.){let s=sqrt(k);let t0=max((-B-s)/A,0.);let t1=(-B+s)/A;if(t1>t0&&t0<sd){x0=min(x0,t0);x1=max(x1,t1);xi[xn]=vec3f(t0,t1,rd*.018);xn++;}}}
  if(D.b.w>0.||D.p.y>45e3||(D.a.x>2e5&&D.p.w<700.)){let B=dot(oc,d);let k=B*B-dot(oc,oc)+D.a.z*D.a.z;if(k>0.){let s=sqrt(k);let t0=max(-B-s,0.);let t1=-B+s;if(t1>t0&&t0<sd){x0=min(x0,t0);x1=max(x1,t1);xi[xn]=vec3f(t0,t1,D.a.z*select(.034,.05,D.p.y>45e3||D.a.x>2e5));xn++;}}}
  if(D.d.y>0.){let R=D.d.x;let B=dot(oc,d);let k=B*B-dot(oc,oc)+R*R;if(k>0.){let t=max(-B-sqrt(k),0.);if(t<ft&&-B+sqrt(k)>0.){let p=(oc+d*t)/R;
    let n=vn3(p*5.+D.c.w)*.6+vn3(p*13.+D.c.w)*.4;let mu=sat(-dot(p,d));ft=t;fa=sat(D.c.z*1.25/max(D.p.w,1e-4)-1.)*smoothstep(0.,.12,mu);fa=min(fa,1.);
    fe=bb(D.d.y)*min(emis(D.d.y*(.86+.28*n)*(.75+.25*sqrt(mu))),2.5e4);if(D.p.w<.03&&D.e.x>4.5){fe=mix(vec3f(.93,.97,1.06)*9000.*(.45+1.1*n)*(.8+.5*pow(1.-mu,2.)),fe,smoothstep(.002,.03,D.p.w));}}}}
 }
 if(U.cap.w>60.&&U.sim.w>.5&&U.env.y>.55){let oc=ro-bend(vec3f(U.cap.x,U.cap.z-.35*U.cap.w,U.cap.y));let R=1.5*U.cap.w;let B=dot(oc,d);let k=B*B-dot(oc,oc)+R*R;if(k>0.){let s=sqrt(k);let t0=max(-B-s,0.);let t1=-B+s;if(t1>t0&&t0<sd){x0=min(x0,t0);x1=max(x1,t1);xi[xn]=vec3f(t0,t1,U.cap.w*.035);xn++;}}}
 // the cloud layer
 var cA=1e9;var cB=-1.;if(U.cl2.x>.5){let yy=layr(U.cl.y,U.cl.y+U.cl.z,dl);cA=yy.x;cB=yy.y;
  cB=min(cB,85e3+U.cam.y*6.);if(U.cam.y>2.6e5||(U.cam.y>8e4&&cA<1e8&&length(unb(ro+d*cA).xz)>2.6e5)){cB=-1.;}if(cB<=cA||cA>=sd){cA=1e9;cB=-1.;}else{x0=min(x0,cA);x1=max(x1,cB);}}
 let te=min(max(d1,x1),sd);var t=min(d0,x0);if(ft<te&&ft<1e8){t=min(t,ft);}
 let mu=dot(d,U.sunD.xyz);let ph=vec3f(phase(mu,1.),phase(mu,.5),phase(mu,.25));
 let ign=fract(52.9829189*fract(dot(vec2f(id.xy),vec2f(.06711056,.00583715)))+U.pcam.w*.61803399);
 // lightning in the ash: three places at a time, each a few flickers long
 var lg:array<vec4f,3>;if(U.vo.z>0.){for(var k=0;k<3;k++){let tk=U.cam.w*2.1+f32(k)*.41;let b=floor(tk)*7.3+f32(k)*31.;let f=fract(tk);let a=h11(b)*6.283;let w=max(U.cap.w,U.det[0].a.y*1.5);
  lg[k]=vec4f(U.cap.x+cos(a)*w*sqrt(h11(b+1.)),max(U.cap.z,U.vo.x+w)*(.25+.7*h11(b+2.)),U.cap.y+sin(a)*w*sqrt(h11(b+1.)),U.vo.z*step(h11(b+3.),.62)*(exp(-f*16.)+.8*exp(-abs(f-.22)*40.)+.5*exp(-abs(f-.37)*50.)));}}
 let K=U.m0.w/L;var first=true;let steps=i32(U.m0.z);let fb=U.amb.w;
 var cf=0;var ls=0.;let lh=1.;
 // the dust's shadows: how much has been added to the picture since they were last looked up, what was found near by and further off, how many look-ups so far
 var sa=1.;var sh=vec2f(0.);var sn=0;let gv=U.cam.y<60.;
 for(var i=0;i<steps;i++){
  if(t>=te||T<.012){break;}var cl1=false;
  let p=unb(ro+d*t);let u0=(p-U.dom.xyz)/L;let ind=all(u0>vec3f(0))&&all(u0<vec3f(1))&&t<=d1;
  var upo=-1.;var dno=-1.;var st=1e9;var dn=0.;var alb=vec3f(0);var em=vec3f(0);var od1=0.;var sv=1.;var gw=vec3f(0);vg=vec3f(0);
  if(ind){
   let c=textureSampleLevel(oc,smpL,u0,0.);
   if(c.x<.004){st=h*select(5.,3.,old>0.);}else{
    st=max(h*.62,t*.0016);
    // where this gas was when the fluid was last solved
    vg=textureSampleLevel(vk,smpL,u0,0.).xyz;let pw=p-vg*U.smp.w;let u=(pw-U.dom.xyz)/L;
    var s=vis(textureSampleLevel(ts,smpL,u,0.),u.y);s.w*=lh;let hot=smoothstep(.7,2.4,s.w);let m=s.y+s.z;let bt=m+.55*hot;
    var l=bsp(u,U.sim.z*.5);
    let ed=smoothstep(.5,.43,length(u.xz-.5))*smoothstep(1.,.93,u.y)*smoothstep(-.001,.05,u.y+step(U.dom.y,1.));
    if(l.z*ed>mix(.10,.003,old)){
     let n=nse(pw,u,1.);var dd=erB(l.z*ed,n.x,bt);if(old>0.){dd=mix(dd,min(bt,1.7)*ed*(.30+1.4*smoothstep(.28,.72,n.x)),old);} // an old cloud has no skin any more: it is as thick as there is stuff in it
     dd*=min(thin(p.y)*4.,1.);if(dd>.0004){dn=dd;
      od1=l.x;sv=l.y;gw=textureSampleLevel(gl,smpL,u,0.).xyz*lh*lh;
      let q=pw+U.sunD.xyz*h*1.5;let uq=(q-U.dom.xyz)/L;let l2=textureSampleLevel(lt,smpL,uq,0.).z;
      let cre=smoothstep(.22,.60,n.x);sv*=.20+.80*cre;
      let n2=nse(q,uq,.6);od1=od1*.8+erB(l2,n2.x,m)*h*K*2.6+(1.-cre)*.9;
      // the next billow over throws a shadow of its own, crisper than the grid can: look for it three times as far out
      if(T>.05){let q3=pw+U.sunD.xyz*h*4.6;let u3=(q3-U.dom.xyz)/L;od1+=erB(textureSampleLevel(lt,smpL,u3,0.).z,nse(q3,u3,0.).x,m)*h*K*3.4;}
      // which way is open: the sky lights what can see it from above, sea and land throw a little back from below
      upo=textureSampleLevel(lt,smpL,u+vec3f(0.,3.2*h/L,0.),0.).y;dno=textureSampleLevel(lt,smpL,u-vec3f(0.,3.2*h/L,0.),0.).y;
      // What colour it is follows from what is in it. ka: how much is swallowed for every bit that is scattered, added up over soil, bomb vapour, soot, water and brown nitrogen dioxide
      let Z=U.det[0];let y1=sat(p.y/max(U.cap.z,Z.a.y*2.));let air=(1.-Z.b.z)*(1.-Z.f.w);
      let own=sat(s.x*5.)*.6+.4*hot+.35*smoothstep(.45,.75,y1); // share of the gas that has been through the fireball
      var dc=mix(dustCol(),vec3f(.60,.52,.45),sat(own*1.3)*air);dc=mix(dc,Z.f.xyz,Z.f.w*mix(.45,1.,smoothstep(.2,1.5,p.y/max(Z.a.y,1.))));
      // no two handfuls are alike: streaks of darker soil and soot, drawn out by the flow because they are carried along with it
      let mot=smoothstep(.34,.66,n.z*.62+n.y*.38);let cr=1.-cre;
      let sy=s.y+.012;var ka=sy*(1.-dc)/dc*(.70+1.55*mot+1.2*cr)+s.z*.010;let zm=s.z*mix(1.,.28,smoothstep(8e3,15e3,p.y));
      if(Z.f.w<.01){ka+=sy*vec3f(.05,.30,.95)*min(own,1.)*(.7+.6*n.y);} // 5000 tons of nitrogen oxides for every megaton, which take out blue
      alb=1./(1.+ka/(s.y+zm+.012)); // high up it is ice: the same water in fewer, larger grains covers less of the dirt
      let Te=s.w*(.40+1.02*smoothstep(.15,.78,n.x))*mix(.70,1.20,smoothstep(.36,.64,n.z));var ec=bb(Te);let hi=smoothstep(45e3,62e3,p.y);ec=mix(ec,vec3f(.35,1.1,.55),hi*.7);
      em=ec*min(emis(Te),6e3);
     }}}
  }
  if(!ind&&t>=d0&&t<d1){st=h*select(1.5,3.,old>0.);}
  // dust rings and shells: step only as finely as the ones this point is inside
  var ast=1e9;var nx=1e9;for(var k=0;k<xn;k++){let q=xi[k];if(t>=q.x&&t<=q.y){ast=min(ast,select(q.z,min(max(6.,t*.035),max(-q.z,2.)),q.z<0.));}else if(t<q.x){nx=min(nx,q.x-t+1.+ign*select(q.z,min(max(6.,q.x*.035),-q.z),q.z<0.));}}
  if(ast<1e8){let a=aux(p);let some=a.d>0.||any(a.e>vec3f(0));st=min(st,max(ast*select(3.2,select(1.,1.+2.*smoothstep(.5,.05,T),gv),some),min(t*.005,ast*3.)));if(some){
    if(a.d>0.){let nd=dn+a.d;alb=(alb*dn+a.alb*a.d)/nd;if(a.h>0.&&T>.04){ // light it: how much dust lies between here and the sun
       let k=K*1.5;var o2=a.o*k; // from inside it the height above is enough, from the air sample the billows
       if(U.cam.y>40.||U.obs3.w<.5){let l1=a.h*.45;let l2=a.h*1.3;
        // looking up a shadow costs as much as the dust itself. A new one only when this stretch adds something you could see, near and far in turn
        sa+=T*(1.-exp(-a.d*K*1.5*ast));if(sa>.05){sa=0.;if(sn==0||(sn&1)==1){sh.x=aux(p+U.sunD.xyz*l1).d;}if((sn&1)==0){sh.y=aux(p+U.sunD.xyz*l2).d;}sn++;}
        o2=mix(o2,((a.d*.35+sh.x)*l1+sh.y*l1*1.3)*k*2.6+a.o*k*.30,max(smoothstep(40.,300.,U.cam.y),1.-U.obs3.w));}
       let w=a.d/nd;od1=mix(od1,min(o2,7.),w);sv=mix(sv,mix(.22+.78*a.v,.07+.80*a.v*a.v,1.-U.obs3.w),w);}else if(dn<.001){od1=.5;sv=.8;}dn=nd;}
    C+=T*a.e*st;}}
  let cs=min(max(U.cl.z*.06,t*.013),max((cB-cA)*.2,20.));
  if(t<cA){nx=min(nx,cA-t+cs*(.05+1.65*ign)); // the random start has to cover a whole step, or the steps line up as ribs
  }else if(t<=cB){let w=wx(p,t,t<4e4);
   // these clouds turn solid within a few tens of metres: on touching one, go back and come in again with short steps
   if(w>0.&&cf==0&&dn<.0005&&ls>0.){cf=7;t=max(t-ls*.85,cA);ls=0.;continue;}
   if(cf>0){cf--;if(w>0.){cf=max(cf,3);}st=min(st,cs*.24);}else{st=min(st,cs*1.7);}cl1=true;
   if(w>0.){let a=w/(K*1.5);let nd=dn+a;let f=a/nd;let hf=(p.y-U.cl.y)/U.cl.z;let L0=U.cl.z*.16;var o2=w*L0*.5;
    if(T>.06){let jl=fract(ign*7.31+f32(i)*.618);o2+=wx(p+U.sunD.xyz*L0*(.45+1.1*jl),t,true)*L0*1.3+wx(p+U.sunD.xyz*L0*(1.7+2.4*jl),t,false)*L0*2.6;} // at fixed distances the shadows would be copies of the edges, one behind the othero2+=max(select(.45,.8,U.cl2.x>1.5)-hf,0.)*U.cl.z*w*.25/max(U.sunD.y,.25);
    alb=mix(alb,vec3f(.992)*mix(1.,.55,U.cl2.w*.8),f);od1=mix(od1,o2*.8,f);sv=mix(sv,.38+.62*hf,f);dn=nd;}}
  // a ray that starts on the box wall can round to just outside it: always creep in, never leap ahead
  if(!ind&&d1>d0&&t<d0+h){st=min(st,max(d0-t,0.)+h*.3);}
  st=min(st,nx);if(st>1e8){st=h*4.;}
  // whatever happens, the remaining samples must reach the far side
  let fr=f32(i)/f32(steps);st=max(st,(te-t)/f32(steps-i)*smoothstep(.45,.85,fr));
  if(first){st*=ign;first=false;if(dn>0.){t+=max(st,h*.05);continue;}}
  if(ft<=t+st&&fa>0.){C+=T*fe*fa;md+=T*fa*ft;mw+=T*fa;T*=1.-fa;fa=0.;if(T<.012){break;}}
  if(dn>.0005){
   let sg=dn*K*1.5;let tr=exp(-sg*st);
   let sc=mix(U.sunC0.xyz,U.sunC1.xyz,sat(p.y/14000.));
   let ms=exp(-od1)*ph.x+.42*exp(-od1*.35)*ph.y+.17*exp(-od1*.11)*ph.z;
   var Li=sc*ms*(.5+.5*alb)*alb*1.9;
   if(upo<0.){Li+=alb*mix(U.amb.xyz,vec3f(dot(U.amb.xyz,vec3f(.3,.5,.2))),.45)*(.14+.80*sv)+alb*U.sunC0.xyz*max(U.sunD.y,0.)*fb*.20*exp(-max(p.y,0.)/(L*.5));}
   else{let cr=.35+.65*sv;let df=clamp(upo-dno,-.5,.5);Li+=alb*mix(U.amb.xyz,vec3f(dot(U.amb.xyz,vec3f(.3,.5,.2))),.30)*(.07+.62*sv*(.55+.9*(df+.5))+.16*upo*cr)+alb*(U.sunC0.xyz*max(U.sunD.y,0.)+U.amb.xyz)*fb*.34*(.5-df)*cr*exp(-max(p.y,0.)/(L*.5));}
   Li+=alb*gw*.8+alb*fireAt(p,vec3f(0,1,0),8.)*.075*(.35+.65*sv);
   if(U.env.x==1.||U.env.x==4.){for(var k=0;k<i32(U.sim.w);k++){let D=U.det[k];if(D.b.y<1.5&&D.p.w>2.){
     Li+=alb*vec3f(1.,.34,.09)*.013*smoothstep(2.,20.,D.p.w)*smoothstep(1500.,400.,D.p.w)*smoothstep(D.d.z*1.3,D.d.z*.2,length(p.xz-D.p.xz))*exp(-max(p.y,0.)/(D.d.z*.35));}}}
   if(U.cl2.x>1.5&&p.y<U.cl.y+U.cl.z&&p.y>U.cl.y){Li+=alb*U.amb.xyz*.35;}
   if(U.vo.z>0.){let w=max(U.cap.w,U.det[0].a.y*1.5)*.16;for(var k=0;k<3;k++){let x=distance(p,lg[k].xyz)/w;Li+=alb*vec3f(.60,.68,1.)*lg[k].w*9.*exp(-x*.7)/(.12+x*x);}}
   Li+=em;
   let w=T*(1.-tr);C+=w*Li;md+=w*t;mw+=w;mv+=w*vg;T*=tr;
  }
  ls=select(0.,st,cl1&&dn<.0005);t+=st;
 }
 if(fa>0.&&ft<te){C+=T*fe*fa;md+=T*fa*ft;mw+=T*fa;T*=1.-fa;}
 let m=select(min(te,1e4*DSC()),md/max(mw,1e-5),mw>.002);
 if(T<.012){C/=1.-T;T=0.;} // the last percent would still let the disc of the sun through
 if(T<.999){let y=unb(ro+d*m).y;let hA=smoothstep(150.,2500.,U.cam.y);var X=extT(m,U.cam.y,y);var A=airL(hzd(dl))*(1.-X);
  // only the air between the eye and the cloud may shine in front of it. The sky map holds all of the air as far as the ground or space, so from up here its horizon would shine through
  if(hA>0.){let p0=vec3f(0.,RE+max(U.cam.y,2.),0.);let bM=4.2e-6*(1.+3.*U.env.y*U.env.y);var s=SC(vec3f(0),vec3f(1.));var l=vec3f(0);
   if(U.sl.w>0.){s=scat(p0,dl,U.sl.xyz,bM,6,m);l=s.L*U.sunT.w*U.sl.w*vec3f(1.02,.99,1.);}
   if(U.sunC0.w>.5){s=scat(p0,dl,e2g(U.sunD.xyz),bM,6,m);l+=s.L*U.sunD.w*vec3f(1.02,.99,1.)*exp(-U.cam.y/2e5);}
   X=mix(X,s.T,hA);A=mix(A,l,hA);}
  C=C*X+A*(1.-T);}
 textureStore(o,id.xy,vec4f(min(C,vec3f(3e4)),T));var sm=vec2f(0);if(mw>.002){let P=ro-U.ce.xyz+d*m;let q0=U.pvp*vec4f(P,1);let q1=U.pvp*vec4f(P-mv/mw*U.sim.x,1);if(q0.w>0.&&q1.w>0.){sm=clamp((q1.xy/q1.w-q0.xy/q0.w)*vec2f(.5,-.5),vec2f(-.1),vec2f(.1));}}
 textureStore(od,id.xy,vec4f(min(m,6e4*DSC())/DSC(),min(sd,6e4*DSC())/DSC(),sm));}`;
// a clear view, for the moments before the cloud's own shader is ready
W_R.blank=/*wgsl*/`
@group(0) @binding(1) var o:texture_storage_2d<rgba16float,write>;
@group(0) @binding(2) var od:texture_storage_2d<rgba16float,write>;
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){if(any(vec2f(id.xy)>=U.res.zw)){return;}textureStore(o,id.xy,vec4f(0.,0.,0.,1.));textureStore(od,id.xy,vec4f(999.,6e4,0.,0.));}`;
W_R.taa=/*wgsl*/`
@group(0) @binding(1) var cur:texture_2d<f32>;
@group(0) @binding(2) var dp:texture_2d<f32>;
@group(0) @binding(3) var his:texture_2d<f32>;
@group(0) @binding(4) var sm:sampler;
@group(0) @binding(5) var o:texture_storage_2d<rgba16float,write>;
@group(0) @binding(6) var<storage,read> ex:array<f32,4>;
fn tm(c0:vec4f)->vec4f{let c=vec4f(c0.xyz*clamp(ex[0],1e-5,1e3),c0.w);return vec4f(c.xyz/(1.+max(c.x,max(c.y,c.z))),c.w);}
fn itm(c:vec4f)->vec4f{return vec4f(c.xyz/max(1.-max(c.x,max(c.y,c.z)),1e-4)/clamp(ex[0],1e-5,1e3),c.w);}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){
 let S=vec2i(U.res.zw);let i=vec2i(id.xy);if(any(i>=S)){return;}
 let c=tm(textureLoad(cur,i,0));var m1=vec4f(0);var m2=vec4f(0);let dz=textureLoad(dp,i,0);var ws=0.;
 // only neighbours that end on the same surface count: haze in front of a leaf must not mix with haze in front of the sky behind it
 for(var y=-1;y<2;y++){for(var x=-1;x<2;x++){let j=clamp(i+vec2i(x,y),vec2i(0),S-1);let s=tm(textureLoad(cur,j,0));let g=textureLoad(dp,j,0).y;let w=step(abs(g-dz.y),.35*min(g,dz.y)+.01);m1+=s*w;m2+=s*s*w;ws+=w;}}
 m1/=ws;let sg=sqrt(max(m2/ws-m1*m1,vec4f(0)));
 let uv=(vec2f(i)+.5)/vec2f(S);let nd=vec2f(uv.x*2.-1.,1.-uv.y*2.);let d=g2e(normalize(U.cf.xyz+U.cr.xyz*nd.x+U.cu.xyz*nd.y));
 let q=U.pvp*vec4f(d*dz.x*DSC(),1);let pu=vec2f(q.x/q.w*.5+.5,.5-.5*q.y/q.w)+dz.zw;
 // where the last frame did not reach (the edge of a shaking or turning view) take the nearest of it, held to what is around here now, rather than one noisy sample that shows as a band
 var r=c;if(q.w>0.){let ins=all(pu>vec2f(0))&&all(pu<vec2f(1));let pc=clamp(pu,vec2f(.5)/vec2f(S),vec2f(1)-vec2f(.5)/vec2f(S));var h=tm(textureSampleLevel(his,sm,pc,0.));h=clamp(h,m1-sg*1.5-.003,m1+sg*1.5+.003);r=mix(h,c,select(.3,.12,ins));}
 textureStore(o,id.xy,max(itm(r),vec4f(0)));}`;
/* The finished picture is averaged over time, so that bricks, blinds, leaves and thin edges smaller than a pixel hold still instead of glittering as the view moves.
   Every spot is looked up where the last frame had it: by the depth of the ground or wall there, or of the cloud where a cloud hides it. What it finds is held to the colours that surround the spot now, so nothing drags a trail.
   par: 1 when there is a last frame, how much of the new picture goes in when the view stands still, and when it moves, - */
W_R.still=W_R.fs+/*wgsl*/`
@group(0) @binding(1) var cur:texture_2d<f32>;
@group(0) @binding(2) var old:texture_2d<f32>;
@group(0) @binding(3) var dep:texture_depth_multisampled_2d;
@group(0) @binding(4) var sm:sampler;
@group(0) @binding(5) var<storage,read> EX:array<f32,4>;
@group(0) @binding(6) var vo:texture_2d<f32>;
@group(0) @binding(7) var vd:texture_2d<f32>;
@group(0) @binding(8) var<uniform> par:vec4f;
fn lum(c:vec3f)->f32{return max(c.x,max(c.y,c.z));}
fn tmp(c:vec3f)->vec3f{let k=clamp(EX[0],1e-5,1e3);return c/(1.+lum(c)*k);}
fn unt(c:vec3f)->vec3f{let k=clamp(EX[0],1e-5,1e3);return c/max(1.-lum(c)*k,1e-3);}
fn ycc(c:vec3f)->vec3f{return vec3f(.25*c.x+.5*c.y+.25*c.z,.5*c.x-.5*c.z,-.25*c.x+.5*c.y-.25*c.z);}
fn rgb(c:vec3f)->vec3f{let t=c.x-c.z;return vec3f(t+c.y,c.x+c.z,t-c.y);}
// the last picture between its pixels, by a curve that keeps it sharp however often it is moved
fn look(uv:vec2f,S:vec2f)->vec3f{let p=uv*S;let c=floor(p-.5)+.5;let f=p-c;let w0=f*(-.5+f*(1.-.5*f));let w1=1.+f*f*(-2.5+1.5*f);let w2=f*(.5+f*(2.-1.5*f));let w3=f*f*(-.5+.5*f);let w=w1+w2;
 let a=(c-1.)/S;let b=(c+w2/w)/S;let d=(c+2.)/S;
 var r=vec4f(textureSampleLevel(old,sm,vec2f(b.x,a.y),0.).xyz,1.)*(w.x*w0.y)+vec4f(textureSampleLevel(old,sm,vec2f(a.x,b.y),0.).xyz,1.)*(w0.x*w.y)+vec4f(textureSampleLevel(old,sm,b,0.).xyz,1.)*(w.x*w.y)+vec4f(textureSampleLevel(old,sm,vec2f(d.x,b.y),0.).xyz,1.)*(w3.x*w.y)+vec4f(textureSampleLevel(old,sm,vec2f(b.x,d.y),0.).xyz,1.)*(w.x*w3.y);
 return max(r.xyz/r.w,vec3f(0.));}
@fragment fn fs(@builtin(position) q:vec4f)->@location(0) vec4f{let i=vec2i(q.xy);let S=vec2i(U.res.xy);let c0=min(textureLoad(cur,i,0).xyz,vec3f(6e4));if(par.x<.5){return vec4f(c0,1.);}
 let c=ycc(tmp(c0));var m=vec3f(0);var s=vec3f(0);var z=0.;
 for(var y=-1;y<2;y++){for(var x=-1;x<2;x++){let j=clamp(i+vec2i(x,y),vec2i(0),S-1);let v=ycc(tmp(min(textureLoad(cur,j,0).xyz,vec3f(6e4))));m+=v;s+=v*v;z=max(z,textureLoad(dep,j,0));}}
 m/=9.;s=sqrt(max(s/9.-m*m,vec3f(0)));
 let uv=q.xy/U.res.xy;let nd=vec2f(uv.x*2.-1.,1.-uv.y*2.);let r=U.cf.xyz+U.cr.xyz*nd.x+U.cu.xyz*nd.y;
 var P=vec4f(g2e(r)*(U.cf.w/max(z,1e-12)),1.);if(z<1e-11){P=vec4f(g2e(r),0.);}
 // where a cloud covers more than half of what is behind it, it is the cloud's own distance that counts. It has been averaged once already, so less of it here
 let cl=textureSampleLevel(vo,sm,uv,0.).w;let vj=vec2i(uv*U.res.zw);let cd=textureLoad(vd,clamp(vj,vec2i(0),vec2i(U.res.zw)-1),0);var k=0.;if(cl<.5&&cd.x>0.){P=vec4f(g2e(normalize(r))*cd.x*DSC(),1.);k=1.;}
 let h=U.pvp*P;if(h.w<=0.){return vec4f(c0,1.);}let pu=vec2f(h.x/h.w*.5+.5,.5-.5*h.y/h.w)+cd.zw*k;if(any(pu<vec2f(0.))||any(pu>vec2f(1.))){return vec4f(c0,1.);}
 let mv=length(pu*U.res.xy-q.xy);let o=ycc(tmp(look(pu,U.res.xy)));let w=s*1.25+.0015+abs(m.x)*.004;
 // pull it to the middle of the box, not to its corners: corners change colour
 let e=(o-m)/w;let l=max(abs(e.x),max(abs(e.y),abs(e.z)));let g=select(o,m+(o-m)/l,l>1.);
 let a=max(mix(par.y,par.z,sat(mv*.5)),k*.35);return vec4f(unt(max(rgb(mix(g,c,a)),vec3f(0.))),1.);}`;
W_R.comp=W_R.fs+R_FIRE+/*wgsl*/`
@group(0) @binding(1) var sc:texture_2d<f32>;
@group(0) @binding(2) var vo:texture_2d<f32>;
@group(0) @binding(3) var dp:texture_2d<f32>;
@group(0) @binding(4) var sm:sampler;
@group(0) @binding(5) var dep:texture_depth_multisampled_2d;
@group(0) @binding(6) var foT:texture_2d_array<f32>;
@group(0) @binding(7) var ms:texture_multisampled_2d<f32>;
// fallout grids: x dose rate by power of ten, y how much dust lies there
fn foS(p:vec2f)->vec2f{let a=max(abs(p.x),abs(p.y));var l=0;var E=U.fo2.x;if(a>E*.98){l=1;E=U.fo2.y;}if(a>E*.98){l=2;E=U.fo2.z;}if(a>E*.98){return vec2f(0);}return textureSampleLevel(foT,sm,p/(2.*E)+.5,l,0.).xy;}
fn foC(l:f32)->vec3f{var c=mix(vec3f(1.,.84,.30),vec3f(1.,.55,.05),sat(l+1.));c=mix(c,vec3f(.94,.22,.014),sat(l));c=mix(c,vec3f(.67,.03,.018),sat(l-1.));c=mix(c,vec3f(.26,.005,.10),sat(l-2.));return mix(c,vec3f(.042,.003,.093),sat(l-3.));}
struct UP{v:vec4f,m:f32};
// depth aware upsample of the clouds and dust for a surface at distance sd
fn ups(uv:vec2f,sd:f32)->UP{
 if((U.sim.w<.5&&U.cl2.x<.5)||U.gy.x>2.){return UP(vec4f(0.,0.,0.,1.),1e9);} // nothing in the air, so nothing to look up
 let vp=uv*U.res.zw-.5;let bi=vec2i(floor(vp));let f=fract(vp);var a=vec4f(0);var w=0.;var md=0.;let S=vec2i(U.res.zw)-1;
 for(var k=0;k<16;k++){let o=vec2i(k&3,k>>2)-1;let j=clamp(bi+o,vec2i(0),S);let l=max(1.-abs(vec2f(o)-f)*.72,vec2f(0));let g=textureLoad(dp,j,0);
  let s=min(sd,6e4*DSC())/DSC();let rd2=select(abs(g.y-s)/(min(g.y,s)+.004),0.,g.x<.8*min(g.y,s));let ww=(l.x*l.x*l.y*l.y+.00002)/(1.+900.*rd2*rd2+30.*rd2);a+=textureLoad(vo,j,0)*ww;md+=g.x*ww;w+=ww;}
 // a gap between leaves can have nothing but leaves around it: look further out for haze that reaches as far as this does
 if(w<.012){for(var k=0;k<32;k++){let an=f32(k)*2.39996;let o=vec2i(round(vec2f(cos(an),sin(an))*(2.+.42*f32(k))));let j=clamp(bi+o,vec2i(0),S);let g=textureLoad(dp,j,0);
  let s=min(sd,6e4*DSC())/DSC();let rd2=select(abs(g.y-s)/(min(g.y,s)+.004),0.,g.x<.8*min(g.y,s));let ww=.06/(1.+.15*f32(k))/(1.+900.*rd2*rd2+30.*rd2);a+=textureLoad(vo,j,0)*ww;md+=g.x*ww;w+=ww;}}
 return UP(a/w,md/w*DSC());}
fn air(d:vec3f,m:f32,lp:vec3f,r:f32)->f32{let v=bend(lp)-U.ce.xyz;let b=dot(v,d);let h=sqrt(max(dot(v,v)-b*b,0.)+r*r);return (atan((m-b)/h)+atan(b/h))/h;}
@fragment fn fs(@builtin(position) q:vec4f)->@location(0) vec4f{
 var uv=q.xy/U.res.xy;let nd=vec2f(uv.x*2.-1.,1.-uv.y*2.);let rd=U.cf.xyz+U.cr.xyz*nd.x+U.cu.xyz*nd.y;let rl=length(rd);let dl=rd/rl;let d=g2e(dl);
 let z0=textureLoad(dep,vec2i(q.xy),0);let sd=select(1e9,U.cf.w/max(z0,1e-12)*rl,z0>1e-9);
 if(U.obs2.y>.002){let hz=vec2f(vn2(vec2f(q.x*.03,q.y*.045+U.sim.y*7.))-.5,vn2(vec2f(q.x*.04+9.,q.y*.03+U.sim.y*5.))-.5);uv+=hz*U.obs2.y*.0045*smoothstep(.22,.0,abs(dl.y+.01))*smoothstep(20.,300.,sd);}
 // shock front refraction
 var sh=0.;
 for(var i=0;i<i32(U.sim.w);i++){let D=U.det[i];if(D.p.w<0.||D.a.z<1.||D.a.z>1.5e6){continue;}let R=D.a.z;let v=D.p.xyz-U.ce.xyz;let b=dot(v,d);let h=sqrt(max(dot(v,v)-b*b,0.));
  if(h<R*1.002&&b>-R){let e=b-sqrt(max(R*R-h*h,0.));if(e>0.&&e<sd){let x=(R-h)/R;let w=exp(-x*130.)*smoothstep(-.002,.001,x);let k=w*min(D.c.w*0.+U.det[i].p.w*0.+U.post.z,1.);
    let o=e2g(normalize(d*b-v+vec3f(1e-4)));uv+=vec2f(dot(o,normalize(U.cr.xyz)),-dot(o,normalize(U.cu.xyz)))*k*.022;sh+=k*.05;}}}
 uv=clamp(uv,vec2f(.0005),vec2f(.9995));
 var c=textureSampleLevel(sc,sm,uv,0.).xyz*(1.+sh);
 if(U.fo.x>.5&&z0>1e-9){let P=unb(U.ce.xyz+d*sd);let f=foS(P.xz);let l=dot(c,vec3f(.3,.5,.2));c=mix(c,l*vec3f(1.22,1.13,1.02)+U.amb.xyz*.03,f.y*.62);
  if(U.fo.y>.5){let lv=f.x*8.-3.;let e=abs(fract(lv+.5)-.5);c=mix(c,foC(lv)*(l*2.3+U.amb.xyz.y*.10+.0004),.62*smoothstep(-1.15,-.85,lv)*step(.004,f.x));}}
 // an edge pixel holds part object, part background. Each sample gets the haze of its own distance before they are mixed, or bright outlines appear
 var zn=z0;var zf=z0;for(var k=1;k<4;k++){let z=textureLoad(dep,vec2i(q.xy),k);zn=max(zn,z);zf=min(zf,z);}
 var a=ups(uv,sd);let md=a.m;
 if(zf<zn*.93){let zm=sqrt(max(zn*zf,zn*zn*1e-6));let N=ups(uv,U.cf.w/max(zn,1e-12)*rl);let F=ups(uv,select(1e9,U.cf.w/max(zf,1e-12)*rl,zf>1e-9));c=vec3f(0);var tw=0.;
  for(var k=0;k<4;k++){let z=textureLoad(dep,vec2i(q.xy),k);let v=select(F.v,N.v,z>zm);c+=.25*(min(textureLoad(ms,vec2i(q.xy),k).xyz,vec3f(3e4))*(1.+sh)*v.w+v.xyz);tw+=.25*v.w;}a.v.w=tw;}
 else{c=c*a.v.w+a.v.xyz;}
 // air lit by the burst
 let lim=mix(md,min(sd,3e5),a.v.w);let dens=exp(-max(U.cam.y,0.)/9000.);let bs=(vec3f(5.8e-6,13.5e-6,33.1e-6)+vec3f(7e-6)*(1.+4.*U.env.y*U.env.y))*dens/(4.*PI);
 for(var i=0;i<i32(U.sim.w);i++){let D=U.det[i];if(D.b.x>0.){c+=.55*FC*bs*D.b.x*air(d,lim,vec3f(D.p.x,max(D.p.y,D.d.x*.5),D.p.z),D.d.x*1.4+30.);}}
 if(U.fire.w>0.){c+=vec3f(1.,.45,.14)*bs*U.fire.w*air(d,lim,U.fire.xyz,U.sim2.y);}
 return vec4f(min(c,vec3f(4e4)),1);}`;
W_R.expo=/*wgsl*/`
@group(0) @binding(1) var t:texture_2d<f32>;
@group(0) @binding(2) var<storage,read_write> e:array<f32,4>;
@compute @workgroup_size(1) fn main(){
 let S=vec2f(textureDimensions(t));var a=0.;var w=0.;var hl=0.;var hw=0.;
 for(var y=0;y<24;y++){for(var x=0;x<40;x++){let u=(vec2f(f32(x),f32(y))+.5)/vec2f(40.,24.);let c=textureLoad(t,vec2i(u*S),0).xyz;let l=dot(c,vec3f(.2126,.7152,.0722));
  var k=1.2-length(u-vec2f(.5));k*=mix(1.,.02+smoothstep(.004,.08,l),sat((U.cam.y-3e4)/6e4));a+=k*log2(max(l,1e-4));w+=k;hl+=l*l;hw+=l;}}
 // from high up, a camera is set for the sunlit clouds and lets the sea and the sky go dark
 let A=smoothstep(1.2e4,7e4,U.cam.y);let far=sat(U.cam.y/(U.cam.y+2e6));let Lh=clamp(hl/max(hw,1e-6),U.sunT.w*.22*smoothstep(-.12-.75*far,.35-.35*far,U.sl.y),U.sunT.w*.9);
 let L=clamp(exp2(a/w),mix(.006,.16,sat((U.cam.y-6e4)/1e6)),4000.);var tg=exp2(mix(log2(.235/pow(L,.92)),log2(mix(.55,1.05,smoothstep(.05,.8,Lh))/max(Lh,.07)),A));
 // whoever films a fire at night stops down until the flames have colour and lets the rest go dark. Counts for as much as the fire fills of the picture
 let br=hl/max(hw,1e-6);let cov=hw*hw/max(hl*960.,1e-9);let tf=.75/max(br,1e-4);if(tf<tg){tg=exp2(mix(log2(tg),log2(tf),smoothstep(.002,.035,cov)*.92*(1.-A)*select(1.,.5,U.rn.w>.5)));}if(U.rn.w>.5){tg*=1.2;} // indoors it is the room that counts, more than the bright square of the window
 var c=e[0];if(!(c>0.)||U.pcam.w<2.){c=tg;}
 let r=select(.9,3.2,tg<c);c=exp2(mix(log2(c),log2(tg),1.-exp(-U.post.y*r)));e[0]=c;e[1]=L;}`;
W_R.down=W_R.fs+/*wgsl*/`
@group(0) @binding(1) var t:texture_2d<f32>;@group(0) @binding(2) var s:sampler;
@fragment fn fs(@builtin(position) q:vec4f)->@location(0) vec4f{
 let z=1./vec2f(textureDimensions(t));let u=q.xy*2.*z;_=U.res.x;
 var c=textureSampleLevel(t,s,u,0.)*.25;for(var k=0;k<4;k++){let o=vec2f(f32(k&1),f32(k>>1))*2.-1.;c+=textureSampleLevel(t,s,u+o*z*1.,0.)*.125+textureSampleLevel(t,s,u+vec2f(o.x*f32(k&1)*2.-f32(1-(k&1))*2.*0.,o.y)*z,0.)*.0625;}
 return min(c,vec4f(4e4));}`;
W_R.up=W_R.fs+/*wgsl*/`
@group(0) @binding(1) var t:texture_2d<f32>;@group(0) @binding(2) var s:sampler;
@fragment fn fs(@builtin(position) q:vec4f)->@location(0) vec4f{
 let z=1./vec2f(textureDimensions(t));let u=q.xy*.5*z;_=U.res.x;var c=vec4f(0);
 for(var y=-1;y<2;y++){for(var x=-1;x<2;x++){let w=f32((2-abs(x))*(2-abs(y)))/16.;c+=w*textureSampleLevel(t,s,u+vec2f(f32(x),f32(y))*z,0.);}}return c*.62;}`;
W_R.post=W_R.fs+/*wgsl*/`
@group(0) @binding(1) var t:texture_2d<f32>;@group(0) @binding(2) var bl:texture_2d<f32>;@group(0) @binding(3) var s:sampler;
@group(0) @binding(4) var<storage,read> e:array<f32,4>;
// like film: deep darks, bright whites, and highlights that lose their colour slowly. The mixing of the channels before and after is AgX's, the curve is the usual fit to ACES
fn film(c0:vec3f)->vec3f{
 var c=mat3x3f(.842479,.0423283,.0423757,.0784336,.878469,.0784336,.0792237,.0791661,.879143)*max(c0*.80,vec3f(0));
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=max(mat3x3f(1.19688,-.0528968,-.0529716,-.0980209,1.1519,-.0980435,-.0990297,-.0989611,1.15107)*c,vec3f(0));
 let l=dot(c,vec3f(.2126,.7152,.0722));c=clamp(mix(vec3f(l),c,1.04),vec3f(0),vec3f(1));return select(1.055*pow(c,vec3f(1./2.4))-.055,c*12.92,c<=vec3f(.0031308));}
@fragment fn fs(@builtin(position) q:vec4f)->@location(0) vec4f{
 let uv=q.xy/vec2f(max(U.rb1.w,1.),max(U.gz.w,1.));let z=1./U.res.xy;var c=textureSampleLevel(t,s,uv,0.).xyz;
 if(U.rb1.w>U.res.x*1.01){ // the picture was drawn smaller than the screen: bring it up with a bicubic (Catmull-Rom) filter, which keeps edges crisp
  let sp=uv*U.res.xy;let t1=floor(sp-.5)+.5;let f=sp-t1;let w0=f*(-.5+f*(1.-.5*f));let w1=1.+f*f*(-2.5+1.5*f);let w2=f*(.5+f*(2.-1.5*f));let w3=f*f*(-.5+.5*f);let w12=w1+w2;let a=(t1-1.)*z;let b=(t1+w2/w12)*z;let e2=(t1+2.)*z;
  // weigh by brightness, or the sun and fires would ring
  var q0=vec3f(0);var qs=0.;for(var j=0;j<3;j++){for(var k=0;k<3;k++){let ww=array<vec2f,3>(w0,w12,w3);let pp=array<vec2f,3>(a,b,e2);let w=ww[k].x*ww[j].y;let x=textureSampleLevel(t,s,vec2f(pp[k].x,pp[j].y),0.).xyz;let g=w/(1.+dot(x,vec3f(.3,.5,.2))*e[0]);q0+=x*g;qs+=g;}}c=max(q0/max(qs,1e-4),vec3f(0));}
 let cq=U.obs2.z;if(cq>.004){let w=.010*cq*vec2f(sin(U.cam.w*2.7),cos(U.cam.w*2.1)*.6);c=c*.4+.3*textureSampleLevel(t,s,clamp(uv+w,vec2f(0),vec2f(1)),0.).xyz+.3*textureSampleLevel(t,s,clamp(uv-w*.8,vec2f(0),vec2f(1)),0.).xyz;}
 let b=textureSampleLevel(bl,s,uv,0.).xyz;
 var bx=vec3f(0);for(var k=0;k<4;k++){let o=vec2f(f32(k&1),f32(k>>1))*2.-1.;bx+=textureSampleLevel(t,s,uv+o*z*1.2,0.).xyz*.25;}c=max(c+clamp((c-bx)*.55,-c*.35,c*.35),vec3f(0));
 c=mix(c,b,mix(.075,.022,smoothstep(1.2e4,7e4,U.cam.y))+.35*U.obs2.z)*e[0]*exp2(U.post.x);
 let v=uv-.5;c*=1.-.35*dot(v,v);
 c=film(c);let l0=dot(c,vec3f(.3,.5,.2));c=mix(c,vec3f(l0)*.8,U.obs2.z*.55);c*=1.-U.obs2.z*smoothstep(.25,.85,length(uv-.5))*.8;c+=(h12(q.xy+fract(U.cam.w)*91.)-.5)*.008;
 return vec4f(c,1);}`;
