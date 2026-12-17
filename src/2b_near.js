/* ---------- close-up detail around the camera: blast response shared by everything near the ground ---------- */
const R_BLAST=/*wgsl*/`
// wind behind the shock: outward push, then a weaker pull back
fn bwind(dp:f32,t:f32,W:f32)->f32{if(t<0.){return 0.;}let u=243.*dp/sqrt(1.+.857*dp);let td=.45*pow(max(W,.001),.333)*pow(dp+.01,-.2);let x=t/td;
 if(x<1.){return u*(1.-x)*exp(-.8*x);}if(x<4.5){return -.24*u*sin(PI*(x-1.)/3.5);}return 0.;}
struct BL{t:f32,dp:f32,q:f32,qr:f32,w:vec3f,o:vec2f};
fn blast(p:vec3f)->BL{var b:BL;b.t=-1.;b.dp=0.;b.q=0.;b.qr=0.;b.w=vec3f(0);b.o=vec2f(0,1);
 for(var i=0;i<i32(U.sim.w);i++){let D=U.det[i];if(D.p.w<0.){continue;}let v=p-D.p.xyz;let d=length(v);let s=shkAt(i,d);let t0=D.p.w-s.x;let o=normalize(v.xz+vec2f(.01));
  if(D.b.y<1.5){let Q=2.78e6*D.a.x*D.e.w/(d*d)*exp(-d/18000.);let tm=D.g.x;let e=exp(-D.p.w/tm);b.q+=Q*(1.-e);b.qr+=Q*e/tm;}
  if(t0>0.){if(s.y>b.dp){b.dp=s.y;b.t=t0;b.o=o;}let w=bwind(s.y,t0,D.a.x);b.w+=vec3f(o.x*w,abs(w)*.04,o.y*w);}}
 return b;}
fn rot3(v:vec3f,k:vec3f,a:f32)->vec3f{let c=cos(a);let s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
fn earth(p:vec3f)->vec4f{return bvp(p);}
fn corner(k:u32)->vec2f{return array<vec2f,6>(vec2f(0,0),vec2f(1,0),vec2f(0,1),vec2f(0,1),vec2f(1,0),vec2f(1,1))[k];}
`;
const R_TREE=/*wgsl*/`
struct TR{p:vec2f,H:f32,r:f32,ok:bool};
fn treeAt(c:vec2f)->TR{var T:TR;T.r=h12(c+.37);let j=vec2f(h12(c*1.31+7.),h12(c*1.73+3.));T.p=(c+.12+.76*j)*7.;
 let cl=vn2(T.p/95.+11.);T.ok=abs(T.p.x)>6.5+2.*j.y&&T.r>.10+.75*smoothstep(.62,.78,cl)&&length(T.p)>25.;T.H=(11.+17.*h12(c*2.1+9.)*(.6+.4*j.x))*(1.-.3*smoothstep(.5,.62,cl));return T;}
`;
const W_N={};
W_N.tree=R_SKY+R_FIRE+R_SHK+R_SHAD+R_TER+R_BLAST+R_TREE+/*wgsl*/`
override LOD:i32=0;
override SH:i32=0;
struct V{@builtin(position) q:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) u:vec3f,@location(3) @interpolate(flat) m:vec4f,@location(4) @interpolate(flat) h:vec2f};
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 var O:V;O.q=vec4f(0,0,-1,0);let G=select(72u,190u,LOD==1);let c=floor(U.cam.xz/7.)+vec2f(f32(ii%G),f32(ii/G))-f32(G)*.5;let T=treeAt(c);
 if(!T.ok){return O;}let dc=distance(T.p,U.cam.xz);if((LOD==0&&dc>235.)||(LOD==1&&((dc<=235.&&SH==0)||dc>655.))){return O;}
 let H=T.H;let sd=T.r*97.;let g=terH(T.p);var L=vec3f(0);var n=vec3f(0,1,0);var kind=0.;var uv=vec2f(0);let R=H*(.17+.07*h11(sd));
 if(LOD==0){
  if(vi<60u){let s=vi/30u;let q=(vi%30u)/6u;let k=corner(vi%6u);let a=(f32(q)+k.x)*PI*.4;let y=(f32(s)+k.y)*.5;let r=H*.0125*(1.06-y)+.012;
   L=vec3f(cos(a)*r,y*H*.93-.4*(1.-y),sin(a)*r);n=vec3f(cos(a),0.,sin(a));uv=vec2f(a*.6,y*H);}
  else{kind=1.;let w=vi-60u;let j=w/30u;let q=(w%30u)/6u;let k=corner(w%6u);let f=f32(j)/27.;let a=(f32(q)+.5*f32(j&1u)+.25*h11(sd+f32(j)*3.1))*PI*.4;
   let rr=R*(1.04-f*.93)*(.8+.4*h11(sd+f32(w/6u)*1.7));let y=H*(.12+.865*f);let dir=vec3f(cos(a),0.,sin(a));let sde=vec3f(-dir.z,0.,dir.x);let u=k.x;let vv=k.y*2.-1.;
   L=vec3f(0,y,0)+dir*rr*u+sde*vv*rr*.52*(.35+.65*u)+vec3f(0,-rr*.38*u*u-abs(vv)*rr*.14*u+rr*.10,0);n=normalize(vec3f(0,1,0)+dir*.75+sde*vv*.35);uv=vec2f(u,vv);}
 }else{kind=2.;let q=vi/6u;let k=corner(vi%6u);let a=f32(q)*PI/3.+sd;let x=(k.x*2.-1.);let dir=vec3f(cos(a),0.,sin(a));L=dir*x*R*1.05+vec3f(0,k.y*H,0);n=normalize(vec3f(0,.7,0)+dir*x+vec3f(-dir.z,0,dir.x)*.3);uv=vec2f(x,k.y);}
 let base=vec3f(T.p.x,g,T.p.y);let b=blast(base+vec3f(0,H*.5,0));let y=L.y/H;var strip=0.;
 // breeze, bend under blast wind, whip back, or fail
 let gu=U.env.zw*.035*(.6+.5*sin(U.cam.w*1.3+sd+T.p.x*.05));var bend=gu*y*y*H*.10+vec2f(sin(U.cam.w*2.3+sd),cos(U.cam.w*1.9+sd))*.02*y*y;
 let thr=.075+.20*h11(sd*3.3);let fail=b.dp>thr;
 if(b.t>0.){let wl=dot(b.w.xz,b.o);let load=clamp(wl*.016,-.9,1.5);let ring=b.dp*5.*exp(-b.t*.55)*cos(b.t*(5.2-H*.1))*(1.-exp(-b.t*6.));
  strip=smoothstep(.05,.30,b.dp*(1.-exp(-b.t*2.)))*.8;
  let kx=normalize(vec3f(b.o.y,0.,-b.o.x));
  if(!fail){let a=clamp(load+ring,-.8,1.15)*y*.95;L=rot3(L,kx,a);n=rot3(n,kx,a);}
  else{let snap=h11(sd*5.7)>.42;let yb=select(0.,H*(.10+.30*h11(sd*7.1)),snap);let tf=max(b.t-.12*h11(sd),0.);
   if(L.y>=yb){let sp=1.2+b.dp*7.;var a=1.5*(1.-cos(min(tf*sp*.55,1.)*PI*.5));a+=.05*sin(tf*9.)*exp(-tf);let pv=vec3f(0,yb,0);L=rot3(L-pv,kx,a);n=rot3(n,kx,a);
    let fly=select(0.,min(b.dp*26.,42.)*(.3+h11(sd*2.2))*(1.-exp(-tf*1.1)),snap);let fh=select(0.,max(yb+b.dp*9.*tf-4.9*tf*tf,0.)-yb,snap);L+=pv+vec3f(b.o.x*fly,fh,b.o.y*fly);L.y=max(L.y,.12+abs(uv.y)*.25);}
   else{let a=.25*sat(tf*3.);L=rot3(L,kx,a);}}
 }
 if(b.dp>2.2){return O;}
 let P=base+L+vec3f(bend.x,0.,bend.y);O.q=earth(P);O.p=P;O.n=n;O.u=vec3f(uv,kind);O.m=vec4f(T.r,b.q,strip,b.t);O.h=vec2f(y,H);return O;}
@fragment fn fsd(i:V){let hash=fract(i.m.x*71.3+floor(i.h.x*11.)*.37);let x=abs(i.u.x);let y=i.u.y;let lay=fract(y*11.+i.m.x);let w=(1.05-y)*(.5+.4*(1.-lay))*(.85+.3*vn2(vec2f(y*31.,i.u.x*9.+i.m.x*50.)));
 if(i.u.z<1.5||!(x<.03||(x<w&&y>.09&&vn2(vec2f(i.u.x*23.+i.m.x*40.,y*57.))>.40+i.m.z*.6*hash))){discard;}}
fn nt(p:vec2f)->f32{return vn2(p);}
@fragment fn fs(i:V,@builtin(front_facing) ff:bool)->@location(0) vec4f{
 let v=i.p-U.cam.xyz;let dist=length(v);let d=v/dist;var al=1.;var alb=vec3f(.10,.075,.055);var leaf=0.;let px=dist*U.cr.w*2./U.res.x;
 let q=i.m.y;let hash=fract(i.m.x*71.3+floor(i.h.x*11.)*.37);
 if(i.u.z<.5){let bk=vn2(vec2f(i.u.x*9.,i.u.y*2.3));alb*=.5+.9*bk;}
 else if(i.u.z<1.5){leaf=1.;let u=i.u.x;let w=abs(i.u.y);
  // twig, side shoots, then individual needles that merge with distance
  let spine=.030*(1.-u);let c0=u*19.-w*5.2+.6*vn2(vec2f(u*7.+i.m.x*30.,i.u.y*2.));let nd=abs(fract(c0)-.5)*2.;let len=(1.-u*.72)*(.70+.30*h11(floor(c0)*3.1+sign(i.u.y)+i.m.x*57.));
  let nz2=abs(fract(w*34.+c0*1.5)-.5)*2.;let ln2=.62+.38*h11(floor(w*34.+c0*1.5)*1.7+floor(c0));let far=sat(px*14.);let rib=step(nd,.16+.14*far);let ndl=smoothstep(.95,.66,nz2)*step(nd,.99*ln2+.06)*(1.-far)+far*.80*step(nd,.97);
  var a=step(w,spine)+step(w,len)*max(rib,ndl);
  al=sat(a);al*=step(i.m.z*1.15,hash+.35*(1.-u));
  alb=mix(vec3f(.016,.029,.013),vec3f(.043,.060,.026),u*.75+.35*vn2(i.p.xz*1.7))*(.75+.5*i.m.x)*mix(.42,1.12,smoothstep(0.,.75,u));}
 else{leaf=1.;let x=abs(i.u.x);let y=i.u.y;let lay=fract(y*11.+i.m.x);let w=(1.05-y)*(.55+.45*(1.-lay))*(.85+.3*vn2(vec2f(y*31.,i.u.x*9.+i.m.x*50.)));
  al=step(x,w)*step(.07,y)+step(x,.035)*step(y,.2);al*=step(i.m.z*1.1,fract(hash+floor(i.u.x*4.)*.31+floor(y*13.)*.17)+.25);alb=mix(vec3f(.013,.024,.011),vec3f(.036,.052,.022),(1.-lay)*.7+.2*i.m.x);}
 if(al<.05){discard;}
 // heat: yellow, brown, black, then burning
 let hb=q*(.75+.5*i.m.x);alb=mix(alb,vec3f(.16,.105,.035),smoothstep(4.,8.5,hb)*leaf*(.55+.45*vn2(i.p.xz*.13+i.p.y*.1)));alb=mix(alb,vec3f(.018,.015,.013),smoothstep(7.,15.,hb));
 let n=normalize(select(i.n,-i.n,!ff&&i.u.z<.5));let sh=shadow(i.p);let ao=mix(.25,1.,sat(i.h.x*1.15));
 let nl=dot(n,U.sunD.xyz);let tr=leaf*.45*pow(sat(dot(d,U.sunD.xyz)),3.);
 let selfsh=mix(1.,.30+.70*sat(i.h.x*1.3),.8);
 let sm=mix(sunMap(i.p+U.sunD.xyz*.9),1.,.22*leaf);let E=U.sunC0.xyz*(sat(nl*.6+.35)*selfsh+tr)*sh*sm+U.amb.xyz*PI*(.5+.5*n.y)*ao*(.5+.5*sh)+fireAt(i.p,n,.35)*mix(.6,1.,ao)*(.2+.8*burstMap(i.p));
 var c=alb/PI*E;
 let burn=smoothstep(8.,14.,hb)*smoothstep(.2,1.4,U.det[0].p.w)*smoothstep(900.,200.,U.det[0].p.w);
 let bo=select(1.,smoothstep(.6,5.,i.m.w),i.m.w>0.);
 c+=vec3f(1.,.26,.045)*burn*bo*2.4*smoothstep(.64,.90,vn3(i.p*vec3f(1.6,.8,1.6)+vec3f(0,-U.sim.y*2.2,0))*.65+.35*vn3(i.p*4.1+vec3f(0,-U.sim.y*4.,0)));
 return vec4f(min(aerial(c,d,dist,i.p.y),vec3f(3e4)),al);}`;
// trees in the city, close by: trunk, boughs and bunches of leaves in the same crown the simple ones further off have
W_N.ctree=R_SKY+R_FIRE+R_SHK+R_SHAD+R_BLAST+/*wgsl*/`
struct I{p:vec4f,s:vec4f};
@group(0) @binding(5) var<storage,read> ins:array<I>;
struct V{@builtin(position) q:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) u:vec4f,@location(3) @interpolate(flat) m:vec4f,@location(4) c:vec2f};
fn trunk(y:f32,H:f32,sd:f32)->vec3f{let a=sd*5.1;let b=.030*H*y*y;return vec3f(cos(a)*b+.10*sin(y*7.+sd),y*H*.66,sin(a)*b+.10*cos(y*6.+sd*2.))*vec3f(1.)-vec3f(.10*sin(sd),0.,.10*cos(sd*2.));}
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 var O:V;O.q=vec4f(0,0,-1,0);let J=ins[ii];let H=J.s.y;let W=J.s.x;let sd=J.p.w;let base=vec3f(J.p.x,0.,J.p.z);let dc=distance(base.xz,U.cam.xz);if(dc>122.){return O;}
 let cc=vec3f(0.,H*.64,0.);let ra=vec3f(W*.5,H*.36,W*.5);var L=vec3f(0);var n=vec3f(0,1,0);var uv=vec3f(0);var ao=1.;let k=corner(vi%6u);
 if(vi<108u){let q=vi/6u;let a=(f32(q%6u)+k.x)*PI/3.;let y=(f32(q/6u)+k.y)/3.;let e=vec3f(cos(a),0.,sin(a));L=trunk(y,H,sd)+e*(H*.0155*(1.22-y)+.02+.10*exp(-y*H*1.8));n=e;uv=vec3f(a*.6,y*H*.6,0.);}
 else if(vi<276u){let w=vi-108u;let j=w/24u;let q=(w%24u)/6u;let f=f32(j);let az=f*2.4+sd;let y0=.46+.072*f;let A=trunk(y0,H,sd);let el=.15+.75*h11(sd+f*3.3);let dr=normalize(vec3f(cos(az),el,sin(az)));
  let B=cc+dr*ra*(.62+.2*h11(sd*2.+f));let sx=normalize(cross(dr,vec3f(0,1,0)));let sy=cross(sx,dr);let a=(f32(q)+k.x)*PI*.5;let e=sx*cos(a)+sy*sin(a);L=mix(A,B,k.y)+e*(H*.0062*(1.15-k.y)+.008)-vec3f(0,.04*H*k.y*(1.-k.y),0);n=e;uv=vec3f(a*.6,k.y*4.,0.);}
 else{let j=f32((vi-276u)/6u);let a1=h11(j*1.37+sd*3.1);let a2=h11(j*2.11+sd*7.7);let a3=h11(j*3.73+sd*1.9);let z=mix(-.72,1.,a1);let ph=a2*6.2832;let rr=sqrt(1.-z*z);let dir=vec3f(cos(ph)*rr,z,sin(ph)*rr);
  let rad=mix(.50,1.,sqrt(a3))*(.70+.42*vn3(dir*1.9+sd));let c=cc+dir*ra*rad;let a4=h11(j*5.3+sd);let a5=h11(j*6.1+sd*2.3);let nn=normalize(dir+vec3f(a4-.5,a5-.35,a3-.5)*1.5);
  let tt=normalize(cross(nn,vec3f(.3,1.,.2)));let bt=cross(nn,tt);let s=clamp(W*.125,.50,1.15)*(.75+.5*a5);let f=k*2.-1.;
  let wv=(sin(U.cam.w*1.7+sd+dir.x*2.)+sin(U.cam.w*4.3+j))*.012*(1.+length(U.env.zw)*.12);L=c+tt*f.x*s+bt*f.y*s+vec3f(wv,wv*.4,wv*.7);n=normalize(dir*vec3f(1.,1.,1.)+nn*.45);uv=vec3f(f,1.+j);ao=smoothstep(.40,1.,rad)*(.62+.38*sat(dir.y+.55));}
 let b=blast(base+vec3f(0,H,0));let r1=h11(sd*91.7+.3);let g=sat((b.dp-.10-.12*r1)*5.);if(b.dp>2.2){return O;}
 if(b.t>0.){let kx=normalize(vec3f(b.o.y,0.,-b.o.x));let y=sat(L.y/H);let gust=clamp(dot(b.w.xz,b.o)*.010,-.5,.9)*y*(1.-g);let a=g*1.5*(1.-exp(-b.t*2.2))*(1.+.04*sin(b.t*9.)*exp(-b.t))+gust;L=rot3(L,kx,a);n=rot3(n,kx,a);}
 let P=base+L;O.q=bvp(P);O.p=P;O.n=n;O.u=vec4f(uv,L.y/H);O.m=vec4f(sd,b.q,smoothstep(.05,.30,b.dp*(1.-exp(-max(b.t,0.)*2.)))*.9,b.t);O.c=vec2f(ao,dc);return O;}
// a bunch of leaves: three layers of small ovals, every one turned its own way. Far off they run together
fn leaf(uv:vec2f,id:f32,px:f32)->vec2f{var a=0.;var hh=0.;let R0=length(uv);for(var l=0;l<3;l++){let t=f32(l)*1.1+id;let g=vec2f(uv.x*cos(t)-uv.y*sin(t),uv.x*sin(t)+uv.y*cos(t))*6.2+f32(l)*.5;let c=floor(g);let h=h12(c+id*3.7+f32(l)*9.);let h2=h12(c*1.7+id);
  let f=g-c-.5-(vec2f(h,h2)-.5)*.35;let an=h*6.2832;let q=vec2f(f.x*cos(an)+f.y*sin(an),f.y*cos(an)-f.x*sin(an));let o=step(q.x*q.x/.23+q.y*q.y/(.052*(1.-q.x*.9)),1.)*step(length(c+.5-f32(l)*.5)/6.2,.80+.22*h)*step(.18,h2);if(o>a){a=o;hh=h;}}
 let fr=smoothstep(.028,.09,px);let bl=step(R0,.62+.36*vn2(uv*2.6+id));return vec2f(mix(a,bl,fr),mix(hh,vn2(uv*3.+id*2.),fr));}
fn keep(q:vec4f,dc:f32)->bool{return h12(floor(q.xy)+.5)>=smoothstep(104.,121.,dc);}
@fragment fn fsd(i:V){if(i.u.z>.5){let a=leaf(i.u.xy,i.u.z,.04);if(a.x<.5||a.y<i.m.z*1.1){discard;}}}
@fragment fn fs(i:V,@builtin(front_facing) ff:bool)->@location(0) vec4f{
 let v=i.p-U.cam.xyz;let dist=length(v);let d=v/dist;let px=dist*U.cr.w*2./U.res.x;if(!keep(i.q,i.c.y)){discard;}
 let q=i.m.y;var al=1.;var alb=vec3f(.105,.085,.065);var lf=0.;var h=0.;let sd=i.m.x;
 if(i.u.z<.5){alb*=.45+.95*vn2(vec2f(i.u.x*11.,i.u.y*2.6));}
 else{lf=1.;let a=leaf(i.u.xy,i.u.z,px);h=a.y;al=a.x*step(i.m.z*1.1,h);if(al<.5){discard;}
  alb=mix(vec3f(.055,.085,.030),vec3f(.125,.145,.050),fract(sd*7.7))*(.55+.75*sat(i.u.w))*(.72+.60*h)*.70;}
 let hb=q*(.75+.5*fract(sd*3.3));alb=mix(alb,vec3f(.19,.11,.04)*(.6+.8*h),smoothstep(4.,8.5,hb)*lf);alb=mix(alb,vec3f(.018,.015,.013),smoothstep(7.,15.,hb));
 var n=normalize(i.n);if(lf<.5&&dot(n,d)>0.){n=-n;}
 let sh=shadow(i.p);let nl=dot(n,U.sunD.xyz);let sm=mix(sunMap(i.p+U.sunD.xyz*.5),1.,.12*lf);let tr=lf*.55*pow(sat(dot(d,U.sunD.xyz)*.5+.5),3.)*sat(.6-nl*.5);
 let E=U.sunC0.xyz*(sat(mix(nl,nl*.65+.30,lf))*mix(1.,.45+.55*i.c.x,lf)+tr)*sh*sm+U.amb.xyz*PI*(.55+.45*n.y)*mix(1.,.30+.70*i.c.x,lf)*(.4+.6*sh)+fireAt(i.p,n,.35*lf)*(.25+.75*i.c.x)*(.2+.8*burstMap(i.p+n*.1));
 var c=alb/PI*E;let burn=smoothstep(8.,14.,hb)*smoothstep(.2,1.4,U.det[0].p.w)*smoothstep(900.,200.,U.det[0].p.w);
 c+=vec3f(1.,.26,.045)*burn*2.2*smoothstep(.62,.88,vn3(i.p*vec3f(1.6,.8,1.6)+vec3f(0,-U.sim.y*2.2,0))*.65+.35*vn3(i.p*4.1+vec3f(0,-U.sim.y*4.,0)));
 return vec4f(min(aerial(c,d,dist,i.p.y),vec3f(3e4)),1.);}`;
W_N.grass=R_SKY+R_FIRE+R_SHK+R_SHAD+R_TER+R_BLAST+/*wgsl*/`
struct V{@builtin(position) q:vec4f,@location(0) p:vec3f,@location(1) u:vec2f,@location(2) @interpolate(flat) m:vec4f};
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 var O:V;O.q=vec4f(0,0,-1,0);let G=128u;let c=floor(U.cam.xz/.8)+vec2f(f32(ii%G),f32(ii/G))-f32(G)*.5;let r=h12(c+.7);let j=vec2f(h12(c*1.7+1.),h12(c*2.3+5.));let p=(c+j)*.8;
 let dc=distance(p,U.cam.xz);let cover=vn2(p/6.)*.6+vn2(p/31.)*.5;if(dc>50.||r<.25||cover<.34||abs(p.x)<3.1+1.2*j.x){return O;}
 let k=corner(vi%6u);let a=f32(vi/6u)*PI/3.+r*6.;let x=k.x*2.-1.;let h=(.16+.42*h12(c*3.1)*cover)*smoothstep(50.,38.,dc);let fern=step(.72,h12(c*5.3));
 let b=blast(vec3f(p.x,.2,p.y));let w=b.w.xz*.055+U.env.zw*.02*(1.+sin(U.cam.w*2.1+p.x*.6+p.y*.4));let fl=sat(b.dp*5.)*sat(b.t*4.);
 var P=vec3f(p.x+cos(a)*x*.33,k.y*h*(1.-.65*fl),p.y+sin(a)*x*.33);let bd=w/(1.+length(w))*k.y*h*1.1+b.o*fl*k.y*h*.8;P.x+=bd.x;P.z+=bd.y;P.y+=terH(p)-.02;
 O.q=earth(P);O.p=P;O.u=vec2f(x,k.y);O.m=vec4f(r,b.q,fern,b.t);return O;}
@fragment fn fs(i:V)->@location(0) vec4f{
 let x=i.u.x*5.+i.m.x*9.;let id=floor(x);let f=abs(fract(x)-.5)*2.;let hh=.45+.55*h11(id*3.7+i.m.x*31.);var al=step(i.u.y,hh)*step(f,1.-i.u.y/hh*.92);
 if(i.m.z>.5){let y=i.u.y;let ax=abs(i.u.x);al=step(ax,(1.-y)*.95)*step(.35,abs(fract(y*9.-ax*2.)-.5)*2.);}
 if(al<.5){discard;}
 var alb=mix(vec3f(.05,.075,.022),vec3f(.15,.15,.055),i.u.y*(.4+.6*fract(i.m.x*7.)));alb=mix(alb,vec3f(.15,.10,.04),smoothstep(3.,7.,i.m.y));alb=mix(alb,vec3f(.017),smoothstep(7.,13.,i.m.y));
 let v=i.p-U.cam.xyz;let dist=length(v);let d=v/dist;let sh=shadow(i.p);let up=vec3f(0,1,0);let ao=.25+.75*i.u.y;
 let E=U.sunC0.xyz*sat(U.sunD.y*.7+.2)*sh*(.1+.9*sunMap(i.p))*ao*.75+U.amb.xyz*PI*ao*.7+fireAt(i.p,up,.6)*ao*(.1+.9*burstMap(i.p));
 var c=alb/PI*E;let g=smoothstep(7.,12.,i.m.y)*smoothstep(60.,8.,U.det[0].p.w)*step(.6,fract(i.m.x*13.));c+=vec3f(1.,.25,.04)*g*1.6*i.u.y*vn3(i.p*9.+vec3f(0,-U.sim.y*5.,0));
 return vec4f(aerial(c,d,dist,i.p.y),al);}`;
W_N.prop=R_SKY+R_FIRE+R_SHK+R_SHAD+R_BLAST+/*wgsl*/`
struct V{@builtin(position) q:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) l:vec3f,@location(3) @interpolate(flat) m:vec4f,@location(4) @interpolate(flat) k:vec4f,@location(5) c:vec3f,@location(6) @interpolate(flat) t:vec3u};
override KD:i32=0; // 0 cars, 1 lamp posts and the railings of bridges
// p: where, which way its street runs and on which side, whether it is moving. k: the key its looks are drawn from. cars() in 3_main.js picks the ones worth drawing
struct Car{p:vec4f,k:vec4f};
@group(0) @binding(5) var<storage,read> cs:array<Car>;
// Cars. One boxy body for every distance, in five kinds: saloon, hatchback, off-roader, van and pickup. Ten slices along the car, each with how high it is there
const CRS=array<vec2f,50>(
 vec2f(-2.20,.86),vec2f(-2.10,.95),vec2f(-1.55,.98),vec2f(-1.02,1.39),vec2f(-.35,1.43),vec2f(.25,1.41),vec2f(.95,.99),vec2f(1.50,.94),vec2f(2.10,.83),vec2f(2.20,.75),
 vec2f(-1.95,.92),vec2f(-1.88,1.03),vec2f(-1.55,1.41),vec2f(-1.00,1.46),vec2f(-.35,1.47),vec2f(.25,1.44),vec2f(.92,1.02),vec2f(1.40,.96),vec2f(1.86,.86),vec2f(1.95,.78),
 vec2f(-2.25,1.04),vec2f(-2.18,1.16),vec2f(-1.95,1.66),vec2f(-1.10,1.72),vec2f(-.35,1.73),vec2f(.25,1.70),vec2f(.90,1.16),vec2f(1.50,1.12),vec2f(2.14,1.03),vec2f(2.25,.92),
 vec2f(-2.42,1.26),vec2f(-2.34,1.90),vec2f(-1.55,1.95),vec2f(-.90,1.96),vec2f(-.20,1.96),vec2f(.75,1.93),vec2f(1.35,1.30),vec2f(1.75,1.16),vec2f(2.22,1.00),vec2f(2.32,.86),
 vec2f(-2.55,1.00),vec2f(-2.50,1.10),vec2f(-.66,1.10),vec2f(-.56,1.60),vec2f(-.10,1.68),vec2f(.35,1.65),vec2f(1.00,1.14),vec2f(1.55,1.10),vec2f(2.25,1.02),vec2f(2.35,.92));
// waistline, half width, half width of the roof, wheel radius
const CRB=array<vec4f,5>(vec4f(.93,.90,.63,.325),vec4f(.97,.87,.64,.315),vec4f(1.10,.95,.72,.375),vec4f(1.24,.98,.84,.350),vec4f(1.08,.97,.70,.385));
// where the axles are, rear and front
const CRA=array<vec2f,5>(vec2f(-1.35,1.36),vec2f(-1.22,1.24),vec2f(-1.38,1.42),vec2f(-1.46,1.52),vec2f(-1.58,1.50));
fn kindC(r2:f32)->u32{if(r2<.46){return 0u;}if(r2<.63){return 1u;}if(r2<.80){return 2u;}if(r2<.90){return 3u;}return 4u;}
// corner j of slice i, cr how crushed it is. j runs from the sill on one side over the roof to the other
fn shell(i:u32,j:u32,ty:u32,cr:f32,sd:f32)->vec3f{let S=CRS[ty*10u+min(i,9u)];let B=CRB[ty];let h=select(j,9u-j,j>4u);let s=select(1.,-1.,j>4u);let g=sat((S.y-B.x)/.36);let end=select(0.,1.,i==0u||i==9u);
 var q=vec2f(B.y-.10,.25);if(h==1u){q=vec2f(B.y-.01,.43);}else if(h==2u){q=vec2f(B.y+.02,.70);}else if(h==3u){q=vec2f(B.y-.01,min(B.x,S.y-.035));}else if(h==4u){q=vec2f(mix(B.y-.07,B.z,g),S.y);}
 var p=vec3f(q.x*s*(1.-.05*end),q.y+select(0.,.06,end>.5&&h==0u),S.x);
 if(cr>0.){let w=vn3(vec3f(p.x*1.3+sd*31.,p.y*1.6,p.z*1.15));let w2=vn3(p*3.7+sd*17.);p.y-=cr*(.50*smoothstep(.85,1.5,p.y)*(.45+1.1*w)+.10*(w2-.5));p.x*=1.-cr*.34*w*w2*1.6;p.x+=cr*.20*(w-.5)*sat(p.y);p.z*=1.-cr*.10*w;}
 return p;}
// cars, and the lamp posts on the pavement. The nearest streets come first, so a shorter draw leaves out the far lamps
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 var O:V;O.q=vec4f(0,0,-1,0);let car=KD==0;let J=cs[select(0u,ii,car)];
 var ax=u32(J.p.z)&1u;var sd=f32(u32(J.p.z)>>1u)*2.-1.;var base=vec3f(J.p.x,0.,J.p.y);var key=J.k.xy;let mv=car&&J.p.w>.5;var brg=false;var rv=0.;
 if(!car){let nS=32u;ax=ii%2u;sd=f32((ii/2u)%2u)*2.-1.;let s=i32((ii/4u)%nS);let l0=i32(ii/(4u*nS));let ln=f32((l0+1)/2)*select(-1.,1.,(l0&1)==1);
  let camA=select(U.cam.zx,U.cam.xz,ax==0u);// x: across, y: along. ax 0 streets run along z, 1 along x
  let road=(floor(camA.x/110.+.5)+ln)*110.;let slot=floor(camA.y/27.5)+f32(s)-f32(nS)*.5;let al=(slot+.5)*27.5;key=vec2f(road*.013+f32(ax)*3.+sd,slot);let acr=road+sd*10.9;base=select(vec3f(al,0.,acr),vec3f(acr,0.,al),ax==0u);
  // only every third street that runs along x has a bridge
  rv=abs(riverD(base.xz));brg=ax==1u&&abs(fract(road/330.+.5)-.5)<.02&&rv<99.;let b0=abs((fract(al/110.+.5)-.5)*110.);if(!brg&&b0<11.){return O;}
  if(builtAt(base.xz)<.5||(rv<99.&&!brg)||parkAt(base.xz)>.5||boulD(base.xz)<22.){return O;}}
 let r=select(h12(key+1.),1.001,mv);let r2=h12(key*1.9+4.);let r3=h12(key*2.7+8.);
 let fw=select(sd,-sd,ax==0u); // which way a car points along its street. Everybody keeps right
 let f=(vi%36u)/6u;let pt=select(vi/36u,0u,car);let k=corner(vi%6u)*2.-1.;let a3=f/2u;let sg=f32(f&1u)*2.-1.;var n=vec3f(0);var q=vec3f(0);
 if(a3==0u){n=vec3f(sg,0,0);q=vec3f(sg,k.y,-k.x*sg);}else if(a3==1u){n=vec3f(0,sg,0);q=vec3f(k.x*sg,sg,-k.y);}else{n=vec3f(0,0,sg);q=vec3f(k.x*sg,k.y,sg);}
 var c=vec3f(0);var h=vec3f(0);var mat=0.;
 if(car){
 }else{if(pt==0u){c=vec3f(0,4.,0);h=vec3f(.07,4.,.07);mat=4.;if(q.y>0.){h.x*=.6;h.z*=.6;}}else if(pt==1u){c=vec3f(-sd*.9,7.95,0);h=vec3f(.95,.05,.05);mat=4.;}else if(pt==2u){c=vec3f(-sd*1.75,7.88,0);h=vec3f(.34,.06,.13);mat=5.;}
  else if(brg&&rv<86.){if(pt==3u){c=vec3f(sd*1.9,.52,0);h=vec3f(.16,.52,13.76);mat=4.25;}else if(pt==4u){c=vec3f(sd*1.9,1.10,0);h=vec3f(.22,.06,13.76);mat=4.25;}else{c=vec3f(sd*1.9,.66,0);h=vec3f(.24,.66,.30);mat=4.25;}}
  else{return O;}}
 var L=c+q*h;var lc=L;let b=blast(base+vec3f(0,1,0));if(b.dp>3.){return O;}
 var N=n;var kz=f32(a3);
 if(car){let ty=kindC(r2);O.t=vec3u(ty,0u,0u);let B=CRB[ty];let cr=sat((b.dp-(.10+.09*r2))*5.)*step(0.,b.t)*(1.-exp(-max(b.t,0.)*2.5))*(.55+.6*r3);let kc=corner(vi%6u);let qd=vi/6u;mat=6.;kz=0.;
  if(qd<89u){var A=vec3f(0);var Bq=vec3f(0);var C=vec3f(0);
   if(qd<81u){let i=qd/9u;let j=qd%9u;L=shell(i+u32(kc.x),j+u32(kc.y),ty,cr,r3);lc=shell(i+u32(kc.x),j+u32(kc.y),ty,0.,r3);A=shell(i,j,ty,cr,r3);Bq=shell(i+1u,j+1u,ty,cr,r3);C=shell(i+1u,j,ty,cr,r3)-shell(i,j+1u,ty,cr,r3);O.t=vec3u(ty,select(select(1u,2u,j==3u||j==5u),3u,j==4u),i);}
   else{let e=(qd-81u)/4u;let j=(qd-81u)%4u;let i=e*9u;let jj=j+u32(kc.y);L=shell(i,select(jj,9u-jj,kc.x>.5),ty,cr,r3);lc=shell(i,select(jj,9u-jj,kc.x>.5),ty,0.,r3);A=shell(i,j,ty,cr,r3);Bq=shell(i,8u-j,ty,cr,r3);C=shell(i,9u-j,ty,cr,r3)-shell(i,j+1u,ty,cr,r3);O.t=vec3u(ty,4u+e,i);}
   O.c=vec3f(kc,0.);N=normalize(cross(Bq-A,C)+vec3f(0,1e-6,0));if(dot(N,(A+Bq)*.5-vec3f(0,.62,(A.z+Bq.z)*.42))<0.){N=-N;}}
  else if(qd<133u){let w=(qd-89u)/11u;let f2=(qd-89u)%11u;let sx=f32(w&1u)*2.-1.;let R=B.w;let ctr=vec3f(sx*(B.y-.115),R,select(CRA[ty].x,CRA[ty].y,w>1u));mat=3.;
   if(cr>.35&&h12(vec2f(f32(w)+r*37.,r2*91.))<.3){return O;}
   if(f2<10u){let a=(f32(f2)+kc.x)*.62832;let e=vec3f(0.,cos(a),sin(a));L=ctr+e*R+vec3f(sx*(kc.y*.21-.105),0,0);let am=(f32(f2)+.5)*.62832;N=vec3f(0.,cos(am),sin(am));O.c=vec3f(2.,0.,0.);}
   else{let u=kc*2.-1.;L=ctr+vec3f(sx*.106,u.y*R,u.x*R);N=vec3f(sx,0,0);O.c=vec3f(u,1.);}
   lc=L;L.y+=cr*.08;L.x*=1.-.08*cr;}
  else{let w=(vi-798u)/36u;mat=7.; // mirrors, bumpers, rails on the roof
   if(w<2u){let sx=f32(w)*2.-1.;c=vec3f(sx*(B.y+.10),B.x+.09,CRS[ty*10u+6u].x-.20);h=vec3f(.10,.065,.05);}
   else if(w<4u){let e=select(0u,9u,w==3u);c=vec3f(0,.42,CRS[ty*10u+e].x*.995);h=vec3f(B.y-.03,.095,.06);mat=8.;}
   else{if(ty!=2u){return O;}let sx=f32(w-4u)*2.-1.;c=vec3f(sx*(B.z-.05),CRS[ty*10u+4u].y+.045,-.80);h=vec3f(.022,.022,.95);mat=8.;}
   L=c+q*h;lc=L;N=n;L.y-=cr*.2;kz=f32(a3);}}
 if(car){ // local frame: x across, z along
  if(ax==1u){L=vec3f(L.z,L.y,L.x);N=vec3f(N.z,N.y,N.x);}var yaw=(r3-.5)*select(.08,.0,mv)+select(0.,PI,fw<0.);let m=max(b.dp-(.10+.09*r2),0.);
  // the wind swings a car broadside before it starts to roll, so it tumbles over its long side and never stands on its nose
  if(b.t>0.&&m>0.){var dy=atan2(b.o.y,-b.o.x)-f32(ax)*PI*.5;dy-=round(dy/PI)*PI;yaw+=dy*smoothstep(0.,.22,1.-exp(-b.t*1.2));}
  L=rot3(L,vec3f(0,1,0),yaw);N=rot3(N,vec3f(0,1,0),yaw);
  if(b.t>0.){let kx=normalize(vec3f(b.o.y,0.,-b.o.x));
   if(m>0.){let e=1.-exp(-b.t*(1.2-.4*sat(m)));let go=min(m*95.,120.)*(.5+r3)*e;let roll=go/1.35;let qt=select(PI*.5,PI,r>.60);let fin=round(min(m*95.,120.)*(.5+r3)/1.35/qt)*qt;let a=mix(roll,fin,smoothstep(.75,.98,e));
    let cg=vec3f(0,.75,0);L=rot3(L-cg,kx,a);N=rot3(N,kx,a);let sw=min(m*6.,1.6)*(r2-.5)*e;L=rot3(L,vec3f(0,1,0),sw);N=rot3(N,vec3f(0,1,0),sw);
    let hop=min(m*22.,14.)*r2;let th=b.t*1.3;let air=max(hop*th*2.-4.9*th*th,0.);let cq=sat(m*5.)*(1.-exp(-b.t*2.5))*(.55+.6*r3);let rest=select(.70-.40*cq,.75,cos(a)>0.)*abs(cos(a))+(.86-.36*cq)*abs(sin(a));L+=vec3f(b.o.x*go,rest-.03-.12*cq+air,b.o.y*go);}
   else{let a=b.dp*2.2*exp(-b.t*1.6)*sin(b.t*9.);L=rot3(L,kx,a);N=rot3(N,kx,a);}}
 }else{if(ax==1u){L=vec3f(L.z,L.y,L.x);N=vec3f(N.z,N.y,N.x);}
  if(b.t>0.&&mat!=4.25){let kx=normalize(vec3f(b.o.y,0.,-b.o.x));let y=sat(L.y/8.);let a=sat((b.dp-.05)*4.5)*1.45*(1.-exp(-b.t*2.4))*smoothstep(0.,.35,y+.12*r)+b.dp*.8*exp(-b.t)*sin(b.t*11.)*y*y;L=rot3(L,kx,a);N=rot3(N,kx,a);}}
 let P=base+L;O.q=earth(P);O.p=P;O.n=N;O.l=lc;O.m=vec4f(r2,b.q,b.t,b.dp);O.k=vec4f(mat,r3,kz,r);return O;}
@fragment fn fs(i:V)->@location(0) vec4f{
 let v=i.p-U.cam.xyz;let dist=length(v);let d=v/dist;var n=normalize(i.n);if(dot(n,d)>0.){n=-n;}var alb=vec3f(.1);var sp=0.;var em=vec3f(0);let night=U.sunC0.w;let m=i.k.x;
 if(m==6.||m>6.5){let h=i.k.y;let ty=i.t.x;let l=i.l;let a=abs(l);let B=CRB[ty];let px=dist*U.cr.w*2./U.res.x;let ln=sat(1.-px*28.);let fc=i.t.y;let sg=i.t.z;let hit=step(0.,i.m.z)*step(.03,i.m.w);sp=.40;
  alb=carCol(h);let paint=alb;let R=CRS[ty*10u+5u].y;let len=select(CRS[ty*10u].x,CRS[ty*10u+9u].x,l.z>0.);var gl=0.;
  if(m==7.){alb=mix(paint,vec3f(.02),step(.5,fract(h*7.)));if(i.k.z==2.&&l.z<CRS[ty*10u+6u].x-.2){alb=vec3f(.02);gl=1.;}}
  else if(m==8.){alb=mix(paint*.9,vec3f(.028,.028,.030),select(step(.35,fract(h*13.)),1.,ty>1u||l.y>1.2));sp=.12;}
  else{
   // where the glass is. t: up from the waistline to the roof
   let t=(l.y-B.x)/(R-B.x);let zf=mix(CRS[ty*10u+6u].x,CRS[ty*10u+5u].x,t)-.13;var zr=mix(CRS[ty*10u+select(2u,1u,ty==1u||ty==2u)].x,CRS[ty*10u+select(3u,2u,ty==1u||ty==2u)].x,t)+.15;if(ty==3u){zr=.12;}if(ty==4u){zr=-.46;}
   let pb=select(-.30,-9.,ty>2u);let post=step(.035,abs(l.z-pb))*select(1.,step(.03,abs(l.z+1.22)),ty==2u);
   if(fc==2u){gl=step(zr,l.z)*step(l.z,zf)*step(.07,t)*step(t,.90)*post;}
   let wr=select(select(2u,1u,ty==1u||ty==2u),0u,ty==3u);let hx=mix(B.y-.07,B.z,sat(t));
   if(fc==3u&&(sg==5u||sg==wr)){let v=i.c.x;gl=step(a.x,hx-.085)*step(.07,v)*step(v,.93);if(ty==3u&&sg==0u){gl*=step(.04,a.x)*step(.22,v);}
    if(gl>.5&&sg==5u&&ln>0.){let wp=abs(fract((l.x+.02)/.66)-.5)*.66-.0;alb=alb;gl=1.-ln*step(v,-1.)*step(wp,0.);}}
   // bodywork
   if(fc<3u){
    // wheel arches, sills, doors with handles, fuel flap
    let wh=min(length(vec2f(l.z-CRA[ty].x,l.y-B.w)),length(vec2f(l.z-CRA[ty].y,l.y-B.w)));let arch=step(wh,B.w+.065);let lip=step(wh,B.w+.10)*(1.-arch);
    let clad=select(0.,1.,ty==2u||ty==4u);alb=mix(alb,vec3f(.030),clad*max(step(wh,B.w+.13),step(l.y,.44)));alb=mix(alb,alb*.72,lip*ln*(1.-clad));
    let d0=select(.62,.80,ty>2u);let d1=select(select(-.30,-.34,ty==3u),-.46,ty==4u);let d2=select(-9.,-1.16,ty==0u||ty==2u);
    let sm1=min(abs(l.z-d0),min(abs(l.z-d1),abs(l.z-d2)));let dr=step(.36,l.y)*step(l.y,B.x+.02);let seam=max(step(sm1,.009)*dr,step(abs(l.y-.37),.008)*step(d2,l.z)*step(l.z,d0)*step(-2.,d2)+step(abs(l.y-.37),.008)*step(d1,l.z)*step(l.z,d0));alb*=1.-.72*sat(seam)*ln;
    if(ty==3u){alb*=1.-.6*ln*step(abs(l.y-1.02),.008)*step(l.z,d1)*step(-2.2,l.z);alb*=1.-.7*ln*step(abs(l.z+1.60),.008)*step(.36,l.y);}
    alb*=1.-.30*smoothstep(.035,.0,abs(l.y-.70))*select(0.,1.,fc==1u);alb*=1.+.20*smoothstep(.05,.0,abs(l.y-B.x+.04)); // crease and waist edge
    let hd=step(abs(l.y-B.x+.14),.017)*step(min(abs(l.z-d1-.13),abs(l.z-d2-.13)),.085);alb=mix(alb,mix(vec3f(.42),vec3f(.03),step(.5,fract(h*5.))),hd*ln);
    let ff=step(abs(l.z+1.62),.075)*step(abs(l.y-.80),.075);alb*=1.-.35*ln*ff*step(.065,max(abs(l.z+1.62),abs(l.y-.80)))*select(0.,1.,ty!=3u);
    alb=mix(alb,vec3f(.010),arch);sp*=1.-arch;
    // lamps wrap round the corners
    let lf=step(len-.20,l.z)*step(abs(l.y-(CRS[ty*10u+9u].y-.10)),.065)*step(0.,l.z);let lr=step(l.z,len+.15)*step(abs(l.y-(CRS[ty*10u].y-.14)),.085)*step(l.z,0.);alb=mix(alb,vec3f(.62,.63,.62),lf);alb=mix(alb,vec3f(.40,.012,.010),lr);
    if(fc==2u&&gl<.5&&t>.02){alb=mix(alb,vec3f(.020),step(.5,fract(h*3.))*step(zr-.05,l.z)*step(l.z,zf+.05)*step(t,.93)*step(.04,t));} // black pillars on some
   }else if(fc==3u){
    if(sg==5u||sg==wr){alb=mix(alb,vec3f(.015),step(.5,fract(h*3.))*step(a.x,hx-.05)*(1.-gl));}
    else if(l.z>CRS[ty*10u+6u].x-.01){alb*=1.-.6*ln*max(step(abs(a.x-(B.y-.14)),.007),step(abs(l.z-CRS[ty*10u+6u].x-.10),.010));alb*=1.-.10*smoothstep(.03,.0,abs(a.x-.34));alb=mix(alb,vec3f(.02),ln*step(abs(l.z-CRS[ty*10u+6u].x-.05),.035)*step(a.x,B.y-.16));}
    else if(ty==4u&&l.z<-.66){let w=min(B.y-.17-a.x,min(-.74-l.z,l.z+2.43));alb=mix(alb,vec3f(.035)*(.6+.5*step(.5,fract(l.x*7.)))*smoothstep(-.1,.5,w+.25),step(0.,w));sp*=step(w,0.);} // the bed
    else if(ty==0u&&sg==1u){alb*=1.-.6*ln*step(abs(a.x-(B.y-.16)),.007);}
    else if(sg>2u&&sg<5u){alb*=1.-.5*ln*step(abs(a.x-(B.z-.07)),.008);if(fract(h*17.)<.3&&ty!=3u){let q=max(a.x-.36,abs(l.z+.10)-.24);alb=mix(alb,vec3f(.012),step(q,0.));}}
   }else{
    // nose and tail
    let yt=CRS[ty*10u+select(0u,9u,fc==5u)].y;let y=(l.y-.30)/(yt-.30);
    if(fc==5u){let gw=select(.40,.50,ty>1u);let gr=step(a.x,gw)*step(yt-.21,l.y)*step(l.y,yt-.05);alb=mix(alb,vec3f(.012)+.10*step(.62,fract(l.y*26.))*ln,gr);alb=mix(alb,vec3f(.5),gr*ln*step(length(l.xy-vec2f(0.,yt-.13)),.040));
     alb=mix(alb,vec3f(.018),step(l.y,.36)*step(a.x,.62));let lp=step(gw+.05,a.x)*step(abs(l.y-yt+.10),.065);alb=mix(alb,vec3f(.66,.67,.66)-.25*step(.045,abs(length(vec2f(a.x-.66,l.y-yt+.10))-.02)),lp);}
    else{let lp=step(.56,a.x)*step(abs(l.y-yt+.14),.085);alb=mix(alb,mix(vec3f(.42,.012,.010),vec3f(.50,.16,.02),step(.06,l.y-yt+.14)*step(.5,fract(h*9.))),lp);alb*=1.-.5*ln*step(abs(l.y-.56),.007);
     let pl=step(a.x,.26)*step(abs(l.y-.66),.06);alb=mix(alb,mix(vec3f(.56,.56,.52),vec3f(.05,.06,.12),step(.5,vn2(vec2f(l.x*38.+h*90.,3.)))*step(abs(l.y-.66),.035)*ln),pl);}
   }
   // lamps: lit at night, hazards after the blast, and everybody brakes at the flash
   let rear=step(l.z,len+.16)*step(l.z,0.);let front=step(len-.20,l.z)*step(0.,l.z);let y9=CRS[ty*10u+9u].y;let y0=CRS[ty*10u].y;
   let LF=front*step(.45,a.x)*step(abs(l.y-y9+.10),.065);let LR=rear*step(.56,a.x)*step(abs(l.y-y0+.14),.085);
   if(fc!=3u){let haz=step(.012,i.m.w)*step(i.m.w,.14)*step(0.,i.m.z)*step(.45,h)*step(i.m.z,26.);em+=(LF+LR)*vec3f(1.,.35,.02)*haz*2.5*step(.5,fract(U.sim.y*1.4+h*7.));
    if(night>.5&&i.m.z<0.){em+=(LF*vec3f(1.,.93,.8)*2.6+LR*vec3f(.6,.012,.006))*step(.80,i.k.w);}
    if(U.sim.w>.5&&i.k.w>=1.&&i.m.w<.30){em+=LR*vec3f(1.6,.03,.012);}}
   // seats and headrests in the dark behind the glass
   if(gl>.5){let dl=d;alb=vec3f(.010,.013,.015);if(ln>0.&&fc==2u){let st=max(step(abs(l.z-.02-.10*t),.10),step(abs(l.z+.86-.10*t),.10)*select(0.,1.,ty<3u));alb+=vec3f(.030,.028,.026)*ln*st*smoothstep(.75,.55,t);}
    if(fc==3u&&sg==5u){alb+=vec3f(.028)*ln*step(i.c.x,1.)*step(.60,i.c.x)*smoothstep(.02,.0,abs(abs(l.x-.36)-.15)-.02);}}
  }
  // glass: clean before, crazed or missing after
  let cz=vn3(l*23.)*.6+vn3(l*61.)*.4;let gone=gl*hit*step(.38+.3*vn3(l*5.+h*9.),.62*sat(.4+i.m.w*4.));alb=mix(alb,vec3f(.30,.33,.34),gl*hit*step(.66,cz));sp=mix(sp,1.-.75*hit,gl);alb=mix(alb,vec3f(.008),gone);sp*=1.-gone;
  // road dirt low down, then bare scraped metal and dust on the dents
  alb=mix(alb,vec3f(.13,.115,.095),(1.-gl)*smoothstep(.75,.25,l.y)*(.10+.35*fract(h*29.))*(.4+.9*vn3(l*vec3f(3.,5.,3.)+h*40.)));
  let sc=hit*(1.-gl)*smoothstep(.10,.35,i.m.w);alb=mix(alb,vec3f(.20,.19,.18)*(.6+.8*cz),sc*step(.60,vn3(l*vec3f(9.,5.,2.5)+h*20.)));alb=mix(alb,vec3f(.17,.145,.115),sc*.55*vn3(l*2.2+3.));n=normalize(n+sc*(vec3f(vn3(l*6.),vn3(l*6.+9.),vn3(l*6.+17.))-.5)*.9);
  let bu=smoothstep(10.,24.,i.m.y);alb=mix(alb,mix(vec3f(.028,.024,.022),vec3f(.085,.047,.030),smoothstep(.46,.76,vn3(l*3.1+h*5.)))*(.55+.9*vn3(l*13.)),bu*(1.-gl));alb=mix(alb,vec3f(.006),bu*gl*step(.22,vn3(l*4.+h*7.)));sp*=1.-bu*.9;}
 else if(m<3.5){alb=vec3f(.017);if(i.c.z>.5){let r=length(i.c.xy);if(r>1.){discard;}let an=atan2(i.c.x,i.c.y);let ns=select(select(5.,7.,i.k.y>.4),10.,i.k.y>.75);let sk=step(.40,abs(fract(an/6.2832*ns)-.5)*2.);
   let rim=step(r,.68);alb=mix(alb,mix(vec3f(.022),vec3f(.36,.365,.37)*select(1.,.22,fract(i.k.y*31.)<.25),max(max(sk,step(r,.17)),step(.60,r))),rim);alb=mix(alb,vec3f(.05),step(r,.085));sp=.22*rim;alb*=1.-.4*step(abs(r-.69),.02);}
  else{alb*=.8+.5*step(.5,fract(i.p.x*9.+i.p.z*9.));}}
 else if(m<4.5){alb=vec3f(.14,.15,.15);sp=.2;if(m>4.1){alb=vec3f(.36,.35,.325)*(.75+.35*vn2(vec2f(i.p.x*.7,i.p.y*2.1))+.12*vn2(i.p.xz*6.))*(1.-.35*step(.96,fract(i.p.x/3.4)));sp=0.;}}
 else{alb=vec3f(.3);if(night>.5&&U.sim.w<.5){em=vec3f(1.,.72,.40)*9.*step(i.l.y,7.85);}}
 alb=mix(alb,vec3f(.03,.024,.02),smoothstep(10.,24.,i.m.y)*step(abs(m-3.),.6));alb*=.85+.3*vn3(i.l*2.+i.m.x*9.);
 let sh=shadow(i.p);let ao=.45+.55*sat(i.p.y/1.1);let sm=sunMap(i.p+n*.05);let E=U.sunC0.xyz*max(U.sunD.y,0.)*(.5-.5*n.y)*.46*(.3+.7*sh)*ao+U.sunC0.xyz*sat(dot(n,U.sunD.xyz))*sh*sm+U.amb.xyz*PI*(.5+.5*n.y)*ao+fireAt(i.p,n,0.)*burstMap(i.p+n*.05);var c=alb/PI*E+em;
 let rf=reflect(d,n);let F=(.04+.96*pow(1.-sat(-dot(n,d)),5.))*sp;c+=F*skyL(normalize(vec3f(rf.x,abs(rf.y)+.02,rf.z)));c+=F*U.sunC0.xyz*sh*sm*pow(sat(dot(rf,U.sunD.xyz)),400.)*20.;
 for(var k=0;k<i32(U.sim.w);k++){let D=U.det[k];if(D.b.x>0.){let lv=vec3f(D.p.x,max(D.p.y,D.d.x*.5),D.p.z)-i.p;c+=FC*F*D.b.x/dot(lv,lv)*pow(sat(dot(rf,normalize(lv))),180.)*14.;}}
 return vec4f(min(aerial(c,d,dist,i.p.y),vec3f(3e4)),1);}`;

/* ---------- particles ---------- */
const R_PART=`struct PT{p:vec4f,v:vec4f,a:vec4f};
const NCH=5000u;const NPF=5000u;const BX=52.;
`;
W_N.part=R_SHK+R_TER+R_BLAST+R_PART+/*wgsl*/`
@group(0) @binding(1) var<storage,read_write> P:array<PT>;
fn turb(p:vec3f,t:f32)->vec3f{return vec3f(vn3(p*.21+vec3f(t*.7,0,0)),vn3(p*.21+vec3f(9.,t*.7,3.)),vn3(p*.21+vec3f(4.,7.,t*.7)))*2.-1.;}
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id:vec3u){
 let i=id.x;if(i>=arrayLength(&P)){return;}var q=P[i];let fi=f32(i);let dt=U.obs2.w;let env=i32(U.env.x);
 let r1=h11(fi*.137+1.3);let r2=h11(fi*.071+7.7);let r3=h11(fi*.193+3.1);
 var ty=0.;if(i<NCH){ty=4.;}else if(i<NCH+NPF){ty=5.;}else{ty=select(select(select(3.,2.,r1<.74),1.,r1<.50),0.,r1<.14);}
 var gy=U.obs3.y;let c=vec3f(U.cam.x,gy,U.cam.z);
 let rs=U.obs3.x>.5||q.a.x<0.||q.a.w<-1.;
 if(rs){q.p=vec4f(c.x+(r2*2.-1.)*BX,gy+select(.02,r1*18.,ty==0.||ty==3.),c.z+(r3*2.-1.)*BX,0.);q.v=vec4f(0);q.a=vec4f(ty,h11(fi*.37),r3*6.28,0.);}
 q.a.x=ty;
 // keep the field centred on the viewer
 let rel=q.p.xz-c.xz;let wr=floor((rel+BX)/(2.*BX));if(any(wr!=vec2f(0))){q.p.x-=wr.x*2.*BX;q.p.z-=wr.y*2.*BX;if(q.v.w>.5&&ty!=4.&&ty!=2.){q.p.y=gy+fract(q.p.y*7.31+r2)*14.;}}
 // the ground under this very piece, not under the viewer
 gy=select(max(terH(q.p.xz),select(-1e3,0.,env==2)),0.,env==1);if(rs){q.p.y+=gy-c.y;}if(q.v.w<.5&&(ty==1.||ty==2.||ty==4.)){q.p.y=gy;}
 let b=blast(q.p.xyz);let h=max(q.p.y-gy,0.);let prof=mix(.45,1.,sat(h/2.5));let W=b.w*prof;let wm=length(W);let amb=vec3f(U.env.z,0.,U.env.w)*.35*prof;let tb=turb(q.p.xyz,U.sim.y);
 let tk=fract(U.sim.y*3.71+U.pcam.w*.0137)*211.;let seed=h13(vec3f(fi*.173,tk,3.7));let s2=h13(vec3f(fi*.291,tk+17.,9.1));let s3=h13(vec3f(fi*.437,tk+31.,5.3));let s4=h13(vec3f(fi*.619,tk+47.,1.9));
 // ty 1, 2, 4: p.w is 0 before the shock, then counts seconds since it struck. Each piece is thrown once, whatever the playback speed
 let loose=ty==1.||ty==2.||ty==4.;var hit=false;if(loose){if(b.t<=0.){q.p.w=0.;}else if(q.p.w<=0.){hit=b.t<1.2;q.p.w=max(select(5.,.0001,hit),.0001);}else{q.p.w=min(q.p.w+dt,60.);}}
 if(ty==0.){let wt=W+amb+tb*(.35+wm*.3)+vec3f(0,-.05,0);q.v=vec4f(mix(q.v.xyz,wt,1.-exp(-dt*9.)),1.);q.a.w=1.;if(h<.02&&q.v.y<0.){q.v.y=abs(q.v.y);}if(h>22.){q.p.y=gy+seed*8.;}}
 else if(ty==1.){ // leaves, needles, paper
  if(q.v.w<.5){if(wm>4.+9.*q.a.y){q.v=vec4f(W*.3+vec3f(0,(.06+.16*s2)*wm+1.,0),1.);}}
  else{let wt=W+amb*.8+tb*(.8+wm*.42)+vec3f(0,-1.1+wm*.05,0);q.v=vec4f(mix(q.v.xyz,wt,1.-exp(-dt*(2.5+3.*q.a.y))),1.);q.a.z+=dt*(2.+wm*.5)*(q.a.y-.5)*4.;
   if(h<.03&&q.v.y<0.){if(wm<4.){q.v=vec4f(0);q.p.y=gy;}else{q.v.y=(.1+.2*s2)*wm;}}}
  if(hit&&env==4){q.p.y=gy+seed*16.;q.v=vec4f(W*.5,1.);}
  q.a.w=1.;}
 else if(ty==2.){ // glass in the city, grit and splinters elsewhere
  if(hit){q.p.y=gy+select(seed*4.,.5+seed*22.,env==1);q.v=vec4f(W*(.35+.5*s2)+vec3f(s3-.5,s2*.5,seed-.5)*8.,1.);q.a.w=1.;}
  else if(q.v.w<.5&&wm>14.){q.v=vec4f(W*.5+vec3f(0,wm*.2*s2,0),1.);q.a.w=1.;}
  if(q.v.w>.5){let k=1.-exp(-dt*select(5.,.9,env==1));q.v.x=mix(q.v.x,W.x+tb.x*wm*.2,k);q.v.z=mix(q.v.z,W.z+tb.z*wm*.2,k);q.v.y+=(-9.8+wm*.09*(tb.y+.4))*dt;q.v.y*=exp(-dt*.5);
   if(h<.02&&q.v.y<0.){if(wm<12.){q.v=vec4f(0);q.p.y=gy;}else{q.v.y=s2*wm*.18;}}}}
 else if(ty==3.){ // embers and ash
  let on=smoothstep(7.,13.,b.q)*sat(U.det[0].p.w*.8)*smoothstep(1100.,300.,U.det[0].p.w);q.p.w-=dt/(3.+6.*q.a.y);
  if(q.p.w<=0.){if(on>s2){q.p=vec4f(c.x+(seed*2.-1.)*BX,gy+s3*select(5.,13.,env==4),c.z+(s4*2.-1.)*BX,1.);q.a.w=1.;}else{q.a.w=0.;q.p.w=.2+s2*.6;}}
  let wt=W+amb+tb*(1.6+wm*.35)+vec3f(0,1.2+1.6*q.a.y,0);q.v=vec4f(mix(q.v.xyz,wt,1.-exp(-dt*4.)),1.);if(h<.03&&q.v.y<0.){q.v.y=1.+wm*.1;}}
 else if(ty==4.){ // solid debris. p is the lowest point of the piece
  if(q.v.w<.5){if((hit||wm>26.*(.7+q.a.y))&&wm>13.*(.7+q.a.y)&&env!=2){q.v=vec4f(W*(.10+.30*s2)+vec3f((s3-.5)*6.,(1.+8.*s2*s2)*sat(wm/55.)+.8,(seed-.5)*6.),1.);q.a.w=1.;if(hit&&env==1){q.p.y=gy+s3*s3*8.;}}
   else{let flat=(env==1&&q.a.y>.86)||(env==4&&q.a.y>.35);let st=select(1.5707963,3.1415927,flat);q.a.z=mix(q.a.z,round(q.a.z/st)*st,1.-exp(-dt*16.));}} // rolls over onto a face
  else{let k=1.-exp(-dt*(.25+.35*(1.-q.a.y)));q.v.x=mix(q.v.x,W.x,k);q.v.z=mix(q.v.z,W.z,k);q.v.y-=9.8*dt;q.a.z+=dt*min(length(q.v.xyz)*(.5+q.a.y)*1.1,26.);
   if(h<.02&&q.v.y<0.){q.v=vec4f(q.v.x*.60,-q.v.y*(.18+.22*s2),q.v.z*.60,1.);q.p.y=gy+.02;if(length(q.v.xyz)<1.2&&wm<16.){q.v=vec4f(0);q.p.y=gy;}}}}
 else{ // smoke and steam pouring off hot surfaces, later drifting smoke
  let hot=sat(b.qr*.05)*step(6.,b.q)*step(b.t,0.)+step(0.,b.t)*.10*smoothstep(8.,14.,b.q)*smoothstep(1200.,300.,U.det[0].p.w);q.p.w-=dt/(1.2+2.6*q.a.y);
  if(q.p.w<=0.){if(hot>s2&&env!=2){q.p=vec4f(c.x+(seed*2.-1.)*BX,gy+pow(s3,2.)*select(5.,15.,env==4),c.z+(s4*2.-1.)*BX,1.);q.a.w=1.;q.v=vec4f(0,.4,0,1.);}else{q.a.w=0.;q.p.w=.1+s2*.25;}}
  let wt=W*.9+amb*1.3+tb*(.35+wm*.2)+vec3f(0,1.3,0);q.v=vec4f(mix(q.v.xyz,wt,1.-exp(-dt*3.)),1.);}
 q.p=vec4f(q.p.xyz+q.v.xyz*dt*select(0.,1.,q.v.w>.5),q.p.w);q.p.y=max(q.p.y,gy);P[i]=q;}`;
const R_PV=R_SKY+R_FIRE+R_PART+/*wgsl*/`
@group(0) @binding(1) var<storage,read> P:array<PT>;
@group(0) @binding(2) var dep:texture_depth_multisampled_2d;
fn cnr(k:u32)->vec2f{return array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1))[k];}
fn lit(p:vec3f)->vec3f{return U.sunC0.xyz*.45*sat(U.sunD.y+.25)+U.amb.xyz*PI*.8+fireAt(p,vec3f(0,1,0),1.5)*.8;}
fn clipE(p:vec3f)->vec4f{return bvp(p);}
`;
W_N.psprite=R_PV+R_SHAD+/*wgsl*/`
// how much sun gets through the dust and clouds to this piece
fn litS(p:vec3f,s:f32)->vec3f{return U.sunC0.xyz*.45*sat(U.sunD.y+.25)*s+U.amb.xyz*PI*.8*(.55+.45*s)+fireAt(p,vec3f(0,1,0),1.5)*.8;}
struct V{@builtin(position) q:vec4f,@location(0) u:vec2f,@location(1) @interpolate(flat) c:vec4f,@location(2) @interpolate(flat) t:vec4f,@location(3) vz:f32};
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 var O:V;O.q=vec4f(0,0,-1,0);let q=P[ii+NCH];let ty=q.a.x;if(q.a.w<.5){return O;}let rel=q.p.xyz-U.cam.xyz;let z=dot(rel,U.cf.xyz);if(z<.25){return O;}let dist=length(rel);
 let X=normalize(U.cr.xyz);let Y=normalize(U.cu.xyz);let k=cnr(vi);let env=i32(U.env.x);let r=q.a.y;var sz=.006;var al=1.;var alb=vec3f(.5);var em=vec3f(0);var A=X;var B=Y;var ln=0.;
 let sp=length(q.v.xyz);let vs=q.v.xyz;let dr=rel/dist;let vp=vs-dr*dot(vs,dr);let vl=length(vp);var lf=1.; // what the eye sees of its motion: across the line of sight to this piece
 if(ty==0.){sz=.0025+.003*r;al=mix(.02,.40,sat(U.obs1.w*40.))*smoothstep(.4,1.5,z);alb=select(vec3f(.36,.30,.235),vec3f(.6),env==3||env==2);ln=vl*.014;}
 else if(ty==1.){ // scraps: paper, card and cloth in a city, leaves in a forest, dry scrub elsewhere
  if(env==2||z<1.6){return O;}let pa=env==1;let pick=fract(r*53.);let rest=q.v.w<.5;
  if(pa){if(pick>select(.060,.004,q.p.w<=0.)){return O;}sz=.035+.075*fract(r*191.);let m=fract(r*7.3);alb=select(select(vec3f(.30,.24,.17),vec3f(.15,.15,.16),m>.75),vec3f(.40,.38,.34)*(.45+.55*fract(r*71.)),m>.55);alb=mix(alb,vec3f(.05),smoothstep(10.,22.,U.obs1.z)*fract(r*311.)*.9);}
  else if(env==4){if(pick>.6){return O;}sz=.010+.020*r;alb=mix(vec3f(.10,.075,.03),vec3f(.07,.10,.03),fract(r*9.));}
  else{if(pick>.10){return O;}sz=.010+.018*r;alb=vec3f(.20,.16,.095)*(.6+.6*fract(r*9.));if(env==3){alb=vec3f(.6);}}
  let a=q.a.z;let ax=normalize(vec3f(sin(r*40.),cos(r*23.)+.2,sin(r*57.)));if(rest){A=vec3f(cos(a),0,sin(a));B=vec3f(-sin(a),0,cos(a));}else{A=normalize(cross(ax,vec3f(sin(a),cos(a),.3)));B=cross(A,ax);}
  let N=normalize(cross(A,B));lf=.45+.9*abs(dot(N,U.sunD.xyz))*step(.02,U.sunD.y);B*=select(2.2,.7+.7*fract(r*23.),pa);ln=0.;al=smoothstep(1.6,3.2,z)*.96;if(sp>25.&&!pa){ln=vl*.006;}}
 else if(ty==2.){ // glass in the city, grit elsewhere
  if((q.v.w<.5&&env!=1)||env==2||q.p.w<=0.||fract(r*71.)>.62){return O;}let city=env==1;sz=select(.005+.010*r*r,.004+.016*r*r*r,city);ln=vl*.012;alb=select(select(vec3f(.16,.11,.07),vec3f(.35,.27,.18),env==0),vec3f(.42,.50,.52),city);al=select(1.,.16,city);
  if(env==3){alb=vec3f(.85);}
  if(city){ // a splinter flashes when one of its faces happens to mirror the sun or the burst
   let a=q.a.z+select(0.,U.sim.y*(4.+20.*fract(r*29.)),q.v.w>.5);let N=normalize(vec3f(sin(r*91.+a),select(6.,.6,q.v.w>.5),cos(r*57.+a*1.3)));let g=pow(abs(dot(N,normalize(U.sunD.xyz-dr))),select(900.,60.,q.v.w>.5));em=U.sunC0.xyz*g*.5*step(.02,U.sunD.y);al=max(al,sat(g*2.));if(q.v.w<.5){ln=0.;sz*=.8;}}
  al*=smoothstep(0.,.05,q.p.w);}
 else if(ty==3.){if(fract(r*37.)>select(.20,.42,env==4)){return O;}sz=.004+.008*r*r*r;ln=min(vl*.012,z*.12);al=smoothstep(.5,2.2,z);let life=sat(q.p.w);if(r<.35){sz*=2.2;alb=vec3f(.22);al*=.8;}else{em=al*vec3f(1.,.33,.05)*(1.5+5.*r*r)*smoothstep(0.,.5,life)*(.6+.4*sin(U.sim.y*(17.+r*23.)+r*99.));alb=vec3f(0);}}
 else{let life=sat(q.p.w);let g=1.-life;sz=(.22+1.7*g)*(.5+r);al=.16*smoothstep(0.,.2,g)*life*smoothstep(1.5,7.,z);alb=mix(vec3f(.36),vec3f(.10),smoothstep(6.,14.,U.obs1.z)*.8);let a=r*20.+g*(r-.5)*2.;let x=X*cos(a)+Y*sin(a);B=Y*cos(a)-X*sin(a);A=x;}
 // never thinner than a pixel: trade width for opacity
 let pxw=z*U.cr.w*2./U.res.x;let w=max(sz,pxw*.6);al*=min(sz/w,1.)*select(1.,w/max(w,.0001),true);if(ln>w){B=vp/max(vl,1e-4);A=normalize(cross(B,U.cf.xyz));}else{ln=0.;}
 let pos=q.p.xyz+A*k.x*w+B*k.y*(w+ln*.5);al*=smoothstep(BX,BX*.8,length(rel.xz))*exp(-U.obs1.w*dist*.7);al*=mix(1.,.55,sat(ln/(w*30.)));
 if(al<.004){return O;}O.q=clipE(pos);O.u=k;let su=sunMap(q.p.xyz+vec3f(0,.3,0))*shadow(q.p.xyz);if(ty==2.){em*=su;}var Lt=litS(q.p.xyz,su)*lf;if(ty==5.){let a0=U.sunC0.xyz*.35*su+U.amb.xyz*PI*.7*(.55+.45*su);Lt=a0+(Lt-a0)*.22;}O.c=vec4f(alb/PI*Lt+em,al);O.t=vec4f(ty,r,0,0);O.vz=z;return O;}
@fragment fn fs(i:V)->@location(0) vec4f{
 let zd=textureLoad(dep,vec2i(i.q.xy),0);if(i.q.z<zd){discard;}var a=i.c.w;let r2=dot(i.u,i.u);
 if(i.t.x==5.){let n=vn2(i.u*1.9+i.t.y*50.)*.5+vn2(i.u*4.3+i.t.y*90.)*.32+vn2(i.u*9.7+i.t.y*70.)*.18;a*=sat((1.-sqrt(r2))*1.6)*smoothstep(.36,.72,n);a*=sat((U.cf.w/max(zd,1e-9)-i.vz)/.7);}
 else if(i.t.x!=1.){a*=sat((1.-abs(i.u.x))*2.);a*=sat((1.-abs(i.u.y))*2.5);}
 else if(U.env.x!=1.){// leaf: widest below the middle, drawn out to a tip, with a nerve and a bite or two out of the edge
  let y=i.u.y;let e=sqrt(max(1.-y*y,0.))*(.80-.34*y)*(.75+.5*fract(i.t.y*17.));let nb=vn2(i.u*3.1+i.t.y*300.);if(abs(i.u.x)>e*(.72+.5*nb)){discard;}
  return vec4f(i.c.xyz*a*(.72+.5*nb)*select(1.,1.35,abs(i.u.x)<.07),a);}
 else{let e=max(abs(i.u.x),abs(i.u.y));let n=vn2(i.u*2.3+i.t.y*400.)*.6+vn2(i.u*6.1+i.t.y*900.)*.4;if(e>.52+.62*n){discard;}a*=.8+.2*n;}
 a=sat(a);return vec4f(i.c.xyz*a,select(a,a*.1,i.t.x==3.&&i.t.y>=.35));}`;
W_N.pchunk=R_SKY+R_FIRE+R_SHAD+R_PART+/*wgsl*/`
@group(0) @binding(1) var<storage,read> P:array<PT>;
struct V{@builtin(position) q:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) @interpolate(flat) t:vec3f,@location(3) l:vec3f};
fn rx(v:vec3f,a:f32)->vec3f{let c=cos(a);let s=sin(a);return vec3f(v.x,v.y*c-v.z*s,v.y*s+v.z*c);}
fn ry(v:vec3f,a:f32)->vec3f{let c=cos(a);let s=sin(a);return vec3f(v.x*c+v.z*s,v.y,v.z*c-v.x*s);}
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 var O:V;O.q=vec4f(0,0,-1,0);let q=P[ii];let far=length(q.p.xz-U.cam.xz);if(q.a.w<.5||q.p.w<=0.||far>BX){return O;}let r=q.a.y;let env=i32(U.env.x);
 let f=vi/6u;let k=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1))[vi%6u];let a3=f/2u;let sg=f32(f&1u)*2.-1.;var c=vec3f(sg,k.y,-k.x*sg);var n=vec3f(sg,0,0);if(a3==1u){n=vec3f(0,sg,0);c=vec3f(k.x*sg,sg,-k.y);}else if(a3==2u){n=vec3f(0,0,sg);c=vec3f(k.x*sg,k.y,sg);}
 // crumbs by the hundred, a few whole bricks and slabs
 let g=fract(r*13.7);let g2=fract(r*31.3);let big=pow(fract(r*57.1),5.);var s=vec3f(.030+.045*g,.022+.03*g2,.03+.05*fract(r*91.))*(.45+3.2*big);var kind=0.;var jag=.45;
 if(env==1){if(r>.955){s=vec3f(.22+.40*g*g,.006,.16+.30*g2);kind=2.;jag=.2;}else if(r>.86){s=vec3f(.020+.025*g,.012+.01*g2,.25+.75*g2*g2);kind=3.;jag=.10;}else if(fract(r*17.9)>.90){s=vec3f(.052,.033,.108);kind=1.;jag=.06;}else{kind=select(0.,1.,fract(r*23.)>.5);}}
 else if(env==4){if(r>.35){s=select(vec3f(.008+.012*g,.008+.012*g,.12+.45*g2),vec3f(.022+.035*g*g,.020+.028*g*g,.35+.75*g2),r>.94);kind=3.;jag=.15;}else{s=min(s*.7,vec3f(.09));}}else{s=min(s*.75,vec3f(.12));}
 let cid=dot(step(vec3f(0.),c),vec3f(1.,2.,4.));let id=r*977.;let jt=vec3f(fract(sin(id+cid*3.1)*437.5),fract(sin(id+cid*5.7)*291.3),fract(sin(id+cid*7.3)*613.1));var L=c*s*(1.-jag*jt);
 let a=q.a.z;let ca=cos(a);let sa=sin(a);let ext=abs(ca)*s.y+abs(sa)*s.z;let yaw=r*40.;
 let sc=smoothstep(0.,.12,q.p.w)*smoothstep(.7,1.4+2.6*max(s.x,s.z),distance(q.p.xyz,U.cam.xyz))*smoothstep(BX,BX*.82,far);if(sc<=0.){return O;}
 let p=q.p.xyz+vec3f(0.,ext*.92,0.)+ry(rx(L,a),yaw)*sc;O.q=bvp(p);O.p=p;O.n=ry(rx(normalize(n+(jt-.5)*jag*.9),a),yaw);O.t=vec3f(r,f32(env),kind);O.l=c*s;return O;}
@fragment fn fs(i:V)->@location(0) vec4f{
 let v=i.p-U.cam.xyz;let dist=length(v);let d=v/dist;var n=normalize(i.n);if(dot(n,d)>0.){n=-n;}let px=dist*U.cr.w*2./U.res.x;let det=sat(1.5-px*60.);
 var alb=vec3f(.25,.2,.15);let r=i.t.x;
 if(i.t.y==1.){alb=vec3f(.235,.225,.205)*(.75+.5*fract(r*7.));if(i.t.z==1.){alb=vec3f(.215,.115,.082)*(.75+.5*fract(r*11.));}else if(i.t.z==2.){alb=vec3f(.15,.15,.15);}else if(i.t.z==3.){alb=vec3f(.17,.125,.085);}}
 else if(i.t.y==4.){alb=mix(vec3f(.11,.078,.05),vec3f(.24,.175,.11),step(.6,fract(r*17.)));}else if(i.t.y==3.){alb=vec3f(.6);}
 let m=vn3(i.l*34.+r*60.)*.35+vn3(i.l*120.+r*90.)*.35+vn3(i.l*310.+r*20.)*.3;alb*=mix(1.,.72+.56*m,det);n=normalize(n+(vec3f(vn3(i.l*55.),vn3(i.l*55.+7.),vn3(i.l*55.+13.))-.5)*.5*det);
 // everything is grey with the same dust
 alb=mix(alb,vec3f(.27,.245,.215),select(.28,0.,i.t.y>1.5)*(.5+.5*sat(n.y)));
 let sh=shadow(i.p)*sunMap(i.p+n*.03);let E=U.sunC0.xyz*sat(dot(n,U.sunD.xyz))*sh+U.amb.xyz*PI*(.50+.50*n.y)*(.5+.5*sh)+fireAt(i.p,n,.05);
 return vec4f(min(aerial(alb/PI*E,d,dist,i.p.y),vec3f(3e4)),1.);}`;
W_N.flame=R_SKY+R_FIRE+R_SHK+R_BLAST+R_TREE+R_TER+/*wgsl*/`
override MODE:i32=0; // 0 trees, 1 buildings: on the walls and roof while they stand, on the heap once they are down
struct I{p:vec4f,s:vec4f};
@group(0) @binding(2) var dep:texture_depth_multisampled_2d;
@group(0) @binding(3) var nz:texture_3d<f32>;
@group(0) @binding(4) var smpR:sampler;
@group(0) @binding(5) var<storage,read> ins:array<I>;
struct V{@builtin(position) q:vec4f,@location(0) u:vec2f,@location(1) @interpolate(flat) t:vec4f,@location(2) vz:f32};
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 var O:V;O.q=vec4f(0,0,-1,0);let t=U.det[0].p.w;var p=vec3f(0);var h=0.;var r=0.;var b:BL;
 if(MODE==0){let G=72u;let c=floor(U.cam.xz/7.)+vec2f(f32(ii%G),f32(ii/G))-f32(G)*.5;let T=treeAt(c);r=T.r;if(!T.ok||r<.35){return O;}let j=f32(vi/6u);let a=h11(r*91.+j*3.7);let e=h11(r*47.+j*8.3);
  b=blast(vec3f(T.p.x,terH(T.p)+3.,T.p.y));if(b.q<8.5+8.*fract(r*31.)||b.dp>2.){return O;}let dn=b.dp>.12&&b.t>0.;
  // standing: one tall flame and smaller ones round it. Thrown down: low fires strung out along the trunk
  var o=vec2f(cos(a*6.28),sin(a*6.28))*j*.55;h=T.H*(.26+.34*fract(r*9.))*select(1.,.30+.45*e,j>0.);if(dn){o=b.o*T.H*(.08+.62*a)+vec2f(b.o.y,-b.o.x)*(e-.5)*1.6;h=.7+2.1*e*e+.6*a;}
  let g=T.p+o;p=vec3f(g.x,terH(g)-.1,g.y);r=fract(r*7.+j*.37);}
 else{let J=ins[ii];if(J.s.w<0.){return O;}let sd=abs(J.p.w);let ce=vec3f(J.p.x,J.p.y+J.s.y*.5,J.p.z);if(distance(ce.xz,U.cam.xz)>460.||h11(sd*3.17)>.62){return O;}
  let j=f32(vi/6u);let a=h11(sd*1.31+j*7.7);let c=h11(sd*2.71+j*3.3+2.);let e=h11(sd*5.13+j*5.9+4.);r=fract(a*7.+c*3.+e);let H=abs(J.s.w);
  b=blast(vec3f(ce.x,min(H*.4,12.),ce.z));if(b.q<8.+9.*h11(sd*9.1)||b.dp>3.5||burnF(ce.xz)<.12){return O;}
  let res=(.16+.28*h11(floor(J.p.x/55.)*7.1+floor(J.p.z/55.)*3.7)+.0012*H)*select(1.,.72,J.p.w<0.);let am=select(0.,smoothstep(.40,1.02,b.dp/res),b.t>0.);
  if(am>.55){if(J.p.y>.1){return O;}let u=(vec2f(a,c)*2.-1.)*.85;p=vec3f(ce.x+u.x*J.s.x*.5,min(1.1+H*.145,13.)*am*max(1.-dot(u,u)*.6,.1)*.45-.2,ce.z+u.y*J.s.z*.5);h=(1.3+4.2*e*e)*smoothstep(2.,14.,b.t);}
  else{let s=(a*2.-1.)*.42;let f=u32(c*3.999);let o=vec2f(select(s*J.s.x,select(-1.,1.,f==1u)*(J.s.x*.5+.12),f<2u),select(select(-1.,1.,f==3u)*(J.s.z*.5+.12),s*J.s.z,f<2u));let fl=floor(e*max(J.s.y/3.6,1.))*3.6+1.3;
   p=vec3f(ce.x+o.x,J.p.y+min(fl,J.s.y*.8),ce.z+o.y);h=1.1+2.1*fract(e*17.);}}
 // the shock blows them out, then whatever is hot enough catches again
 h*=smoothstep(.3,4.,t-r*1.5)*select(1.,smoothstep(1.5,10.,b.t-r*3.),b.t>0.)*smoothstep(1400.,300.,t);if(h<.25){return O;}h*=.90+.10*sin(U.sim.y*(5.+4.*r)+r*50.);
 let k=corner(vi%6u);let to=normalize(vec3f(U.cam.x-p.x,0.,U.cam.z-p.z));let sdv=vec3f(to.z,0.,-to.x);let w=h*.62;let ln=(b.w.xz*.05+U.env.zw*.07)*h*.14*k.y*k.y;
 let P=p+sdv*(k.x*2.-1.)*w+vec3f(ln.x,k.y*h*1.35-.12*h,ln.y)+to*.35;O.q=earth(P);O.u=vec2f(k.x*2.-1.,k.y);O.t=vec4f(r,h,b.q,0.);O.vz=dot(P-U.cam.xyz,U.cf.xyz);return O;}
fn z3(p:vec3f)->vec4f{return textureSampleLevel(nz,smpR,p,0.);}
@fragment fn fs(i:V)->@location(0) vec4f{
 let zd=textureLoad(dep,vec2i(i.q.xy),0);if(i.q.z<zd){discard;}let h=max(i.t.y,.4);let t=U.sim.y/sqrt(h);let u=i.u;let s=i.t.x*13.;let y=max((u.y-.09)/.91,0.);
 // the whole sheet sways, its top splits into separate tongues and the edges curl off. The pattern has a size of its own: a tall flame has more of it
 let hs=clamp(sqrt(h/1.6),.8,2.2);let X=u.x*hs;let Yh=y*hs;
 let big=z3(vec3f(u.x*.10+s,y*.13-t*.26,s*.7+t*.03));let mid=z3(vec3f(X*.27+s*1.7,Yh*.28-t*.62*hs,s*.3)).x;let fine=z3(vec3f(X*.70-s,Yh*.55-t*1.15*hs,s)).x;let wisp=z3(vec3f(X*1.7+s*.6+(mid-.5)*.3,Yh*.85-t*1.7*hs,s*2.1)).x;
 let x=u.x*1.12+(big.z-.5)*(.5+1.9*y)+(mid-.5)*.70*y;let col=z3(vec3f(x*.24*hs+s*2.3,.37+t*.07,s*1.1)).x;
 let top=(1.02-pow(abs(x),1.5))*(.30+1.35*smoothstep(.34,.70,col));
 var f=top-y*1.18+(mid-.5)*1.05+(fine-.5)*.80*(.35+y)+(wisp-.5)*.45*(.2+y);f*=smoothstep(1.,.72,abs(u.x))*smoothstep(1.,.80,u.y);
 let d=smoothstep(.02,.30,f)*smoothstep(.0,.10,u.y+.10*(fine-.4));if(d<=.003){discard;}
 // brightest low down and in the folds, torn open in between
 let fold=smoothstep(.30,.70,fine*.55+wisp*.45);let heat=sat(f*.80-.42*y)*(.42+.75*fold);let c=mix(mix(vec3f(.80,.075,.006),vec3f(1.,.30,.035),smoothstep(.05,.42,heat)),vec3f(1.,.62,.20),smoothstep(.42,.95,heat));
 let a=d*(.30+.70*fold)*sat((U.cf.w/max(zd,1e-9)-i.vz)/(.25*h)+.2)*exp(-U.obs1.w*i.vz*.6);return vec4f(c*a*(.50+1.5*heat*heat+.6*heat),a*mix(.22,.50,heat));}`;
/* ---------- what the shock tears loose: dust off every building, leaves off every tree, near and far ---------- */
W_N.shed=R_SKY+R_FIRE+R_SHK+R_BLAST+R_TREE+R_TER+/*wgsl*/`
override MODE:i32=0; // 0 buildings, 1 trees close by, 2 trees far off
struct I{p:vec4f,s:vec4f};
@group(0) @binding(2) var dep:texture_depth_multisampled_2d;
@group(0) @binding(3) var nz:texture_3d<f32>;
@group(0) @binding(4) var smpR:sampler;
@group(0) @binding(5) var<storage,read> ins:array<I>;
@group(0) @binding(6) var vo:texture_2d<f32>;
@group(0) @binding(7) var vd:texture_2d<f32>;
struct V{@builtin(position) q:vec4f,@location(0) u:vec2f,@location(1) @interpolate(flat) c:vec4f,@location(2) @interpolate(flat) t:vec4f,@location(3) p:vec3f,@location(4) @interpolate(flat) r:f32};
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 var O:V;O.q=vec4f(0,0,-1,0);let j=vi/6u;let k=corner(vi%6u)*2.-1.;var ct=vec3f(0);var sz=vec3f(1);var sd=0.;var H=10.;var tree=false;
 if(MODE==1){let c=floor(U.cam.xz/7.)+vec2f(f32(ii%190u),f32(ii/190u))-95.;let T=treeAt(c);if(!T.ok||distance(T.p,U.cam.xz)>640.){return O;}H=T.H;sd=T.r*97.;ct=vec3f(T.p.x,terH(T.p)+H*.52,T.p.y);sz=vec3f(H*.36,H*.75,H*.36);tree=true;}
 else{let J=ins[ii];ct=vec3f(J.p.x,J.p.y+J.s.y*.5,J.p.z);sz=J.s.xyz;sd=J.p.w;H=abs(J.s.w);tree=J.s.w<0.;if(tree&&J.p.y<H*.3&&U.env.x!=1.){return O;}if(MODE==2&&U.obs2.x>.5&&distance(ct.xz,U.cam.xz)<640.){return O;}}
 let b=blast(ct);let h1=h11(sd*3.71+f32(j)*7.3);let h2=h11(sd*5.13+f32(j)*3.9+2.);let h3=h11(sd*1.97+f32(j)*9.1+4.);
 var P=ct;var r=1.;var al=0.;var g=0.;var kind=0.;var alb=vec3f(.5);let o=vec3f(b.o.x,0.,b.o.y);let side=vec3f(-o.z,0.,o.x);
 if(b.t<=0.){ // scorched faces smoke until the shock arrives
  if(j!=2u||b.q<9.){return O;}let t=U.det[0].p.w;g=sat(t/9.);al=.13*smoothstep(9.,30.,b.q)*smoothstep(1.2,4.,t)*step(.55,h1);
  var f=ct.xz-U.det[0].p.xz;f/=max(length(f),1.);P+=vec3f(-f.x*sz.x*.5,(h2-.3)*sz.y*.5+t*(1.2+1.5*h3),-f.y*sz.z*.5);r=(max(sz.x,sz.z)*.28+1.5)*(.6+1.1*g);alb=select(vec3f(.46,.44,.42),vec3f(.30,.29,.28),tree);}
 else{
  let st=smoothstep(.010,.09,b.dp);let td=.45*pow(max(U.det[0].a.x,.001),.333)*pow(b.dp+.01,-.2);let u=min(243.*b.dp,190.);let leaf=tree&&j<2u;
  let T=select(2.2+3.2*h1,3.4+3.6*h1,leaf);g=b.t/T;if(g>1.||st<=.01){return O;}
  let run=u*td*(.22+.40*h2)*(1.-exp(-b.t/(td*.45+.12)));
  P+=vec3f((h3-.5)*sz.x*.8,(h1-.25)*sz.y*.62,(h2-.5)*sz.z*.8)+o*(run+sz.x*.2)+side*(h3-.5)*run*.28;
  if(leaf){kind=1.;P.y+=2.5*sin(min(g*2.2,1.57))-1.1*b.t*b.t*.35*g;r=H*.30*(.75+1.5*sqrt(g));al=st*smoothstep(0.,.05,b.t)*(1.-g*g)*smoothstep(17.,9.,b.q)*.95;
   alb=mix(mix(vec3f(.040,.062,.022),vec3f(.085,.095,.030),h1),vec3f(.12,.075,.025),smoothstep(4.,9.,b.q));}
  else{P.y+=g*(2.+.10*sz.y)+select(0.,-.04*run,false);r=select(max(max(sz.x,sz.z)*.42,3.),H*.26,tree)*(.62+2.3*sqrt(g));al=select(.62,.30,tree)*st*smoothstep(0.,.35,b.t)*pow(1.-g,1.4);
   alb=mix(select(vec3f(.50,.45,.39),vec3f(.40,.35,.27),tree),vec3f(.34,.33,.32),h2*.6);}
  P.y=max(P.y,r*.35);}
 let v=P-U.cam.xyz;let dist=length(v);if(dist<9.+r*.6||al<.006){return O;}al*=smoothstep(9.+r*.6,24.+r*1.6,dist);
 let X=normalize(U.cr.xyz);let Y=normalize(U.cu.xyz);let Q=P+X*k.x*r+Y*k.y*r;
 let L=U.sunC0.xyz*.62*sat(U.sunD.y+.25)+U.amb.xyz*PI*.8+fireAt(P,vec3f(0,1,0),1.5)*.8;
 O.q=earth(Q);O.u=k;O.c=vec4f(alb/PI*L,al);O.t=vec4f(sd+f32(j)*.37,kind,g,dist);O.p=Q;O.r=r;return O;}
@fragment fn fs(i:V)->@location(0) vec4f{
 let zd=textureLoad(dep,vec2i(i.q.xy),0);if(i.q.z<zd){discard;}let l=length(i.u);if(l>1.){discard;}
 let vz=U.cf.w/max(i.q.z,1e-9);let gap=U.cf.w/max(zd,1e-9)-vz;var a=0.;var sh=1.;let s=fract(i.t.x*.137)*7.;
 if(i.t.y<.5){let n=textureSampleLevel(nz,smpR,vec3f(i.u*.23+s,i.t.z*.22+s),0.).x*.6+textureSampleLevel(nz,smpR,vec3f(i.u.yx*.71-s,i.t.z*.35),0.).x*.4;
  a=sat((1.02-l-(.62-n)*1.25)*2.6)*sat(gap/(i.r*.5)+.05);sh=.62+.55*sat(.5+.5*dot(normalize(vec3f(i.u,.8)),vec3f(dot(U.sunD.xyz,normalize(U.cr.xyz)),dot(U.sunD.xyz,normalize(U.cu.xyz)),.4)))*(.6+.7*n);}
 else{ // a cloud of separate leaves, each turning over; they merge into a tint once too small to see
  let c=15.;let q=i.u*c*(1.-.25*i.t.z)+s;let id=floor(q);let h=vec2f(h12(id+s),h12(id*1.7+s+3.));let w=h11(h.x*91.)*6.28+U.sim.y*(3.+6.*h.y);
  let e=q-id-.5-(h-.5)*.6;let ca=cos(w);let sa=sin(w);let f=vec2f(e.x*ca+e.y*sa,(e.y*ca-e.x*sa)/max(abs(cos(w*1.7)),.22));let on=step(.30+.55*l*l+.25*i.t.z,h12(id*3.1+7.));
  let px=i.t.w*U.cr.w*2./U.res.x*c/i.r;let near=smoothstep(.20,.10,length(f*vec2f(.62,1.1)))*on;a=mix(near,.17*(1.-.6*l*l)*on,smoothstep(.25,.9,px))*step(l,.98);sh=.6+.8*h.y;}
 // clouds and dust in front of it hide it
 let uv=i.q.xy/U.res.xy*U.res.zw;let vi=vec2i(uv);let tr=textureLoad(vo,vi,0).w;let m=textureLoad(vd,vi,0).x*DSC();a*=mix(1.,tr,smoothstep(.85,1.1,i.t.w/max(m,1.)));
 a*=i.c.w;let v=i.p-U.cam.xyz;let d=v/i.t.w;return vec4f(aerial(i.c.xyz*sh,d,i.t.w,i.p.y)*a,a);}`;
/* ---------- the target fleet of 1946: old warships at anchor in rings round the bomb ---------- */
W_N.ship=R_SKY+R_FIRE+R_SHK+R_SHAD+/*wgsl*/`
struct V{@builtin(position) q:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) @interpolate(flat) m:vec4f,@location(3) l:vec3f};
// centre and size of each part, in ship lengths: two halves of the hull, deck house, bridge, two funnels, mast, three turrets
const PC=array<vec3f,10>(vec3f(-.22,.005,0),vec3f(.26,.005,0),vec3f(-.02,.055,0),vec3f(.10,.085,0),vec3f(-.01,.10,0),vec3f(-.10,.095,0),vec3f(.085,.15,0),vec3f(.25,.052,0),vec3f(.18,.064,0),vec3f(-.28,.052,0));
const PZ=array<vec3f,10>(vec3f(.28,.035,.062),vec3f(.24,.035,.062),vec3f(.15,.020,.042),vec3f(.032,.040,.030),vec3f(.018,.040,.016),vec3f(.018,.036,.016),vec3f(.003,.085,.003),vec3f(.030,.012,.026),vec3f(.030,.012,.026),vec3f(.030,.012,.026));
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 let f=(vi%36u)/6u;let pt=vi/36u;let k=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1))[vi%6u];let ax=f/2u;let sg=f32(f&1u)*2.-1.;
 var n=vec3f(sg,0,0);var q=vec3f(sg,k.y,-k.x*sg);if(ax==1u){n=vec3f(0,sg,0);q=vec3f(k.x*sg,sg,-k.y);}else if(ax==2u){n=vec3f(0,0,sg);q=vec3f(k.x*sg,k.y,sg);}
 let s=f32(ii);let a=s*2.3999+h11(s*3.7)*.9;let r=420.+2700.*pow((s+.5)/26.,.75);let L=mix(105.,215.,h11(s*5.3+1.));let hd=a+1.3+1.1*(h11(s*9.1)-.5);let small=step(L,140.);
 var l=PC[pt]+PZ[pt]*q;
 if(pt==0u&&q.x<0.){l.z*=.72;}if(pt==1u&&q.x>0.){l.z*=select(.05,.22,q.y>0.);l.y+=select(0.,.018,q.y>0.);l.x+=select(-.03,.02,q.y>0.);if(ax==2u){n=normalize(vec3f(.22,0.,sg));}}
 if(small>.5&&(pt==5u||pt==8u)){l=vec3f(0.);}
 l*=L;
 var c=vec2f(cos(a),sin(a))*r;var roll=.010*sin(U.sim.y*.9+s*2.);var pitch=.004*sin(U.sim.y*.7+s);var lift=.3*sin(U.sim.y*.8+s);
 for(var i=0;i<i32(U.sim.w);i++){let D=U.det[i];let dd=distance(c,D.p.xz);let t=D.p.w-dd/340.;if(t<0.){continue;}let g=sat(700./dd)*sat(D.a.x/23.);
  // the blast leans them over, then the waves pass under at about 25 m/s
  roll+=.22*g*exp(-t*.5)*sin(t*1.6);let w=D.p.w-dd/26.;if(w>0.){let h=min(9.*sqrt(D.a.x/23.)*700./dd,28.)*exp(-w*.02);lift+=h*sin(w*.42)*smoothstep(0.,6.,w);roll+=h*.018*sin(w*.42+1.);pitch+=h*.008*cos(w*.42);}
  if(dd<520.){lift-=min(D.p.w*1.2,60.);roll+=min(D.p.w*.02,1.2);}}
 l=vec3f(l.x,l.y*cos(roll)-l.z*sin(roll),l.y*sin(roll)+l.z*cos(roll));l=vec3f(l.x*cos(pitch)-l.y*sin(pitch),l.x*sin(pitch)+l.y*cos(pitch),l.z);
 n=vec3f(n.x,n.y*cos(roll)-n.z*sin(roll),n.y*sin(roll)+n.z*cos(roll));
 let C=cos(hd);let S=sin(hd);let P=vec3f(c.x+l.x*C-l.z*S,l.y+lift,c.y+l.x*S+l.z*C);
 var O:V;O.q=bvp(P);O.p=P;O.n=vec3f(n.x*C-n.z*S,n.y,n.x*S+n.z*C);O.m=vec4f(s,f32(pt),L,f32(ax));O.l=l;return O;}
@fragment fn fs(i:V)->@location(0) vec4f{let v=i.p-U.cam.xyz;let dist=length(v);let d=v/dist;var n=normalize(i.n);let px=dist*U.cr.w*2./U.res.x;
 var alb=mix(vec3f(.16,.175,.19),vec3f(.24,.25,.26),h11(i.m.x*7.7));if(i.m.y<2.){alb=mix(alb,vec3f(.13,.035,.025),smoothstep(1.6,1.2,i.l.y));if(i.m.w==1.){alb=vec3f(.20,.16,.12);}}
 if(i.m.y>3.5&&i.m.y<5.5){alb=mix(alb,vec3f(.02),step(i.m.z*.128,i.l.y));}
 if(i.m.y>1.5&&i.m.y<3.5&&i.m.w!=1.){let w=step(.55,fract(i.l.y/2.6))*step(.35,fract((i.p.x+i.p.z)/1.9));alb=mix(alb,vec3f(.03),w*sat(1.4-px*1.2));}
 alb*=.85+.3*vn3(i.p*.35);
 let sh=shadow(i.p);let E=U.sunC0.xyz*sat(dot(n,U.sunD.xyz))*sh+U.amb.xyz*PI*(.6+.4*n.y)+fireAt(i.p,n,.05);
 return vec4f(min(aerial(alb/PI*E,d,dist,i.p.y),vec3f(3e4)),1.);}`;
/* ---------- smoke columns over whatever keeps burning: puffs climb, spread and lean with the wind and the fire's own draught ---------- */
W_N.plume=R_SKY+R_FIRE+R_SHK+R_BLAST+/*wgsl*/`
@group(0) @binding(2) var dep:texture_depth_multisampled_2d;
@group(0) @binding(3) var nz:texture_3d<f32>;
@group(0) @binding(4) var smpR:sampler;
@group(0) @binding(6) var vo:texture_2d<f32>;
@group(0) @binding(7) var vd:texture_2d<f32>;
struct V{@builtin(position) q:vec4f,@location(0) u:vec2f,@location(1) @interpolate(flat) c:vec4f,@location(2) @interpolate(flat) t:vec4f,@location(3) p:vec3f,@location(4) @interpolate(flat) e:vec3f};
const NP=12u;
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 var O:V;O.q=vec4f(0,0,-1,0);let D0=U.det[0];let c=vec2f(f32(ii%64u),f32(ii/64u))-32.;let h=vec2f(h12(c+5.),h12(c*1.7+31.));let h2=h12(c*2.3+11.);let g=D0.p.xz+(c+h)*230.;
 let city=U.env.x==1.;if(city&&(builtAt(g)<.5||abs(riverD(g))<120.)){return O;}
 var burn=0.;var to=vec2f(0);var t=0.;
 for(var i=0;i<i32(U.sim.w);i++){let D=U.det[i];if(D.p.w<0.||D.b.y>=1.5){continue;}let v=D.p.xz-g;let b=smoothstep(D.d.z*1.05,D.d.z*.62,length(v));if(b>burn){burn=b;to=v/max(length(v),1.);t=min(D.p.w,(D.a.z-length(vec2f(length(v),D.p.y)))/345.+4.);}}
 let S=burn*mix(.35+.65*h2,1.,.3)*burnF(g)*step(select(.40,.12,city),h2);t-=5.+30.*h.x;if(S<.12||t<=0.){return O;}
 let Hp=(380.+900.*h.y*S)*(1.-exp(-t/48.))+18.;let j=vi/6u;let k=corner(vi%6u)*2.-1.;let a=fract(f32(j)/f32(NP)+h.x+t*9./(458.+900.*h.y*S));
 let w=U.env.zw*(a*Hp/7.5)*(.6+.8*a)+to*Hp*.30*a*burn;let sw=vec2f(sin(a*5.+h.x*20.+t*.05),cos(a*4.+h.y*20.+t*.04))*Hp*.035*a;
 let P=vec3f(g.x+w.x+sw.x,3.+Hp*pow(a,.85),g.y+w.y+sw.y);let r=(11.+15.*h2)*(.55+.45*S)+a*Hp*.21;
 let v=P-U.cam.xyz;let dist=length(v);let al=.92*smoothstep(.08,.45,S)*pow(1.-a,1.05)*smoothstep(0.,.05,a)*smoothstep(40.+r,160.+r*2.,dist);if(al<.008){return O;}
 let X=normalize(U.cr.xyz);let Y=normalize(U.cu.xyz);let Q=P+X*k.x*r+Y*k.y*r;
 let alb=mix(vec3f(.050,.045,.042),vec3f(.205,.190,.175),sat(a*1.25+.25*(h2-.5)));
 let L=U.sunC0.xyz*.50*sat(U.sunD.y+.25)+U.amb.xyz*PI*.75+fireAt(P,vec3f(0,1,0),1.5)*.6;
 O.q=earth(Q);O.u=k;O.c=vec4f(alb/PI*L,al);O.t=vec4f(h.x*9.+f32(j)*.37,r,a,dist);O.p=Q;O.e=vec3f(1.,.30,.055)*(.75*S*exp(-a*15.));return O;}
@fragment fn fs(i:V)->@location(0) vec4f{
 let zd=textureLoad(dep,vec2i(i.q.xy),0);if(i.q.z<zd){discard;}let l=length(i.u);if(l>1.){discard;}
 let vz=U.cf.w/max(i.q.z,1e-9);let gap=U.cf.w/max(zd,1e-9)-vz;let s=i.t.x;
 let n=textureSampleLevel(nz,smpR,vec3f(i.u*.20+s,i.t.z*.5+s),0.).x*.58+textureSampleLevel(nz,smpR,vec3f(i.u.yx*.63-s,i.t.z*.9),0.).x*.42;
 var a=sat((1.-l-(.60-n)*1.35)*2.4)*sat(gap/(i.t.y*.5)+.05);
 let sd=vec3f(dot(U.sunD.xyz,normalize(U.cr.xyz)),dot(U.sunD.xyz,normalize(U.cu.xyz)),.35);let sh=.40+.85*sat(.5+.5*dot(normalize(vec3f(i.u,.7)),sd))*(.45+.95*n);
 let uv=i.q.xy/U.res.xy*U.res.zw;let vi=vec2i(uv);let tr=textureLoad(vo,vi,0).w;let m=textureLoad(vd,vi,0).x*DSC();a*=mix(1.,tr,smoothstep(.85,1.1,i.t.w/max(m,1.)));
 a*=i.c.w;let d=(i.p-U.cam.xyz)/i.t.w;return vec4f(aerial(i.c.xyz*sh+i.e*(.4+1.2*n),d,i.t.w,i.p.y)*a,a);}`;
/* ---------- rubble where buildings came down ---------- */
W_N.rub=R_SKY+R_FIRE+R_SHK+R_SHAD+R_BLAST+/*wgsl*/`
override MODE:i32=0; // 0 heap close by, 1 loose slabs, beams and blocks, 2 heap far off
struct I{p:vec4f,s:vec4f};
@group(0) @binding(5) var<storage,read> ins:array<I>;
struct V{@builtin(position) q:vec4f,@location(0) p:vec3f,@location(1) n:vec3f,@location(2) l:vec3f,@location(3) @interpolate(flat) m:vec4f};
// height of the heap over the footprint, u in -1..1
fn heap(u:vec2f,w:vec2f,Hm:f32)->f32{let e=max(1.-pow(abs(u.x),2.6),0.)*max(1.-pow(abs(u.y),2.6),0.);let a=vn2(w/7.3);let b=vn2(w/2.9+5.);let c=vn2(w/1.1+9.);
 return Hm*e*(.30+.75*a+.32*(b-.4))+e*(.75*(b-.35)+.50*(c-.4))-.10;}
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 var O:V;O.q=vec4f(0,0,-1,0);let J=ins[ii];if(J.s.w<0.||J.p.y>.1){return O;}let H=J.s.w;let ce=vec3f(J.p.x,0.,J.p.z);let dc=distance(ce.xz,U.cam.xz);if((MODE==1&&dc>260.)||(MODE==0&&dc>620.)||(MODE==2&&dc<=620.)){return O;}
 let b=blast(ce+vec3f(0,min(H*.4,12.),0));if(b.t<=0.){return O;}let res=.16+.28*h11(floor(J.p.x/55.)*7.1+floor(J.p.z/55.)*3.7)+.0012*H;let ov=b.dp/res;let am=smoothstep(.40,1.02,ov);if(am<.03||b.dp>7.){return O;}
 let gr=am*smoothstep(.25,3.2,b.t)*smoothstep(7.,4.,b.dp);let hs=J.s.xz*.5*(1.12+.14*am);let Hm=min(1.1+H*.145,13.)*gr;let br=h11(floor(J.p.x/19.)*3.3+floor(J.p.z/19.)*8.9);
 if(MODE!=1){let G=select(10u,3u,MODE==2);if(vi>=G*G*6u){return O;}let c=vi/6u;let g=(vec2f(f32(c%G),f32(c/G))+corner(vi%6u))/f32(G)*2.-1.;let w=ce.xz+g*hs;let y=heap(g,w,Hm);
  let e=.35;let dx=heap(g+vec2f(e,0)/hs,w+vec2f(e,0),Hm)-heap(g-vec2f(e,0)/hs,w-vec2f(e,0),Hm);let dz=heap(g+vec2f(0,e)/hs,w+vec2f(0,e),Hm)-heap(g-vec2f(0,e)/hs,w-vec2f(0,e),Hm);
  O.p=vec3f(w.x,y,w.y);O.n=normalize(vec3f(-dx,2.*e,-dz));O.l=O.p;O.m=vec4f(br,b.q,0.,J.p.w);O.q=earth(O.p);return O;}
 let id=f32(vi/36u)+J.p.w*13.7;let r=vec4f(h11(id*1.31),h11(id*2.17+3.),h11(id*3.71+7.),h11(id*5.3+11.));let r5=h11(id*7.9+1.);
 let f=(vi%36u)/6u;let k=corner(vi%6u)*2.-1.;let a3=f/2u;let sg=f32(f&1u)*2.-1.;var nn=vec3f(0);var q=vec3f(0);
 if(a3==0u){nn=vec3f(sg,0,0);q=vec3f(sg,k.y,-k.x*sg);}else if(a3==1u){nn=vec3f(0,sg,0);q=vec3f(k.x*sg,sg,-k.y);}else{nn=vec3f(0,0,sg);q=vec3f(k.x*sg,k.y,sg);}
 var h=vec3f(.35+.55*r5,.22+.30*r.x,.30+.45*r.y);var kind=0.;if(r.w>.74){h=vec3f(.9+1.4*r5,.10+.05*r.x,.7+1.1*r.y);kind=1.;}else if(r.w>.52){h=vec3f(.09+.06*r.x,.10+.07*r.y,1.3+2.2*r5);kind=2.;}else if(r.w<.30){h*=.28+.25*r.x;}
 // broken corners, the same for every face that meets there
 let cid=dot(step(vec3f(0.),q),vec3f(1.,2.,4.));let jt=vec3f(h11(id+cid*3.1),h11(id+cid*5.7+2.),h11(id+cid*7.3+4.));var L=q*h*(1.-select(.42,.12,kind==2.)*jt);
 let far=step(.62,r5);let u=(vec2f(h11(id*4.3+2.),h11(id*6.1+5.))*2.-1.)*select(.92,2.5,far>.5&&r.w<.74);let w=ce.xz+u*hs+b.o*far*3.*am;let y=max(heap(u,w,Hm),0.);
 let ax=normalize(vec3f(r.x-.5,.25,r.y-.5));let an=r.z*6.283;let ti=(r.w-.5)*select(1.6,.5,far>.5);
 L=rot3(L,vec3f(0,1,0),an);L=rot3(L,normalize(vec3f(ax.x,0.,ax.z+.01)),ti);nn=rot3(rot3(nn,vec3f(0,1,0),an),normalize(vec3f(ax.x,0.,ax.z+.01)),ti);
 if(r.x>am*1.25){return O;}let P=vec3f(w.x,y+h.y*.45,w.y)+L*smoothstep(.0,.35,gr);O.p=P;O.n=nn;O.l=q*h+id;O.m=vec4f(br,b.q,1.+kind,r5);O.q=earth(P);return O;}
@fragment fn fs(i:V)->@location(0) vec4f{
 let v=i.p-U.cam.xyz;let dist=length(v);let d=v/dist;var n=normalize(i.n);if(i.m.z>.5&&dot(n,d)>0.){n=-n;}let px=dist*U.cr.w*2./U.res.x;let det=sat(1.3-px*6.);let mid=sat(1.4-px*1.2);
 let brick=step(.35,i.m.x);let con=vec3f(.165,.154,.138);let bk=mix(vec3f(.27,.145,.105),vec3f(.31,.30,.285),step(.5,fract(i.m.x*5.)));var alb=mix(con,bk,brick*.62);
 if(i.m.z<.5){ // heap: lumps of every size with dark gaps between them
  let a=vn3(i.p*vec3f(1.1,1.6,1.1));let c=vn3(i.p*3.1+4.);let e=vn3(i.p*8.3+9.);let s=a*.45+c*.35*mid+e*.20*det+(1.-mid)*.17+(1.-det)*.10;alb*=.30+1.35*smoothstep(.28,.70,s);alb=mix(alb,con*(.7+.6*c),step(.62,vn3(i.p*.9+21.))*.7);
  n=normalize(n+(vec3f(vn3(i.p*2.3),vn3(i.p*2.3+11.),vn3(i.p*2.3+23.))-.5)*1.7*mid+(vec3f(vn3(i.p*7.1),vn3(i.p*7.1+11.),vn3(i.p*7.1+23.))-.5)*1.3*det);}
 else{let k=i.m.z-1.;alb=mix(alb,select(con*1.1,vec3f(.16,.115,.075),k>1.5&&i.m.w>.45),step(.5,k));if(k>1.5&&i.m.w<.45){alb=vec3f(.13,.085,.065);}alb*=.62+.65*(vn3(i.l*3.)*.6+vn3(i.l*11.)*.4);n=normalize(n+(vec3f(vn3(i.l*5.),vn3(i.l*5.+9.),vn3(i.l*5.+17.))-.5)*.55*det);}
 let bu=smoothstep(9.,24.,i.m.y);alb*=1.-.62*bu*smoothstep(.25,.65,vn3(i.p*.35+3.));
 let gw=bu*burnF(i.p.xz)*smoothstep(3.,14.,U.det[0].p.w)*smoothstep(1500.,300.,U.det[0].p.w);let ho=vn3(i.p*2.1+vec3f(0,-U.sim.y*.15,0))*.6+vn3(i.p*6.3+vec3f(0,-U.sim.y*.5,0))*.4;let em=vec3f(1.,.22,.03)*gw*smoothstep(.56,.80,ho)*2.2;
 let sh=shadow(i.p);let ao=.35+.65*sat(i.p.y/1.6+.15);let sm=sunMap(i.p+n*.08);let E=U.sunC0.xyz*max(U.sunD.y,0.)*(.5-.5*n.y)*.35*(.3+.7*sh)*ao+U.sunC0.xyz*sat(dot(n,U.sunD.xyz))*sh*sm+U.amb.xyz*PI*(.55+.45*n.y)*ao+fireAt(i.p,n,0.)*burstMap(i.p+n*.08);
 return vec4f(min(aerial(alb/PI*E+em,d,dist,i.p.y),vec3f(3e4)),1);}`;


/* ---------- what falls out of the sky near the viewer: rain, black rain, fallout ash ---------- */
W_N.fall=R_SKY+/*wgsl*/`
@group(0) @binding(2) var dep:texture_depth_multisampled_2d;
struct V{@builtin(position) q:vec4f,@location(0) u:vec2f,@location(1) @interpolate(flat) c:vec4f};
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 var O:V;O.q=vec4f(0,0,-1,0);let wet=ii<7000u;let f=f32(ii);let am=select(U.cl2.z*.9,U.cl2.y,wet);let r=vec4f(h11(f*.137+1.3),h11(f*.071+7.7),h11(f*.193+3.1),h11(f*.317+9.7));if(r.w>am){return O;}
 let B=select(vec3f(15.,11.,15.),vec3f(26.,20.,26.),wet);let t=U.cam.w;let sp=select(.9+.8*r.x,8.+2.5*r.x,wet);let wd=U.env.zw*.35;
 var P=vec3f(r.x*B.x+wd.x*t,r.y*B.y-sp*t,r.z*B.z+wd.y*t);if(!wet){P+=vec3f(sin(t*1.7+r.w*40.),0.,cos(t*1.3+r.w*50.))*.35;}
 P=U.cam.xyz+(fract((P-U.cam.xyz)/B)-.5)*B;let v=P-U.cam.xyz;let dist=length(v);if(dist<.5||dot(v,U.cf.xyz)<.2||P.y<U.obs3.y){return O;}
 let k=corner6(vi)*2.-1.;let px=dist*U.cr.w*2./U.res.x;var Q=P;var al=1.;
 if(wet){let a=normalize(vec3f(wd.x,-sp,wd.y));let b=normalize(cross(a,v));let w=max(.0016,px*.55);al=min(.0016/w,1.)*.75;Q+=a*k.y*.22+b*k.x*w;}
 else{let s=.006+.011*r.z*r.z;let w=max(s,px*.8);al=min(s*s/(w*w)*1.4,1.);let c=cos(t*2.+r.w*30.);let X=normalize(U.cr.xyz);let Y=normalize(U.cu.xyz);Q+=X*k.x*w+Y*k.y*w*(.45+.55*abs(c));}
 let L=U.amb.xyz*PI*.9+U.sunC0.xyz*.25*(1.-U.cl.w);let a1=select(vec3f(.21,.20,.19)*(.5+1.1*r.x),mix(vec3f(.55),vec3f(.018,.017,.016),sat(U.cl2.w*1.3)),wet);
 O.q=bvp(Q);O.u=k;O.c=vec4f(a1/PI*L,al*smoothstep(B.x*.5,B.x*.32,dist)*smoothstep(.5,1.4,dist)*select(1.,.65+.35*sat(U.cl2.w),wet));return O;}
fn corner6(k:u32)->vec2f{return array<vec2f,6>(vec2f(0,0),vec2f(1,0),vec2f(0,1),vec2f(0,1),vec2f(1,0),vec2f(1,1))[k];}
@fragment fn fs(i:V)->@location(0) vec4f{let zd=textureLoad(dep,vec2i(i.q.xy),0);if(i.q.z<zd||dot(i.u,i.u)>1.6){discard;}let a=i.c.w*(1.-.6*dot(i.u,i.u)*.6);return vec4f(i.c.xyz*a+skyL(vec3f(0,1,0))*0.,a);}`;
/* ---------- fallout still in the air once the fluid has handed over: soft dusty haze that drifts and settles ---------- */
W_N.puff=R_SKY+/*wgsl*/`
@group(0) @binding(2) var dep:texture_depth_multisampled_2d;
@group(0) @binding(3) var nz:texture_3d<f32>;
@group(0) @binding(4) var smpR:sampler;
@group(0) @binding(5) var<storage,read> pf:array<vec4f>;
struct V{@builtin(position) q:vec4f,@location(0) u:vec2f,@location(1) @interpolate(flat) c:vec4f,@location(2) @interpolate(flat) t:vec4f,@location(3) p:vec3f};
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 var O:V;O.q=vec4f(0,0,-1,0);let b=pf[ii];let r=min(b.w,2600.);let v=b.xyz-U.cam.xyz;let dist=length(v);if(dist<r*1.4||dist>2.2e5){return O;}
 let k=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1))[vi];let X=normalize(U.cr.xyz);let Y=normalize(U.cu.xyz);let Q=b.xyz+X*k.x*r+Y*k.y*r*.75;
 let al=U.fo.z*.020*smoothstep(1.4,2.6,dist/r)*min(900./b.w,1.)*mix(1.,.25,smoothstep(3e3,2e4,U.lt.z));let L=mix(U.sunC0.xyz,U.sunC1.xyz,sat(b.y/12000.))*.55*sat(U.sunD.y+.2)+U.amb.xyz*PI*.8;
 O.q=bvp(Q);O.u=k;O.c=vec4f(vec3f(.60,.52,.44)/PI*L,al);O.t=vec4f(h11(f32(ii)*.37),r,dist,0.);O.p=Q;return O;}
@fragment fn fs(i:V)->@location(0) vec4f{let zd=textureLoad(dep,vec2i(i.q.xy),0);if(i.q.z<zd){discard;}let l=length(i.u);if(l>1.){discard;}
 let gap=U.cf.w/max(zd,1e-9)-U.cf.w/max(i.q.z,1e-9);let n=textureSampleLevel(nz,smpR,vec3f(i.u*.22+i.t.x*7.,i.t.x),0.).x;
 let n2=textureSampleLevel(nz,smpR,i.p/5200.,0.).x;let a=sat((1.-l-(.55-n)*1.1)*1.6)*smoothstep(.36,.66,n2)*1.5*sat(gap/(i.t.y*.6))*i.c.w;let d=(i.p-U.cam.xyz)/i.t.z;return vec4f(aerial(i.c.xyz*(.7+.6*n),d,i.t.z,i.p.y)*a,a);}`;
