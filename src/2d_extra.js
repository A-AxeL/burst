/* ---------- what flies out, and what comes down ---------- */
// glowing pieces thrown out of a burst, or the stars of a fireworks store going up. All paths are worked out, nothing is stored
const R_EX=/*wgsl*/`
@group(0) @binding(2) var dep:texture_depth_multisampled_2d;
@group(0) @binding(6) var vo:texture_2d<f32>;
@group(0) @binding(7) var vd:texture_2d<f32>;
fn corner(k:u32)->vec2f{return array<vec2f,6>(vec2f(0,0),vec2f(1,0),vec2f(0,1),vec2f(0,1),vec2f(1,0),vec2f(1,1))[k];}
// what the smoke in front leaves of it
fn veil(q:vec4f,dist:f32)->f32{let i=vec2i(q.xy/U.res.xy*U.res.zw);let m=textureLoad(vd,i,0).x*DSC();return mix(1.,textureLoad(vo,i,0).w,smoothstep(.75,1.05,dist/max(m,1.)));}
`;
W_N.spark=R_EX+/*wgsl*/`
struct V{@builtin(position) q:vec4f,@location(0) u:vec2f,@location(1) @interpolate(flat) c:vec3f,@location(2) @interpolate(flat) d:f32};
fn star(j:u32,D:Det,t:f32)->vec4f{ // place, how bright (0 = not there)
 let s=f32(j)*.618+D.c.w;let R=D.a.y;let a=h11(s)*6.2832;let z=h11(s*1.7+3.);let e=h11(s*2.3+7.);
 if(D.g.w<.5){ // hot fragments: thrown hard, stopped by the air, falling
  let el=asin(mix(-.05,.97,z*sqrt(z)));let tau=sqrt(R/9.8)*(.30+.75*e);let far=R*(1.15+2.9*e*e);let k=1.-exp(-t/tau);
  let p=D.p.xyz+vec3f(cos(a)*cos(el),sin(el)*1.1,sin(a)*cos(el))*far*k-vec3f(0,9.8*tau*(t-tau*k),0);let life=tau*(1.3+3.*h11(s*5.1));
  return vec4f(p,step(0.,p.y)*smoothstep(life,life*.35,t)*(.35+.65*h11(s*9.7)));}
 // shells going off one after another, each a ball of one colour
 let g=f32(j/34u);let b=g*7.31+D.c.w*3.;let t0=.15+17.*h11(b);let u=t-t0;if(u<0.||u>3.){return vec4f(0);}
 let r1=R*(.4+1.6*h11(b+1.));let a1=h11(b+2.)*6.2832;let c=D.p.xyz+vec3f(cos(a1)*r1,R*(.25+2.1*h11(b+3.)),sin(a1)*r1);let Rs=R*(.22+.30*h11(b+4.));let y=z*2.-1.;let q=sqrt(1.-y*y);
 let p=c+vec3f(cos(a)*q,y,sin(a)*q)*Rs*(1.-exp(-u*2.6))-vec3f(0,u*u*min(1.6,R*.05),0);return vec4f(p,step(0.,p.y)*smoothstep(3.,1.1+1.2*e,u)*(1.+3.*exp(-u*9.)));}
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 var O:V;O.q=vec4f(0,0,-1,0);let D=U.det[ii/3000u];let j=ii%3000u;if(D.p.w<=0.||f32(j)>=3000.*D.g.z){return O;}
 let t=D.p.w;let w=select(clamp(.05*sqrt(D.a.y/9.8),.02,.12),.07,D.g.w>.5);let A=star(j,D,t);if(A.w<.01){return O;}let B=star(j,D,max(t-w,0.));
 let v=A.xyz-U.cam.xyz;let dist=length(v);let dr=v/dist;var ax=A.xyz-B.xyz;ax-=dr*dot(ax,dr);let px=U.cr.w*2./U.res.x*dist;let sz=max(D.a.y*.0011*(.5+h11(f32(j)*.37)),px*.75);
 let l=length(ax);let X=select(U.cr.xyz/max(length(U.cr.xyz),1e-6),ax/max(l,1e-6),l>1e-4);let Y=normalize(cross(dr,X));let k=corner(vi%6u);
 let P=B.xyz+X*(k.x*(l+2.*sz)-sz)+Y*(k.y*2.-1.)*sz;if(l>D.a.y*2.||dist<D.a.y*.12){return O;}let soft=min(6.*px/sz,1.)*min(.12*dist/max(l,1e-4),1.); // one that passes right by the eye must not fill the view
 let g=f32(j/34u)*7.31+D.c.w*3.;let h=h11(g+5.);var c=vec3f(1.,.42,.10);
 if(D.g.w>.5){c=select(select(select(select(vec3f(1.,.10,.06),vec3f(.12,1.,.22),h>.2),vec3f(.16,.30,1.),h>.4),vec3f(1.,.72,.22),h>.58),vec3f(.80,.14,1.),h>.82);c=mix(c,vec3f(1.),.12);}
 else{let x=t/(sqrt(D.a.y/9.8)*3.);c=mix(vec3f(1.,.62,.25),vec3f(1.,.16,.02),sat(x));}
 O.q=bvp(P);O.u=k*2.-1.;O.c=c*A.w*soft*select(14.,34.,D.g.w>.5)*sat(D.a.y*.0011/max(sz*.5,1e-5)+.25);O.d=dist;return O;}
@fragment fn fs(i:V)->@location(0) vec4f{if(i.q.z<textureLoad(dep,vec2i(i.q.xy),0)){discard;}let a=sat(1.-i.u.y*i.u.y)*smoothstep(-1.,.6,i.u.x)*smoothstep(1.,.8,i.u.x);return vec4f(i.c*a*veil(i.q,i.d),0.);}`;
// a rock or a rod coming down from space: a head too bright to look at and the trail of dust it leaves
W_N.trail=R_SKY+R_EX+/*wgsl*/`
struct I{a:vec4f,d:vec4f,s:vec4f}; // where and when it arrives. which way it flies, how fast. size, light, smoke
@group(0) @binding(3) var nz:texture_3d<f32>;
@group(0) @binding(4) var smpR:sampler;
@group(0) @binding(5) var<storage,read> inc:array<I>;
struct V{@builtin(position) q:vec4f,@location(0) u:vec2f,@location(1) c:vec4f,@location(2) p:vec4f,@location(3) @interpolate(flat) k:f32};
const NS=160.;
fn at(T:I,s:f32)->vec4f{let toGo=max(T.a.w-U.sim.y,0.)*T.d.w;let q=s*s*min(T.d.w*9.,1.3e5/max(-T.d.y,.1));let p0=T.a.xyz-T.d.xyz*(toGo+q);
 let age=q/T.d.w+max(U.sim.y-T.a.w,0.);let g=sqrt(T.s.x/19.);return vec4f(p0+windAt(clamp(p0.y,0.,3e4))*age*.8+vec3f(0,min(age,90.)*3.*g*smoothstep(5e4,2e4,p0.y),0),age);}
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 var O:V;O.q=vec4f(0,0,-1,0);let T=inc[ii];let k=corner(vi%6u);let go=U.sim.y<T.a.w;
 if(vi>=960u){ // the head
  if(!go){return O;}let A=at(T,0.);let big=T.s.x>250.;if(A.y>1.1e5&&!big){return O;}let dist=distance(A.xyz,U.ce.xyz);let px=U.cr.w*2./U.res.x*dist;let hot=smoothstep(1.05e5,5e4,A.y-T.s.x*.5);let r=select(max(T.s.x*7.,px*26.)*(.5+hot),max(T.s.x*.5,px*2.)*1.5,big);let u=k*2.-1.;
  O.q=U.vp*vec4f(A.xyz-U.ce.xyz+(U.cr.xyz/length(U.cr.xyz)*u.x+U.cu.xyz/length(U.cu.xyz)*u.y)*r,1);O.u=u;O.c=vec4f(vec3f(1.,.86,.66)*hot,max(T.s.x*.9,px*1.6)/r);O.p=vec4f(A.xyz,dist);O.k=1.;if(big){O.k=2.;O.c=vec4f(dot(T.d.xyz,U.cr.xyz)/length(U.cr.xyz),dot(T.d.xyz,U.cu.xyz)/length(U.cu.xyz),-dot(T.d.xyz,U.cf.xyz),hot);}return O;}
 let s=(f32(vi/6u)+k.x)/NS;let A=at(T,s);let B=at(T,s+.5/NS);let g=sqrt(T.s.x/19.);let age=A.w;
 let v=A.xyz-U.ce.xyz;let dist=length(v);let dr=v/dist;let ax=B.xyz-A.xyz;let Y=normalize(cross(dr,ax));
 let r=max(T.s.x*1.2+g*(30.*pow(age,.62)+10.)*min(T.s.z+.1,1.),U.cr.w*2./U.res.x*dist*1.2);
 let thick=smoothstep(8.5e4,4.5e4,A.y)*step(0.,A.y)*smoothstep(1.,.75,s);let P=A.xyz+Y*(k.y*2.-1.)*r;
 O.q=U.vp*vec4f(P-U.ce.xyz,1);O.u=vec2f(s*s*38.,k.y*2.-1.);O.c=vec4f(thick*exp(-age/240.)*T.s.z,exp(-age*2.2/(g+.15)),age,T.s.y);O.p=vec4f(P,dist);O.k=0.;return O;}
@fragment fn fs(i:V)->@location(0) vec4f{if(i.q.z<textureLoad(dep,vec2i(i.q.xy),0)){discard;}let w=veil(i.q,i.p.w);
 // a mountain of rock: lit by the sun, glowing where it meets the air
 if(i.k>1.5){let u=i.u*1.5;let n0=textureSampleLevel(nz,smpR,vec3f(u*.23,.3),0.);let l=length(u)/(.93+.16*n0.z);let z=sqrt(max(1.-l*l,0.));let X=U.cr.xyz/length(U.cr.xyz);let Y=U.cu.xyz/length(U.cu.xyz);
  let g=textureSampleLevel(nz,smpR,vec3f(u*.42,.6),0.).xyz-.5;let n=normalize(X*u.x+Y*u.y-U.cf.xyz*z+(X*g.x+Y*g.y)*1.1);let face=sat(dot(vec3f(u,z),i.c.xyz)*1.2+.15);
  let rock=vec3f(.17,.155,.14)*(.6+.8*n0.x)/PI*(U.sunC1.xyz*sat(dot(n,U.sunD.xyz))+U.amb.xyz*.6);let glow=i.c.w*(pow(face,2.)*vec3f(1.,.55,.22)*60.+vec3f(1.,.72,.42)*25.*exp(-max(l-1.,0.)*9.)*smoothstep(.9,1.02,l)*sat(dot(vec3f(u,0.),i.c.xyz)+.5));
  let a=smoothstep(1.01,.98,l);return vec4f((rock*a+glow*smoothstep(1.5,1.2,length(u)))*w,a*w);}
 if(i.k>.5){let l=length(i.u);if(l>1.){discard;}let core=smoothstep(i.c.w*1.15,i.c.w*.6,l);let halo=pow(1.-l,3.)*.030/(l*l*9.+.05);return vec4f(i.c.xyz*(core*4000.+halo*60.)*w,0.);}
 let y=abs(i.u.y);let n=textureSampleLevel(nz,smpR,vec3f(i.u.x*.16,i.u.y*.22,i.c.z*.012+.3),0.);let m=n.x*.6+textureSampleLevel(nz,smpR,vec3f(i.u.x*.53,i.u.y*.6,.7),0.).x*.4;
 // the trail splits into two rolls as it ages
 let roll=mix(1.-y*y,1.5*exp(-pow((y-.48)/.26,2.)),smoothstep(6.,40.,i.c.z)*.75);let a=sat((roll-(.62-m)*1.7)*1.6)*i.c.x*smoothstep(1.,.8,y);
 let L=mix(U.sunC0.xyz,U.sunC1.xyz,sat(i.p.y/14e3))*.30*(.55+.7*m)+U.amb.xyz*PI*.5;let d=(i.p.xyz-U.ce.xyz)/i.p.w;
 let hot=i.c.y*smoothstep(1.,.2,y);let e=mix(vec3f(1.,.22,.04),vec3f(1.,.80,.50),hot)*hot*hot*i.c.w*step(.001,i.c.x);
 return vec4f((aerial(vec3f(.62,.58,.54)/PI*L,d,i.p.w,i.p.y)*a+e)*w,a*w);}`;
