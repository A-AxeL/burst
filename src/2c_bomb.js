/* ---------- the bomb itself, seen from outside ----------
   Distance-field models of the cases, towers, barges and balloons, from photographs. Outsides only.
   Once it goes off, everything the fireball reaches is gone, and what is close to it glows */
W_N.bomb=R_SKY+R_FIRE+/*wgsl*/`
struct V{@builtin(position) q:vec4f,@location(0) p:vec3f};
struct F{@location(0) c:vec4f,@builtin(frag_depth) z:f32};
@vertex fn vs(@builtin(vertex_index) vi:u32)->V{let f=vi/6u;let k=array<vec2f,6>(vec2f(-1,-1),vec2f(1,-1),vec2f(-1,1),vec2f(-1,1),vec2f(1,-1),vec2f(1,1))[vi%6u];let a=f/2u;let s=f32(f&1u)*2.-1.;
 var q=vec3f(s,k.y,-k.x*s);if(a==1u){q=vec3f(k.x*s,s,-k.y);}else if(a==2u){q=vec3f(k.x*s,k.y,s);}
 let P=U.bp.xyz+vec3f(0,U.bb.x,0)+q*U.bb.yzw;var O:V;O.q=U.vp*vec4f(P,1);O.p=P;return O;}
fn bx(p:vec3f,b:vec3f)->f32{let q=abs(p)-b;return length(max(q,vec3f(0)))+min(max(q.x,max(q.y,q.z)),0.);}
fn cy(p:vec3f,r:f32,h:f32)->f32{let d=vec2f(length(p.xz)-r,abs(p.y)-h);return min(max(d.x,d.y),0.)+length(max(d,vec2f(0)));}
fn el(p:vec3f,r:vec3f)->f32{let k=length(p/r);return k*(k-1.)/length(p/(r*r));}
fn sg(p:vec3f,a:vec3f,b:vec3f)->f32{let u=p-a;let v=b-a;return length(u-v*sat(dot(u,v)/dot(v,v)));}
// a tapering drum: radius a at -h, b at +h
fn cn(p:vec3f,a:f32,b:f32,h:f32)->f32{let r=mix(a,b,sat(p.y/h*.5+.5));let s=1./sqrt(1.+(a-b)*(a-b)/(4.*h*h));return max((length(p.xz)-r)*s,abs(p.y)-h);}
fn mn(a:vec2f,b:vec2f)->vec2f{return select(b,a,a.x<b.x);}
fn tilt(p:vec3f,a:f32)->vec3f{let c=cos(a);let s=sin(a);return vec3f(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}
// a steel lattice tower hanging below y=0, w0 half width at the top, w1 at the foot
fn lat(p:vec3f,H:f32,w0:f32,w1:f32,s:f32)->f32{let w=mix(w0,w1,sat(-p.y/H));let a=abs(p.xz);let leg=length(a-w)-.11;let fx=a.x>a.y;let pl=select(a.y,a.x,fx)-w;let u=select(a.y,a.x,!fx);let yy=abs((fract(-p.y/s)-.5)*s);
 let x=abs(u-yy*2./s*w)/sqrt(1.+w*w*4./(s*s));var d=min(length(vec2f(pl,x))-.045,length(vec2f(pl,yy-.5*s))-.06);d=max(d,max(a.x,a.y)-w-.12);return max(min(leg,d)*.93,max(p.y,-p.y-H));}
// an open-fronted corrugated hut
fn hut(p:vec3f,b:vec3f)->f32{return max(bx(p,b),-bx(p-vec3f(0,-.05,b.z*.3),vec3f(b.x-.12,b.y-.12,b.z+.2)));}
// things that come in any size, modelled one unit big. Everything from 14 to 19, and 22, stands on y=0
fn map2(p:vec3f,t:i32,mt:i32)->vec2f{var d=vec2f(1e5,0.);
 if(t==14){ // blocks stacked into a dome
  let k0=clamp(floor(p.y*11.),0.,10.);for(var i=-1;i<2;i++){let y=(clamp(k0+f32(i),0.,10.)+.5)/11.;d=mn(d,vec2f(cy(p-vec3f(0,y,0),sqrt(max(1.-y*y,0.)),.0455)*.95,23.));}}
 else if(t==15){let q=tilt(p,.30);d=vec2f(cy(q+vec3f(0,.2,0),.46,2.5)-.05,24.);d.x=min(d.x,max(el(q+vec3f(0,2.6,0),vec3f(.51,1.35,.51)),q.y+2.6));d.x=min(d.x,cn(q-vec3f(0,3.,0),.51,.30,.75));
  d=mn(d,vec2f(max(abs(length(q.xz)-.52)-.02,abs(abs(q.y+.3)-.9)-.06),2.));let c=q-vec3f(0,3.55,0);let e=vec2f((c.x+c.z)*.7071,(c.z-c.x)*.7071);
  let w=vec3f(abs(e.x),c.y,abs(e.y));d=mn(d,vec2f(min(bx(w-vec3f(.82,0.,0.),vec3f(.40,.07,.36)),bx(w-vec3f(0.,0.,.82),vec3f(.36,.07,.40))),9.5));d=mn(d,vec2f(bx(q-vec3f(0.,-.4,0.),vec3f(1.5,.28,.035)),24.));}
 else if(t==16){d=vec2f(bx(p-vec3f(0,.07,0),vec3f(.62,.03,.52)),4.);let a=vec3f(abs(p.x)-.31,abs(p.y-.50)-.19,abs(p.z)-.26);d=mn(d,vec2f(bx(a,vec3f(.295,.175,.245)),4.));d=mn(d,vec2f(bx(vec3f(p.x-.12,p.y-.98,p.z+.05),vec3f(.28,.10,.2)),12.));d=mn(d,vec2f(bx(vec3f(abs(p.x)-.4,p.y-.02,p.z),vec3f(.05,.03,.5)),4.));}
 else if(t==17){let q=p-vec3f(0,1.5,0);d=vec2f(length(q)-1.,25.);d=mn(d,vec2f(max(abs(length(q.xz)-1.06)-.07,abs(q.y)-.012),2.));let a=atan2(p.z,p.x);let k=(fract(a*8./6.2832)-.5)*6.2832/8.;let l=vec3f(length(p.xz)*cos(k),p.y,length(p.xz)*sin(k));
  d=mn(d,vec2f(max(length(l.xz-vec2f(.98,0.))-.055,abs(p.y-.78)-.78),25.));d=mn(d,vec2f(sg(p,vec3f(1.25,0.,.35),vec3f(.15,2.58,.35))-.03,2.));d=mn(d,vec2f(cy(p-vec3f(0.,2.55,0.),.10,.10),2.));d=mn(d,vec2f(cy(p-vec3f(0,.02,0),1.25,.03),7.5));}
 else if(t==18){let q=p-vec3f(0,2.6,0);d=vec2f(sg(q,vec3f(-6.4,0,0),vec3f(6.4,0,0))-1.5,25.);d=mn(d,vec2f(bx(vec3f(abs(p.x)-4.2,p.y-.75,p.z),vec3f(.35,.95,1.35)),7.5));d=mn(d,vec2f(cy(vec3f(p.x,p.y-4.2,p.z),.35,.22),2.));d=mn(d,vec2f(min(sg(p,vec3f(2.,4.1,0.),vec3f(2.,5.,0.)),min(sg(p,vec3f(2.,5.,0.),vec3f(2.,5.,2.1)),sg(p,vec3f(2.,5.,2.1),vec3f(2.,0.,2.1))))-.09,2.));d=mn(d,vec2f(bx(p-vec3f(0,.08,0),vec3f(7.5,.1,2.2)),7.5));}
 else if(t==19){let g=8.2-abs(p.z)*.28;d=vec2f(max(bx(p-vec3f(0,4.4,0),vec3f(21.,4.4,11.)),(p.y-g)*.9),3.);d.x=max(d.x,-bx(p-vec3f(-6.,2.2,11.),vec3f(3.2,2.6,9.)));d.x=max(d.x,-bx(p-vec3f(8.,2.2,11.),vec3f(3.2,2.6,9.)));
  let b=p-vec3f(1.,0.,8.5);let c=vec3f(b.x-1.6*clamp(round(b.x/1.6),-7.,7.),b.y-.85*clamp(round(b.y/.85-.5)+.5,.5,2.5),b.z-1.3*clamp(round(b.z/1.3),-1.,1.));d=mn(d,vec2f(bx(c,vec3f(.62,.30,.48))-.12,26.));let o=p-vec3f(1.,0.,14.6);d=mn(d,vec2f(bx(vec3f(o.x-1.6*clamp(round(o.x/1.6),-2.,3.),o.y-.42,o.z),vec3f(.62,.30,.48))-.12,26.));
  d=mn(d,vec2f(bx(p-vec3f(0,.04,3.),vec3f(23.,.06,14.)),7.5));}
 else if(t==20){let n=vn3(p*1.3+4.)*.42+vn3(p*2.9+9.)*.20+vn3(p*7.+2.)*.07;d=vec2f((length(p*vec3f(.86,1.,1.08))-.62-n*.75)*.62,27.+f32(mt));}
 else if(t==21){d=vec2f(min(cy(p-vec3f(0,.2,0),.15,2.5),max(el(p+vec3f(0,2.3,0),vec3f(.15,1.,.15)),p.y+2.3)),30.);let c=p-vec3f(0,2.5,0);d=mn(d,vec2f(max(min(bx(c,vec3f(.48,.42,.012)),bx(c,vec3f(.012,.42,.48))),(c.y-.1+max(abs(c.x),abs(c.z)))*.7),30.));d=mn(d,vec2f(cy(p+vec3f(0,.9,0),.155,.03),9.));}
 else if(t==22){ // a trap: a bright speck held in a vacuum by magnets
  d=vec2f(cy(p-vec3f(0,.12,0),.95,.12),7.5);let a=abs(p.xz);d=mn(d,vec2f(max(length(a-.62)-.035,abs(p.y-1.25)-1.15),2.));d=mn(d,vec2f(bx(p-vec3f(0,2.42,0),vec3f(.72,.05,.72)),12.));
  for(var i=0;i<4;i++){let y=.55+f32(i)*.46;let q=vec2f(length(p.xz)-.46,p.y-y);d=mn(d,vec2f(max(abs(q.x)-.07,abs(q.y)-.085)*.9,9.));}d=mn(d,vec2f(length(p-vec3f(0,1.24,0))-.055,31.));d=mn(d,vec2f(sg(vec3f(a.x,p.y,p.z),vec3f(.62,2.2,0.),vec3f(1.25,.1,.2))-.03,6.));}
 return d;}
fn map(p:vec3f)->vec2f{let t=i32(U.bm.x+.5);let H=U.bm.y;let t0=U.bm.z;let R=U.bm.w;var d=vec2f(1e5,0.);
 if(t==0){ // a tower shot: round device in a cab on a steel tower, held by guy wires
  d=vec2f(length(p)-.74,1.);if(d.x<.5){d.x=min(d.x,min(abs(length(p)-.74)-.0,1.));let a=abs(p);d.x=min(d.x,bx(a-vec3f(.47,.47,.40),vec3f(.07)));d.x=min(d.x,length(vec2f(length(p.xz)-.75,p.y))-.035);d.x=min(d.x,length(vec2f(length(p.xy)-.75,p.z))-.030);}
  d=mn(d,vec2f(min(bx(p-vec3f(0,-.95,0),vec3f(.55,.16,.55)),bx(p-vec3f(0,-1.2,0),vec3f(2.2,.09,2.2))),4.));let a=abs(p.xz);
  d=mn(d,vec2f(min(max(length(a-2.05)-.07,abs(p.y-.4)-1.6),bx(p-vec3f(0,2.02,0),vec3f(2.4,.05,2.4))),3.));d=mn(d,vec2f(max(abs(max(a.x,a.y)-2.12)-.02,abs(p.y+.65)-.45)+step(p.z,0.)*0.+select(0.,9.,p.z>2.),3.));
  d=mn(d,vec2f(lat(p+vec3f(0,1.25,0),H-1.25,2.,max(2.,2.+(H-1.25)*.10),3.2),2.));
  let g=vec3f(a.x,p.y,a.y);let n=vec3f(.46,-.76,.46);let u=g-vec3f(2.,-1.2,2.);let l=max(dot(u,n),0.);d=mn(d,vec2f(max(length(u-n*l)-.022,-p.y-H),6.));}
 else if(t==1){let q=tilt(p,.42);d=vec2f(cy(q+vec3f(0,.42,0),.27,.70)-.085,12.);d.x=min(d.x,cy(q+vec3f(0,.30,0),.366,.05));d.x=min(d.x,cn(q-vec3f(0,1.02,0),.29,.17,.66));let c=q-vec3f(0,1.42,0);
  d.x=min(d.x,max(bx(c,vec3f(.36,.30,.36)),-bx(c,vec3f(.345,.4,.345))));let e=vec3f((c.x+c.z)*.7071,c.y,(c.z-c.x)*.7071);d.x=min(d.x,max(min(bx(e,vec3f(.50,.28,.009)),bx(e,vec3f(.009,.28,.50))),max(abs(c.x),abs(c.z))-.36));d.x=min(d.x,bx(abs(q-vec3f(0,-.1,0))-vec3f(0.,.18,.36),vec3f(.03,.03,.035)));}
 else if(t==2){let q=tilt(p,.42);d=vec2f(el(q+vec3f(0,.30,0),vec3f(.765,1.16,.765)),8.);d.x=min(d.x,max(abs(length(q.xz)-.775)-.02,abs(abs(q.y+.30)-.16)-.035));d.x=min(d.x,bx(vec3f(abs(q.x)-.40,q.y+.30,abs(q.z)-.69),vec3f(.06,.2,.05)));let c=q-vec3f(0,1.12,0);
  d=mn(d,vec2f(min(max(bx(c,vec3f(.75,.48,.75)),-bx(c,vec3f(.735,.6,.735))),min(bx(c,vec3f(.74,.42,.010)),bx(c,vec3f(.010,.42,.74)))),8.5));d=mn(d,vec2f(cn(q-vec3f(0,.78,0),.55,.28,.4),8.5));}
 else if(t==3){let q=tilt(p,.10);d=vec2f(min(el(q+vec3f(0,.7,0),vec3f(1.05,3.4,1.05)),cn(q-vec3f(0,2.3,0),.86,.42,1.7)),12.5);let c=q-vec3f(0,3.3,0);d.x=min(d.x,max(min(bx(c,vec3f(1.35,.75,.03)),bx(c,vec3f(.03,.75,1.35))),-(c.y+1.15-max(abs(c.x),abs(c.z)))*.7));d.x=min(d.x,max(abs(length(q.xz)-1.0)-.07,abs(q.y+.4)-.04));
  let o=p-vec3f(0,24.,0);let an=atan2(o.z,o.x);let rr=length(o.xz);let b=length(o*vec3f(1.,1.35,1.));d=mn(d,vec2f(max(abs(b-9.+.10*cos(an*24.))*.7-.03,-o.y),5.));
  let as2=(fract(an*24./6.2832)-.5)*6.2832/24.;let f=vec3f(rr*cos(as2),p.y,rr*sin(as2));d=mn(d,vec2f(sg(f,vec3f(0.,4.1,0.),vec3f(9.,24.,0.))-.02,6.));}
 else if(t==4||t==6){ // on an islet in an open shed: a tall tank, or a long one on its side
  d=vec2f(el(p+vec3f(0,H+1.1,0),vec3f(30.,1.6,26.)),7.);d=mn(d,vec2f(bx(p+vec3f(0,H-.25,0),vec3f(7.5,.28,6.2)),7.5));let b=p-vec3f(0,3.4-H,0);d=mn(d,vec2f(hut(b,vec3f(6.,3.1,4.4)),3.));
  if(t==4){let q=p-vec3f(0,3.55-H,0);d=mn(d,vec2f(cy(q,.92,2.85)-.10,2.));d=mn(d,vec2f(min(cy(q-vec3f(0,0,0),1.06,.05),cy(vec3f(q.x,abs(q.y)-1.9,q.z),1.06,.05)),1.));d=mn(d,vec2f(min(sg(q,vec3f(1.,2.2,0.),vec3f(4.,2.2,0.)),min(sg(q,vec3f(1.,1.6,.3),vec3f(4.,1.6,.3)),sg(q,vec3f(4.,2.2,0.),vec3f(4.,-2.9,0.))))-.10,3.));d=mn(d,vec2f(cy(q-vec3f(4.2,-1.6,1.2),.7,1.1)-.1,12.));}
  else{let q=vec3f(p.z,p.x,p.y+H-1.75);d=mn(d,vec2f(cy(q,.60,2.15)-.08,2.));d=mn(d,vec2f(cy(vec3f(q.x,abs(q.y)-1.1,q.z),.72,.06),1.));d=mn(d,vec2f(bx(vec3f(abs(p.x)-1.1,p.y+H-.75,p.z),vec3f(.16,.45,.75)),4.));d=mn(d,vec2f(bx(p-vec3f(4.1,1.3-H,-2.),vec3f(.7,.8,.6)),1.));}}
 else if(t==5){let w=5.2-1.4*smoothstep(10.,16.,abs(p.x));d=vec2f(bx(p+vec3f(0,H-.6,0),vec3f(15.5,1.5,w))-.15,10.);let dk=H-2.25;let b=p+vec3f(0,dk-2.1,0);d=mn(d,vec2f(hut(b,vec3f(4.6,2.1,3.2)),3.));let q=vec3f(p.z,p.x,p.y+dk-1.1);d=mn(d,vec2f(cy(q,.62,2.3)-.08,2.));d=mn(d,vec2f(cy(vec3f(q.x,abs(q.y)-1.2,q.z),.74,.06),1.));
  d=mn(d,vec2f(min(cy(p-vec3f(-10.,5.-dk,0),.09,5.),bx(p-vec3f(-10.,8.-dk,0),vec3f(.06,.06,1.8))),2.));d=mn(d,vec2f(bx(vec3f(abs(p.x)-13.,p.y+dk-.3,abs(p.z)-3.),vec3f(.2,.3,.2)),1.));}
 else if(t==7){let q=tilt(p,1.05);d=vec2f(cy(q-vec3f(0,.26,0),.135,.42)-.004,1.);d.x=min(d.x,max(el(q+vec3f(0,.15,0),vec3f(.139,.78,.139)),q.y+.15));d=mn(d,vec2f(cy(q-vec3f(0,.52,0),.146,.035),9.));d=mn(d,vec2f(cy(q+vec3f(0,.83,0),.045,.07),2.));}
 else if(t==8){let a=abs(p.xz);d=vec2f(min(bx(p+vec3f(0,1.5,0),vec3f(1.9,.08,1.9)),bx(p-vec3f(0,1.5,0),vec3f(1.9,.06,1.9))),3.);d=mn(d,vec2f(max(length(a-1.8)-.06,abs(p.y)-1.5),2.));d=mn(d,vec2f(cy(p+vec3f(0,.2,0),.44,.75)-.12,1.));d=mn(d,vec2f(bx(p+vec3f(0,1.2,0),vec3f(.7,.25,.7)),4.));
  let o=p-vec3f(0,23.,0);d=mn(d,vec2f(el(o,vec3f(10.2,9.6,10.2))+.04*abs(sin(atan2(o.z,o.x)*10.)),5.5));let g=vec3f(a.x,p.y,a.y);d=mn(d,vec2f(sg(g,vec3f(1.8,1.5,1.8),vec3f(5.2,15.5,5.2))-.025,6.));d=mn(d,vec2f(sg(g,vec3f(1.8,-1.5,1.8),vec3f(14.,-46.,14.))-.025,6.));}
 else if(t==9){let q=tilt(p,.95);d=vec2f(el(q+vec3f(0,.06,0),vec3f(.14,.30,.14)),1.);let c=q-vec3f(0,.28,0);d.x=min(d.x,cn(q-vec3f(0,.16,0),.10,.045,.14));d.x=min(d.x,max(min(bx(c,vec3f(.14,.06,.004)),bx(c,vec3f(.004,.06,.14))),length(c.xz)-.14));d=mn(d,vec2f(cy(q+vec3f(0,.37,0),.016,.06),2.));}
 else if(t==10){let w=5.4*(1.-pow(sat((p.x-6.)/27.),2.));d=vec2f((bx(p-vec3f(0,.6,0),vec3f(31.,2.6+.05*max(p.x-10.,0.),w))-.1)*.8,10.);d=mn(d,vec2f(min(bx(p-vec3f(-17.,6.,-2.4),vec3f(4.2,3.2,2.2)),min(bx(p-vec3f(-17.,10.2,-2.4),vec3f(2.4,1.2,1.7)),cy(p-vec3f(-17.,15.,-2.4),.16,4.))),10.));d=mn(d,vec2f(lat(p-vec3f(4.,16.,0),13.,1.1,2.1,2.2),2.));d=mn(d,vec2f(sg(p,vec3f(4.,16.,0),vec3f(4.,-30.,0))-.05,6.));}
 else if(t==11){d=vec2f(bx(p+vec3f(0,.1,0),vec3f(6.,.22,6.)),7.5);d=mn(d,vec2f(max(cy(p-vec3f(0,.5,0),.62,.55),-cy(p-vec3f(0,.8,0),.5,.6)),2.));d=mn(d,vec2f(lat(p-vec3f(0,15.,0),15.,1.2,3.,2.4),2.));d=mn(d,vec2f(sg(p,vec3f(0,15.,0),vec3f(0,0,0))-.04,6.));d=mn(d,vec2f(hut(p-vec3f(9.5,1.5,1.),vec3f(2.4,1.5,1.8)),3.));d=mn(d,vec2f(cy((p-vec3f(-5.2,1.,2.6)).xzy,.95,.55),4.));d=mn(d,vec2f(sg(p,vec3f(-5.2,1.9,2.6),vec3f(0,14.5,0))-.04,6.));}
 else if(t==12){let q=p+vec3f(0,7.,0);d=vec2f(cy(q,.86,7.)-.02,5.6);d.x=min(d.x,max(el(p,vec3f(.88,3.6,.88)),-p.y));d=mn(d,vec2f(cy(p+vec3f(0,.9,0),.885,.12),6.));let c=p+vec3f(0,13.1,0);d=mn(d,vec2f(max(min(bx(c,vec3f(1.9,.9,.05)),bx(c,vec3f(.05,.9,1.9))),(c.y-1.6+max(abs(c.x),abs(c.z)))*.7),6.));}
 else if(t>13){d=map2(p/t0,t,i32(H));d.x*=t0;}
 else{let q=tilt(p,.5);d=vec2f(max(cn(q,.035,.285,.88),-9.)-.012,11.);d=mn(d,vec2f(cy(q-vec3f(0,.86,0),.255,.06),2.));d.x=min(d.x,length(q+vec3f(0,.87,0))-.045);}
 if(U.bp.w>0.&&R>0.){ // gone where the fireball is. Light races ahead down the guy wires and turns them to spikes
  d.x=max(d.x,R-length(p));
  if(t==0&&U.bp.w>1.5){let g=vec3f(abs(p.x),p.y,abs(p.z));let n=vec3f(.46,-.76,.46)/1.0013;let l=dot(g,n);let k=sat(1.-(l-R*.9)/(R*.95));let s=length(g-n*l)-R*.15*k*k*(.8+.4*sin(l/R*23.+9.))*(U.bp.w-1.5)*2.;d=mn(d,vec2f(select(s*.7,max(l-R*1.8,length(g)-R),l>R*1.85),20.));}}
 return d;}
fn nrm(p:vec3f,e:f32)->vec3f{let k=vec2f(1,-1);return normalize(k.xyy*map(p+k.xyy*e).x+k.yyx*map(p+k.yyx*e).x+k.yxy*map(p+k.yxy*e).x+k.xxx*map(p+k.xxx*e).x);}
@fragment fn fs(i:V,@builtin(front_facing) ff:bool)->F{
 var O:F;let ro=U.cam.xyz-U.bp.xyz;let d=normalize(i.p-U.cam.xyz);let iv=1./(d+vec3f(1e-7));let a=(vec3f(0,U.bb.x,0)-U.bb.yzw-ro)*iv;let b=(vec3f(0,U.bb.x,0)+U.bb.yzw-ro)*iv;
 var t=max(max(min(a.x,b.x),min(a.y,b.y)),max(min(a.z,b.z),0.));let te=min(min(max(a.x,b.x),max(a.y,b.y)),max(a.z,b.z));let inside=t<=0.;if(!inside&&ff==(U.bb.x>1e8)){}
 // each pixel is marched once: on the far side of the box
 if(distance(i.p,U.cam.xyz)<te*.999-.001){discard;}
 let px=U.cr.w*2./U.res.x;var h=vec2f(0);var hit=false;for(var k=0;k<130;k++){h=map(ro+d*t);if(h.x<max(px*t*.55,.0007)){hit=true;break;}t+=h.x*.92;if(t>te){break;}}
 if(!hit){discard;}
 let q=ro+d*t;let P=q+U.bp.xyz;var n=nrm(q,max(px*t,.0015));if(dot(n,d)>0.){n=-n;}let m=h.y;let g=vn3(q*3.1)*.6+vn3(q*13.)*.4;
 var alb=vec3f(.10,.115,.085);var sp=.25;
 if(m==2.){alb=vec3f(.36,.37,.38);sp=.7;}else if(m==3.){let co=.5+.5*sin((abs(q.x)+abs(q.z))*42.);alb=vec3f(.46,.47,.47)*(.72+.28*mix(.5,co,sat(1.6-px*t*30.)));sp=.4;}else if(m==4.){alb=vec3f(.27,.185,.11)*(.8+.4*vn3(q*vec3f(2.,30.,2.)));sp=.05;}
 else if(m==5.){let an=atan2(q.z,q.x);alb=mix(vec3f(.72,.70,.66),vec3f(.62,.16,.05),step(.5,fract(an*24./6.2832*.5)));sp=.05;}else if(m==5.5){alb=vec3f(.58,.60,.62);sp=.6;}else if(m==5.6){alb=mix(vec3f(.70,.70,.68),vec3f(.03),step(.5,fract(atan2(q.z,q.x)/6.2832*2.))*step(-6.,q.y)*step(q.y,-3.5));sp=.3;}
 else if(m==6.){alb=vec3f(.04);sp=.1;}else if(m==7.){alb=vec3f(.56,.50,.39)*(.7+.5*vn3(q*1.3));sp=0.;}else if(m==7.5){alb=vec3f(.42,.41,.39);sp=.05;}
 else if(m==8.||m==8.5){alb=mix(vec3f(.55,.36,.07),vec3f(.09,.02,.015),step(abs(abs(tilt(q,.42).y+.30)-.21),.022)*step(m,8.2));sp=.35;}else if(m==9.){alb=vec3f(.55,.27,.13);sp=.8;}else if(m==10.){alb=mix(vec3f(.19,.21,.23),vec3f(.17,.05,.035),step(q.y+select(U.bm.y,0.,U.bm.x>9.),.35));sp=.2;}
 else if(m==11.){alb=vec3f(.018);sp=.35;}else if(m==12.){alb=vec3f(.085,.105,.085);}else if(m==12.5){alb=vec3f(.46,.47,.47);sp=.6;}

 else if(m==23.){let u=q/U.bm.z*11.;let e=abs(fract(u)-.5);alb=vec3f(.42,.33,.16)*(.75+.5*h13(floor(u)+3.))*mix(1.,.45,smoothstep(.40,.48,max(e.x,max(e.y,e.z)))*sat(1.6-px*t*11./U.bm.z*3.));sp=.05;}
 else if(m==24.){alb=mix(vec3f(.15,.165,.12),vec3f(.60,.45,.06),step(abs(tilt(q/U.bm.z,.30).y+2.35),.05));sp=.3;}else if(m==9.5){alb=vec3f(.10,.11,.09);sp=.4;}
 else if(m==25.){alb=vec3f(.66,.66,.63);sp=.5;}else if(m==26.){alb=vec3f(.60,.57,.50)*(.7+.6*h13(floor(q/U.bm.z/vec3f(1.6,.85,1.3)+.5)));sp=.02;}
 else if(m==27.){alb=mix(vec3f(.42,.47,.52),vec3f(.16,.13,.11),smoothstep(.45,.70,vn3(q/U.bm.z*2.3)));sp=.35;}else if(m==28.){alb=vec3f(.135,.12,.105)*(.6+.8*vn3(q/U.bm.z*6.));sp=.02;}else if(m==29.){alb=vec3f(.16,.13,.11)*(.6+.8*vn3(q/U.bm.z*5.));sp=.8;}
 else if(m==30.){alb=vec3f(.17,.17,.18);sp=1.;}
 alb*=.80+.40*g;alb=mix(alb,vec3f(.20,.10,.05),smoothstep(.66,.80,g)*.35*step(m,3.5)*step(1.5,m));
 var ao=1.;for(var k=1;k<4;k++){let e=.08*f32(k*k);ao-=sat((e-map(q+n*e).x)/e)*.22/f32(k);}
 var sh=1.;var s=.03;for(var k=0;k<22;k++){let w=map(q+n*.01+U.sunD.xyz*s).x;sh=min(sh,w*14./s);if(sh<.02||s>45.){break;}s+=clamp(w,.02,3.);}sh=sat(sh);
 let E=U.sunC0.xyz*sat(dot(n,U.sunD.xyz))*sh*clSh(P)+U.amb.xyz*PI*(.60+.40*n.y)*ao+U.sunC0.xyz*max(U.sunD.y,0.)*(.5-.5*n.y)*.25*ao+fireAt(P,n,0.);var c=alb/PI*E;let rf=reflect(d,n);let F=(.05+.6*pow(1.-sat(-dot(n,d)),4.))*sp;c+=F*skyL(normalize(vec3f(rf.x,abs(rf.y)+.02,rf.z)))*ao+F*U.sunC0.xyz*sh*pow(sat(dot(rf,U.sunD.xyz)),90.)*2.;
 if(m==31.){c+=vec3f(.55,.75,1.)*(6.+3.*sin(U.cam.w*23.))*max(dot(U.amb.xyz,vec3f(3.)),.3);}
 if(U.bp.w>0.&&U.det[0].e.x>4.5){let D=U.det[0];let hot=vec3f(.93,.97,1.06)*8000.;let x=length(q)/max(U.bm.w,.001);
  var gl=pow(sat(1.75-x*.75),3.)*.8;if(m==20.){gl=.85+.3*g;}
  // the first light comes through the joints of the case, then the whole case
  let cs=step(length(q),2.6)*U.bb.x*0.+step(length(q),select(1.6,4.6,i32(U.bm.x+.5)==3));let lk=sat(U.bm.w/.75);gl=select(gl,gl*lk*lk,U.bm.w<.75);let sm=smoothstep(.60,.74,vn3(q*7.)*.6+vn3(q*23.)*.4)+smoothstep(.045,.0,abs(fract(length(q.xz)*4.3)-.5))*.25;gl=max(gl,cs*(pow(lk,5.)*.9+sm*sat(lk*5.)*.10));c+=hot*gl;}
 let w=P;let z=U.vp*vec4f(w,1);O.z=z.z/z.w;O.c=vec4f(min(c,vec3f(3e4)),1);return O;}`;
