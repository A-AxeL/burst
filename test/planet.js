// the round planet: bending there and back, places, picking on the globe, zooming between street and space, and breaking it
const {chromium}=require(process.env.PW||'playwright');const path=require('path');
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=swiftshader','--no-sandbox']});
const p=await b.newPage({viewport:{width:360,height:300}});let bad=0;const err=m=>{bad++;console.log(m.slice(0,400))};p.on('pageerror',e=>err('PE '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_/.test(m.text()))err(m.text())});
await p.addInitScript(()=>{window.__manual=1});await p.route(/googleapis/,r=>r.abort());await p.goto('file://'+path.resolve(__dirname,'../dist/test.html'));await p.waitForFunction(()=>window.__ready,null,{timeout:200000});await p.evaluate(()=>__T.init(32,0,'1'));
const ev=s=>p.evaluate(s=>__T.ev(s),s),is=async(n,s,f)=>{const r=await ev(s),ok=f(r);if(!ok)bad++;console.log(ok?'ok   ':'WRONG',n,JSON.stringify(r))};
await is('bend and back',`Math.max(...[[5,2,-3],[3e4,9e3,1e4],[-8e6,4e5,3e6],[1.9e7,100,2e6]].map(q=>{const r=unbJ(bendJ(q));return Math.hypot(r[0]-q[0],r[1]-q[1],r[2]-q[2])}))`,x=>x<.01);
await is('place and back',`(()=>{S.lat=48;S.lon=2;const A=axes(48,2),w=axes(-33,151).u,n=[V.dot(w,A.e),V.dot(w,A.u),V.dot(w,A.s)],q=unbJ([n[0]*RE,n[1]*RE-RE,n[2]*RE]),l=toLL(q[0],q[2]);return[...l,Math.hypot(q[0],q[2])/1e3]})()`,x=>Math.abs(x[0]+33)<1e-6&&Math.abs(x[1]-151)<1e-6&&x[2]>16e3&&x[2]<17.5e3);
for(const[n,la,lo,k]of[['Paris',48.86,2.35,1],['Atlantic',30,-45,2],['Sahara',23,10,0],['Antarctica',-82,60,3],['Amazon',-6,-66,4],['Pacific at the date line',5,179.9,2],['Greenland',74,-40,3],['Empty Quarter',20,50,0],['Gobi',43,105,0],['Siberia',68,100,4],['East Antarctica',-72,110,3]])await is(n,`landAt(${la},${lo})`,x=>x===k);
await is('flat country, high country',`[[41.6,-93.6],[28.5,86]].map(q=>{S.lat=q[0];S.lon=q[1];S.env=0;hmFill(0,0);const h=hmAt(0,0);return Math.round(h[0]+h[1])})`,x=>x[0]<200&&x[1]>1500);
await is('no hills in the sea, and the ground is smooth to walk on 500 km out',`(()=>{S.lat=10;S.lon=-150;hmFill(0,0);const a=hmAt(3e4,2e4),r=[];S.lat=46.2;S.lon=8.1;cam.p=[5e5,2,0];HM.k='';hmSync();let m=0;for(let i=0;i<200;i++)m=Math.max(m,Math.abs(groundY(5e5+i*.5,0)-groundY(5e5+i*.5+.5,0)));return[a[0]+a[1],m]})()`,x=>x[0]<1&&x[1]<.6);
// sun: noon is light, midnight is dark, whatever the place
await is('sun',`[[12,0],[0,0],[12,60],[0,-50]].map(([t,l])=>{S.tod=t;S.lat=l;return sunState().T[1]})`,x=>x[0]>.9&&x[1]<-.9&&x[2]>.4&&x[3]<-.5);
await ev(`S.rs=.4;dyn=.6;preset(0)`);const fr=n=>ev(`(async()=>{for(let i=0;i<${n};i++){render(.1);await dev.queue.onSubmittedWorkDone()}pin();return[S.cam,last.c.p[1],[...last.c.vp].every(isFinite),[...ubuf].every(isFinite)]})()`),fine=(n,r,f)=>{const ok=r[2]&&r[3]&&f(r);if(!ok)bad++;console.log(ok?'ok   ':'WRONG',n,JSON.stringify(r))};
fine('close',await fr(6),r=>r[0]==='orbit'&&r[1]<5e3);
await p.mouse.move(200,90);for(let i=0;i<40&&await ev('S.cam')==='orbit';i++){await p.mouse.wheel(0,240);await fr(1)}fine('zoomed out to the planet',await fr(26),r=>r[0]==='planet'&&r[1]>5e6);
const was=await ev('[S.lat,S.lon,S.tod]');await p.mouse.click(215,110);await fr(2);const now=await ev('[S.lat,S.lon,S.tod,S.env,placeName()]');console.log('picked',JSON.stringify(now));if(was[0]===now[0]||Math.abs(((now[2]-was[2]-(now[1]-was[1])/15)+36)%24-12)>.01){bad++;console.log('WRONG pick')}
await p.mouse.move(190,90);await p.mouse.down();await p.mouse.move(225,110,{steps:4});await p.mouse.up();await fr(8);if(await ev('S.lat')!==now[0]){bad++;console.log('WRONG: dragging must not pick')}
await ev(`$('#center').click()`);await fr(12);for(let i=0;i<80&&await ev('S.cam')==='planet';i++){await p.mouse.wheel(0,-240);await fr(1)}fine('back down',await fr(26),r=>r[0]==='orbit'&&r[1]<2e4);
for(const t of['tokyo','51.5, -0.1','10 S, 70 W','nowhere at all'])await ev(`goTo('${t}')`),await fr(1),console.log('go to',t,JSON.stringify(await ev('[S.lat,S.lon,S.env]')));
for(const c of['ground','fly','planet','iss','orbit']){await ev(`setCam('${c}');sync()`);fine(c,await fr(14),()=>true)}
await ev(`reset();setKind('anti');setKg(5e15);detonate();for(const t of[3,900])tick(t-S.t)`);fine('in pieces',await fr(6),()=>true);await is('broken','broken()',x=>x===true);await ev('reset();sync()');await is('whole again','broken()',x=>x===false);fine('drawn',await fr(3),()=>true);
// the space station: its real height and speed wherever ground zero is, never beyond its own latitude
await is('station',`[[34,132],[73,55],[-60,10],[0,0]].map(([la,lo])=>{S.lat=la;S.lon=lo;const a=unbJ(bendJ(issAt(100))),b=unbJ(bendJ(issAt(101))),A=bendJ(issAt(100)),B=bendJ(issAt(101)),l=toLL(a[0],a[2]);return[Math.round(a[1]/1e3),Math.round(V.len(V.sub(A,B))),l[0]]})`,x=>x.every(q=>Math.abs(q[0]-420)<2&&q[1]>7300&&q[1]<7900&&Math.abs(q[2])<51.7));
// a burst above the air makes light, not a cloud
await ev(`preset(PRE.findIndex(p=>p.n==='Starfish Prime'));detonate();for(let i=0;i<6;i++)advance(.5)`);fine('in space',await fr(4),r=>r[0]==='iss');await is('no cloud up there','[inSpace(),top]',x=>x[0]===true&&!x[1]);
// an eruption goes on for minutes and is not over early
await is('volcanoes',`['Hunga Tonga','Mount St. Helens','Pinatubo','A supervolcano'].map(n=>{preset(PRE.findIndex(p=>p.n===n));detonate();const D=S.dets[0];return[D.X.vol.T|0,D.X.vol.r0|0,D.X.vol.v|0,LATE>D.ts]})`,x=>x.every(q=>q[0]>=60&&q[1]>50&&q[1]<2e4&&q[2]<=320&&q[3]));
console.log(bad?'FAIL':'ok');await b.close();process.exit(bad?1:0)})().catch(e=>{console.log(String(e).slice(0,600));process.exit(1)});
