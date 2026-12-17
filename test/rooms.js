// goes inside each room, sets off the scene's blast and checks that the room is struck, its loose things stay finite and inside reason, and nothing errors
const {chromium}=require(process.env.PW||'playwright');const path=require('path');
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=swiftshader','--no-sandbox']});
const p=await b.newPage({viewport:{width:160,height:120}});let bad=0;p.on('pageerror',e=>{bad++;console.log('PE',e.message)});p.on('console',m=>{if(m.type()==='error'){bad++;console.log(m.text().slice(0,300))}});
await p.addInitScript(()=>{window.__manual=1});await p.goto('file://'+path.resolve(__dirname,'../dist/test.html'));await p.waitForFunction(()=>window.__ready,null,{timeout:100000});
const out=[];let ok=true;
for(const [pre,k] of [[35,'house'],[36,'car'],[37,'office'],[38,'base'],[39,'bunk']]){
 const r=await p.evaluate(async([pre,k])=>{await __T.init(48,pre);await __T.r(.1);const pre_=__T.ev(`({k:RM.k,on:RM.on,parts:RM.b?RM.b.parts.length:0})`);
  __T.ev('detonate()');const D=S.dets[0],T=__T.ev(`tabAt(S.dets[0].T,Math.hypot(Math.hypot(RM.o[0]-S.dets[0].x,RM.o[2]-S.dets[0].z),S.dets[0].h),0)`);await __T.to(Math.min(T+2.5,60));
  for(let i=0;i<40;i++)await __T.r(.05);
  return __T.ev(`(()=>{let fin=true,far=0;for(const o of RM.b.dyn){if(!o.p)continue;if(!o.p.every(Number.isFinite))fin=false;if(Math.abs(o.p[1])>60)far++}const u=[...RM.u].every(Number.isFinite);
   return {k:RM.k,want:'${k}',parts:${pre_.parts},hit:RM.hitT>=0,dp:+RM.dp.toFixed(3),fin,far,u,broken:RM.b.panes.filter(q=>q.st>0).length,panes:RM.b.panes.length,bits:RM.bits.length,t:+S.t.toFixed(1),T:${T.toFixed(1)}}})()`)},[pre,k]);
 const good=r.k===k&&r.parts>50&&r.hit&&r.fin&&r.u&&r.far===0&&(r.panes===0||r.broken>0||k==='bunk');ok=ok&&good;out.push(r);console.log(JSON.stringify(r),good?'':'<-')}
console.log(ok&&!bad?'ok':'FAIL');await b.close()})().catch(e=>{console.log(String(e).slice(0,600));process.exit(1)})
