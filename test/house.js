// the house: walls stop you, the front door swings open when you walk into it, and you can walk out onto the ground and back in
const {chromium}=require(process.env.PW||'playwright');const path=require('path');
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=swiftshader','--no-sandbox']});
const p=await b.newPage({viewport:{width:160,height:120}});let bad=0;p.on('pageerror',e=>{bad++;console.log('PE',e.message)});
await p.addInitScript(()=>{window.__manual=1});await p.route(/googleapis/,r=>r.abort());await p.goto('file://'+path.resolve(__dirname,'../dist/test.html'));await p.waitForFunction(()=>window.__ready,null,{timeout:100000});
await p.evaluate(()=>__T.init(48,35));await p.evaluate(()=>__T.r(.05));
const r=await p.evaluate(()=>__T.ev(`(()=>{const look=(x,z)=>{const w=toWd([x,0,z]);cam.aim=false;cam.gfy=cam.fy=Math.atan2(w[0],w[2]);cam.gfp=cam.fp=0},go=(n)=>{for(let i=0;i<30;i++){camera(.03);roomStep(0,.03)}STK.y=1;for(let i=0;i<n;i++){camera(.03);roomStep(0,.03)}STK.y=0;for(let i=0;i<10;i++){camera(.03);roomStep(0,.03)}};
  const out={};RM.p=[0,1.62,0];look(-1,0);go(150);out.wall=+RM.p[0].toFixed(2);out.inWall=RM.in;
  RM.p=[-2.35,1.62,-1.2];look(0,-1);go(50);const d=RM.b.dyn.find(o=>o.hinge);out.door=+d.an.toFixed(2);go(120);out.outZ=+RM.p[2].toFixed(2);out.in=RM.in;out.feet=+RM.fy.toFixed(2);out.ground=+groundAt(RM.p[0],RM.p[2]).toFixed(2);
  const wp=last.c.p.slice();out.eyeAbove=+(wp[1]-groundY(wp[0],wp[2])).toFixed(2);look(0,1);go(200);out.back=RM.in;out.backZ=+RM.p[2].toFixed(2);return out})()`));
const good=r.wall>-3.0&&r.inWall&&r.door>.5&&r.outZ<-3.2&&!r.in&&Math.abs(r.feet-r.ground)<.3&&r.eyeAbove>1.3&&r.eyeAbove<1.9&&r.back;console.log(JSON.stringify(r));console.log(good&&!bad?'ok':'FAIL');await b.close()})().catch(e=>{console.log(String(e).slice(0,600));process.exit(1)})
