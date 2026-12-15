// walks the viewer into a wall in the city and checks that it stops, before the blast and not after
const {chromium}=require(process.env.PW||'playwright');const path=require('path');
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=swiftshader','--no-sandbox']});
const p=await b.newPage({viewport:{width:160,height:120}});let bad=0;p.on('pageerror',e=>{bad++;console.log('PE',e.message)});p.on('console',m=>{if(m.type()==='error'){bad++;console.log(m.text().slice(0,300))}});
await p.addInitScript(()=>{window.__manual=1});await p.goto('file://'+path.resolve(__dirname,'../dist/test.html'));await p.waitForFunction(()=>window.__ready,null,{timeout:100000});
const r=await p.evaluate(async()=>{await __T.init(48,15,'1');await __T.r(.1);return __T.ev(`(()=>{let n=0,out=[];for(const l of foot.values())n+=l.length;
 const b=[...foot.values()].flat().find(b=>Math.hypot(b[0],b[1])<2500&&Math.hypot(b[0],b[1])>2000);cam.gp=[b[0]-b[2]-6,b[1]];cam.aim=false;cam.fy=cam.gfy=Math.PI/2;K.KeyW=1;for(let i=0;i<200;i++)camera(.05);const before=cam.gp[0]-(b[0]-b[2]);
 const D=makeDet(100,0,0,900);D.t=60;S.dets.push(D);cam.gp=[b[0]-b[2]-6,b[1]];for(let i=0;i<200;i++)camera(.05);const after=cam.gp[0]-(b[0]-b[2]);K.KeyW=0;S.dets.pop();return{boxes:n,before,after}})()`)});
console.log(JSON.stringify(r),r.before<0&&r.before>-.6&&r.after>1&&!bad?'ok':'FAIL');await b.close()})().catch(e=>{console.log(String(e).slice(0,600));process.exit(1)})
