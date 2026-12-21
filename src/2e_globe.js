W_R.globe=R_SKY+R_SHK+R_GLOBE+R_VEIL+/*wgsl*/`
@group(0) @binding(3) var nz:texture_3d<f32>;
@group(0) @binding(4) var smpR:sampler;
@vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32((i&1)*4)-1.,f32((i&2)*2)-1.,0.,1.);}
fn meshC()->vec2f{return select(vec2f(0.),floor(U.cam.xz/16.)*16.,U.obs3.w>.5&&dot(U.cam.xz,U.cam.xz)>1.6e8&&U.cam.y<6e3);}
struct F{@location(0) c:vec4f,@builtin(frag_depth) z:f32};
@fragment fn fs(@builtin(position) f:vec4f)->F{
 let n=vec2f(f.x/U.res.x*2.-1.,1.-f.y/U.res.y*2.);let rd=U.cf.xyz+U.cr.xyz*n.x+U.cu.xyz*n.y;let rl=length(rd);let d=rd/rl;
 let s=sph(0.,d);if(s.y<=0.||s.x<=0.||s.x>5e8||U.gy.y>0.){discard;}
 let dE=g2e(d);let P=U.ce.xyz+dE*s.x;let p=unb(P);if(distance(p.xz,meshC())<7.2e5){discard;}
 var O:F;O.z=U.cf.w*rl/s.x;let g=veilG(globe(vec3f(p.x,0.,p.z),P,d,dE,s.x),p,P);O.c=vec4f(min(aerial(g.xyz,d,s.x,4e4*g.w+gTop),vec3f(3e4)),1.);return O;}`;
/* the planet in pieces: a shell of rock cut into 2400 plates, which move as about ninety large fragments. Each keeps its own patch of the map on top and glows inside.
   It starts where the burst was and goes round to the far side */
W_R.shard=R_SKY+R_SHK+R_GLOBE+/*wgsl*/`
@group(0) @binding(3) var nz:texture_3d<f32>;
@group(0) @binding(4) var smpR:sampler;
struct V{@builtin(position) q:vec4f,@location(0) o:vec3f,@location(1) p:vec3f,@location(2) @interpolate(flat) k:vec4f,@location(3) dp:f32};
const M=20;
fn h33(p:vec3f)->vec3f{return vec3f(h13(p+1.7),h13(p.yzx+9.1),h13(p.zxy+4.3));}
fn cor(f:i32,a:i32,b:i32)->vec3f{let u=vec2f(f32(a),f32(b))/f32(M)*2.-1.;var c=vec3f(1.,u);if(f/2==1){c=vec3f(u.x,1.,u.y);}if(f/2==2){c=vec3f(u,1.);}if(f%2==1){c=-c;}let t=tan(c*.7853982);
 let n=normalize(t);return normalize(n+(h33(round(c*f32(M)*2.))-.5)*.085);}
fn seed(i:i32)->vec3f{let y=1.-2.*(f32(i)+.5)/90.;let a=f32(i)*2.399963;let r=sqrt(1.-y*y);return normalize(vec3f(cos(a)*r,y,sin(a)*r)+(h33(vec3f(f32(i)*3.1,2.,7.))-.5)*.35);}
fn rot(v:vec3f,k:vec3f,a:f32)->vec3f{let c=cos(a);let s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 let i=i32(ii);let f=i/(M*M);let a=(i/M)%M;let b=i%M;let c0=normalize(cor(f,a,b)+cor(f,a+1,b)+cor(f,a,b+1)+cor(f,a+1,b+1));
 var g=0;var m=9.;var c=vec3f(0);for(var j=0;j<90;j++){let s=seed(j);let d=distance(s,c0)*(.8+.4*h11(f32(j)*7.7));if(d<m){m=d;g=j;c=s;}}
 // faces: the top in 2 x 2 for roundness, four sides, the bottom
 let k=array<vec2i,6>(vec2i(0,0),vec2i(1,0),vec2i(0,1),vec2i(0,1),vec2i(1,0),vec2i(1,1))[vi%6u];var n=vec3f(0);var dp=0.;let q=i32(vi/6u);
 if(q<4){let z=vec2f(vec2i(q%2,q/2)+k)*.5;n=normalize(mix(mix(cor(f,a,b),cor(f,a+1,b),z.x),mix(cor(f,a,b+1),cor(f,a+1,b+1),z.x),z.y));}
 else if(q<8){let e=array<vec2i,5>(vec2i(0,0),vec2i(1,0),vec2i(1,1),vec2i(0,1),vec2i(0,0));let w=e[q-4+k.x];n=cor(f,a+w.x,b+w.y);dp=f32(k.y);}
 else{n=cor(f,a+k.x,b+k.y);dp=1.;}
 let th=.10+.16*h11(f32(g)*5.3);let P0=n*(1.-dp*th)*RE;
 // how far this fragment is on its way. The sound of it crosses the planet in about twenty minutes
 let up=vec3f(0.,1.,0.);let far=acos(clamp(dot(c,up),-1.,1.))/PI;let s=U.gy.y;let sp=7e3*pow(clamp(s,1.,1e7),.5);let t0=far*1200./pow(max(s,1.),.35);let t=max(U.gy.x-t0,0.);
 let v=normalize(c*1.1-up*.35+(h33(c*9.)-.5)*.8)*sp*(.35+.75*h11(f32(g)*2.9))*(1.15-.6*far);let go=v*t*smoothstep(0.,240.,t);
 let ax=normalize(h33(c*5.)-.5);let an=t*sp/RE*(.25+.6*h11(f32(g)*9.1))*smoothstep(0.,300.,t);
 let X=rot(P0-c*RE*.9,ax,an)+c*RE*.9+go;var O:V;O.p=X-vec3f(0.,RE,0.);O.q=U.vp*vec4f(O.p,1.);O.o=P0;O.k=vec4f(ax,an);O.dp=dp*th;return O;}
@fragment fn fs(i:V,@builtin(front_facing) ff:bool)->@location(0) vec4f{
 let v=i.p-U.ce.xyz;let dist=length(v);let dE=v/dist;let n0=normalize(i.o);let x=i.o;let N0=normalize(cross(dpdx(i.p),dpdy(i.p)));let N=select(N0,-N0,dot(N0,dE)>0.);
 let n=nzw(x/1.6e6).x*.5+nzw(x.zxy/5e5).x*.3+nzw(x.yzx/1.5e5).x*.2;let S=U.sunT.xyz;let px=dist*U.cr.w*2./U.res.x;var c=vec3f(0);var T=0.;
 let age=exp(-U.gy.x/2.2e4);
 if(i.dp<.0005){let q=ecef(n0);let uv=euv(q);let l=log2(max(px,1.)*f32(textureDimensions(eaA).x)/4.0075e7);var alb=textureSampleLevel(eaA,smpE,uv,max(l,0.)).xyz;// the wave runs out from the burst: white light at its edge, behind it burned ground and a web of glowing cracks
  let fr=acos(clamp(n0.y,-1.,1.))/PI;let tf=U.gy.x-fr*1200./pow(max(U.gy.y,1.),.35);let wv=smoothstep(-40.,160.,tf+(n-.5)*260.);
  alb=mix(alb,vec3f(.050,.042,.037)*(.4+1.2*n),wv*.93);let w=(nzw(x/3.1e6).xyz-.5)*5e5;let a1=abs(nzw((x+w)/4.4e6).z-.5);let a2=abs(nzw((x.zxy+w)/1.7e6+.3).z-.5);
  let ck=max(smoothstep(.030,.004,a1),smoothstep(.040,.006,a2)*.85);c=alb/PI*(U.sunT.w*sat(dot(n0,S))*.5+U.sunT.w*sat(dot(N,S))*.5+vec3f(.2))+vec3f(1.,.42,.12)*5.*exp(-tf*tf/4e3)*(.4+n);T=2.5*ck*wv*(.6+.5*age)*(.8+.4*n);}
 else{T=mix(1.3,3.0,smoothstep(0.,.16,i.dp))*(.62+.65*n)*(.45+.55*age);c=vec3f(.05)/PI*U.sunT.w*sat(dot(N,S));}
 c+=bb(T)*min(emis(T),45.);return vec4f(min(c,vec3f(3e4)),1.);}`;
// what was under it: a ball of white-hot rock that swells and cools, with dust and small stuff around it
W_R.core=W_R.fs+/*wgsl*/`
@group(0) @binding(2) var dep:texture_depth_multisampled_2d;
@group(0) @binding(3) var nz:texture_3d<f32>;
@group(0) @binding(4) var smpR:sampler;
fn nn(p:vec3f)->f32{return textureSampleLevel(nz,smpR,p,0.).x;}
@fragment fn fs(@builtin(position) f:vec4f)->@location(0) vec4f{
 let nd=vec2f(f.x/U.res.x*2.-1.,1.-f.y/U.res.y*2.);let rd=U.cf.xyz+U.cr.xyz*nd.x+U.cu.xyz*nd.y;let rl=length(rd);let d=g2e(rd/rl);let z=textureLoad(dep,vec2i(f.xy),0);let sd=select(1e12,U.cf.w/max(z,1e-12)*rl,z>1e-9);
 let t=U.gy.x;let sp=7e3*sqrt(clamp(U.gy.y,1.,1e7));let R=RE*.82+sp*.42*t;let o=(U.ce.xyz+vec3f(0.,RE-sp*.12*t,0.))/R;let b=dot(o,d);let q=b*b-dot(o,o)+1.;if(q<=0.){discard;}let s=sqrt(q);let t0=max(-b-s,0.);let t1=min(-b+s,sd/R);if(t1<=t0){discard;}
 let hot=exp(-t/7e3);let den=2.6/(1.+pow(t*sp/RE,2.)*.28);var T=1.;var C=vec3f(0);let n=20;let ig=fract(52.98*fract(dot(f.xy,vec2f(.0671,.00584)))+U.pcam.w*.618);let h=(t1-t0)/f32(n);
 for(var i=0;i<n;i++){let p=o+d*(t0+h*(f32(i)+ig));let r=length(p);let u=p/max(r,.01);let w=nn(u*.9+r*.25)*.5+nn(u.zxy*2.1+r*.4)*.3+nn(p*3.7)*.2;let k=smoothstep(1.,.15,r+(w-.5)*1.1);if(k<.003){continue;}
  let a=1.-exp(-k*den*h*3.*(.2+2.*w));let Te=(1.15+2.9*pow(k,.8))*(.45+.55*hot)*(.65+.6*w);C+=T*a*(bb(Te)*min(emis(Te),260.)+vec3f(.10,.085,.07)/PI*U.sunT.w*.25*(1.-hot));T*=1.-a;if(T<.02){break;}}
 return vec4f(C,1.-T);}`;
/* a burst above the air. There is nothing to make a fireball or a shock of, so the bomb's own gas flies out until the Earth's magnetic field stops it, and its particles run along the field
   lines into the air at both ends. Oxygen and nitrogen light up where they arrive: green near 100 km, red higher up. After Starfish Prime, 1962 */
W_R.aur=W_R.fs+/*wgsl*/`
@group(0) @binding(2) var dep:texture_depth_multisampled_2d;
@group(0) @binding(3) var nz:texture_3d<f32>;
@group(0) @binding(4) var smpR:sampler;
fn ec(v:vec3f)->vec3f{return U.pe[0].xyz*v.x+U.pe[1].xyz*v.y+U.pe[2].xyz*v.z;}
// shell of the field and longitude, both relative to the burst
fn fl(X:vec3f)->vec3f{let q=ec(X);let r=length(q);let s=q.z/r;let c2=max(1.-s*s,1e-3);var f=atan2(q.y,q.x)-U.au.y;f-=6.2831853*round(f/6.2831853);return vec3f(r/(RE*c2)-U.au.x,f,s);}
fn sheet(X:vec3f,w:f32)->f32{let a=fl(X);let k=exp(-a.x*a.x/(w*w))*exp(-a.y*a.y/.020);if(k<.002){return 0.;}
 let n=textureSampleLevel(nz,smpR,vec3f(a.y*5.5,a.x*1.6,.3+U.au.z*.0009),0.).x*.6+textureSampleLevel(nz,smpR,vec3f(a.y*17.,a.x*2.6,.7),0.).x*.4;return k*(.18+2.2*smoothstep(.42,.72,n));}
@fragment fn fs(@builtin(position) f:vec4f)->@location(0) vec4f{
 let nd=vec2f(f.x/U.res.x*2.-1.,1.-f.y/U.res.y*2.);let rd=U.cf.xyz+U.cr.xyz*nd.x+U.cu.xyz*nd.y;let rl=length(rd);let dl=rd/rl;let d=g2e(dl);let z=textureLoad(dep,vec2i(f.xy),0);let sd=select(1e12,U.cf.w/max(z,1e-12)*rl,z>1e-9);
 let O=U.ce.xyz+vec3f(0.,RE,0.);let t=U.au.z;let D=U.det[0];let B=D.p.xyz+vec3f(0.,RE,0.);var C=vec3f(0);let on=1.-exp(-t*5.);
 let ig=fract(52.98*fract(dot(f.xy,vec2f(.0671,.00584)))+U.pcam.w*.618);
 // through the glowing air from 85 to 460 km, even steps in height: first on the way down, then on the way up again
 let tc=dot(O,d);let b2=max(dot(O,O)-tc*tc,0.);let lo=max(sqrt(b2)-RE,8.5e4);let hi=4.6e5;
 if(lo<hi){let n=26;for(var j=0;j<2;j++){let sg=select(-1.,1.,j==1);var pr=-tc+sg*sqrt(max((RE+lo)*(RE+lo)-b2,0.));
  for(var i=1;i<=n;i++){let u=f32(i)/f32(n);let h=lo+(hi-lo)*pow(u,1.7);let x=-tc+sg*sqrt(max((RE+h)*(RE+h)-b2,0.));let a=clamp(min(x,pr),0.,sd);let c=clamp(max(x,pr),0.,sd);pr=x;if(c-a<1.){continue;}
   let X=O+d*mix(a,c,ig);let k=length(X)/1e3-RE/1e3;let g1=(k-107.)/select(26.,9.,k<107.);let g2=(k-235.)/select(95.,55.,k<235.);let g3=(k-97.)/5.;
   let G=exp(-g1*g1)*exp(-t/260.);let R=exp(-g2*g2)*exp(-t/620.);
   var e=(vec3f(.16,1.,.40)*G*3.6+vec3f(1.,.085,.10)*R*.62+vec3f(.75,.12,.75)*exp(-g3*g3)*1.1*exp(-t/200.))*sheet(X,.05+.00011*max(k-100.,0.));
   let bb=B-X;let l=length(bb);e+=vec3f(.2,1.,.45)*G*exp(-t*.9)*16.*pow(4e5/max(l,2e5),2.)*sat(dot(normalize(X),bb/l)*1.2+.25); // the first second: the whole sky under it turns green
   C+=e*(c-a)*1e-6*on*U.au.w;}}}
 // the bomb's own gas, squeezed into a long bubble by the field
 let m=ec(vec3f(0.,1.,0.));let zv=vec3f(U.pe[0].z,U.pe[1].z,U.pe[2].z);let up=normalize(B);let bd=normalize(3.*dot(zv,up)*up-zv);let R0=9.5e5*(1.-exp(-t*2.6));let o=O-B;let bb0=dot(o,d);let q=bb0*bb0-dot(o,o)+R0*R0*2.2;
 if(q>0.){let s=sqrt(q);let t0=max(-bb0-s,0.);let t1=min(-bb0+s,sd);if(t1>t0){let n=26;let ds=(t1-t0)/f32(n);for(var i=0;i<n;i++){let X=o+d*(t0+ds*(f32(i)+ig));let al=dot(X,bd);let pr=length(X-bd*al);
   let w=textureSampleLevel(nz,smpR,vec3f(dot(X,up),al*.16,dot(X,cross(bd,up)))/9e5+.2,0.).x;let e=exp(-pr*pr/(R0*R0*.032))*exp(-al*al/(R0*R0*.75))*(.15+1.9*smoothstep(.38,.70,w));
   let c=mix(vec3f(.70,.86,1.),vec3f(.80,.22,.42),sat(t/25.));C+=c*e*ds/4e5*(.9*exp(-t/9.)+.10*exp(-t/150.))*U.au.w;}}}
 return vec4f(min(C,vec3f(300.)),0.);}`;
// makes the smaller copies of a picture, and packs four grey ones into one
const W_MIP=/*wgsl*/`@group(0) @binding(0) var a:texture_2d<f32>;@group(0) @binding(1) var s:sampler;
struct V{@builtin(position) q:vec4f,@location(0) u:vec2f};
@vertex fn vs(@builtin(vertex_index) i:u32)->V{let p=vec2f(f32((i&1)*4)-1.,f32((i&2)*2)-1.);return V(vec4f(p,0.,1.),vec2f(p.x*.5+.5,.5-p.y*.5));}
@fragment fn fs(i:V)->@location(0) vec4f{return textureSampleLevel(a,s,i.u,0.);}`;
const W_PACK=/*wgsl*/`@group(0) @binding(0) var a:texture_2d<f32>;@group(0) @binding(1) var s:sampler;@group(0) @binding(2) var b:texture_2d<f32>;@group(0) @binding(3) var c:texture_2d<f32>;@group(0) @binding(4) var d:texture_2d<f32>;
@vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32((i&1)*4)-1.,f32((i&2)*2)-1.,0.,1.);}
@fragment fn fs(@builtin(position) q:vec4f)->@location(0) vec4f{let u=q.xy/vec2f(textureDimensions(b));return vec4f(textureSampleLevel(a,s,u,0.).x,textureSampleLevel(b,s,u,0.).x,textureSampleLevel(c,s,u,0.).x,textureSampleLevel(d,s,u,0.).x);}`;
