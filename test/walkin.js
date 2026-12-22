// inside each room: W walks toward where you look, D to your right, in the room's own frame whatever way the room faces; a knock from the blast moves you, not the room
const {chromium}=require(process.env.PW||'playwright');const path=require('path');
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=swiftshader','--no-sandbox']});
const p=await b.newPage({viewport:{width:160,height:120}});let bad=0;p.on('pageerror',e=>{bad++;console.log('PE',e.message)});
await p.addInitScript(()=>{window.__manual=1});await p.route(/googleapis/,r=>r.abort());await p.goto('file://'+path.resolve(__dirname,'../dist/test.html'));await p.waitForFunction(()=>window.__ready,null,{timeout:100000});let ok=true;
for(const pre of [35,37,38]){await p.evaluate(pre=>__T.init(48,pre),pre);await p.evaluate(()=>__T.r(.05));
 const r=await p.evaluate(()=>__T.ev(`(()=>{const out=[];for(const yaw of[0,1.2,Math.PI,-2]){RM.yaw=yaw;roomPose();RM.p=RM.b.eye.slice();const w=toWd([0,0,-1]);cam.aim=false;cam.gfy=cam.fy=Math.atan2(w[0],w[2]);cam.gfp=cam.fp=0;cam.vel=[0,0,0];
   const a=RM.p.slice();K.KeyW=1;for(let i=0;i<20;i++)camera(.03);K.KeyW=0;for(let i=0;i<20;i++)camera(.03);const fw=a[2]-RM.p[2];const c=RM.p.slice();K.KeyD=1;for(let i=0;i<20;i++)camera(.03);K.KeyD=0;for(let i=0;i<20;i++)camera(.03);out.push([+fw.toFixed(2),+(RM.p[0]-c[0]).toFixed(2)])}
  const gp=cam.gp.slice(),o=RM.o.slice();OB.kv=[5,5];for(let i=0;i<20;i++)camera(.03);roomSync();return{k:RM.k,out,moved:Math.hypot(cam.gp[0]-gp[0],cam.gp[1]-gp[1]),ro:Math.hypot(RM.o[0]-o[0],RM.o[2]-o[2])}})()`));
 const good=r.out.every(([f,s])=>f>.25&&s>.2)&&r.moved<.01&&r.ro<.01;ok=ok&&good;console.log(JSON.stringify(r),good?'':'<-')}
{await p.evaluate(()=>__T.init(48,0));await p.evaluate(()=>__T.r(.05));const r=await p.evaluate(()=>__T.ev(`(()=>{setCam('ground');for(let i=0;i<40;i++)camera(.03);const a=last.c?cam.p.slice():cam.p.slice();const f=[Math.sin(cam.fy),Math.cos(cam.fy)];STK.y=1;for(let i=0;i<30;i++)camera(.03);STK.y=0;const d=[cam.p[0]-a[0],cam.p[2]-a[2]];setCam('fly');for(let i=0;i<20;i++)camera(.03);const h=cam.p[1];STK.up=1;for(let i=0;i<30;i++)camera(.03);STK.up=0;return{fwd:+(d[0]*f[0]+d[1]*f[1]).toFixed(2),climb:+(cam.p[1]-h).toFixed(1)}})()`));
 const good=r.fwd>.5&&r.climb>1;ok=ok&&good;console.log('stick',JSON.stringify(r),good?'':'<-')}
console.log(ok&&!bad?'ok':'FAIL');await b.close()})().catch(e=>{console.log(String(e).slice(0,600));process.exit(1)})
