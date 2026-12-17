// the long run: the same fluid carries the cloud until it has thinned away, the box stays a sane size, fallout lands, a late second bomb still gets its own cloud
const {chromium}=require(process.env.PW||'playwright');const path=require('path');
(async()=>{const b=await chromium.launch({channel:'chromium',args:['--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-angle=swiftshader','--no-sandbox']});
const p=await b.newPage({viewport:{width:96,height:64}});let bad=0;p.on('pageerror',e=>{bad++;console.log('PE',e.message)});p.on('console',m=>{if(m.type()==='error'&&!/ERR_/.test(m.text())){bad++;console.log(m.text().slice(0,300))}});
await p.addInitScript(()=>{window.__manual=1});await p.route(/googleapis/,r=>r.abort());await p.goto('file://'+path.resolve(__dirname,'../dist/test.html'));await p.waitForFunction(()=>window.__ready,null,{timeout:100000});
await p.evaluate(()=>__T.init(32,0,'1'));
const go=(t)=>p.evaluate(t=>__T.ev(`(async()=>{let n=0;while(S.t<${t}&&n++<6000){const D=S.dets[S.dets.length-1],d=LT.gone?Math.min(60,${t}-S.t+.01):late()?Math.min(14,3*dom.L/N/umax,${t}-S.t+.01):Math.min(3*dom.L/N/umax,D.t<D.ts?D.ts/10:1e9,8);camera(.05);last.dtR=.016;advance(d);await dev.queue.onSubmittedWorkDone();await new Promise(r=>setTimeout(r,0))}render(.1);foShow(1);await dev.queue.onSubmittedWorkDone();return{t:S.t|0,L:Math.round(dom.L/1e3),max:Math.round(boxMax()/1e3),late:late(),air:FO.on.reduce((a,x)=>a+x,0),n:FO.n,near:+foAt('A',3000,3000).toPrecision(3),ep:FO.ep.length,top:Math.round(top),stat:FO.stat,gone:LT.gone,umax:Math.round(umax),fl:solved|0}})()`),t);
await p.evaluate(()=>__T.ev('S.W=1000;S.h=2;S.fu=.5;S.jk="uranium";reset();detonate();1'));
const a=await go(700);console.log(JSON.stringify(a));const c=await go(9000);console.log(JSON.stringify(c));
await p.evaluate(()=>__T.ev('drop(4000,0,20,300);1'));const d=await go(9120);console.log(JSON.stringify(d));const e=await go(9800);console.log(JSON.stringify(e));
const ok=a.late&&a.n>4000&&c.L<=c.max&&c.L<500&&c.umax<120&&(c.gone||c.top<3000)&&c.air<a.n*.8&&c.near>0&&!d.late&&d.top>1500&&d.L<60&&d.ep===2&&e.late&&e.n>4000&&!bad;
console.log(ok?'ok':'FAIL');await b.close();process.exit(ok?0:1)})().catch(e=>{console.log(String(e).slice(0,600));process.exit(1)})
